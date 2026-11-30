"use client";

import Link from "next/link";
import { X } from "lucide-react";

interface AuthGateModalProps {
  open: boolean;
  onClose: () => void;
  actionText?: string;
}

export function AuthGateModal({
  open,
  onClose,
  actionText = "write reviews and share your take on this game!",
}: AuthGateModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Join Blipfist"
        className="w-full max-w-md rounded-md border border-border-light bg-surface p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg text-primary tracking-wider">JOIN BLIPFIST</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-text-tertiary hover:text-text-primary"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-text-secondary">
          Join Blipfist to {actionText}
        </p>

        <div className="flex flex-col sm:flex-row gap-2 pt-2">
          <Link
            href="/login"
            className="flex-1 text-center py-2.5 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold hover:bg-primary-light transition-colors"
          >
            LOG IN
          </Link>
          <Link
            href="/signup"
            className="flex-1 text-center py-2.5 rounded-sm border border-primary/50 text-primary font-heading text-xs hover:bg-primary/10 transition-colors"
          >
            SIGN UP
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-sm border border-border text-text-secondary font-heading text-xs hover:text-text-primary"
          >
            CANCEL
          </button>
        </div>
      </div>
    </div>
  );
}
