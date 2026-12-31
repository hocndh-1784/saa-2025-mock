import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const outputDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "placeholders");

const awardSlugs = [
  "top-talent",
  "top-project",
  "top-project-leader",
  "best-manager",
  "signature-2025-creator",
  "mvp",
];
const avatarCount = 8;

// Sizes are the Figma node sizes listed in docs/design-tokens-source.md.
const assets = [
  { file: "logo.svg", width: 52, height: 48 },
  { file: "key-visual-login.svg", width: 1441, height: 1022 },
  { file: "key-visual-homepage.svg", width: 1512, height: 1392 },
  { file: "key-visual-awards.svg", width: 1440, height: 547 },
  { file: "key-visual-kudos.svg", width: 1440, height: 512 },
  { file: "kudos-banner.svg", width: 1120, height: 500 },
  ...awardSlugs.map((slug) => ({ file: `award-${slug}.svg`, width: 336, height: 336 })),
  ...Array.from({ length: avatarCount }, (_, index) => ({
    file: `avatar-${String(index + 1).padStart(2, "0")}.svg`,
    width: 64,
    height: 64,
    round: true,
  })),
];

function escapeXml(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function buildPlaceholderSvg({ file, width, height, round = false }) {
  const name = escapeXml(file.replace(/\.svg$/, ""));
  const size = `${width}x${height}`;
  // Keep missing art explicitly marked without obscuring genuine UI text.
  const isBackground = file.startsWith("key-visual-") || file === "kudos-banner.svg";
  const fontSize = Math.max(5, Math.min(18, Math.round(Math.min(width / 13, height / 7))));
  const radius = round ? Math.min(width, height) / 2 : 0;
  const centerX = width / 2;
  const centerY = height / 2;
  const fill = isBackground ? "url(#background)" : "#283740";
  const label = width < 100 ? "MOCK" : "PLACEHOLDER";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="PLACEHOLDER ${name} ${size}">
  <title>PLACEHOLDER ${name} ${size} (synthetic, not design artwork)</title>
  <defs><linearGradient id="background" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#061520"/><stop offset="1" stop-color="#283740"/></linearGradient></defs>
  <rect width="${width}" height="${height}" rx="${radius}" fill="${fill}" stroke="#96a3ad" stroke-opacity=".35" stroke-width="1" stroke-dasharray="8 6"/>
  <g fill="#b9c3c9" opacity="${isBackground ? ".36" : ".8"}" font-family="sans-serif" font-size="${fontSize}" text-anchor="middle">
    <text x="${centerX}" y="${centerY}" font-weight="600">${label}</text>
    ${width >= 100 && !isBackground ? `<text x="${centerX}" y="${centerY + fontSize * 1.4}" font-size="${fontSize * .7}">Synthetic art</text>` : ""}
  </g>
</svg>
`;

}

await mkdir(outputDir, { recursive: true });
await Promise.all(
  assets.map((asset) => writeFile(join(outputDir, asset.file), buildPlaceholderSvg(asset), "utf8")),
);
console.log(`Wrote ${assets.length} placeholder SVG files to ${outputDir}`);
