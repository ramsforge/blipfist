"use client";

import Link from "next/link";
import { useState } from "react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to process request.");
      } else {
        setMessage(data.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-md border border-border bg-surface p-6 space-y-5">
        <div>
          <h1 className="font-heading text-xl text-text-primary tracking-wider">
            FORGOT PASSWORD
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            Enter your account email and we&apos;ll send a reset link if an account exists.
          </p>
        </div>

        {message ? (
          <div className="space-y-4">
            <p className="text-xs text-success bg-success/10 border border-success/30 p-3 rounded-sm">
              {message}
            </p>
            <Link
              href="/login"
              className="block text-center py-2.5 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold"
            >
              BACK TO LOGIN
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-1 text-xs">
              <span className="text-text-secondary">Email</span>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-sm border border-border bg-surface-dark px-3 py-2.5 text-sm text-text-primary focus:border-primary focus:outline-none"
              />
            </label>
            {error && <p className="text-xs text-error">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold cursor-pointer"
            >
              {loading ? "SENDING..." : "SEND RESET LINK"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
