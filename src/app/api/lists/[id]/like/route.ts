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

  const { id: listId } = await context.params;
  const existing = await prisma.gameListLike.findUnique({
    where: { userId_listId: { userId: session.user.id, listId } },
  });

  if (existing) {
    await prisma.gameListLike.delete({
      where: { userId_listId: { userId: session.user.id, listId } },
    });
  } else {
    await prisma.gameListLike.create({
      data: { userId: session.user.id, listId },
    });
  }

  const count = await prisma.gameListLike.count({ where: { listId } });
  return NextResponse.json({ liked: !existing, count });
}
