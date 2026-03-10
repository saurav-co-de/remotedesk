import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { getSocket } from '@/services/socket';
import { useSessionStore } from '@/store';
import { useWebRTC } from '@/hooks/useWebRTC';
import { useInputCapture } from '@/hooks/useInputCapture';
import { useRecorder } from '@/hooks/useRecorder';
import SessionToolbar from '@/components/Session/SessionToolbar';
import ChatPanel from '@/components/Chat/ChatPanel';
import FileTransferPanel from '@/components/FileTransfer/FileTransferPanel';
import ConnectionOverlay from '@/components/Session/ConnectionOverlay';
import StatsOverlay from '@/components/Session/StatsOverlay';
import toast from 'react-hot-toast';

export default function Session() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const { role, status, reset } = useSessionStore();
  const [showChat, setShowChat] = useState(false);
  const [showFiles, setShowFiles] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [inputEnabled, setInputEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const {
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
  } = useWebRTC(sessionId, role);

  const { isRecording, recordingTime, start: startRecording, stop: stopRecording } = useRecorder(videoRef);

  // ── Attach remote stream to video element ────────────────
  useEffect(() => {
    if (remoteStream && videoRef.current) {
      videoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  // ── Input capture (for remote control) ──────────────────
  useInputCapture(canvasRef, sendData, sessionId, inputEnabled && role === 'caller');

  // ── Socket event listeners ───────────────────────────────
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    // Callee: receive offer from caller
    socket.on('webrtc:offer', async ({ offer }) => {
      await handleOffer(offer);
    });

    // Caller: receive answer from callee
    socket.on('webrtc:answer', async ({ answer }) => {
      await handleAnswer(answer);
    });

    // Both: receive ICE candidate
    socket.on('webrtc:ice-candidate', async ({ candidate }) => {
      await handleIceCandidate(candidate);
    });

    // Session ended by partner
    socket.on('session:ended', ({ reason, endedBy }) => {
      toast(`Session ended: ${reason}`);
      endSession();
    });

    socket.on('session:partner-disconnected', () => {
      toast.error('Remote device disconnected');
      endSession();
    });

    return () => {
      socket.off('webrtc:offer');
      socket.off('webrtc:answer');
      socket.off('webrtc:ice-candidate');
      socket.off('session:ended');
      socket.off('session:partner-disconnected');
    };
  }, [sessionId]);

  // ── Start session based on role ──────────────────────────
  useEffect(() => {
    if (role === 'caller') {
      // Caller captures screen and creates offer
      startAsHost();
    }
    // Callee waits for the offer (handled via socket event above)
  }, [role]);

  const endSession = () => {
    destroy();
    getSocket()?.emit('session:end', { sessionId, reason: 'user-ended' });
    reset();
    navigate('/');
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const isConnected = connectionState === 'connected' || status === 'active';

  return (
    <div
      className="fixed inset-0 flex flex-col"
      style={{ background: '#000', userSelect: 'none' }}
    >
      {/* ── Toolbar ──────────────────────────── */}
      <SessionToolbar
        connectionState={connectionState}
        sessionId={sessionId}
        stats={stats}
        isRecording={isRecording}
        recordingTime={recordingTime}
        inputEnabled={inputEnabled}
        isFullscreen={isFullscreen}
        onEndSession={endSession}
        onToggleChat={() => setShowChat((v) => !v)}
        onToggleFiles={() => setShowFiles((v) => !v)}
        onToggleStats={() => setShowStats((v) => !v)}
        onToggleInput={() => setInputEnabled((v) => !v)}
        onToggleFullscreen={toggleFullscreen}
        onStartRecording={startRecording}
        onStopRecording={stopRecording}
        showChat={showChat}
        showFiles={showFiles}
      />

      {/* ── Main content ─────────────────────── */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Remote screen */}
        <div className="flex-1 relative flex items-center justify-center bg-black">
          {/* Connection overlay while connecting */}
          {!isConnected && (
            <ConnectionOverlay connectionState={connectionState} role={role} />
          )}

          {/* Video element (shows remote stream) */}
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="max-w-full max-h-full object-contain"
            style={{ display: isConnected ? 'block' : 'none' }}
          />

          {/* Invisible canvas overlay for input capture */}
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full"
            style={{
              cursor: inputEnabled && role === 'caller' ? 'none' : 'default',
              opacity: 0,
              pointerEvents: isConnected && role === 'caller' ? 'auto' : 'none',
            }}
          />

          {/* Stats overlay */}
          <AnimatePresence>
            {showStats && stats && (
              <StatsOverlay stats={stats} />
            )}
          </AnimatePresence>

          {/* Recording indicator */}
          {isRecording && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-mono font-semibold"
              style={{ background: 'rgba(244, 63, 94, 0.9)', color: 'white' }}
            >
              <span
                className="w-2 h-2 rounded-full bg-white"
                style={{ animation: 'pulse 1s infinite' }}
              />
              REC {recordingTime}
            </motion.div>
          )}
        </div>

        {/* ── Chat panel ───────────────────────── */}
        <AnimatePresence>
          {showChat && (
            <ChatPanel
              sessionId={sessionId}
              dataChannels={dataChannels}
              onClose={() => setShowChat(false)}
            />
          )}
        </AnimatePresence>

        {/* ── File transfer panel ───────────────── */}
        <AnimatePresence>
          {showFiles && (
            <FileTransferPanel
              sessionId={sessionId}
              dataChannels={dataChannels}
              onClose={() => setShowFiles(false)}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
