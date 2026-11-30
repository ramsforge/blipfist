import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface-dark mt-16">
      <div className="max-w-7xl mx-auto px-4 py-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-text-tertiary">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2 font-pixel text-primary text-xs">
            <img
              src="/brand/blipfist-icon.jpg"
              alt=""
              className="w-5 h-5 rounded-xs border border-border object-cover"
            />
            <span>BLIPFIST</span>
          </Link>
          <span className="font-pixel text-[10px] px-1.5 py-0.5 rounded-xs bg-surface border border-border text-text-tertiary">
            v1.0.3
          </span>
          <span>© 2026</span>
        </div>

        <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-text-secondary">
          <Link href="/games" className="hover:text-primary transition-colors">
            Games
          </Link>
          <Link href="/lists" className="hover:text-primary transition-colors">
            Lists
          </Link>
          <Link href="/tier-lists" className="hover:text-primary transition-colors">
            Tier lists
          </Link>
          <Link href="/about" className="hover:text-primary transition-colors">
            About
          </Link>
          <Link href="/about#faq" className="hover:text-primary transition-colors">
            FAQ
          </Link>
          <Link href="/privacy" className="hover:text-primary transition-colors">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-primary transition-colors">
            Terms
          </Link>
        </nav>

        <div className="text-text-tertiary">
          Made with <span className="text-error">♥</span> for gamers
        </div>
      </div>
    </footer>
  );
}
