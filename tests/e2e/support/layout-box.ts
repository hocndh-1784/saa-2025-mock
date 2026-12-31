import { expect, type Locator } from "@playwright/test";

export type Box = { x: number; y: number; width: number; height: number };

/** Red, green, blue and alpha, each from 0 to 255. */
export type Rgba = [number, number, number, number];

export async function boxOf(target: Locator): Promise<Box> {
  await expect(target).toBeVisible();
  const box = await target.boundingBox();
  if (!box) {
    throw new Error("A visible element returned no bounding box.");
  }
  return box;
}

export const rightOf = (box: Box) => box.x + box.width;
export const bottomOf = (box: Box) => box.y + box.height;
export const centreXOf = (box: Box) => box.x + box.width / 2;
export const centreYOf = (box: Box) => box.y + box.height / 2;

export function expectNear(actual: number, expected: number, tolerance = 1): void {
  expect(actual).toBeGreaterThanOrEqual(expected - tolerance);
  expect(actual).toBeLessThanOrEqual(expected + tolerance);
}

/**
 * A computed colour as plain numbers. Chromium may report the same colour as
 * `rgb()`, `oklab()` or `color(srgb …)` depending on how the style sheet wrote
 * it, so the value is painted on a canvas and read back.
 */
export async function colourOf(target: Locator, property: string): Promise<Rgba> {
  await expect(target).toBeVisible();
  return target.evaluate((element, cssProperty) => {
    const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!context) {
      throw new Error("This browser gives no 2D canvas to read a colour with.");
    }
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = getComputedStyle(element).getPropertyValue(cssProperty);
    context.fillRect(0, 0, 1, 1);
    const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;
    return [red, green, blue, alpha] as [number, number, number, number];
  }, property);
}

export function isSameColour(actual: Rgba, expected: Rgba, tolerance = 3): boolean {
  return actual.every((channel, index) => Math.abs(channel - expected[index]) <= tolerance);
}

export async function expectColour(target: Locator, property: string, expected: Rgba): Promise<void> {
  const actual = await colourOf(target, property);
  expect(isSameColour(actual, expected), `${property} is rgba(${actual.join(", ")}) on the 0 to 255 scale`).toBe(true);
}

/** The first background colour that is actually painted behind the element. */
export async function paintedBackgroundOf(target: Locator): Promise<Rgba> {
  await expect(target).toBeVisible();
  return target.evaluate((element) => {
    const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!context) {
      throw new Error("This browser gives no 2D canvas to read a colour with.");
    }
    for (let node: Element | null = element; node; node = node.parentElement) {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = getComputedStyle(node).backgroundColor;
      context.fillRect(0, 0, 1, 1);
      const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;
      if (alpha > 0) {
        return [red, green, blue, alpha] as [number, number, number, number];
      }
    }
    return [0, 0, 0, 0] as [number, number, number, number];
  });
}

/** True when the element or anything inside it is moved, scaled or rotated. */
export function isMovedOrScaled(target: Locator): Promise<boolean> {
  return target.evaluate((element) =>
    [element, ...element.querySelectorAll("*")].some((node) => {
      const style = getComputedStyle(node);
      return [style.transform, style.translate, style.scale, style.rotate].some((value) => value !== "none");
    }),
  );
}
