/**
 * Queries shared by the menu tests. A menu is a button with `aria-expanded`
 * and `aria-controls`, and a panel that holds native buttons or links.
 */
export function menuButton(): HTMLButtonElement {
  const button = document.querySelector<HTMLButtonElement>("button[aria-expanded]");
  if (!button) {
    throw new Error("No button with aria-expanded was rendered.");
  }
  return button;
}

export const isMenuOpen = () => menuButton().getAttribute("aria-expanded") === "true";

export function menuChoices(): HTMLElement[] {
  if (!isMenuOpen()) {
    return [];
  }
  const panelId = menuButton().getAttribute("aria-controls");
  const panel = panelId ? document.getElementById(panelId) : null;
  if (!panel || panel.closest("[hidden]")) {
    return [];
  }
  return Array.from(panel.querySelectorAll<HTMLElement>("a[href], button"));
}

export const menuChoiceNames = () => menuChoices().map((choice) => choice.textContent?.trim() ?? "");

export function menuChoice(name: string): HTMLElement {
  const choice = menuChoices().find((candidate) => candidate.textContent?.trim() === name);
  if (!choice) {
    throw new Error(`The open menu holds no choice named "${name}".`);
  }
  return choice;
}
