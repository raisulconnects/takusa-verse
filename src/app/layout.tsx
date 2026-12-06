import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Archivo, Geist_Mono } from "next/font/google";
import "./globals.css";
import SessionContextProvider from "./Providers/SessionProvider";
import { ThemeProvider } from "./Providers/ThemeProvider";
import Navbar from "@/components/site/navbar";
import Footer from "@/components/site/footer";
import OnboardingTour from "./Components/OnboardingTour";
import { Analytics } from "@vercel/analytics/next";

// One family in several widths: condensed for headlines and film-edge data,
// normal width for reading. See docs/redesign-plan.md.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Takusa Verse: share your photos",
  description:
    "A community for photographers. Post a series of up to ten photos, tag them, and write about the story behind them.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The font variables go on <html>: the theme reads them there, so on <body>
    // they would be out of reach and the page would fall back to system fonts
    <html
      lang="en"
      className={`${archivo.variable} ${geistMono.variable} scroll-smooth`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                try {
                  var stored = localStorage.getItem("takusa_theme");
                  var dark = stored ? stored === "dark" : true;
                  if (dark) document.documentElement.classList.add("dark");
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body
        className={`font-sans antialiased min-h-screen flex flex-col selection:bg-safelight selection:text-white`}
      >
        <ThemeProvider>
          <SessionContextProvider>
            <Navbar />
            <div className="flex-1">{children}</div>
            <Footer />
            <OnboardingTour />
          </SessionContextProvider>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
