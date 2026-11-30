import fs from "node:fs";
import path from "node:path";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function wrapTitle(title: string, maxChars = 22): string[] {
  const words = title.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if ((current + " " + word).length <= maxChars) {
      current += " " + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

function buildArtMotif(seed: number, accent: string, secondary: string): string {
  const variant = seed % 5;
  if (variant === 0) {
    // Horizon mountains & retro sun
    return `
      <circle cx="960" cy="270" r="145" fill="${accent}" opacity="0.22"/>
      <circle cx="960" cy="270" r="105" fill="${secondary}" opacity="0.24"/>
      <polygon points="0,720 260,390 520,720" fill="${accent}" opacity="0.16"/>
      <polygon points="340,720 690,310 1050,720" fill="${secondary}" opacity="0.18"/>
      <polygon points="780,720 1080,380 1280,580 1280,720" fill="${accent}" opacity="0.22"/>
    `;
  }
  if (variant === 1) {
    // Cyber grid & monoliths
    return `
      <rect x="860" y="90" width="90" height="520" rx="6" fill="${accent}" opacity="0.18"/>
      <rect x="975" y="150" width="120" height="460" rx="6" fill="${secondary}" opacity="0.22"/>
      <rect x="760" y="220" width="75" height="390" rx="6" fill="${accent}" opacity="0.12"/>
      <line x1="0" y1="540" x2="1280" y2="540" stroke="${accent}" stroke-width="2" opacity="0.35"/>
      <line x1="0" y1="600" x2="1280" y2="600" stroke="${secondary}" stroke-width="1.5" opacity="0.25"/>
    `;
  }
  if (variant === 2) {
    // Orbital rings & starfield
    return `
      <circle cx="950" cy="340" r="220" fill="none" stroke="${accent}" stroke-width="3" opacity="0.28"/>
      <circle cx="950" cy="340" r="160" fill="${secondary}" opacity="0.18"/>
      <ellipse cx="950" cy="340" rx="280" ry="70" transform="rotate(-18 950 340)" fill="none" stroke="${accent}" stroke-width="4" opacity="0.38"/>
      <circle cx="1090" cy="210" r="24" fill="${accent}" opacity="0.5"/>
    `;
  }
  if (variant === 3) {
    // Racing / speed diagonals
    return `
      <polygon points="720,0 1280,0 1280,720 420,720" fill="${accent}" opacity="0.12"/>
      <polygon points="880,0 1120,0 740,720 500,720" fill="${secondary}" opacity="0.22"/>
      <polygon points="1160,0 1240,0 880,720 800,720" fill="${accent}" opacity="0.32"/>
      <circle cx="980" cy="360" r="130" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.15"/>
    `;
  }
  // Fantasy crest / hex shards
  return `
    <polygon points="960,120 1130,260 1070,490 850,490 790,260" fill="${accent}" opacity="0.18" stroke="${accent}" stroke-width="2"/>
    <polygon points="960,180 1060,280 1020,430 900,430 860,280" fill="${secondary}" opacity="0.26"/>
    <circle cx="960" cy="310" r="55" fill="#ffffff" opacity="0.12"/>
  `;
}

export function ensureGameCoverSvg(params: {
  slug: string;
  title: string;
  accentColor: string;
  genre: string;
  year: number | null;
}): string {
  const outDir = path.join(process.cwd(), "public", "covers");
  fs.mkdirSync(outDir, { recursive: true });
  const filename = `${params.slug}.svg`;
  const fullPath = path.join(outDir, filename);

  const seed = hashSeed(params.slug);
  const secondaryPalette = ["#00d2be", "#ff5f5f", "#ffc857", "#4ff5e2", "#9f7aea", "#00b8d9"];
  const secondary = secondaryPalette[seed % secondaryPalette.length];
  const lines = wrapTitle(params.title.toUpperCase(), 20);
  const motif = buildArtMotif(seed, params.accentColor, secondary);

  const titleTspans = lines
    .map(
      (line, idx) =>
        `<tspan x="72" dy="${idx === 0 ? 0 : 62}">${escapeXml(line)}</tspan>`
    )
    .join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
  <defs>
    <linearGradient id="bg-${seed}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#050608"/>
      <stop offset="55%" stop-color="#11171d"/>
      <stop offset="100%" stop-color="${params.accentColor}" stop-opacity="0.45"/>
    </linearGradient>
    <radialGradient id="glow-${seed}" cx="78%" cy="32%" r="55%">
      <stop offset="0%" stop-color="${params.accentColor}" stop-opacity="0.48"/>
      <stop offset="100%" stop-color="#050608" stop-opacity="0"/>
    </radialGradient>
    <pattern id="scan-${seed}" width="4" height="4" patternUnits="userSpaceOnUse">
      <rect width="4" height="2" fill="#000000" fill-opacity="0.16"/>
    </pattern>
  </defs>
  <rect width="1280" height="720" fill="url(#bg-${seed})"/>
  <rect width="1280" height="720" fill="url(#glow-${seed})"/>
  ${motif}
  <rect width="1280" height="720" fill="url(#scan-${seed})"/>
  <rect x="36" y="36" width="1208" height="648" rx="14" fill="none" stroke="#ffffff" stroke-opacity="0.09" stroke-width="2"/>
  <rect x="72" y="72" width="210" height="36" rx="4" fill="#080c10" fill-opacity="0.82" stroke="${params.accentColor}" stroke-opacity="0.6"/>
  <text x="88" y="96" fill="#00d2be" font-family="monospace" font-weight="700" font-size="18" letter-spacing="2">${escapeXml(
    `${params.genre.toUpperCase()}${params.year ? ` · ${params.year}` : ""}`
  )}</text>
  <text x="72" y="${470 - (lines.length - 1) * 32}" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="56" letter-spacing="1">${titleTspans}</text>
  <rect x="72" y="616" width="84" height="6" rx="3" fill="${params.accentColor}"/>
  <rect x="166" y="616" width="32" height="6" rx="3" fill="#00d2be"/>
</svg>`;

  fs.writeFileSync(fullPath, svg, "utf8");
  return `/covers/${filename}`;
}
