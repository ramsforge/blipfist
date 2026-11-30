import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <h1 className="font-heading text-2xl sm:text-3xl text-text-primary tracking-wider">
        PRIVACY POLICY
      </h1>
      <div className="rounded-md border border-border bg-surface p-6 space-y-4 text-sm text-text-secondary leading-relaxed">
        <p>
          Blipfist stores only the information required to operate your account and public gaming
          profile: your username, email address, hashed password (or linked OAuth provider ID), and
          the library entries, reviews, lists, and debate votes you choose to publish.
        </p>
        <p>
          Audio mute preferences (`blipfist_muted`) are stored locally in your browser.
          Authentication sessions use secure HTTP-only cookies managed by Auth.js.
        </p>
        <p>
          We never sell personal data to third parties or share private credentials.
        </p>
      </div>
    </div>
  );
}
