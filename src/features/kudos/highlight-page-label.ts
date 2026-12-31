export function highlightPageLabel(index: number, total: number): string | null {
  if (!Number.isInteger(index) || !Number.isInteger(total)) {
    return null;
  }
  if (index < 0 || index >= total) {
    return null;
  }
  return `${index + 1}/${total}`;
}
