import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { TIER_ORDER, TIER_STYLES } from "@/lib/tiers";

export const dynamic = "force-dynamic";

export default async function YearInTiersPage({
  params,
}: {
  params: Promise<{ year: string; handle: string }>;
}) {
  const { year, handle } = await params;
  const user = await prisma.user.findUnique({
    where: { handle },
    include: {
      libraryEntries: {
        where: { tier: { not: null } },
        include: { game: { select: { slug: true, title: true, coverUrl: true } } },
      },
    },
  });

  if (!user) notFound();

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <div className="space-y-1">
        <Link href={`/profile/${user.handle}`} className="text-xs font-heading text-primary hover:underline">
          ← Back to @{user.handle}
        </Link>
        <h1 className="font-heading text-2xl sm:text-3xl text-text-primary tracking-wider">
          {year} IN TIERS — {(user.name || user.handle).toUpperCase()}
        </h1>
        <p className="text-xs text-text-secondary">
          {user.libraryEntries.length} ranked games across S–F.
        </p>
      </div>

      <div className="rounded-md border border-border overflow-hidden divide-y divide-border bg-surface">
        {TIER_ORDER.map((tier) => {
          const style = TIER_STYLES[tier];
          const entries = user.libraryEntries.filter((e) => e.tier === tier);
          return (
            <div key={tier} className="grid grid-cols-[64px_1fr] min-h-[88px]">
              <div
                style={{ backgroundColor: style.bg, color: style.text }}
                className="flex items-center justify-center font-pixel text-lg font-bold"
              >
                {tier}
              </div>
              <div className="p-3 bg-surface-dark/60 flex flex-wrap gap-2.5 items-center">
                {entries.length > 0 ? (
                  entries.map((e) => (
                    <Link
                      key={e.id}
                      href={`/games/${e.game.slug}`}
                      className="w-36 rounded-xs border border-border bg-surface overflow-hidden hover:border-primary"
                    >
                      <img
                        src={e.game.coverUrl}
                        alt={e.game.title}
                        className="w-full aspect-video object-cover"
                      />
                      <p className="p-1.5 text-[11px] font-bold text-text-primary line-clamp-1">
                        {e.game.title}
                      </p>
                    </Link>
                  ))
                ) : (
                  <span className="text-xs text-text-disabled italic px-2">None</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
