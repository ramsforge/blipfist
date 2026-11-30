import type { Metadata } from "next";
import { Press_Start_2P, Space_Grotesk } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const pressStart = Press_Start_2P({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-press-start",
});

const spaceGrotesk = Space_Grotesk({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  variable: "--font-space-grotesk",
});

const kenneyFuture = localFont({
  src: "../../public/fonts/KenneyFuture.ttf",
  variable: "--font-kenney-future",
});

const kenneyNarrow = localFont({
  src: "../../public/fonts/KenneyFutureNarrow.ttf",
  variable: "--font-kenney-narrow",
});

export const metadata: Metadata = {
  title: {
    default: "Blipfist — Track, Rate & Review Games",
    template: "%s — Blipfist",
  },
  description:
    "Rank every game you've played from S to F. Track your library, score story, gameplay, graphics, sound, and performance, curate lists, and debate with players.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${pressStart.variable} ${spaceGrotesk.variable} ${kenneyFuture.variable} ${kenneyNarrow.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-bg-dark text-text-primary antialiased">
        <Providers>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
