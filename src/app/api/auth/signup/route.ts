import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const signupSchema = z.object({
  handle: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(24, "Username must be at most 24 characters")
    .regex(/^[a-zA-Z0-9_]+$/, "Username may only contain letters, numbers, and underscores"),
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  displayName: z.string().trim().min(1).max(40).optional(),
  turnstileToken: z.string().optional(),
});

const AVATAR_POOL = [
  "/avatars/cat-violet.svg",
  "/avatars/cat-teal.svg",
  "/avatars/bot-amber.svg",
  "/avatars/ghost-cyan.svg",
  "/avatars/knight-gold.svg",
  "/avatars/slime-green.svg",
  "/avatars/fox-coral.svg",
  "/avatars/wizard-indigo.svg",
];

async function verifyTurnstileIfConfigured(token?: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;

  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token }),
    });
    const data = (await res.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`signup:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many signup attempts. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Invalid signup fields.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const turnstileOk = await verifyTurnstileIfConfigured(parsed.data.turnstileToken);
  if (!turnstileOk) {
    return NextResponse.json(
      { error: "Security verification failed. Please try again." },
      { status: 400 }
    );
  }

  const normalizedHandle = parsed.data.handle.toLowerCase();
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email: parsed.data.email }, { handle: normalizedHandle }],
    },
    select: { email: true, handle: true },
  });

  if (existing) {
    return NextResponse.json(
      {
        error:
          existing.email === parsed.data.email
            ? "An account with this email already exists."
            : "This username is already taken.",
      },
      { status: 409 }
    );
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const avatar = AVATAR_POOL[Math.floor(Math.random() * AVATAR_POOL.length)];

  const user = await prisma.user.create({
    data: {
      handle: normalizedHandle,
      name: parsed.data.displayName || parsed.data.handle,
      email: parsed.data.email,
      passwordHash,
      image: avatar,
    },
    select: {
      id: true,
      handle: true,
      name: true,
      email: true,
      image: true,
    },
  });

  if (process.env.RESEND_API_KEY) {
    const token = crypto.randomBytes(24).toString("hex");
    await prisma.verificationToken.create({
      data: {
        identifier: user.email,
        token,
        expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });
  }

  return NextResponse.json({ user }, { status: 201 });
}
