import { FeedContextProvider } from "@/app/Providers/FeedProvider";

// Posts are behind a login, so not for search results
/** @type {import("next").Metadata} */
export const metadata = { title: "Post", robots: { index: false, follow: false } };

export default function RootLayout({ children }) {
  return <FeedContextProvider>{children}</FeedContextProvider>;
}
