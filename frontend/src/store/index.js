import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ── Device Store ─────────────────────────────────────────
export const useDeviceStore = create(
  persist(
    (set, get) => ({
      deviceId: null,
      password: null,
      isRegistered: false,

      setDevice: (deviceId, password) => set({ deviceId, password, isRegistered: true }),
      refreshPassword: (password) => set({ password }),
      clearDevice: () => set({ deviceId: null, password: null, isRegistered: false }),
    }),
    { name: 'remotedesk-device' }
  )
);

// ── Session Store ────────────────────────────────────────
export const useSessionStore = create((set) => ({
  sessionId: null,
  role: null, // 'caller' | 'callee'
  partnerDeviceId: null,
  status: 'idle', // idle | pending | connecting | active | ended
  startedAt: null,

  setSession: (sessionId, role, partnerDeviceId) =>
    set({ sessionId, role, partnerDeviceId, status: 'connecting', startedAt: null }),

  setActive: () => set({ status: 'active', startedAt: Date.now() }),
  setEnded: () => set({ status: 'ended' }),
  reset: () => set({ sessionId: null, role: null, partnerDeviceId: null, status: 'idle', startedAt: null }),
}));

// ── Chat Store ───────────────────────────────────────────
export const useChatStore = create((set) => ({
  messages: [],
  unreadCount: 0,
  isOpen: false,

  addMessage: (msg) =>
    set((s) => ({
      messages: [...s.messages, msg],
      unreadCount: s.isOpen ? s.unreadCount : s.unreadCount + 1,
    })),

  markRead: () => set({ unreadCount: 0 }),
  setOpen: (isOpen) => set({ isOpen, unreadCount: isOpen ? 0 : undefined }),
  clearMessages: () => set({ messages: [], unreadCount: 0 }),
}));

// ── File Transfer Store ───────────────────────────────────
export const useFileStore = create((set) => ({
  transfers: {}, // transferId → { name, size, progress, status, direction }

  initTransfer: (transferId, data) =>
    set((s) => ({ transfers: { ...s.transfers, [transferId]: { ...data, progress: 0 } } })),

  updateProgress: (transferId, progress) =>
    set((s) => ({
      transfers: {
        ...s.transfers,
        [transferId]: { ...s.transfers[transferId], progress },
      },
    })),

  completeTransfer: (transferId) =>
    set((s) => ({
      transfers: {
        ...s.transfers,
        [transferId]: { ...s.transfers[transferId], status: 'complete', progress: 100 },
      },
    })),

  removeTransfer: (transferId) =>
    set((s) => {
      const { [transferId]: _, ...rest } = s.transfers;
      return { transfers: rest };
    }),
}));

// ── Settings Store ────────────────────────────────────────
export const useSettingsStore = create(
  persist(
    (set) => ({
      quality: 'high',    // low | medium | high | ultra
      frameRate: 30,
      theme: 'dark',
      showRemoteCursor: true,
      allowClipboardSync: true,
      sessionTimeout: 30, // minutes
      twoFactorEnabled: false,
    }),
    { name: 'remotedesk-settings' }
  )
);
