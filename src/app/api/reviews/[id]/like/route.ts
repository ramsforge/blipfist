import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { id: reviewId } = await context.params;
  const existing = await prisma.reviewLike.findUnique({
    where: { userId_reviewId: { userId: session.user.id, reviewId } },
  });

  if (existing) {
    await prisma.reviewLike.delete({
      where: { userId_reviewId: { userId: session.user.id, reviewId } },
    });
  } else {
    await prisma.reviewLike.create({
      data: { userId: session.user.id, reviewId },
    });
  }

  const count = await prisma.reviewLike.count({ where: { reviewId } });
  return NextResponse.json({ liked: !existing, count });
}
