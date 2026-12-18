import { createContext, useContext, useState, useCallback, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const TOAST_STYLES = {
  success: {
    icon: CheckCircle2,
    iconWrap: 'bg-emerald-100 text-emerald-700',
    bar: 'bg-emerald-500',
    border: 'border-emerald-200',
  },
  error: {
    icon: AlertCircle,
    iconWrap: 'bg-red-100 text-red-600',
    bar: 'bg-red-500',
    border: 'border-red-200',
  },
  info: {
    icon: Info,
    iconWrap: 'bg-lavender text-violet',
    bar: 'bg-violet',
    border: 'border-border',
  },
};

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const dismiss = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (message, type = 'info') => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToast({ id, message, type });
      timerRef.current = setTimeout(() => {
        setToast(null);
        timerRef.current = null;
      }, 3500);
    },
    []
  );

  const style = toast ? TOAST_STYLES[toast.type] || TOAST_STYLES.info : null;
  const Icon = style?.icon;

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] max-w-md w-full px-4 pointer-events-none">
        <AnimatePresence mode="wait">
          {toast && style && Icon && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 450, damping: 32 }}
              className={`pointer-events-auto relative overflow-hidden flex items-center gap-3 rounded-xl border ${style.border} bg-surface/95 backdrop-blur-md px-3.5 py-3 shadow-lg`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${style.iconWrap}`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <p className="text-sm font-semibold text-slate flex-1 leading-snug">
                {toast.message}
              </p>
              <button
                type="button"
                onClick={dismiss}
                className="rounded-md p-1 text-slate-muted hover:bg-ivory-dark hover:text-slate transition-colors cursor-pointer"
                aria-label="Close notification"
              >
                <X className="w-4 h-4" />
              </button>
              <motion.span
                key={`bar-${toast.id}`}
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: 3.5, ease: 'linear' }}
                style={{ transformOrigin: 'left' }}
                className={`absolute bottom-0 left-0 right-0 h-0.5 ${style.bar}`}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
