import { AlertCircle } from "lucide-react";

/**
 * @param {{ message?: string; className?: string; children?: import("react").ReactNode }} props
 */
export default function ErrorNotice({ message, className = "", children }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className={`flex items-center gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-semibold ${className}`}
    >
      <AlertCircle className="w-4 h-4 shrink-0" />
      <span className="flex-1 break-words">{message}</span>
      {children}
    </div>
  );
}
