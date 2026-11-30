"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { Eye, EyeOff } from "lucide-react";

interface AuthFormClientProps {
  mode: "login" | "signup";
  oauth: { google: boolean; discord: boolean };
}

export function AuthFormClient({ mode, oauth }: AuthFormClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/";

  const [handle, setHandle] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [oauthInfo, setOauthInfo] = useState<string | null>(null);

  const handleOAuth = async (provider: "google" | "discord") => {
    const enabled = provider === "google" ? oauth.google : oauth.discord;
    if (!enabled) {
      setOauthInfo(
        `${provider === "google" ? "Google" : "Discord"} OAuth requires AUTH_${provider.toUpperCase()}_ID and AUTH_${provider.toUpperCase()}_SECRET in .env.`
      );
      return;
    }
    await signIn(provider, { callbackUrl: nextUrl });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOauthInfo(null);

    if (mode === "signup" && !agreed) {
      setError("Please agree to the Terms of Service and Privacy Policy.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "signup") {
        const res = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ handle, email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Could not create account.");
          return;
        }
      }

      const signInRes = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (signInRes?.error) {
        setError("Invalid email/username or password.");
        return;
      }

      router.push(nextUrl);
      router.refresh();
    } catch {
      setError("Unexpected network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="rounded-md border border-border bg-surface p-6 sm:p-8 space-y-6">
        <div className="space-y-1 text-center">
          <h1 className="font-heading text-2xl text-text-primary tracking-wider">
            {mode === "login" ? "LOGIN" : "SIGN UP"}
          </h1>
          <p className="text-xs text-text-secondary">
            {mode === "login" ? "Welcome back, gamer" : "Create your gamer profile"}
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => handleOAuth("google")}
            className="w-full py-2.5 px-4 rounded-sm border border-border-light bg-surface-dark hover:border-primary/60 text-xs font-heading text-text-primary transition-colors cursor-pointer"
          >
            {mode === "login" ? "CONTINUE WITH GOOGLE" : "SIGN UP WITH GOOGLE"}
          </button>
          <button
            type="button"
            onClick={() => handleOAuth("discord")}
            className="w-full py-2.5 px-4 rounded-sm border border-border-light bg-surface-dark hover:border-primary/60 text-xs font-heading text-text-primary transition-colors cursor-pointer"
          >
            {mode === "login" ? "CONTINUE WITH DISCORD" : "SIGN UP WITH DISCORD"}
          </button>
        </div>

        {oauthInfo && (
          <p className="text-xs text-info bg-info/10 border border-info/30 rounded-sm px-3 py-2">
            {oauthInfo}
          </p>
        )}

        <div className="relative flex items-center justify-center">
          <span className="h-px w-full bg-divider" />
          <span className="px-3 bg-surface text-[11px] text-text-tertiary shrink-0">
            or use email
          </span>
          <span className="h-px w-full bg-divider" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <label className="block space-y-1 text-xs">
              <span className="text-text-secondary">Username</span>
              <input
                required
                minLength={3}
                maxLength={24}
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="gamer123"
                className="w-full rounded-sm border border-border bg-surface-dark px-3 py-2.5 text-sm text-text-primary placeholder:text-text-disabled focus:border-primary focus:outline-none"
              />
            </label>
          )}

          <label className="block space-y-1 text-xs">
            <span className="text-text-secondary">
              {mode === "login" ? "Email or username" : "Email"}
            </span>
            <input
              required
              type={mode === "signup" ? "email" : "text"}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-sm border border-border bg-surface-dark px-3 py-2.5 text-sm text-text-primary placeholder:text-text-disabled focus:border-primary focus:outline-none"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-text-secondary">Password</span>
              {mode === "login" && (
                <Link
                  href="/forgot-password"
                  className="text-primary hover:text-primary-light"
                >
                  Forgot password?
                </Link>
              )}
            </div>
            <div className="relative">
              <input
                required
                minLength={8}
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-sm border border-border bg-surface-dark px-3 pr-10 py-2.5 text-sm text-text-primary placeholder:text-text-disabled focus:border-primary focus:outline-none"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-tertiary hover:text-text-primary"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </label>

          {mode === "signup" && (
            <label className="flex items-start gap-2 text-xs text-text-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 accent-primary"
              />
              <span>
                I agree to the{" "}
                <Link href="/terms" className="text-primary hover:underline">
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link href="/privacy" className="text-primary hover:underline">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
          )}

          {error && (
            <p className="text-xs text-error bg-error/10 border border-error/30 rounded-sm px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold hover:bg-primary-light disabled:opacity-60 transition-colors cursor-pointer"
          >
            {loading
              ? "PLEASE WAIT..."
              : mode === "login"
              ? "LOGIN"
              : "CREATE ACCOUNT"}
          </button>
        </form>

        <div className="pt-2 border-t border-divider text-center space-y-2 text-xs text-text-secondary">
          {mode === "login" ? (
            <p>
              Don&apos;t have an account?{" "}
              <Link href="/signup" className="text-primary hover:underline font-medium">
                Sign up
              </Link>
            </p>
          ) : (
            <p>
              Already have an account?{" "}
              <Link href="/login" className="text-primary hover:underline font-medium">
                Log in
              </Link>
            </p>
          )}
          <p>
            <Link href="/" className="text-text-tertiary hover:text-text-primary">
              Continue as Guest
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
