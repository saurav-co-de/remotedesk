import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Copy, RefreshCw, ArrowRight, Shield, Zap, Globe } from 'lucide-react';
import toast from 'react-hot-toast';
import { useDeviceStore, useSessionStore } from '@/store';
import { useDeviceId } from '@/hooks/useDeviceId';
import { getSocket } from '@/services/socket';
import PermissionModal from '@/components/Auth/PermissionModal';

export default function Home() {
  const { deviceId, password } = useDeviceStore();
  const { refreshPassword } = useDeviceId();
  const setSession = useSessionStore((s) => s.setSession);
  const navigate = useNavigate();

  const [remoteId, setRemoteId] = useState('');
  const [remotePass, setRemotePass] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [incomingRequest, setIncomingRequest] = useState(null);

  // Listen for incoming connection requests
  const socket = getSocket();
  if (socket) {
    socket.off('connection:incoming');
    socket.on('connection:incoming', (data) => {
      setIncomingRequest(data);
    });

    socket.off('connection:accepted');
    socket.on('connection:accepted', ({ sessionId, role }) => {
      setSession(sessionId, role, remoteId);
      navigate(`/session/${sessionId}`);
    });

    socket.off('connection:denied');
    socket.on('connection:denied', () => {
      setConnecting(false);
      toast.error('Connection denied by remote device');
    });

    socket.off('connection:error');
    socket.on('connection:error', ({ message }) => {
      setConnecting(false);
      toast.error(message);
    });
  }

  const copyDeviceId = () => {
    navigator.clipboard.writeText(deviceId?.replace(/\s/g, '') || '');
    toast.success('Device ID copied');
  };

  const handleConnect = async () => {
    const cleanId = remoteId.replace(/\s/g, '');
    if (!cleanId || !remotePass) {
      toast.error('Enter Device ID and password');
      return;
    }

    setConnecting(true);
    getSocket()?.emit('connection:request', {
      targetDeviceId: remoteId,
      password: remotePass,
    });
  };

  const handleAccept = () => {
    if (!incomingRequest) return;
    getSocket()?.emit('connection:respond', {
      sessionId: incomingRequest.sessionId,
      accepted: true,
    });
    setSession(incomingRequest.sessionId, 'callee', incomingRequest.fromDeviceId);
    navigate(`/session/${incomingRequest.sessionId}`);
    setIncomingRequest(null);
  };

  const handleDeny = () => {
    if (!incomingRequest) return;
    getSocket()?.emit('connection:respond', {
      sessionId: incomingRequest.sessionId,
      accepted: false,
    });
    setIncomingRequest(null);
  };

  return (
    <div className="min-h-full p-8">
      {/* Incoming request modal */}
      {incomingRequest && (
        <PermissionModal
          fromDeviceId={incomingRequest.fromDeviceId}
          onAccept={handleAccept}
          onDeny={handleDeny}
        />
      )}

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-10"
      >
        <h1 className="text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>
          Remote Desktop
        </h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
          Secure, low-latency remote access
        </p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-4xl">

        {/* ── YOUR DEVICE ID card ─────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card p-6"
        >
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-semibold text-base" style={{ color: 'var(--text-primary)' }}>
              Your Device
            </h2>
            <span
              className="text-xs px-2 py-1 rounded-full flex items-center gap-1"
              style={{ background: 'rgba(61, 214, 140, 0.1)', color: 'var(--success)' }}
            >
              <span className="status-dot online" />
              Ready
            </span>
          </div>

          <p className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>
            Your Device ID
          </p>
          <div
            className="flex items-center justify-between rounded-xl px-4 py-3 mb-4"
            style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
          >
            <span
              className="mono text-xl font-bold tracking-widest"
              style={{ color: 'var(--accent)', letterSpacing: '0.15em' }}
            >
              {deviceId || '--- --- ---'}
            </span>
            <button
              onClick={copyDeviceId}
              className="p-1.5 rounded-lg transition-colors hover:bg-white/5"
              style={{ color: 'var(--text-muted)' }}
            >
              <Copy size={14} />
            </button>
          </div>

          <p className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>
            Session Password
          </p>
          <div
            className="flex items-center justify-between rounded-xl px-4 py-3"
            style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
          >
            <span
              className="mono text-lg font-bold tracking-widest"
              style={{ color: 'var(--text-primary)' }}
            >
              {password || '-----'}
            </span>
            <button
              onClick={refreshPassword}
              className="p-1.5 rounded-lg transition-colors hover:bg-white/5"
              style={{ color: 'var(--text-muted)' }}
              title="Generate new password"
            >
              <RefreshCw size={14} />
            </button>
          </div>

          <p className="text-xs mt-4" style={{ color: 'var(--text-muted)' }}>
            Share this ID and password to allow remote access to your device.
          </p>
        </motion.div>

        {/* ── CONNECT TO REMOTE card ───────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card p-6"
        >
          <h2 className="font-semibold text-base mb-5" style={{ color: 'var(--text-primary)' }}>
            Connect to Remote
          </h2>

          <div className="space-y-3">
            <div>
              <label className="text-xs mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                Remote Device ID
              </label>
              <input
                type="text"
                placeholder="e.g. 483 221 991"
                className="input-field mono"
                value={remoteId}
                onChange={(e) => setRemoteId(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleConnect()}
              />
            </div>

            <div>
              <label className="text-xs mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                Password
              </label>
              <input
                type="password"
                placeholder="Session password"
                className="input-field"
                value={remotePass}
                onChange={(e) => setRemotePass(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleConnect()}
              />
            </div>

            <button
              className="btn-primary w-full mt-2 flex items-center justify-center gap-2"
              onClick={handleConnect}
              disabled={connecting || !remoteId || !remotePass}
            >
              {connecting ? (
                <>
                  <span className="status-dot connecting" />
                  Connecting...
                </>
              ) : (
                <>
                  Connect
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
        </motion.div>

        {/* ── Feature highlights ───────────────────────── */}
        {[
          { icon: Shield, label: 'AES-256 Encrypted', desc: 'End-to-end encrypted sessions' },
          { icon: Zap, label: 'Low Latency', desc: 'WebRTC P2P — sub 100ms' },
          { icon: Globe, label: 'Cross-Platform', desc: 'Works in any modern browser' },
        ].map(({ icon: Icon, label, desc }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + i * 0.08 }}
            className="card px-5 py-4 flex items-center gap-4"
            style={{ gridColumn: i === 2 ? 'span 2' : undefined }}
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: 'var(--accent-glow)' }}
            >
              <Icon size={16} style={{ color: 'var(--accent)' }} />
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{label}</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{desc}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
