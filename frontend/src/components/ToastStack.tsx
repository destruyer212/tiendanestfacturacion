import { Toast, ToastType } from '../hooks/useToasts';

type ToastStackProps = {
  toasts: Toast[];
};

const colorMap: Record<ToastType, string> = {
  success: 'bg-success text-white',
  error: 'bg-danger text-white',
  info: 'bg-primary text-white',
  warning: 'bg-warning text-white',
};

export default function ToastStack({ toasts }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed right-6 top-6 z-50 space-y-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`max-w-xs rounded-xl px-4 py-3 text-sm shadow-soft ${colorMap[toast.type]}`}
        >
          {toast.message}
        </div>
      ))}
    </div>
  );
}
