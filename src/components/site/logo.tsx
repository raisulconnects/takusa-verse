import { cn } from "@/lib/utils";
import { COMPACT, HORIZONTAL, STACKED, SYMBOL, SYMBOL_ON_DARK, SYMBOL_SMALL, WORD_TAKUSA, WORD_VERSE } from "./logo-paths";

// The Takusa Verse logo, drawn from the kit's masters
// (logo-concepts/kit/GUIDELINES.md). It follows the theme by class, so it
// never flashes: on light, Safelight red and Umber; on dark, the on-dark
// version, a lighter red with a thinner frame, and Silver.
// Never recolour, stretch or add effects to it (guidelines §6).

type Layout = typeof HORIZONTAL | typeof STACKED;

type LogoProps = {
  className?: string;
  /** Read out by screen readers; leave out when a link around it says the name */
  label?: string;
};

function Mark({ layout, className, label }: LogoProps & { layout: Layout }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={layout.viewBox}
      className={cn("block h-auto", className)}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      <path className="fill-safelight dark:hidden" fillRule="evenodd" transform={layout.symbol} d={SYMBOL} />
      <path className="hidden fill-[#d05e50] dark:inline" fillRule="evenodd" transform={layout.symbol} d={SYMBOL_ON_DARK} />
      <path className="fill-umber dark:fill-silver" transform={layout.takusa} d={WORD_TAKUSA} />
      <path className="fill-umber dark:fill-silver" transform={layout.verse} d={WORD_VERSE} />
    </svg>
  );
}

/** The primary logo: symbol beside the words. At least 120 px wide (§3). */
export function LogoHorizontal(props: LogoProps) {
  return <Mark layout={HORIZONTAL} {...props} />;
}

/**
 * The symbol and "takusa", for tight spaces like the navbar. Not a kit
 * lockup: drawn from the same outlines, with the small-size symbol (§3)
 * because it's shown under 40 px.
 */
export function LogoCompact({ className, label }: LogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={COMPACT.viewBox}
      className={cn("block h-auto", className)}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      <path className="fill-safelight dark:fill-[#d05e50]" fillRule="evenodd" transform={COMPACT.symbol} d={SYMBOL_SMALL} />
      <path className="fill-umber dark:fill-silver" transform={COMPACT.takusa} d={WORD_TAKUSA} />
    </svg>
  );
}

/** The symbol alone, where the name is already shown. At least 40 px (§3). */
export function LogoSymbol({ className, label }: LogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      className={cn("block", className)}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      <path className="fill-safelight dark:hidden" fillRule="evenodd" d={SYMBOL} />
      <path className="hidden fill-[#d05e50] dark:inline" fillRule="evenodd" d={SYMBOL_ON_DARK} />
    </svg>
  );
}

/** Symbol above the words, for square spaces. At least 72 px wide (§3). */
export function LogoStacked(props: LogoProps) {
  return <Mark layout={STACKED} {...props} />;
}
