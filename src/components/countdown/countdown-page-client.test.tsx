// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CountdownPageClient } from "./countdown-page-client";

// Screen 8PJQswPZmU, rows 0.2 and 1 to 3. The start comes from one read of
// GET /api/event-start; `serverNow` in that answer corrects the device clock.

const { replace } = vi.hoisted(() => ({ replace: vi.fn<(href: string) => void>() }));
const router = { replace };
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const title = "Sự kiện sẽ bắt đầu sau";
const secondMs = 1_000;
const minuteMs = 60 * secondMs;
const dayMs = 24 * 60 * minuteMs;
const serverNow = new Date("2025-12-20T03:00:00.000Z");
const fetchMock = vi.fn<(input: string) => Promise<Response>>();

const answerWith = (msUntilStart: number) =>
  fetchMock.mockImplementation(async () =>
    Response.json({
      startsAt: new Date(serverNow.getTime() + msUntilStart).toISOString(),
      serverNow: serverNow.toISOString(),
    }),
  );

const wait = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

async function openPage() {
  const view = render(<CountdownPageClient title={title} />);
  await wait(0);
  return view;
}

/** The assertion is what fails while the component renders nothing. */
function blocks(): string {
  const timer = screen.queryByRole("timer");
  expect(timer, "the countdown is a timer").not.toBeNull();
  return (timer?.textContent ?? "").replace(/\s+/g, "");
}

beforeEach(() => {
  vi.useFakeTimers();
  // The device is three days ahead of the server in every test.
  vi.setSystemTime(new Date(serverNow.getTime() + 3 * dayMs));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("CountdownPageClient before the start (CD-2, CD-3)", () => {
  it("shows the title and the time left by the server's clock", async () => {
    answerWith(5 * dayMs + 23 * 60 * minuteMs + 8 * minuteMs + 30 * secondMs);

    await openPage();

    expect(screen.queryByRole("heading", { level: 1, name: title })).not.toBeNull();
    expect(blocks()).toBe("05DAYS23HOURS08MINUTES");
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe("/api/event-start");
  });

  it("caps the days at 99", async () => {
    answerWith(250 * dayMs + 30 * secondMs);

    await openPage();

    expect(blocks()).toBe("99DAYS00HOURS00MINUTES");
  });

  it("changes the minute within a second of its end, as a page that refreshes every second does", async () => {
    answerWith(2 * minuteMs + 1.5 * secondMs);
    await openPage();
    expect(blocks()).toBe("00DAYS00HOURS02MINUTES");

    await wait(3 * secondMs);

    expect(blocks()).toBe("00DAYS00HOURS01MINUTES");
  });
});

describe("CountdownPageClient at the start (CD-4)", () => {
  it("goes to the homepage once when the time is up, and not before", async () => {
    answerWith(10 * secondMs);
    await openPage();
    expect(blocks()).toBe("00DAYS00HOURS00MINUTES");

    await wait(8 * secondMs);
    expect(replace, "less than a minute is left, but the start has not come").not.toHaveBeenCalled();

    await wait(4 * secondMs);
    expect(replace.mock.calls).toEqual([["/"]]);

    await wait(10 * secondMs);
    expect(replace, "the page does not ask again").toHaveBeenCalledTimes(1);
  });

  it("goes to the homepage at once when the start has already passed", async () => {
    answerWith(-minuteMs);

    await openPage();
    await wait(secondMs);

    expect(replace.mock.calls).toEqual([["/"]]);
  });
});

describe("CountdownPageClient without an answer (CD-6)", () => {
  it.each<[string, () => Promise<Response>]>([
    ["the request fails", () => Promise.reject(new TypeError("Failed to fetch"))],
    ["the server answers 500", async () => new Response("", { status: 500 })],
    ["the answer is no event start", async () => Response.json({ startsAt: "not a date" })],
  ])("shows 00 and stays on the page when %s", async (_label, answer) => {
    fetchMock.mockImplementation(answer);

    await openPage();
    await wait(5 * secondMs);

    expect(fetchMock).toHaveBeenCalled();
    expect(blocks()).toBe("00DAYS00HOURS00MINUTES");
    expect(replace).not.toHaveBeenCalled();
  });
});

describe("CountdownPageClient clean-up", () => {
  it("leaves no timer running after it is removed from the page", async () => {
    answerWith(dayMs);
    const { unmount } = await openPage();
    expect(blocks()).toBe("01DAYS00HOURS00MINUTES");

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});
