import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";

const commentSchema = z.object({
  body: z.string().trim().min(1, "Comment cannot be empty").max(2000),
  parentId: z.string().optional().nullable(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { id: reviewId } = await context.params;
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = commentSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid comment" },
      { status: 400 }
    );
  }

  const comment = await prisma.reviewComment.create({
    data: {
      reviewId,
      userId: session.user.id,
      parentId: parsed.data.parentId ?? null,
      body: parsed.data.body,
    },
    include: {
      user: { select: { id: true, handle: true, name: true, image: true } },
    },
  });

  return NextResponse.json({ comment }, { status: 201 });
}
