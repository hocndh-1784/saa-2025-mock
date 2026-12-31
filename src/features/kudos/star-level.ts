export const starLevelThresholds = [10, 20, 50] as const;

export function starLevel(receivedCount: number): number {
  const wholeKudos = Math.floor(receivedCount);
  return starLevelThresholds.filter((threshold) => wholeKudos >= threshold).length;
}
