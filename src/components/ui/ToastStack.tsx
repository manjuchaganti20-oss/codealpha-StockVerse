import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useStockverse } from '../../context/StockverseContext';

export function ToastStack() {
  const { toasts, dismissToast } = useStockverse();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5 no-print"
    >
      {toasts.map((toast) => {
        const icon =
          toast.variant === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
          ) : toast.variant === 'warning' || toast.variant === 'error' ? (
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-cyan-500" aria-hidden="true" />
          );

        return (
          <div
            key={toast.id}
            role="status"
            className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/90 bg-white/95 p-3.5 shadow-lg backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95"
          >
            <div className="flex items-start gap-2.5">
              <div className="mt-0.5">{icon}</div>
              <div className="text-xs">
                <div className="font-semibold text-slate-900 dark:text-white">
                  {toast.title}
                </div>
                {toast.description && (
                  <div className="mt-0.5 text-slate-600 dark:text-slate-300">
                    {toast.description}
                  </div>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
