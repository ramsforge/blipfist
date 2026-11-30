"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { X } from "lucide-react";
import { RadarChart } from "@/components/RadarChart";
import {
  LIBRARY_PLATFORMS,
  LIBRARY_STATUSES,
  OWNERSHIP_OPTIONS,
  TIER_ORDER,
  TIER_STYLES,
  type Tier,
} from "@/lib/tiers";
import { playTierPop } from "@/lib/sound";
import { cn } from "@/lib/utils";

export interface ExistingLibraryEntry {
  status: string;
  platform: string;
  ownership: string;
  tier: string | null;
  storyScore: number | null;
  gameplayScore: number | null;
  graphicsScore: number | null;
  soundScore: number | null;
  performanceScore: number | null;
}

interface AddToLibraryModalProps {
  open: boolean;
  onClose: () => void;
  gameId: string;
  gameTitle: string;
  initialEntry?: ExistingLibraryEntry | null;
  onSaved?: (entry: ExistingLibraryEntry) => void;
}

export function AddToLibraryModal({
  open,
  onClose,
  gameId,
  gameTitle,
  initialEntry,
  onSaved,
}: AddToLibraryModalProps) {
  const router = useRouter();
  const { status: authStatus } = useSession();

  const [status, setStatus] = useState<string>(initialEntry?.status || "Plan to Play");
  const [platform, setPlatform] = useState<string>(initialEntry?.platform || "Not set");
  const [ownership, setOwnership] = useState<string>(initialEntry?.ownership || "Not set");
  const [tier, setTier] = useState<Tier | null>((initialEntry?.tier as Tier) || null);
  const [storyScore, setStoryScore] = useState<number | null>(initialEntry?.storyScore ?? null);
  const [gameplayScore, setGameplayScore] = useState<number | null>(initialEntry?.gameplayScore ?? null);
  const [graphicsScore, setGraphicsScore] = useState<number | null>(initialEntry?.graphicsScore ?? null);
  const [soundScore, setSoundScore] = useState<number | null>(initialEntry?.soundScore ?? null);
  const [performanceScore, setPerformanceScore] = useState<number | null>(
    initialEntry?.performanceScore ?? null
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const sliders = [
    { label: "Story", value: storyScore, setter: setStoryScore },
    { label: "Gameplay", value: gameplayScore, setter: setGameplayScore },
    { label: "Graphics", value: graphicsScore, setter: setGraphicsScore },
    { label: "Sound", value: soundScore, setter: setSoundScore },
    { label: "Performance", value: performanceScore, setter: setPerformanceScore },
  ];

  const handleSave = async () => {
    if (authStatus !== "authenticated") {
      router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/library", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameId,
          status,
          platform,
          ownership,
          tier,
          storyScore,
          gameplayScore,
          graphicsScore,
          soundScore,
          performanceScore,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save library entry");
        return;
      }
      onSaved?.(data.entry);
      router.refresh();
      onClose();
    } catch {
      setError("Network error saving entry");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Add ${gameTitle} to library`}
        className="w-full max-w-lg rounded-md border border-border-light bg-surface p-6 shadow-2xl space-y-5 my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-heading text-xs text-primary tracking-wider">ADD TO LIBRARY</p>
            <h2 className="font-body font-bold text-lg text-text-primary mt-0.5">{gameTitle}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-text-tertiary hover:text-text-primary"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="space-y-1 text-xs">
            <span className="text-text-tertiary font-medium">Status</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full rounded-sm border border-border bg-surface-dark px-2.5 py-2 text-text-primary text-xs focus:border-primary focus:outline-none"
            >
              {LIBRARY_STATUSES.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs">
            <span className="text-text-tertiary font-medium">Platform</span>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="w-full rounded-sm border border-border bg-surface-dark px-2.5 py-2 text-text-primary text-xs focus:border-primary focus:outline-none"
            >
              {LIBRARY_PLATFORMS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs">
            <span className="text-text-tertiary font-medium">Ownership</span>
            <select
              value={ownership}
              onChange={(e) => setOwnership(e.target.value)}
              className="w-full rounded-sm border border-border bg-surface-dark px-2.5 py-2 text-text-primary text-xs focus:border-primary focus:outline-none"
            >
              {OWNERSHIP_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="border-t border-divider pt-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-heading text-xs text-text-secondary tracking-wider">
              YOUR RATING
            </span>
            {tier && (
              <span className="text-xs text-text-tertiary">
                Tier <strong className="text-text-primary">{tier}</strong> — {TIER_STYLES[tier].label}
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setTier(null)}
              className={cn(
                "px-3 py-1.5 rounded-sm font-heading text-xs border transition-colors",
                tier === null
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border bg-surface-dark text-text-tertiary hover:text-text-primary"
              )}
            >
              NONE
            </button>
            {TIER_ORDER.map((t) => {
              const selected = tier === t;
              const style = TIER_STYLES[t];
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTier(t);
                    playTierPop(t);
                  }}
                  style={
                    selected
                      ? { backgroundColor: style.bg, color: style.text, borderColor: style.border }
                      : undefined
                  }
                  className={cn(
                    "w-9 h-8 rounded-sm font-pixel text-xs border transition-all",
                    !selected && "border-border bg-surface-dark text-text-secondary hover:border-border-light"
                  )}
                >
                  {t}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[165px_1fr] gap-4 items-center">
            <RadarChart
              size="sm"
              showValues={false}
              scores={{
                story: storyScore,
                gameplay: gameplayScore,
                graphics: graphicsScore,
                sound: soundScore,
                performance: performanceScore,
              }}
            />

            <div className="space-y-2.5">
              {sliders.map((item) => (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-text-secondary">{item.label}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-primary font-bold">
                        {item.value !== null ? `${item.value}/10` : "—"}
                      </span>
                      {item.value !== null && (
                        <button
                          type="button"
                          onClick={() => item.setter(null)}
                          className="text-[10px] text-text-tertiary hover:text-text-primary"
                        >
                          clear
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    step={1}
                    value={item.value ?? 5}
                    onChange={(e) => item.setter(Number(e.target.value))}
                    className="w-full accent-primary cursor-pointer h-1.5 bg-surface-dark rounded-lg"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {error && (
          <p className="text-xs text-error bg-error/10 border border-error/30 px-3 py-2 rounded-sm">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-divider">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-sm border border-border text-text-secondary font-heading text-xs hover:text-text-primary"
          >
            CANCEL
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-5 py-2 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold hover:bg-primary-light disabled:opacity-60 transition-colors"
          >
            {saving
              ? "SAVING..."
              : authStatus !== "authenticated"
              ? "LOG IN TO SAVE"
              : initialEntry
              ? "SAVE CHANGES"
              : "ADD GAME"}
          </button>
        </div>
      </div>
    </div>
  );
}
