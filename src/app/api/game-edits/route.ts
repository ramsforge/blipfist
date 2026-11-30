import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";

const schema = z.object({
  gameId: z.string().min(1),
  notes: z.string().trim().min(5, "Please describe the suggested correction").max(1000),
});

export async function POST(req: Request) {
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
      { error: parsed.error.issues[0]?.message ?? "Invalid edit request" },
      { status: 400 }
    );
  }

  const created = await prisma.gameEditRequest.create({
    data: {
      gameId: parsed.data.gameId,
      userId: session?.user?.id ?? null,
      notes: parsed.data.notes,
    },
  });

  return NextResponse.json({ editRequest: created }, { status: 201 });
}
