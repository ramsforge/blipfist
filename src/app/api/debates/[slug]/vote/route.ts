import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { TIER_ORDER } from "@/lib/tiers";

const voteSchema = z.object({
  gameId: z.string().min(1),
  tier: z.enum(TIER_ORDER),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in to cast your tier vote" }, { status: 401 });
  }

  const { slug } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = voteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid tier vote" }, { status: 400 });
  }

  const debate = await prisma.debate.findUnique({ where: { slug }, select: { id: true } });
  if (!debate) {
    return NextResponse.json({ error: "Debate not found" }, { status: 404 });
  }

  const vote = await prisma.debateVote.upsert({
    where: {
      debateId_gameId_userId: {
        debateId: debate.id,
        gameId: parsed.data.gameId,
        userId: session.user.id,
      },
    },
    update: { tier: parsed.data.tier },
    create: {
      debateId: debate.id,
      gameId: parsed.data.gameId,
      userId: session.user.id,
      tier: parsed.data.tier,
    },
  });

  const uniqueVoters = await prisma.debateVote.groupBy({
    by: ["userId"],
    where: { debateId: debate.id },
  });

  return NextResponse.json({ vote, totalVoters: uniqueVoters.length });
}
