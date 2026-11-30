"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";

function ResetPasswordInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid token.");
      } else {
        setDone(true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-md border border-border bg-surface p-6 space-y-5">
        <h1 className="font-heading text-xl text-text-primary tracking-wider">
          RESET PASSWORD
        </h1>

        {done ? (
          <div className="space-y-4">
            <p className="text-xs text-success">Password updated successfully.</p>
            <Link
              href="/login"
              className="block text-center py-2.5 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold"
            >
              LOGIN NOW
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-1 text-xs">
              <span className="text-text-secondary">New password (min 8 chars)</span>
              <input
                required
                minLength={8}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-sm border border-border bg-surface-dark px-3 py-2.5 text-sm text-text-primary focus:border-primary focus:outline-none"
              />
            </label>
            {error && <p className="text-xs text-error">{error}</p>}
            <button
              type="submit"
              disabled={loading || !token}
              className="w-full py-2.5 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold disabled:opacity-50"
            >
              {loading ? "SAVING..." : "UPDATE PASSWORD"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordInner />
    </Suspense>
  );
}
