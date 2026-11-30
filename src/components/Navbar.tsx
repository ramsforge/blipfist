"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { signOut, useSession } from "next-auth/react";
import {
  Gamepad2,
  Home,
  Layers,
  List,
  LogOut,
  Menu,
  Search,
  Sparkles,
  User,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { isSoundMuted, playClick, setSoundMuted } from "@/lib/sound";

const NAV_ITEMS = [
  { href: "/", label: "HOME", icon: Home },
  { href: "/games", label: "GAMES", icon: Gamepad2 },
  { href: "/feed", label: "FOR YOU", icon: Sparkles },
  { href: "/lists", label: "LISTS", icon: List },
  { href: "/tier-lists", label: "TIER LISTS", icon: Layers },
  { href: "/search", label: "SEARCH", icon: Search },
];

function subscribeMute(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("blipfist-mute-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("blipfist-mute-change", callback);
  };
}

export function Navbar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const muted = useSyncExternalStore(subscribeMute, isSoundMuted, () => false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleMute = () => {
    const next = !muted;
    setSoundMuted(next);
    window.dispatchEvent(new Event("blipfist-mute-change"));
    if (!next) {
      playClick();
    }
  };

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg-dark/95 backdrop-blur">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-1.5 rounded-sm border border-border bg-surface text-text-secondary hover:text-text-primary hover:border-border-light"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          <Link
            href="/"
            onClick={() => playClick()}
            className="flex items-center gap-2 font-pixel text-primary hover:text-primary-light transition-colors text-sm tracking-wider"
          >
            <img
              src="/brand/blipfist-icon.jpg"
              alt=""
              className="w-7 h-7 rounded-xs border border-border object-cover"
            />
            <span>BLIPFIST</span>
          </Link>
        </div>

        <nav className="hidden lg:flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => playClick()}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-sm font-heading text-xs tracking-wider transition-colors",
                  active
                    ? "bg-surface-light text-primary border border-border-light"
                    : "text-text-secondary hover:text-text-primary hover:bg-surface"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Unmute sounds" : "Mute sounds"}
            title={muted ? "Unmute sounds" : "Mute sounds"}
            className="p-2 rounded-sm border border-border bg-surface text-text-secondary hover:text-primary hover:border-border-light transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {status === "authenticated" && session?.user ? (
            <div className="flex items-center gap-2">
              <Link
                href={`/profile/${session.user.handle}`}
                className="flex items-center gap-2 px-2.5 py-1 rounded-sm border border-border bg-surface hover:border-primary/60 transition-colors"
              >
                <img
                  src={session.user.image || "/avatars/cat-teal.svg"}
                  alt={session.user.name || session.user.handle}
                  className="w-5 h-5 rounded-xs"
                />
                <span className="hidden sm:inline font-heading text-xs text-text-primary">
                  @{session.user.handle}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/" })}
                title="Log out"
                className="p-2 rounded-sm border border-border bg-surface text-text-secondary hover:text-error hover:border-error/40 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/signup"
                onClick={() => playClick()}
                className="hidden sm:inline-flex px-3 py-1.5 rounded-sm font-heading text-xs text-text-secondary hover:text-text-primary border border-border hover:border-border-light transition-colors"
              >
                SIGN UP
              </Link>
              <Link
                href="/login"
                onClick={() => playClick()}
                className="inline-flex px-3.5 py-1.5 rounded-sm font-heading text-xs bg-primary text-bg-dark font-bold hover:bg-primary-light transition-colors"
              >
                LOGIN
              </Link>
            </div>
          )}
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-border bg-surface-dark px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  setMobileOpen(false);
                  playClick();
                }}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2 rounded-sm font-heading text-xs tracking-wider",
                  active
                    ? "bg-surface-light text-primary border border-border-light"
                    : "text-text-secondary hover:bg-surface hover:text-text-primary"
                )}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          {status !== "authenticated" && (
            <div className="pt-2 border-t border-divider flex gap-2">
              <Link
                href="/signup"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center py-2 rounded-sm border border-border font-heading text-xs text-text-secondary"
              >
                SIGN UP
              </Link>
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center py-2 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold"
              >
                LOGIN
              </Link>
            </div>
          )}
          {status === "authenticated" && session?.user && (
            <div className="pt-2 border-t border-divider flex items-center justify-between">
              <Link
                href={`/profile/${session.user.handle}`}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 font-heading text-xs text-primary"
              >
                <User className="w-4 h-4" />
                <span>@{session.user.handle}</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  void signOut({ callbackUrl: "/" });
                }}
                className="font-heading text-xs text-error"
              >
                LOG OUT
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
