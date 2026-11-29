import { ReactNode, useEffect } from "react";

interface DialogProps {
  open: boolean;
  onClose?: () => void;
  titleId: string;
  children: ReactNode;
  dismissible?: boolean;
}

export const Dialog = ({
  open,
  onClose,
  titleId,
  children,
  dismissible = true,
}: DialogProps) => {
  useEffect(() => {
    if (!open || !dismissible || !onClose) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, dismissible, onClose]);

  if (!open) return null;

  return (
    <div
      className="dialog-backdrop"
      role="presentation"
      onMouseDown={() => {
        if (dismissible && onClose) onClose();
      }}
    >
      <div
        className="dialog-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {dismissible && onClose && (
          <button
            type="button"
            className="dialog-close"
            onClick={onClose}
            aria-label="Close dialog"
          >
            ×
          </button>
        )}
        {children}
      </div>
    </div>
  );
};
