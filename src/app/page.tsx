import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../../lib/authOptions";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "../../lib/site";
import { Hero } from "@/components/landing/hero";
import { ContactSheet } from "@/components/landing/contact-sheet";
import { SeriesFan } from "@/components/landing/series-fan";
import { ClipStrip } from "@/components/landing/clip-strip";
import { Stories, Closing } from "@/components/landing/stories";

// The title and description are the site's own, from the root layout
export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

// Tells search engines what the site is and which logo is its own
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      description: SITE_DESCRIPTION,
      inLanguage: "en",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/icon-512.png`,
      sameAs: ["https://github.com/raisulconnects", "https://linkedin.com/in/raisul-tanna"],
    },
  ],
};

export default async function Home() {
  const loggedIn = !!(await getServerSession(authOptions));

  return (
    <main>
      <script
        type="application/ld+json"
        // Our own constant, with "<" escaped so it can't close the tag
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      <Hero loggedIn={loggedIn} />
      <ContactSheet />
      <SeriesFan />
      <ClipStrip />
      <Stories />
      <Closing loggedIn={loggedIn} />
    </main>
  );
}
