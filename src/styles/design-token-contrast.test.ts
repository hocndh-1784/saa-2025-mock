import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

// Contrast of the colour pairs the pages put text on, worked out from the
// token file with the WCAG 2.1 formula. It covers pairs of tokens only: text
// drawn over artwork is outside what a token file can show.

type Rgb = readonly [number, number, number];
type Colour = { rgb: Rgb; alpha: number };

const tokenFile = readFileSync(new URL("./design-tokens.css", import.meta.url), "utf8");

function parseColour(value: string): Colour | null {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(value);
  if (hex) {
    return { rgb: [parseInt(hex[1], 16), parseInt(hex[2], 16), parseInt(hex[3], 16)], alpha: 1 };
  }
  const rgba = /^rgba\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\s*\)$/.exec(value);
  if (rgba) {
    return { rgb: [Number(rgba[1]), Number(rgba[2]), Number(rgba[3])], alpha: Number(rgba[4]) };
  }
  return null;
}

const colourTokens = new Map(
  [...tokenFile.matchAll(/--saa-color-([a-z0-9-]+):\s*([^;]+);/g)].map((match) => [match[1], match[2].trim()]),
);

function colourOf(token: string): Colour {
  const colour = parseColour(colourTokens.get(token) ?? "");
  if (!colour) {
    throw new Error(`--saa-color-${token} is missing from the token file or is not a hex or rgba colour.`);
  }
  return colour;
}

/** The colour seen when a translucent layer lies over an opaque one. */
const over = (layer: Colour, base: Rgb): Rgb => [
  layer.alpha * layer.rgb[0] + (1 - layer.alpha) * base[0],
  layer.alpha * layer.rgb[1] + (1 - layer.alpha) * base[1],
  layer.alpha * layer.rgb[2] + (1 - layer.alpha) * base[2],
];

function luminanceOf(rgb: Rgb): number {
  const [red, green, blue] = rgb.map((channel) => {
    const share = channel / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrastOf(text: Rgb, background: Rgb): number {
  const [lighter, darker] = [luminanceOf(text), luminanceOf(background)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

const bodyText = 4.5;
const iconOrBorder = 3;

const pairs = [
  { text: "text-secondary-1", background: "page-bg", minimum: bodyText, where: "body text on the page" },
  { text: "text-primary-1", background: "page-bg", minimum: bodyText, where: "titles and selected links" },
  { text: "text-secondary-2", background: "page-bg", minimum: bodyText, where: "the word between the two prizes of an award" },
  { text: "button-primary-text", background: "button-primary-bg", minimum: bodyText, where: "the sign-in and floating buttons" },
  { text: "text-secondary-1", background: "container-2", minimum: bodyText, where: "the menu panels" },
  { text: "text-secondary-1", background: "kudos-block-bg", minimum: bodyText, where: "the Sun* Kudos block" },
  { text: "text-primary-1", background: "kudos-block-bg", minimum: bodyText, where: "the title of the Sun* Kudos block" },
  { text: "text-secondary-1", background: "close-button-bg", minimum: iconOrBorder, where: "the close icon of the floating menu" },
  { text: "border", background: "page-bg", minimum: iconOrBorder, where: "the outline of the account button" },
  { text: "text-primary-1", background: "page-bg", minimum: iconOrBorder, where: "the focus ring" },
] as const;

const layeredPairs = [
  { text: "text-secondary-1", layer: "header-bg", base: "page-bg", where: "header links over the page colour" },
  { text: "text-primary-1", layer: "header-bg", base: "page-bg", where: "the selected header link" },
  { text: "text-secondary-1", layer: "header-bg-login", base: "page-bg", where: "the language button on the login page" },
  { text: "text-secondary-1", layer: "button-secondary-bg", base: "page-bg", where: "a hovered header link" },
  { text: "text-secondary-1", layer: "menu-item-selected-bg", base: "container-2", where: "the selected language" },
] as const;

describe("contrast of the colour tokens (CM-8, WCAG 2.1 AA)", () => {
  it("reads the colour tokens from the token file", () => {
    expect(colourTokens.size).toBeGreaterThanOrEqual(10);
    expect(colourOf("page-bg")).toEqual({ rgb: [0, 16, 26], alpha: 1 });
  });

  it("gives 21 for black on white and 1 for a colour on itself", () => {
    expect(contrastOf([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
    expect(contrastOf([153, 153, 153], [153, 153, 153])).toBe(1);
  });

  it.each(pairs)("$text on $background reaches $minimum to 1 ($where)", ({ text, background, minimum }) => {
    expect(colourOf(background).alpha).toBe(1);
    expect(contrastOf(colourOf(text).rgb, colourOf(background).rgb)).toBeGreaterThanOrEqual(minimum);
  });

  it.each(layeredPairs)("$text on $layer over $base reaches 4.5 to 1 ($where)", ({ text, layer, base }) => {
    const background = over(colourOf(layer), colourOf(base).rgb);
    expect(contrastOf(colourOf(text).rgb, background)).toBeGreaterThanOrEqual(bodyText);
  });
});
