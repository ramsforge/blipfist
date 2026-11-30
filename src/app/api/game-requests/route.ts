import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const schema = z.object({
  title: z.string().trim().min(2, "Game title is required").max(120),
  platform: z.string().trim().max(60).optional(),
  notes: z.string().trim().max(600).optional(),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`game-req:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const session = await auth();
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 }
    );
  }

  const created = await prisma.gameRequest.create({
    data: {
      title: parsed.data.title,
      platform: parsed.data.platform || null,
      notes: parsed.data.notes || null,
      userId: session?.user?.id ?? null,
    },
  });

  return NextResponse.json({ request: created }, { status: 201 });
}
