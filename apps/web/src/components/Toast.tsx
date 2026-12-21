import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '../lib/utils';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[80] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'pointer-events-auto flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs shadow-lg backdrop-blur-sm transition-all',
            toast.type === 'success' &&
              'border-emerald-200 bg-white/95 text-emerald-800 dark:border-emerald-900/70 dark:bg-slate-900/95 dark:text-emerald-300',
            toast.type === 'error' &&
              'border-red-200 bg-white/95 text-red-800 dark:border-red-900/70 dark:bg-slate-900/95 dark:text-red-300',
            toast.type === 'info' &&
              'border-slate-200 bg-white/95 text-slate-700 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-200'
          )}
        >
          {toast.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-500" />}
          {toast.type === 'error' && <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-500" />}
          {toast.type === 'info' && <Info className="h-4 w-4 shrink-0 mt-0.5 text-blue-500" />}
          <span className="flex-1 leading-relaxed">{toast.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 shrink-0"
            aria-label="关闭提示"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
