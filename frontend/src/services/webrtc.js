/**
 * webrtc.js — RTCPeerConnection manager
 *
 * Handles:
 *  - Creating peer connections with STUN/TURN
 *  - Screen capture (getDisplayMedia)
 *  - Data channels: input, chat, file, clipboard
 *  - ICE negotiation
 */

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

// ── Fetch ICE config from backend ────────────────────────
async function getIceConfig() {
  try {
    const res = await fetch(`${BACKEND_URL}/api/ice-config`);
    return res.json();
  } catch {
    // Fallback to public STUN only
    return {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
      ],
    };
  }
}

export class PeerConnection {
  constructor({ onTrack, onDataChannel, onIceCandidate, onConnectionStateChange }) {
    this.pc = null;
    this.localStream = null;
    this.dataChannels = {};

    this.callbacks = {
      onTrack,
      onDataChannel,
      onIceCandidate,
      onConnectionStateChange,
    };
  }

  async init() {
    const iceConfig = await getIceConfig();

    this.pc = new RTCPeerConnection({
      ...iceConfig,
      bundlePolicy: 'max-bundle',
      rtcpMuxPolicy: 'require',
    });

    // ICE candidate handler
    this.pc.onicecandidate = ({ candidate }) => {
      if (candidate) this.callbacks.onIceCandidate(candidate);
    };

    // Remote track handler (screen stream from host)
    this.pc.ontrack = (event) => {
      this.callbacks.onTrack(event.streams[0]);
    };

    // Data channel handler (for callee side)
    this.pc.ondatachannel = ({ channel }) => {
      this._setupDataChannel(channel);
      this.callbacks.onDataChannel(channel.label, channel);
    };

    // Connection state
    this.pc.onconnectionstatechange = () => {
      this.callbacks.onConnectionStateChange(this.pc.connectionState);
    };

    this.pc.oniceconnectionstatechange = () => {
      console.log('[WebRTC] ICE state:', this.pc.iceConnectionState);
    };

    return this;
  }

  // ── Host: Capture screen and add to peer connection ─────
  async startScreenCapture(constraints = {}) {
    this.localStream = await navigator.mediaDevices.getDisplayMedia({
      video: {
        frameRate: { ideal: 30, max: 60 },
        width: { ideal: 1920 },
        height: { ideal: 1080 },
        ...constraints.video,
      },
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        sampleRate: 44100,
        ...constraints.audio,
      },
    });

    this.localStream.getTracks().forEach((track) => {
      this.pc.addTrack(track, this.localStream);
    });

    // Handle user stopping screen share via browser UI
    this.localStream.getVideoTracks()[0].onended = () => {
      this.callbacks.onConnectionStateChange('screen-share-ended');
    };

    return this.localStream;
  }

  // ── Caller: Create data channels ─────────────────────────
  createDataChannels() {
    const channels = {
      input: this.pc.createDataChannel('input', { ordered: true }),
      chat: this.pc.createDataChannel('chat', { ordered: true }),
      clipboard: this.pc.createDataChannel('clipboard', { ordered: true }),
      file: this.pc.createDataChannel('file', { ordered: true }),
    };

    Object.values(channels).forEach((ch) => this._setupDataChannel(ch));
    this.dataChannels = channels;
    return channels;
  }

  _setupDataChannel(channel) {
    channel.onopen = () => console.log(`[DataChannel] ${channel.label} open`);
    channel.onerror = (err) => console.error(`[DataChannel] ${channel.label} error:`, err);
    this.dataChannels[channel.label] = channel;
  }

  // ── WebRTC Negotiation ───────────────────────────────────
  async createOffer() {
    const offer = await this.pc.createOffer({
      offerToReceiveVideo: true,
      offerToReceiveAudio: true,
    });
    await this.pc.setLocalDescription(offer);
    return offer;
  }

  async createAnswer(offer) {
    await this.pc.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await this.pc.createAnswer();
    await this.pc.setLocalDescription(answer);
    return answer;
  }

  async setAnswer(answer) {
    await this.pc.setRemoteDescription(new RTCSessionDescription(answer));
  }

  async addIceCandidate(candidate) {
    try {
      await this.pc.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (err) {
      console.warn('[WebRTC] ICE candidate error:', err);
    }
  }

  // ── Send data over a named channel ───────────────────────
  send(channelName, data) {
    const channel = this.dataChannels[channelName];
    if (!channel || channel.readyState !== 'open') return false;
    channel.send(typeof data === 'string' ? data : JSON.stringify(data));
    return true;
  }

  // ── Cleanup ──────────────────────────────────────────────
  destroy() {
    this.localStream?.getTracks().forEach((t) => t.stop());
    Object.values(this.dataChannels).forEach((ch) => ch.close());
    this.pc?.close();
    this.pc = null;
    this.localStream = null;
    this.dataChannels = {};
  }

  get connectionState() {
    return this.pc?.connectionState || 'closed';
  }

  get stats() {
    return this.pc?.getStats();
  }
}
