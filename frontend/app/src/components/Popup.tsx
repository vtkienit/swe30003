import { useEffect, type ReactNode } from "react";
import {
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Info,
  LoaderCircle,
  X,
} from "lucide-react";

type PopupType = "info" | "success" | "error" | "confirm";

type PopupProps = {
  open: boolean;
  title: string;
  message?: string;
  type?: PopupType;
  confirmText?: string;
  cancelText?: string;
  loading?: boolean;
  confirmDisabled?: boolean;
  children?: ReactNode;
  onConfirm?: () => void;
  onClose: () => void;
};

const styles: Record<PopupType, string> = {
  info: "bg-blue-50 text-primary",
  success: "bg-green-50 text-green-600",
  error: "bg-red-50 text-red-600",
  confirm: "bg-amber-50 text-amber-600",
};

const icons: Record<PopupType, typeof Info> = {
  info: Info,
  success: CheckCircle2,
  error: AlertCircle,
  confirm: HelpCircle,
};

// Display information, confirmation or error messages
export default function Popup({
  open,
  title,
  message,
  type = "info",
  confirmText,
  cancelText,
  loading = false,
  confirmDisabled = false,
  children,
  onConfirm,
  onClose,
}: PopupProps) {
  // Close the popup when Escape is pressed
  useEffect(() => {
    if (!open) return;

    // Handle the Escape keyboard shortcut
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) onClose();
    };
    document.addEventListener("keydown", closeOnEscape);

    // Remove the keyboard listener when the popup closes
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [loading, onClose, open]);

  if (!open) return null;

  const Icon = icons[type];

  // Render the selected icon, message and optional confirmation action
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="popup-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-3xl border border-border bg-bg p-6 shadow-2xl">
        <div className="flex items-start gap-4">
          <span
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${styles[type]}`}
          >
            <Icon size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="popup-title" className="text-xl font-semibold text-text">
              {title}
            </h2>
            {message && (
              <p className="mt-2 text-sm leading-6 text-text-secondary">
                {message}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="text-text-tertiary hover:text-text disabled:opacity-50"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {children && <div className="mt-5">{children}</div>}

        <div className="mt-6 flex justify-end gap-3">
          {onConfirm && (
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-text disabled:opacity-50"
            >
              {cancelText}
            </button>
          )}
          <button
            type="button"
            onClick={onConfirm || onClose}
            disabled={loading || confirmDisabled}
            className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60 ${
              type === "error" ? "bg-red-600" : "bg-primary"
            }`}
          >
            {loading && <LoaderCircle size={16} className="animate-spin" />}
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
