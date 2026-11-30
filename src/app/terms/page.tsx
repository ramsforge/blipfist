import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
};

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <h1 className="font-heading text-2xl sm:text-3xl text-text-primary tracking-wider">
        TERMS OF SERVICE
      </h1>
      <div className="rounded-md border border-border bg-surface p-6 space-y-5 text-sm text-text-secondary leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-heading text-xs text-primary tracking-wider">1. ACCOUNTS & CONTENT</h2>
          <p>
            You retain ownership of reviews, lists, and comments you publish on Blipfist. Please
            mark major plot reveals with the spoiler toggle and keep community discussions
            constructive.
          </p>
        </section>

        <section id="affiliate-disclosure" className="space-y-2 pt-2 border-t border-divider">
          <h2 className="font-heading text-xs text-primary tracking-wider">
            2. PRICING & STORE LISTINGS DISCLOSURE
          </h2>
          <p>
            Store prices shown in the Where to Buy panel are captured periodically from authorized
            digital storefronts (such as Steam, GOG, Epic Games Store, GameBillet, and Green Man
            Gaming via CheapShark) and may lag behind live storefront promotions. Outbound links may
            include affiliate tracking parameters that help keep Blipfist free to use.
          </p>
        </section>
      </div>
    </div>
  );
}
