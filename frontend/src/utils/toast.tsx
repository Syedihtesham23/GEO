import { createRoot } from 'react-dom/client';
import { X, AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { useState, useEffect } from 'react';

type ToastType = 'success' | 'error' | 'info' | 'warning';

let addToast: (msg: string, type: ToastType) => void;

const ToastContainer = () => {
  const [toasts, setToasts] = useState<{ id: number; msg: string; type: ToastType }[]>([]);

  useEffect(() => {
    addToast = (msg: string, type: ToastType) => {
      const id = Date.now();
      setToasts((t) => [...t, { id, msg, type }]);
      setTimeout(() => {
        setToasts((t) => t.filter((toast) => toast.id !== id));
      }, 5000);
    };
  }, []);

  return (
    <div className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="flex items-center gap-3 p-4 bg-surface-800 border border-white/10 shadow-card rounded-xl w-80 animate-slide-up"
        >
          {t.type === 'success' && <CheckCircle2 className="text-success-500" size={20} />}
          {t.type === 'error' && <AlertCircle className="text-danger-500" size={20} />}
          {t.type === 'info' && <Info className="text-brand-500" size={20} />}
          {t.type === 'warning' && <AlertTriangle className="text-warning-500" size={20} />}
          <p className="text-sm font-medium text-white flex-1">{t.msg}</p>
          <button
            onClick={() => setToasts((ts) => ts.filter((toast) => toast.id !== t.id))}
            className="text-white/40 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
};

// Initialize toast container
const div = document.createElement('div');
document.body.appendChild(div);
const root = createRoot(div);
root.render(<ToastContainer />);

const toast = {
  success: (msg: string) => addToast?.(msg, 'success'),
  error: (msg: string) => addToast?.(msg, 'error'),
  info: (msg: string) => addToast?.(msg, 'info'),
  warning: (msg: string) => addToast?.(msg, 'warning'),
};

export default toast;
