import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// Joins class names and lets later Tailwind classes win over earlier ones,
// so `cn("relative", "absolute")` gives "absolute" instead of both.
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
