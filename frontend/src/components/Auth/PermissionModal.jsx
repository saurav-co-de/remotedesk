import { motion } from 'framer-motion';
import { Shield, X, Check } from 'lucide-react';

export default function PermissionModal({ fromDeviceId, onAccept, onDeny }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)' }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="card p-6 max-w-sm w-full"
        style={{ boxShadow: '0 0 60px rgba(0,0,0,0.5)' }}
      >
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-4"
          style={{ background: 'var(--accent-glow)' }}
        >
          <Shield size={22} style={{ color: 'var(--accent)' }} />
        </div>

        <h2 className="text-lg font-bold text-center mb-1" style={{ color: 'var(--text-primary)' }}>
          Incoming Connection
        </h2>
        <p className="text-sm text-center mb-2" style={{ color: 'var(--text-secondary)' }}>
          A remote user wants to access your desktop
        </p>
        <div
          className="rounded-xl px-4 py-2 text-center mono text-sm mb-6"
          style={{ background: 'var(--bg-elevated)', color: 'var(--accent)' }}
        >
          From: {fromDeviceId}
        </div>

        <div className="flex gap-3">
          <button
            onClick={onDeny}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all"
            style={{ background: 'var(--bg-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border)' }}
          >
            <X size={15} />
            Deny
          </button>
          <button
            onClick={onAccept}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all"
            style={{ background: 'var(--accent)', color: 'white' }}
          >
            <Check size={15} />
            Allow
          </button>
        </div>
      </motion.div>
    </div>
  );
}
