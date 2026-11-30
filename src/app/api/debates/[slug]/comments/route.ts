import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";

const schema = z.object({
  body: z.string().trim().min(2).max(1000),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { slug } = await context.params;
  const debate = await prisma.debate.findUnique({ where: { slug }, select: { id: true } });
  if (!debate) {
    return NextResponse.json({ error: "Debate not found" }, { status: 404 });
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Comment is too short" }, { status: 400 });
  }

  const comment = await prisma.debateComment.create({
    data: {
      debateId: debate.id,
      userId: session.user.id,
      body: parsed.data.body,
    },
    include: {
      user: { select: { id: true, handle: true, name: true, image: true } },
    },
  });

  return NextResponse.json({ comment }, { status: 201 });
}
