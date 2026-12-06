import { getServerSession } from "next-auth";
import { authOptions } from "../../lib/authOptions";
import { Hero } from "@/components/landing/hero";
import { ContactSheet } from "@/components/landing/contact-sheet";
import { SeriesFan } from "@/components/landing/series-fan";
import { ClipStrip } from "@/components/landing/clip-strip";
import { Stories, Closing } from "@/components/landing/stories";

export default async function Home() {
  const loggedIn = !!(await getServerSession(authOptions));

  return (
    <main>
      <Hero loggedIn={loggedIn} />
      <ContactSheet />
      <SeriesFan />
      <ClipStrip />
      <Stories />
      <Closing loggedIn={loggedIn} />
    </main>
  );
}
