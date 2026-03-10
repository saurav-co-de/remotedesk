import { Outlet, NavLink } from 'react-router-dom';
import { Monitor, Settings, Circle } from 'lucide-react';
import { useDeviceStore } from '@/store';
import { useDeviceId } from '@/hooks/useDeviceId';
import { connectSocket } from '@/services/socket';
import { useEffect } from 'react';

export default function AppLayout() {
  const { deviceId, isRegistered } = useDeviceStore();
  useDeviceId();

  useEffect(() => {
    if (deviceId) connectSocket(deviceId);
  }, [deviceId]);

  return (
    <div className="flex h-full" style={{ background: 'var(--bg-primary)' }}>
      {/* ── Sidebar ─────────────────────────────── */}
      <aside
        className="w-16 flex flex-col items-center py-6 gap-4 border-r"
        style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
      >
        {/* Logo */}
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center mb-4"
          style={{ background: 'var(--accent)' }}
        >
          <Monitor size={18} color="white" />
        </div>

        <NavLink
          to="/"
          className={({ isActive }) =>
            `w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
              isActive
                ? 'text-white'
                : 'hover:bg-white/5'
            }`
          }
          style={({ isActive }) => isActive ? { background: 'var(--accent-glow)', color: 'var(--accent)' } : { color: 'var(--text-muted)' }}
          title="Home"
        >
          <Monitor size={18} />
        </NavLink>

        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `w-10 h-10 rounded-xl flex items-center justify-center transition-all`
          }
          style={({ isActive }) => isActive ? { background: 'var(--accent-glow)', color: 'var(--accent)' } : { color: 'var(--text-muted)' }}
          title="Settings"
        >
          <Settings size={18} />
        </NavLink>

        {/* Online indicator */}
        <div className="mt-auto flex flex-col items-center gap-1">
          <Circle
            size={8}
            fill={isRegistered ? 'var(--success)' : 'var(--text-muted)'}
            color={isRegistered ? 'var(--success)' : 'var(--text-muted)'}
          />
        </div>
      </aside>

      {/* ── Main content ────────────────────────── */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
