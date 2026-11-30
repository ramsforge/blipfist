import type { Metadata } from "next";
import { Suspense } from "react";
import { getConfiguredOAuthProviders } from "@/auth";
import { AuthFormClient } from "@/components/AuthFormClient";

export const metadata: Metadata = {
  title: "Sign Up",
};

export default function SignupPage() {
  const oauth = getConfiguredOAuthProviders();
  return (
    <Suspense>
      <AuthFormClient mode="signup" oauth={oauth} />
    </Suspense>
  );
}
