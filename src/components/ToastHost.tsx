import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useStore } from '@/lib/store';

const STYLES = {
  success: { icon: CheckCircle2, cls: 'text-emerald-600 border-emerald-200 bg-emerald-50' },
  error: { icon: XCircle, cls: 'text-red-600 border-red-200 bg-red-50' },
  info: { icon: Info, cls: 'text-sky-600 border-sky-200 bg-sky-50' },
};

export default function ToastHost() {
  const { toasts, dismissToast } = useStore();
  return (
    <div className="fixed top-4 right-4 z-[100] flex w-[min(92vw,360px)] flex-col gap-2">
      {toasts.map((t) => {
        const s = STYLES[t.kind];
        const Icon = s.icon;
        return (
          <div
            key={t.id}
            className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-medium shadow-lg shadow-gray-900/5 animate-toast-in ${s.cls}`}
          >
            <Icon size={18} className="mt-0.5 shrink-0" />
            <p className="flex-1 leading-snug">{t.message}</p>
            <button
              onClick={() => dismissToast(t.id)}
              className="shrink-0 rounded-md p-0.5 opacity-60 transition hover:opacity-100"
              aria-label="Tutup notifikasi"
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
