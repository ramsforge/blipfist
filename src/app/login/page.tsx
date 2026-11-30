import type { Metadata } from "next";
import { Suspense } from "react";
import { getConfiguredOAuthProviders } from "@/auth";
import { AuthFormClient } from "@/components/AuthFormClient";

export const metadata: Metadata = {
  title: "Login",
};

export default function LoginPage() {
  const oauth = getConfiguredOAuthProviders();
  return (
    <Suspense>
      <AuthFormClient mode="login" oauth={oauth} />
    </Suspense>
  );
}
