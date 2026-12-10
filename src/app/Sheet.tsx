import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./icons";

export type SheetName = "progress" | "settings" | "rules";

/**
 * A panel that slides in from the right over the page (Progress, Settings): a modal dialog, so
 * focus stays inside it, Esc closes it and focus goes back to the button that opened it.
 */
export function Sheet({
  label,
  onClose,
  children,
}: {
  label: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return createPortal(
    <dialog
      ref={ref}
      className="sheet"
      aria-label={label}
      onClose={onClose}
      onClick={(e) => {
        // a click on the backdrop (the dialog itself, outside its content) closes it
        if (e.target === ref.current) ref.current.close();
      }}
    >
      <div className="sheet-inner">
        <button
          type="button"
          className="icon sheet-close"
          aria-label="Close"
          title="Close (Esc)"
          onClick={() => ref.current?.close()}
        >
          <Icon name="close" />
        </button>
        {children}
      </div>
    </dialog>,
    document.body,
  );
}
