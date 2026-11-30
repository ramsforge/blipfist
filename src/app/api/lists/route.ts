import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";

const createListSchema = z.object({
  title: z.string().trim().min(2, "List title must be at least 2 characters").max(120),
  description: z.string().trim().max(1000).default(""),
  items: z
    .array(
      z.object({
        gameId: z.string().min(1),
        note: z.string().trim().max(500).optional(),
      })
    )
    .min(1, "Select at least one game for your list")
    .max(50),
});

export async function GET() {
  const lists = await prisma.gameList.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      user: { select: { id: true, handle: true, name: true, image: true } },
      items: {
        orderBy: { rank: "asc" },
        include: { game: { select: { id: true, slug: true, title: true, coverUrl: true } } },
      },
      _count: { select: { likes: true, comments: true } },
    },
  });

  return NextResponse.json({ lists });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createListSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid list input" },
      { status: 400 }
    );
  }

  const uniqueItems = Array.from(
    new Map(parsed.data.items.map((item) => [item.gameId, item])).values()
  );

  const list = await prisma.gameList.create({
    data: {
      title: parsed.data.title,
      description: parsed.data.description,
      userId: session.user.id,
      items: {
        create: uniqueItems.map((item, idx) => ({
          gameId: item.gameId,
          rank: idx + 1,
          note: item.note || null,
        })),
      },
    },
    include: {
      items: { include: { game: true } },
    },
  });

  return NextResponse.json({ list }, { status: 201 });
}
