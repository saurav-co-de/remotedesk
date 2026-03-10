import { motion } from 'framer-motion';
import { useSettingsStore, useDeviceStore } from '@/store';
import { useDeviceId } from '@/hooks/useDeviceId';
import { Shield, Monitor, Zap, Clock } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Settings() {
  const settings = useSettingsStore();
  const { deviceId } = useDeviceStore();
  const { refreshPassword } = useDeviceId();

  const Section = ({ title, icon: Icon, children }) => (
    <div className="card p-6 mb-4">
      <div className="flex items-center gap-2 mb-5">
        <Icon size={16} style={{ color: 'var(--accent)' }} />
        <h2 className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{title}</h2>
      </div>
      {children}
    </div>
  );

  const Setting = ({ label, desc, children }) => (
    <div className="flex items-center justify-between py-3 border-b last:border-0" style={{ borderColor: 'var(--border)' }}>
      <div>
        <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{label}</p>
        {desc && <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{desc}</p>}
      </div>
      {children}
    </div>
  );

  const Toggle = ({ checked, onChange }) => (
    <button
      onClick={() => onChange(!checked)}
      className="w-10 h-5 rounded-full relative transition-colors flex-shrink-0"
      style={{ background: checked ? 'var(--accent)' : 'var(--border)' }}
    >
      <span
        className="absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform shadow-sm"
        style={{ transform: checked ? 'translateX(22px)' : 'translateX(2px)' }}
      />
    </button>
  );

  return (
    <div className="p-8 max-w-2xl">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>Settings</h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>Configure your RemoteDesk preferences</p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <Section title="Video Quality" icon={Monitor}>
          <Setting label="Quality Preset" desc="Higher quality uses more bandwidth">
            <select
              className="input-field w-auto py-1.5 text-sm"
              value={settings.quality}
              onChange={(e) => settings.update?.({ quality: e.target.value }) || useSettingsStore.setState({ quality: e.target.value })}
            >
              {['low', 'medium', 'high', 'ultra'].map((q) => (
                <option key={q} value={q}>{q.charAt(0).toUpperCase() + q.slice(1)}</option>
              ))}
            </select>
          </Setting>
          <Setting label="Target Frame Rate" desc="Frames per second">
            <select
              className="input-field w-auto py-1.5 text-sm"
              value={settings.frameRate}
              onChange={(e) => useSettingsStore.setState({ frameRate: parseInt(e.target.value) })}
            >
              {[15, 24, 30, 60].map((fps) => (
                <option key={fps} value={fps}>{fps} FPS</option>
              ))}
            </select>
          </Setting>
        </Section>

        <Section title="Security" icon={Shield}>
          <Setting label="Two-Factor Authentication" desc="Require TOTP code for incoming connections">
            <Toggle
              checked={settings.twoFactorEnabled}
              onChange={(v) => useSettingsStore.setState({ twoFactorEnabled: v })}
            />
          </Setting>
          <Setting label="Session Timeout" desc="Auto-disconnect idle sessions">
            <select
              className="input-field w-auto py-1.5 text-sm"
              value={settings.sessionTimeout}
              onChange={(e) => useSettingsStore.setState({ sessionTimeout: parseInt(e.target.value) })}
            >
              {[5, 10, 15, 30, 60, 0].map((m) => (
                <option key={m} value={m}>{m === 0 ? 'Never' : `${m} min`}</option>
              ))}
            </select>
          </Setting>
          <Setting label="Clipboard Sync" desc="Allow copy/paste between devices">
            <Toggle
              checked={settings.allowClipboardSync}
              onChange={(v) => useSettingsStore.setState({ allowClipboardSync: v })}
            />
          </Setting>
        </Section>

        <Section title="Input & Display" icon={Zap}>
          <Setting label="Show Remote Cursor" desc="Display remote user's cursor position">
            <Toggle
              checked={settings.showRemoteCursor}
              onChange={(v) => useSettingsStore.setState({ showRemoteCursor: v })}
            />
          </Setting>
        </Section>

        <Section title="Device" icon={Clock}>
          <Setting label="Device ID" desc="Your unique identifier">
            <span className="mono text-sm" style={{ color: 'var(--accent)' }}>{deviceId}</span>
          </Setting>
          <Setting label="Session Password" desc="Refresh to generate a new password">
            <button
              className="btn-ghost text-sm py-1.5 px-3"
              onClick={() => refreshPassword().then(() => toast.success('Password refreshed'))}
            >
              Refresh Password
            </button>
          </Setting>
        </Section>
      </motion.div>
    </div>
  );
}
