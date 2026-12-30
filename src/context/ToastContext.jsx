import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

const ToastContext = createContext(null);

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [liveMessage, setLiveMessage] = useState('');
  const timersRef = useRef(new Map());
  const nextIdRef = useRef(1);

  const dismiss = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message, variant = 'info', duration = 4500) => {
      const id = nextIdRef.current++;
      setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
      setLiveMessage(`${variant === 'error' ? 'Error: ' : ''}${message}`);

      if (typeof document !== 'undefined' && typeof document.ariaNotify === 'function') {
        document.ariaNotify(message);
      }

      if (duration > 0) {
        const timer = setTimeout(() => dismiss(id), duration);
        timersRef.current.set(id, timer);
      }
      return id;
    },
    [dismiss]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const pauseTimer = (id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
  };

  const resumeTimer = (id) => {
    if (!timersRef.current.has(id)) {
      const timer = setTimeout(() => dismiss(id), 3000);
      timersRef.current.set(id, timer);
    }
  };

  return (
    <ToastContext.Provider value={{ notify, dismiss }}>
      {children}
      <p className="visually-hidden">Notification announcements</p>
      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {liveMessage}
      </div>
      <div className="toast-region" role="region" aria-label="Notifications">
        {toasts.map((toast) => {
          const Icon = ICONS[toast.variant] || Info;
          return (
            <div
              key={toast.id}
              className={`toast ${toast.variant}`}
              onFocus={() => pauseTimer(toast.id)}
              onBlur={() => resumeTimer(toast.id)}
              onMouseEnter={() => pauseTimer(toast.id)}
              onMouseLeave={() => resumeTimer(toast.id)}
            >
              <span style={{ display: 'flex', alignItems: 'flex-start', gap: '0.55rem' }}>
                <Icon size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{toast.message}</span>
              </span>
              <button
                type="button"
                className="toast-close"
                aria-label="Close notification"
                onClick={() => dismiss(toast.id)}
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
