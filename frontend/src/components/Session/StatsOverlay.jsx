/**
 * StatsOverlay.jsx
 */
import { motion } from 'framer-motion';

export default function StatsOverlay({ stats }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="absolute bottom-4 right-4 rounded-xl p-4 text-xs mono"
      style={{ background: 'rgba(22,24,32,0.9)', border: '1px solid var(--border)', minWidth: 180 }}
    >
      <p className="font-bold mb-2" style={{ color: 'var(--text-secondary)' }}>SESSION STATS</p>
      {[
        ['Latency', stats.roundTripTime ? `${stats.roundTripTime}ms` : 'N/A'],
        ['FPS', stats.framesPerSecond ? `${Math.round(stats.framesPerSecond)}` : 'N/A'],
        ['Packets Lost', stats.packetsLost ?? 'N/A'],
        ['Data Received', stats.bytesReceived ? `${(stats.bytesReceived / 1024 / 1024).toFixed(1)} MB` : 'N/A'],
      ].map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 py-0.5">
          <span style={{ color: 'var(--text-muted)' }}>{label}</span>
          <span style={{ color: 'var(--text-primary)' }}>{value}</span>
        </div>
      ))}
    </motion.div>
  );
}
