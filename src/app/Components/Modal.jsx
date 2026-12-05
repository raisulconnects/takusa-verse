"use client";

import { useEffect, useRef } from "react";

// A popup built on <dialog>: the browser keeps keyboard focus inside it and
// makes the rest of the page inert. Mount it to open, unmount it to close.
export default function Modal({
  onClose,
  closeOnBackdrop = false,
  className = "",
  children,
  ...props
}) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
      dialog.close();
      previousFocus?.focus?.();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      // Escape: let React unmount the dialog instead of the browser hiding it
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // The browser can still close it by itself (e.g. Escape pressed twice)
      onClose={() => {
        if (!ref.current?.open) onClose();
      }}
      onClick={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) onClose();
      }}
      className={`fixed inset-0 m-0 w-full h-full max-w-none max-h-none border-0 flex items-center justify-center p-4 text-slate-800 dark:text-slate-100 backdrop-blur-sm ${className}`}
      {...props}
    >
      {children}
    </dialog>
  );
}
