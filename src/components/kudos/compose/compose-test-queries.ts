import { screen } from "@testing-library/react";
import { expect } from "vitest";

// Queries shared by the component tests of the compose modal, the link dialog
// and the hashtag list. Each one fails on an assertion, not on a thrown query
// error, while a component still renders nothing.

export function shownByRole<Found extends HTMLElement = HTMLElement>(role: string, name: string | RegExp): Found {
  const element = screen.queryByRole(role, { name });
  expect(element, `a ${role} named ${String(name)} is rendered`).not.toBeNull();
  return element as Found;
}

export const isShownByRole = (role: string, name: string | RegExp) => screen.queryByRole(role, { name }) !== null;

export function shownText(text: string): HTMLElement {
  const element = screen.queryByText(text);
  expect(element, `the text "${text}" is rendered`).not.toBeNull();
  return element as HTMLElement;
}

export const isDisabled = (element: HTMLElement) =>
  element.hasAttribute("disabled") || element.getAttribute("aria-disabled") === "true";

export const isInvalid = (element: HTMLElement) => element.getAttribute("aria-invalid") === "true";
