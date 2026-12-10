// Where the site lives, and how it describes itself to search engines and
// link previews. Set NEXT_PUBLIC_SITE_URL when a custom domain arrives.
const DEFAULT_URL = "https://takusa-verse.vercel.app";

// "takusa.com" becomes "https://takusa.com"; anything that still isn't a
// valid address falls back to the default, since every page needs one
function siteUrl(value) {
  const raw = (value || "").trim();
  if (!raw) return DEFAULT_URL;
  const withScheme = raw.toLowerCase().startsWith("http://") || raw.toLowerCase().startsWith("https://") ? raw : `https://${raw}`;
  try {
    return new URL(withScheme).origin;
  } catch {
    return DEFAULT_URL;
  }
}

export const SITE_URL = siteUrl(process.env.NEXT_PUBLIC_SITE_URL);

export const SITE_NAME = "Takusa Verse";

export const SITE_TAGLINE = "The photos, and the story behind them.";

export const SITE_DESCRIPTION =
  "A place to share a moment the way you remember it: the photos, a clip, and the story behind it.";
