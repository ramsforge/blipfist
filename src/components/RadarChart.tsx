import { cn } from "@/lib/utils";
import type { RadarScores } from "@/lib/tiers";

interface RadarChartProps {
  scores: RadarScores;
  accentColor?: string;
  size?: "sm" | "md" | "lg";
  showValues?: boolean;
  className?: string;
}

const AXES: Array<{ key: keyof RadarScores; label: string; angleDeg: number }> = [
  { key: "story", label: "Story", angleDeg: -90 },
  { key: "gameplay", label: "Gameplay", angleDeg: -18 },
  { key: "graphics", label: "Graphics", angleDeg: 54 },
  { key: "sound", label: "Sound", angleDeg: 126 },
  { key: "performance", label: "Performance", angleDeg: 198 },
];

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

export function RadarChart({
  scores,
  accentColor = "#00d2be",
  size = "md",
  showValues = true,
  className,
}: RadarChartProps) {
  const dims =
    size === "sm"
      ? { w: 236, h: 164, cx: 118, cy: 84, r: 40, labelR: 52, fontSize: 9 }
      : size === "lg"
      ? { w: 396, h: 264, cx: 198, cy: 138, r: 88, labelR: 112, fontSize: 12 }
      : { w: 320, h: 230, cx: 160, cy: 120, r: 74, labelR: 96, fontSize: 11 };

  const hasAnyScore = AXES.some(
    (axis) => typeof scores[axis.key] === "number" && (scores[axis.key] ?? 0) > 0
  );

  const rings = [0.25, 0.5, 0.75, 1];

  const dataPoints = AXES.map((axis) => {
    const val = Math.max(0, Math.min(10, scores[axis.key] ?? 0));
    const pt = polarToCartesian(dims.cx, dims.cy, (val / 10) * dims.r, axis.angleDeg);
    return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
  }).join(" ");

  return (
    <div className={cn("relative flex flex-col items-center justify-center", className)}>
      <svg
        viewBox={`0 0 ${dims.w} ${dims.h}`}
        className="w-full max-w-[396px] h-auto overflow-visible"
        role="img"
        aria-label="5-axis game rating radar chart"
      >
        {/* Concentric grid pentagons */}
        {rings.map((ratio) => {
          const pts = AXES.map((axis) => {
            const p = polarToCartesian(dims.cx, dims.cy, dims.r * ratio, axis.angleDeg);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          }).join(" ");
          return (
            <polygon
              key={ratio}
              points={pts}
              fill="none"
              stroke="#1f2a32"
              strokeWidth={ratio === 1 ? 1.5 : 1}
            />
          );
        })}

        {/* Radial axis spokes */}
        {AXES.map((axis) => {
          const outer = polarToCartesian(dims.cx, dims.cy, dims.r, axis.angleDeg);
          return (
            <line
              key={axis.key}
              x1={dims.cx}
              y1={dims.cy}
              x2={outer.x}
              y2={outer.y}
              stroke="#1f2a32"
              strokeWidth="1"
            />
          );
        })}

        {/* Value polygon */}
        {hasAnyScore && (
          <>
            <polygon
              points={dataPoints}
              fill={accentColor}
              fillOpacity="0.22"
              stroke={accentColor}
              strokeWidth="2"
            />
            {AXES.map((axis) => {
              const val = Math.max(0, Math.min(10, scores[axis.key] ?? 0));
              const pt = polarToCartesian(dims.cx, dims.cy, (val / 10) * dims.r, axis.angleDeg);
              return (
                <circle
                  key={axis.key}
                  cx={pt.x}
                  cy={pt.y}
                  r={size === "sm" ? 2.5 : 3.5}
                  fill={accentColor}
                  stroke="#050608"
                  strokeWidth="1"
                />
              );
            })}
          </>
        )}

        {/* Axis labels */}
        {AXES.map((axis) => {
          const lp = polarToCartesian(dims.cx, dims.cy, dims.labelR, axis.angleDeg);
          const score = scores[axis.key];
          const textAnchor =
            Math.abs(lp.x - dims.cx) < 10
              ? "middle"
              : lp.x > dims.cx
              ? "start"
              : "end";

          return (
            <g key={axis.key}>
              <text
                x={lp.x}
                y={lp.y - (showValues ? 4 : 0)}
                textAnchor={textAnchor}
                fill="#c7ced4"
                fontSize={dims.fontSize}
                fontWeight="600"
              >
                {axis.label}
              </text>
              {showValues && (
                <text
                  x={lp.x}
                  y={lp.y + dims.fontSize + 1}
                  textAnchor={textAnchor}
                  fill={score !== null ? accentColor : "#4e555d"}
                  fontSize={dims.fontSize}
                  fontWeight="700"
                >
                  {score !== null ? score.toFixed(1) : "—"}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {!hasAnyScore && size === "sm" && (
        <span className="text-[11px] text-text-tertiary -mt-2">No blips yet</span>
      )}
    </div>
  );
}
