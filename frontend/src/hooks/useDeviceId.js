/**
 * useDeviceId.js — Initialize and persist device ID
 */
import { useEffect } from 'react';
import { useDeviceStore } from '@/store';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

export function useDeviceId() {
  const { deviceId, password, isRegistered, setDevice, refreshPassword } = useDeviceStore();

  useEffect(() => {
    if (!isRegistered) {
      registerDevice();
    }
  }, []);

  async function registerDevice() {
    try {
      const res = await fetch(`${BACKEND_URL}/api/auth/register-device`, { method: 'POST' });
      const data = await res.json();
      setDevice(data.deviceId, data.password);
    } catch (err) {
      console.error('Failed to register device:', err);
    }
  }

  async function doRefreshPassword() {
    try {
      const res = await fetch(`${BACKEND_URL}/api/auth/refresh-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId }),
      });
      const data = await res.json();
      refreshPassword(data.password);
      return data.password;
    } catch (err) {
      console.error('Failed to refresh password:', err);
    }
  }

  return { deviceId, password, isRegistered, refreshPassword: doRefreshPassword };
}
