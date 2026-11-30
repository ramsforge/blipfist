"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { AuthGateModal } from "@/components/AuthGateModal";
import { TIER_ORDER, TIER_STYLES, type Tier } from "@/lib/tiers";
import { playTierPop } from "@/lib/sound";
import { cn } from "@/lib/utils";

interface DebateVoteButtonsProps {
  debateSlug: string;
  gameId: string;
  initialUserTier?: string | null;
  onVoted?: (tier: Tier, totalVoters: number) => void;
}

export function DebateVoteButtons({
  debateSlug,
  gameId,
  initialUserTier = null,
  onVoted,
}: DebateVoteButtonsProps) {
  const { status } = useSession();
  const [selected, setSelected] = useState<string | null>(initialUserTier);
  const [gateOpen, setGateOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const vote = async (tier: Tier) => {
    if (status !== "authenticated") {
      setGateOpen(true);
      return;
    }

    playTierPop(tier);
    setSelected(tier);
    setPending(true);
    try {
      const res = await fetch(`/api/debates/${encodeURIComponent(debateSlug)}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameId, tier }),
      });
      if (res.ok) {
        const data = (await res.json()) as { totalVoters: number };
        onVoted?.(tier, data.totalVoters);
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] text-text-tertiary mr-1">Your call:</span>
        {TIER_ORDER.map((t) => {
          const active = selected === t;
          const style = TIER_STYLES[t];
          return (
            <button
              key={t}
              type="button"
              disabled={pending}
              onClick={() => vote(t)}
              style={
                active
                  ? { backgroundColor: style.bg, color: style.text, borderColor: style.border }
                  : undefined
              }
              className={cn(
                "w-7 h-7 rounded-xs font-pixel text-[11px] border transition-all cursor-pointer",
                !active &&
                  "border-border bg-surface-dark text-text-secondary hover:border-primary/60 hover:text-text-primary"
              )}
            >
              {t}
            </button>
          );
        })}
      </div>

      <AuthGateModal
        open={gateOpen}
        onClose={() => setGateOpen(false)}
        actionText="vote in daily tier debates and track your calls!"
      />
    </>
  );
}
