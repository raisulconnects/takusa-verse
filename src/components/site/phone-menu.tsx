"use client";

// The main navigation on phones: a "Menu" button that opens a panel under
// the header. Two red layers sweep in from the side, then the panel, then
// the links rise into place one after another in the big display type.
//
// Adapted from Staggered Menu by David Haz, React Bits
// (https://reactbits.dev/components/staggered-menu, MIT + Commons Clause).
// Rewritten with CSS transitions in place of GSAP, keeping its timing and
// easing; it opens under the site's own header (rather than over the whole
// page with a header of its own), uses Next.js links, and closes on Escape,
// on a link, or when the page changes.

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export interface PhoneMenuItem {
  label: string;
  href: string;
}

// GSAP's power4.out and power3.in, as CSS curves
const OUT = "cubic-bezier(0.165, 0.84, 0.44, 1)";
const IN = "cubic-bezier(0.55, 0.055, 0.675, 0.19)";

const LAYERS = ["#c0392b", "#7d2419"]; // safelight, then a darker red
const LAYER_STEP = 70; // ms between the layers
const PANEL_AT = (LAYERS.length - 1) * LAYER_STEP + 80;
const ITEMS_AT = PANEL_AT + 100; // ms
const ITEM_STEP = 100;
const CLOSE_MS = 320;

export function PhoneMenu({
  items,
  activeHref,
  footer,
  className,
}: {
  items: PhoneMenuItem[];
  activeHref?: string;
  // Under the links, e.g. a log-out button
  footer?: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => setMounted(true), []);

  // A new page closes the menu
  useEffect(() => setOpen(false), [pathname]);

  // Wider than a phone, the menu and its button are hidden: close it, or
  // the page would stay unable to scroll
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 640px)");
    const onChange = () => wide.matches && setOpen(false);
    wide.addEventListener("change", onChange);
    return () => wide.removeEventListener("change", onChange);
  }, []);

  // While open: the first link takes the focus, Tab stays between the
  // button and the menu, Escape closes it, and the page behind doesn't scroll
  useEffect(() => {
    if (!open) return;
    const focusables = () => [
      buttonRef.current,
      ...(panelRef.current?.querySelectorAll<HTMLElement>("a[href], button") ?? []),
    ].filter((el): el is HTMLElement => !!el);
    focusables()[1]?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
        return;
      }
      if (e.key !== "Tab") return;
      const list = focusables();
      const at = list.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey
        ? at <= 0 ? list.length - 1 : at - 1
        : at === -1 || at === list.length - 1 ? 0 : at + 1;
      e.preventDefault();
      list[next]?.focus();
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Sliding in: staggered and eased out. Sliding out: all at once, eased in.
  const slide = (delay: number) => ({
    transform: open ? "translateX(0)" : "translateX(100%)",
    transition: open
      ? `transform 500ms ${OUT} ${delay}ms`
      : `transform ${CLOSE_MS}ms ${IN}`,
  });

  const panel = (
    <div
      ref={panelRef}
      id={panelId}
      // Under the header, which keeps the Close button
      className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-hidden sm:hidden"
      style={{
        visibility: open ? "visible" : "hidden",
        transition: open ? "none" : `visibility 0s ${CLOSE_MS}ms`,
      }}
      inert={!open}
      aria-hidden={!open}
    >
      {LAYERS.map((color, i) => (
        <div
          key={color}
          aria-hidden
          className="absolute inset-0"
          style={{ background: color, ...slide(i * LAYER_STEP) }}
        />
      ))}
      <nav
        aria-label="Main"
        className="absolute inset-0 flex flex-col overflow-y-auto bg-baryta px-6 pt-10 pb-8 dark:bg-umber"
        style={{
          ...slide(PANEL_AT),
          ...(open && { transition: `transform 650ms ${OUT} ${PANEL_AT}ms` }),
        }}
      >
        <ul className="flex flex-col gap-1">
          {items.map((item, i) => {
            const current = item.href === activeHref;
            return (
              <li key={item.href} className="overflow-hidden">
                <Link
                  href={item.href}
                  aria-current={current ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "display inline-block py-1 text-[3.5rem] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight",
                    current
                      ? "text-safelight"
                      : "text-slate-900 hover:text-safelight dark:text-silver dark:hover:text-safelight",
                  )}
                >
                  <span
                    className="inline-block origin-bottom"
                    style={{
                      transform: open ? "none" : "translateY(140%) rotate(10deg)",
                      // Back down only once the panel has gone
                      transition: open
                        ? `transform 1000ms ${OUT} ${ITEMS_AT + i * ITEM_STEP}ms`
                        : `transform 0s ${CLOSE_MS}ms`,
                    }}
                  >
                    {item.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        {footer && (
          <div
            className="mt-auto border-t border-slate-200 pt-5 dark:border-white/10"
            style={{
              opacity: open ? 1 : 0,
              transition: open ? `opacity 500ms ease ${ITEMS_AT + 200}ms` : "opacity 150ms",
            }}
          >
            {footer}
          </div>
        )}
      </nav>
    </div>
  );

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Close menu" : "Open menu"}
        className={cn(
          "flex items-center gap-2 rounded-md px-2 py-2 text-sm font-medium text-slate-700 focus-visible:outline-2 focus-visible:outline-safelight dark:text-silver",
          className,
        )}
      >
        {/* The label rolls from Menu to Close */}
        {/* On small phones only the icon shows; the button keeps its label */}
        <span aria-hidden className="relative hidden h-[1em] overflow-hidden leading-none min-[380px]:block">
          <span
            className="flex flex-col leading-none"
            style={{
              transform: open ? "translateY(-50%)" : "none",
              transition: `transform 550ms ${OUT}`,
            }}
          >
            <span className="block h-[1em]">Menu</span>
            <span className="block h-[1em]">Close</span>
          </span>
        </span>
        {/* A plus that turns into a cross */}
        <span aria-hidden className="relative size-3.5">
          {[0, 90].map((rest, i) => (
            <span
              key={rest}
              className="absolute top-1/2 left-0 h-[2px] w-full -translate-y-1/2 rounded-[2px] bg-current"
              style={{
                rotate: `${open ? (i ? -45 : 45) : rest}deg`,
                transition: open ? `rotate 500ms ${OUT}` : "rotate 350ms ease-in-out",
              }}
            />
          ))}
        </span>
      </button>
      {mounted && createPortal(panel, document.body)}
    </>
  );
}
