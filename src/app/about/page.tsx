import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About & FAQ",
};

const FAQS = [
  {
    q: "How is a game's community tier worked out?",
    a: "Every S–F tier maps to a point value (S = 5, A = 4, B = 3, C = 2, D = 1, F = 0). A game's community tier is the arithmetic mean across all player ratings rounded to the nearest tier, with .5 ties rounding up. Unrated games display no tier badge.",
  },
  {
    q: "What is the five-point radar on game pages?",
    a: "Each player can optionally rate five aspects on a 0–10 scale: Story, Gameplay, Graphics, Sound, and Performance. The radar shows the community average across all scored ratings. It is informational only and does not alter the S–F tier.",
  },
  {
    q: "What do playing, completed and dropped mean?",
    a: "Library entries support seven statuses: Plan to Play, Backlog, Playing, On Hold, Completed, 100% Completed, and Dropped—alongside the platform you played on and ownership/wishlist notes.",
  },
  {
    q: "Is Blipfist free?",
    a: "Yes. Tracking your game library, writing reviews, ranking series tier boards, creating lists, and participating in daily debates are completely free.",
  },
];

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-10">
      <section className="rounded-md border border-border bg-surface p-6 sm:p-8 space-y-4">
        <span className="font-pixel text-[10px] text-primary">ABOUT THE PROJECT</span>
        <h1 className="font-heading text-2xl sm:text-3xl text-text-primary tracking-wider">
          BLIPFIST
        </h1>
        <p className="text-sm text-text-secondary leading-relaxed">
          Blipfist is a community-driven game tracking journal built around fast S–F tier ranking,
          honest five-pillar breakdowns, curated lists, and spirited daily series debates.
        </p>

        <div className="pt-2 space-y-2">
          <h2 className="font-heading text-sm text-primary tracking-wider">WHAT YOU CAN DO</h2>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-text-secondary">
            <li>Track your entire game backlog across 7 statuses, platforms, and ownership types.</li>
            <li>Rank every game you&apos;ve played on an instant S–F tier scale.</li>
            <li>Write spoiler-protected reviews paired with 0–10 Story, Gameplay, Graphics, Sound, and Performance scores.</li>
            <li>Curate numbered game lists with notes and share them with friends.</li>
            <li>Follow players to shape your For You activity feed.</li>
            <li>Discover trending releases, spin the Insert Coin randomizer, and compare live PC storefront deals.</li>
          </ul>
        </div>
      </section>

      <section id="faq" className="space-y-4">
        <h2 className="font-heading text-xl text-text-primary tracking-wider">FAQ</h2>
        <div className="space-y-3">
          {FAQS.map((item) => (
            <details
              key={item.q}
              open
              className="rounded-md border border-border bg-surface p-5 group"
            >
              <summary className="font-bold text-sm text-text-primary cursor-pointer list-none flex items-center justify-between">
                <span>{item.q}</span>
                <span className="text-primary font-mono text-xs">+</span>
              </summary>
              <p className="text-sm text-text-secondary mt-3 leading-relaxed">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <div className="text-xs text-text-tertiary">
        Ready to start?{" "}
        <Link href="/signup" className="text-primary hover:underline">
          Create your Blipfist account →
        </Link>
      </div>
    </div>
  );
}
