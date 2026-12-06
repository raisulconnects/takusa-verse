// Where the site lives, and how it describes itself to search engines and
// link previews. Set NEXT_PUBLIC_SITE_URL when a custom domain arrives.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://takusa-verse.vercel.app").replace(/\/+$/, "");

export const SITE_NAME = "Takusa Verse";

export const SITE_TAGLINE = "The photos, and the story behind them.";

export const SITE_DESCRIPTION =
  "A place to share a moment the way you remember it: the photos, a clip, and the story behind it.";
