// Test-only: synthetic card data and the render used by the kudos card tests.
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, vi } from "vitest";

import type { KudoActionResult } from "../../../features/kudos/kudo-action-result";
import type { KudoCard, KudoPerson } from "../../../features/kudos/kudo-card-types";
import type { Hashtag } from "../../../features/kudos/reference-list-queries";
import type { HeartState } from "../../../features/kudos/toggle-heart";
import { ComingSoonProvider } from "../../../lib/navigation/use-coming-soon";
import { KudoCardView, type KudoCardLabels, type KudoCardViewProps } from "./kudo-card-view";

export const comingSoon = "Sắp ra mắt";
export const viewerId = "00000000-0000-4000-8000-000000000001";

export const sender: KudoPerson = {
  id: "00000000-0000-4000-8000-000000000002",
  name: "Synthetic Sender",
  avatarUrl: "/placeholders/avatar-02.svg",
  departmentCode: "DEPT-02",
  starLevel: 3,
};

export const receiver: KudoPerson = {
  id: "00000000-0000-4000-8000-000000000003",
  name: "Synthetic Receiver",
  avatarUrl: "/placeholders/avatar-03.svg",
  departmentCode: "DEPT-03",
  starLevel: 1,
};

export const hashtags: Hashtag[] = [
  { id: 1, name: "Toàn diện" },
  { id: 5, name: "Cống hiến" },
];

// Vietnamese as in rows B.3.2, B.4.4 and C.3.6 of screen MaZUn5xHXZ; "Ẩn danh" is the default of OQ-06.
export const labels: KudoCardLabels = {
  anonymous: "Ẩn danh",
  copyLink: "Copy Link",
  viewDetail: "Xem chi tiết",
  attachment: "Ảnh đính kèm",
  starLevels: [
    "1 hoa thị: Sunner đã nhận được 10 Kudos và bắt đầu lan tỏa năng lượng ấm áp đến mọi người xung quanh.",
    "2 hoa thị: Sunner đã nhận được 20 Kudos và chứng minh sức ảnh hưởng của mình qua những hành động lan tỏa tích cực mỗi ngày.",
    "3 hoa thị: Sunner đã nhận được 50 Kudos và trở thành hình mẫu của sự công nhận, sẻ chia và lan tỏa tinh thần Sun*.",
  ],
};

const bodyText = "Synthetic body of a kudos.";

export function kudoCard(overrides: Partial<KudoCard> = {}): KudoCard {
  return {
    id: "00000000-0000-4000-9000-000000000001",
    status: "published",
    title: "Synthetic title",
    bodyText,
    bodyJson: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: bodyText }] }] },
    createdAt: "2025-12-13T10:00:00+07:00",
    isAnonymous: false,
    anonymousNickname: null,
    sender,
    receiver,
    hashtagIds: [1, 5],
    imagePaths: [],
    heartCount: 4,
    heartedByViewer: false,
    canHeart: true,
    ...overrides,
  };
}

export const anonymousCard = (nickname: string | null) =>
  kudoCard({ isAnonymous: true, anonymousNickname: nickname, sender: null });

type RenderOptions = Partial<Pick<KudoCardViewProps, "variant" | "imageUrls" | "onToggleHeart">>;

export function renderKudoCard(card: KudoCard, options: RenderOptions = {}) {
  const onToggleHeart =
    options.onToggleHeart ??
    vi.fn<KudoCardViewProps["onToggleHeart"]>(async () => ({
      ok: true,
      data: { hearted: !card.heartedByViewer, heartCount: card.heartCount + (card.heartedByViewer ? -1 : 1) },
    }));
  const onSelectHashtag = vi.fn<(hashtagId: number) => void>();
  render(
    <ComingSoonProvider message={comingSoon}>
      <KudoCardView
        card={card}
        variant={options.variant ?? "feed"}
        viewerId={viewerId}
        hashtags={hashtags}
        imageUrls={options.imageUrls ?? []}
        labels={labels}
        onToggleHeart={onToggleHeart}
        onSelectHashtag={onSelectHashtag}
      />
    </ComingSoonProvider>,
  );
  return { onToggleHeart, onSelectHashtag, user: userEvent.setup() };
}

/** The rendered card. A card is an article; the assertion is what fails while the component renders nothing. */
export function renderedCard(): HTMLElement {
  const card = screen.queryByRole("article");
  expect(card, "the kudos card is rendered as an article").not.toBeNull();
  return card as HTMLElement;
}

export function firstNamed(card: HTMLElement, role: "button" | "link" | "img", name: string | RegExp): HTMLElement {
  const found = within(card).queryAllByRole(role, { name });
  expect(found.length, `the card holds a ${role} named ${String(name)}`).toBeGreaterThan(0);
  return found[0];
}

export const countNamed = (card: HTMLElement, role: "button" | "link" | "img", name: string | RegExp) =>
  within(card).queryAllByRole(role, { name }).length;

export function heartButton(card: HTMLElement): HTMLButtonElement {
  const heart = card.querySelector<HTMLButtonElement>("button[aria-pressed]");
  expect(heart, "the heart is a button with aria-pressed").not.toBeNull();
  return heart as HTMLButtonElement;
}

/** A heart request the test settles by hand. */
export function pendingHeartRequest() {
  let settle: (result: KudoActionResult<HeartState>) => void = () => {};
  const request = new Promise<KudoActionResult<HeartState>>((resolve) => {
    settle = resolve;
  });
  const onToggleHeart = vi.fn<KudoCardViewProps["onToggleHeart"]>(() => request);
  return { onToggleHeart, settle: (result: KudoActionResult<HeartState>) => settle(result) };
}
