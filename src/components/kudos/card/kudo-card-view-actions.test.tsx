// @vitest-environment jsdom
import { cleanup, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  comingSoon,
  firstNamed,
  heartButton,
  kudoCard,
  pendingHeartRequest,
  receiver,
  renderKudoCard,
  renderedCard,
  sender,
  viewerId,
} from "./kudo-card-test-support";

// Screen MaZUn5xHXZ, rows B.4.3, B.4.4, C.3.1, C.3.3, C.3.7 and C.4.1. The heart
// is a button with aria-pressed whose text is the count.

const announcedTexts = () => screen.getAllByRole("status").map((status) => status.textContent ?? "");

afterEach(cleanup);

describe("KudoCardView heart (KB-7)", () => {
  it("is disabled on a kudos the viewer sent and sends nothing on a click", async () => {
    const card = kudoCard({ sender: { ...sender, id: viewerId }, canHeart: false });
    const { onToggleHeart, user } = renderKudoCard(card);

    const heart = heartButton(renderedCard());
    expect(heart.disabled).toBe(true);
    expect(heart.textContent?.trim()).toBe("4");
    await user.click(heart);

    expect(onToggleHeart).not.toHaveBeenCalled();
  });

  it("is disabled while its request runs, then shows the answer", async () => {
    const { onToggleHeart, settle } = pendingHeartRequest();
    const card = kudoCard();
    const { user } = renderKudoCard(card, { onToggleHeart });
    const heart = heartButton(renderedCard());
    expect(heart.getAttribute("aria-pressed")).toBe("false");

    await user.click(heart);
    expect(onToggleHeart).toHaveBeenCalledTimes(1);
    expect(onToggleHeart).toHaveBeenCalledWith(card.id);
    expect(heart.disabled).toBe(true);
    await user.click(heart);
    expect(onToggleHeart).toHaveBeenCalledTimes(1);

    settle({ ok: true, data: { hearted: true, heartCount: 5 } });
    await waitFor(() => expect(heart.disabled).toBe(false));
    expect(heart.getAttribute("aria-pressed")).toBe("true");
    expect(heart.textContent?.trim()).toBe("5");
  });

  it("goes back to the earlier state and count when the request is refused", async () => {
    const { onToggleHeart, settle } = pendingHeartRequest();
    const { user } = renderKudoCard(kudoCard(), { onToggleHeart });
    const heart = heartButton(renderedCard());

    await user.click(heart);
    expect(onToggleHeart).toHaveBeenCalledTimes(1);
    settle({ ok: false, error: "unexpected" });

    await waitFor(() => expect(heart.disabled).toBe(false));
    expect(heart.getAttribute("aria-pressed")).toBe("false");
    expect(heart.textContent?.trim()).toBe("4");
  });
});

describe("KudoCardView people and hashtags", () => {
  // D-18: the viewer's own name leads to /profile, anyone else has no screen yet.
  it("links the viewer's own name to /profile and announces coming soon for another Sunner (KB-20, D-18)", async () => {
    const { user } = renderKudoCard(kudoCard({ sender: { ...sender, id: viewerId }, canHeart: false }));
    const card = renderedCard();

    expect(firstNamed(card, "link", sender.name).getAttribute("href")).toBe("/profile");
    expect(announcedTexts()).not.toContain(comingSoon);
    await user.click(firstNamed(card, "button", receiver.name));

    expect(announcedTexts()).toContain(comingSoon);
  });

  it("hands the id of a clicked hashtag to the filter (KB-12)", async () => {
    const { onSelectHashtag, user } = renderKudoCard(kudoCard());

    await user.click(firstNamed(renderedCard(), "button", "#Cống hiến"));

    expect(onSelectHashtag).toHaveBeenCalledTimes(1);
    expect(onSelectHashtag).toHaveBeenCalledWith(5);
  });
});
