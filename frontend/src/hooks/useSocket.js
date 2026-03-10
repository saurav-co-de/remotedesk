/**
 * useSocket.js — Socket connection lifecycle hook
 */
import { useEffect, useRef } from 'react';
import { connectSocket, disconnectSocket, getSocket } from '@/services/socket';
import { useDeviceStore } from '@/store';

export function useSocket(onEvent) {
  const { deviceId } = useDeviceStore();
  const listenersRef = useRef({});

  useEffect(() => {
    if (!deviceId) return;
    const socket = connectSocket(deviceId);

    // Register event listeners from caller
    if (onEvent) {
      Object.entries(onEvent).forEach(([event, handler]) => {
        socket.on(event, handler);
        listenersRef.current[event] = handler;
      });
    }

    return () => {
      // Cleanup listeners (don't fully disconnect — keep alive for app)
      Object.entries(listenersRef.current).forEach(([event, handler]) => {
        socket.off(event, handler);
      });
      listenersRef.current = {};
    };
  }, [deviceId]);

  return getSocket;
}
