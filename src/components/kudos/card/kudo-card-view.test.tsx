// @vitest-environment jsdom
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  anonymousCard,
  countNamed,
  firstNamed,
  kudoCard,
  labels,
  receiver,
  renderKudoCard,
  renderedCard,
  sender,
} from "./kudo-card-test-support";

// Screen MaZUn5xHXZ: the Highlight card (rows B.3, B.4) and the All Kudos card (rows C.3, C.4).
// Contracts the tests choose: the card is an article, a hashtag is a button named "#name", the
// stars are one image whose name starts with "N hoa thị", a thumbnail is a button named
// "Ảnh đính kèm" and its number.

const starImages = /hoa thị/;
/** The sentence of a star level is the name of the image or a tooltip shown on hover; either is accepted. */
const sentencesGivenFor = (stars: HTMLElement) =>
  [
    stars.getAttribute("aria-label"),
    stars.getAttribute("alt"),
    stars.getAttribute("title"),
    ...screen.queryAllByRole("tooltip").map((tooltip) => tooltip.textContent),
  ].join("\n");
const thumbnails = new RegExp(`^${labels.attachment} \\d+$`);
const pictureUrls = (count: number) =>
  Array.from({ length: count }, (_, index) => `/placeholders/avatar-0${index + 1}.svg`);
const picturePaths = (count: number) =>
  Array.from({ length: count }, (_, index) => `${sender.id}/synthetic-picture-${index + 1}.png`);

afterEach(cleanup);

describe("KudoCardView content", () => {
  it("shows the sender before the receiver, their departments, the title, the body and the hashtags (KB-4, KB-13)", () => {
    renderKudoCard(kudoCard());

    const card = renderedCard();
    const text = card.textContent ?? "";
    expect(text).toContain(sender.name);
    expect(text).toContain(receiver.name);
    expect(text.indexOf(sender.name)).toBeLessThan(text.indexOf(receiver.name));
    expect(text).toContain(sender.departmentCode);
    expect(text).toContain(receiver.departmentCode);
    expect(text).toContain("Synthetic title");
    expect(text).toContain("Synthetic body of a kudos.");
    expect(countNamed(card, "button", "#Toàn diện")).toBe(1);
    expect(countNamed(card, "button", "#Cống hiến")).toBe(1);
  });

  it("writes the time as HH:mm - MM/DD/YYYY in Viet Nam time (KB-5, A-04)", () => {
    renderKudoCard(kudoCard({ createdAt: "2025-12-13T10:00:00+07:00" }));
    expect(renderedCard().querySelector("time")?.textContent).toBe("10:00 - 12/13/2025");
    cleanup();

    renderKudoCard(kudoCard({ createdAt: "2025-12-31T18:30:00Z" }));
    expect(renderedCard().querySelector("time")?.textContent).toBe("01:30 - 01/01/2026");
  });

  it("names the stars of each person by their level, gives the sentence of the level, and shows none at level 0 (KB-6)", async () => {
    const { user } = renderKudoCard(kudoCard());
    const card = renderedCard();
    expect(countNamed(card, "img", /^3 hoa thị/)).toBe(1);
    expect(countNamed(card, "img", /^2 hoa thị/)).toBe(0);
    expect(countNamed(card, "img", /^1 hoa thị/)).toBe(1);
    const threeStars = firstNamed(card, "img", /^3 hoa thị/);
    await user.hover(threeStars);
    expect(sentencesGivenFor(threeStars)).toContain(labels.starLevels[2]);
    cleanup();

    renderKudoCard(kudoCard({ sender: { ...sender, starLevel: 0 }, receiver: { ...receiver, starLevel: 0 } }));
    expect(countNamed(renderedCard(), "img", starImages)).toBe(0);
  });

  it("offers Xem chi tiết on the Highlight card only, and Copy Link on both (KB-4, KB-13)", () => {
    renderKudoCard(kudoCard(), { variant: "highlight" });
    firstNamed(renderedCard(), "button", labels.viewDetail);
    firstNamed(renderedCard(), "button", labels.copyLink);
    cleanup();

    renderKudoCard(kudoCard(), { variant: "feed" });
    firstNamed(renderedCard(), "button", labels.copyLink);
    expect(countNamed(renderedCard(), "button", labels.viewDetail)).toBe(0);
  });

  it("shows no thumbnail for a kudos without pictures (KB-13)", () => {
    renderKudoCard(kudoCard());

    expect(countNamed(renderedCard(), "button", thumbnails)).toBe(0);
  });

  it("shows five thumbnails at most, in order (KB-13)", () => {
    renderKudoCard(kudoCard({ imagePaths: picturePaths(6) }), { imageUrls: pictureUrls(6) });

    const card = renderedCard();
    expect(countNamed(card, "button", thumbnails)).toBe(5);
    const firstPicture = firstNamed(card, "button", `${labels.attachment} 1`).querySelector("img");
    expect(firstPicture?.getAttribute("src")).toContain("avatar-01.svg");
  });
});

// OQ-06 is a provisional default: the nickname or "Ẩn danh", and nothing that leads to the sender.
describe("KudoCardView for an anonymous kudos (KB-22, OQ-06)", () => {
  it("shows Ẩn danh with no department, no stars and no control for the sender", () => {
    renderKudoCard(anonymousCard(null));

    const card = renderedCard();
    const text = card.textContent ?? "";
    expect(text).toContain(labels.anonymous);
    expect(text).not.toContain(sender.name);
    expect(text).not.toContain(sender.departmentCode);
    expect(countNamed(card, "button", labels.anonymous)).toBe(0);
    expect(countNamed(card, "link", /./)).toBe(0);
    expect(countNamed(card, "img", starImages)).toBe(1);
    firstNamed(card, "button", receiver.name);
  });

  it("shows the nickname in place of Ẩn danh", () => {
    renderKudoCard(anonymousCard("Synthetic nick"));

    const text = renderedCard().textContent ?? "";
    expect(text).toContain("Synthetic nick");
    expect(text).not.toContain(labels.anonymous);
    expect(countNamed(renderedCard(), "button", "Synthetic nick")).toBe(0);
  });
});
