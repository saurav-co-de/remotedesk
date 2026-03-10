/**
 * ConnectionOverlay.jsx — Shown while WebRTC is establishing
 */
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';

export default function ConnectionOverlay({ connectionState, role }) {
  const messages = {
    new: 'Initializing connection...',
    connecting: role === 'caller' ? 'Capturing screen and creating offer...' : 'Waiting for offer...',
    checking: 'Testing connection paths...',
    failed: 'Connection failed. Please try again.',
    disconnected: 'Connection lost. Reconnecting...',
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 flex flex-col items-center justify-center z-20"
      style={{ background: 'rgba(0,0,0,0.92)' }}
    >
      <div className="text-center">
        <Loader2 size={40} className="animate-spin mx-auto mb-4" style={{ color: 'var(--accent)' }} />
        <p className="text-lg font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
          {connectionState === 'failed' ? 'Connection Failed' : 'Connecting...'}
        </p>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          {messages[connectionState] || 'Establishing secure connection...'}
        </p>
      </div>
    </motion.div>
  );
}
