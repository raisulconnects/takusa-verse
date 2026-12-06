import { getServerSession } from "next-auth";
import { authOptions } from "../../lib/authOptions";
import { Hero } from "@/components/landing/hero";
import { ContactSheet } from "@/components/landing/contact-sheet";
import { SeriesFan } from "@/components/landing/series-fan";
import { Stories, Closing } from "@/components/landing/stories";

export default async function Home() {
  const loggedIn = !!(await getServerSession(authOptions));

  return (
    <main>
      <Hero loggedIn={loggedIn} />
      <ContactSheet />
      <SeriesFan />
      <Stories />
      <Closing loggedIn={loggedIn} />
    </main>
  );
}
