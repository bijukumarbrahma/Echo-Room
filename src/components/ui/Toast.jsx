import { Check, X } from 'lucide-react';

export function Toast({ toast, onDismiss }) {
  if (!toast) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 animate-fade-in"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-2.5 rounded-lg border border-[#111111] bg-[#111111] px-3.5 py-2.5 text-xs font-medium text-white shadow-lg">
        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#8B5CF6]">
          <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} />
        </span>
        <span>{toast.message}</span>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="ml-1 rounded p-0.5 text-zinc-400 hover:text-white"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
