import { cn } from "@/lib/utils";
import { isValidTier, TIER_STYLES, type Tier } from "@/lib/tiers";

interface TierBadgeProps {
  tier: string | null | undefined;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

export function TierBadge({ tier, size = "sm", className }: TierBadgeProps) {
  if (!isValidTier(tier)) return null;
  const style = TIER_STYLES[tier as Tier];

  const sizeClasses = {
    xs: "w-5 h-5 text-[10px]",
    sm: "w-6 h-6 text-xs",
    md: "w-8 h-8 text-sm",
    lg: "w-11 h-11 text-lg",
  }[size];

  return (
    <span
      title={`Tier ${tier} — ${style.label}`}
      style={{ backgroundColor: style.bg, color: style.text }}
      className={cn(
        "inline-flex items-center justify-center font-pixel rounded-xs shadow-sm select-none shrink-0",
        sizeClasses,
        className
      )}
    >
      {tier}
    </span>
  );
}

export function MiniRadarIcon({
  color = "#00d2be",
  className,
}: {
  color?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("w-4 h-4 shrink-0", className)}
      aria-hidden="true"
    >
      <polygon
        points="12,2 21.5,8.9 17.9,20 6.1,20 2.5,8.9"
        fill="none"
        stroke="#2f3c47"
        strokeWidth="1.5"
      />
      <polygon
        points="12,5 18.5,9.8 16,17.5 8,17.5 5.5,9.8"
        fill={color}
        fillOpacity="0.35"
        stroke={color}
        strokeWidth="1.5"
      />
    </svg>
  );
}
