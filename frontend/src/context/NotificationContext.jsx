import React, { createContext, useCallback, useContext, useState } from 'react';

export const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [lastSyncAt, setLastSyncAt] = useState(() => new Date().toISOString());

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (type, title, message = '') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, message }]);
      setTimeout(() => dismissToast(id), 4500);
      return id;
    },
    [dismissToast]
  );

  const notify = {
    success: (title, message) => pushToast('success', title, message),
    error: (title, message) => pushToast('error', title, message),
    warning: (title, message) => pushToast('warning', title, message),
    info: (title, message) => pushToast('info', title, message),
  };

  const updateAlerts = useCallback((nextAlerts) => {
    setAlerts(nextAlerts);
    setLastSyncAt(new Date().toISOString());
  }, []);

  const markAlertRead = useCallback((id) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, read: true } : a)));
  }, []);

  const markAllRead = useCallback(() => {
    setAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
  }, []);

  const unreadCount = alerts.filter((a) => !a.read).length;

  return (
    <NotificationContext.Provider
      value={{
        toasts,
        dismissToast,
        notify,
        alerts,
        unreadCount,
        updateAlerts,
        markAlertRead,
        markAllRead,
        lastSyncAt,
        touchSync: () => setLastSyncAt(new Date().toISOString()),
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return ctx;
}
