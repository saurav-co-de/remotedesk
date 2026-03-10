/**
 * useWebRTC.js — Full WebRTC session management hook
 *
 * Handles both caller and callee roles.
 */
import { useRef, useState, useCallback, useEffect } from 'react';
import { PeerConnection } from '@/services/webrtc';
import { getSocket } from '@/services/socket';
import { useSessionStore } from '@/store';
import toast from 'react-hot-toast';

export function useWebRTC(sessionId, role) {
  const [connectionState, setConnectionState] = useState('new');
  const [remoteStream, setRemoteStream] = useState(null);
  const [dataChannels, setDataChannels] = useState({});
  const [stats, setStats] = useState(null);

  const peerRef = useRef(null);
  const statsIntervalRef = useRef(null);
  const setActive = useSessionStore((s) => s.setActive);

  const initPeer = useCallback(async () => {
    const peer = new PeerConnection({
      onTrack: (stream) => {
        setRemoteStream(stream);
      },
      onDataChannel: (label, channel) => {
        setDataChannels((prev) => ({ ...prev, [label]: channel }));
      },
      onIceCandidate: (candidate) => {
        getSocket()?.emit('webrtc:ice-candidate', { sessionId, candidate });
      },
      onConnectionStateChange: (state) => {
        setConnectionState(state);
        if (state === 'connected') {
          setActive();
          startStatsPolling();
          toast.success('Session connected');
        } else if (state === 'failed' || state === 'disconnected') {
          toast.error('Connection lost');
          stopStatsPolling();
        }
      },
    });

    await peer.init();
    peerRef.current = peer;
    return peer;
  }, [sessionId]);

  // Caller flow: capture screen → create offer
  const startAsHost = useCallback(async () => {
    const peer = await initPeer();
    await peer.startScreenCapture();
    peer.createDataChannels();
    setDataChannels(peer.dataChannels);

    const offer = await peer.createOffer();
    getSocket()?.emit('webrtc:offer', { sessionId, offer });
  }, [sessionId, initPeer]);

  // Callee flow: receive offer → send answer
  const handleOffer = useCallback(async (offer) => {
    const peer = await initPeer();
    const answer = await peer.createAnswer(offer);
    getSocket()?.emit('webrtc:answer', { sessionId, answer });
  }, [sessionId, initPeer]);

  const handleAnswer = useCallback(async (answer) => {
    await peerRef.current?.setAnswer(answer);
  }, []);

  const handleIceCandidate = useCallback(async (candidate) => {
    await peerRef.current?.addIceCandidate(candidate);
  }, []);

  // Stats polling for quality monitoring
  function startStatsPolling() {
    statsIntervalRef.current = setInterval(async () => {
      const rawStats = await peerRef.current?.stats;
      if (!rawStats) return;

      const report = {};
      rawStats.forEach((stat) => {
        if (stat.type === 'inbound-rtp' && stat.kind === 'video') {
          report.framesPerSecond = stat.framesPerSecond;
          report.bytesReceived = stat.bytesReceived;
          report.packetsLost = stat.packetsLost;
        }
        if (stat.type === 'candidate-pair' && stat.state === 'succeeded') {
          report.roundTripTime = Math.round((stat.currentRoundTripTime || 0) * 1000);
        }
      });
      setStats(report);
    }, 2000);
  }

  function stopStatsPolling() {
    clearInterval(statsIntervalRef.current);
  }

  // Send data over data channel
  const sendData = useCallback((channelName, data) => {
    return peerRef.current?.send(channelName, data) || false;
  }, []);

  // Cleanup
  const destroy = useCallback(() => {
    stopStatsPolling();
    peerRef.current?.destroy();
    peerRef.current = null;
    setRemoteStream(null);
    setDataChannels({});
    setConnectionState('closed');
  }, []);

  useEffect(() => {
    return () => {
      destroy();
    };
  }, []);

  return {
    connectionState,
    remoteStream,
    dataChannels,
    stats,
    startAsHost,
    handleOffer,
    handleAnswer,
    handleIceCandidate,
    sendData,
    destroy,
    localStream: peerRef.current?.localStream,
  };
}
