import { ImageResponse } from "next/og";
import { STACKED, SYMBOL_ON_DARK, WORD_TAKUSA, WORD_VERSE } from "@/components/site/logo-paths";
import { SITE_NAME, SITE_TAGLINE } from "../../lib/site";

// The card shown when a link to the site is shared: the stacked logo, in its
// on-dark version, on Umber (logo guidelines: approved pair)

export const alt = `${SITE_NAME}: ${SITE_TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const stackedOnDark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${STACKED.viewBox}">
<path fill="#d05e50" fill-rule="evenodd" transform="${STACKED.symbol}" d="${SYMBOL_ON_DARK}"/>
<path fill="#e6dfd4" transform="${STACKED.takusa}" d="${WORD_TAKUSA}"/>
<path fill="#e6dfd4" transform="${STACKED.verse}" d="${WORD_VERSE}"/>
</svg>`;

const logoSrc = `data:image/svg+xml;base64,${Buffer.from(stackedOnDark).toString("base64")}`;

export default function OpengraphImage() {
  // 386.79 × 377.555, the stacked master's shape
  const logoWidth = 300;
  const logoHeight = Math.round((logoWidth * 377.555) / 386.79);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 44,
          backgroundColor: "#1b1512",
          // The safelight glow the site's hero uses
          backgroundImage: "radial-gradient(ellipse 70% 55% at 50% 0%, rgba(192,57,43,0.28), rgba(27,21,18,0))",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- rendered to a PNG, not a page */}
        <img src={logoSrc} width={logoWidth} height={logoHeight} alt="" />
        <div style={{ display: "flex", fontSize: 38, color: "#e6dfd4", opacity: 0.85 }}>{SITE_TAGLINE}</div>
      </div>
    ),
    size,
  );
}
