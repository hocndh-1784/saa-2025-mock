// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CountdownTiles } from "./countdown-tiles";

// Homepage rows B1, B1.2 and B1.3.1 to B1.3.3. The labels are the frame text.

const now = new Date("2025-12-20T10:00:30.000Z");
const minuteMs = 60_000;
const afterNow = (ms: number) => new Date(now.getTime() + ms);
const fiveDaysThreeHoursEightMinutesAndAHalf = ((5 * 24 + 3) * 60 + 8) * minuteMs + 30_000;

const tilesText = () => (screen.getByRole("timer").textContent ?? "").replace(/\s+/g, "");
const comingSoonLabel = () => screen.queryByText("Coming soon");
const wait = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(now);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("CountdownTiles before the start (HP-1)", () => {
  it("shows the time left as days, hours and minutes with the Coming soon label", () => {
    render(<CountdownTiles startsAt={afterNow(fiveDaysThreeHoursEightMinutesAndAHalf)} />);

    expect(tilesText()).toContain("05DAYS03HOURS08MINUTES");
    expect(comingSoonLabel()).not.toBeNull();
  });

  it("pads every part to two digits", () => {
    render(<CountdownTiles startsAt={afterNow(2 * minuteMs + 10_000)} />);

    expect(tilesText()).toContain("00DAYS00HOURS02MINUTES");
  });

  it("keeps the minute until it has fully passed", () => {
    render(<CountdownTiles startsAt={afterNow(fiveDaysThreeHoursEightMinutesAndAHalf)} />);

    wait(30_000);

    expect(tilesText()).toContain("05DAYS03HOURS08MINUTES");
  });

  it("moves to the next minute after one minute", () => {
    render(<CountdownTiles startsAt={afterNow(fiveDaysThreeHoursEightMinutesAndAHalf)} />);

    wait(minuteMs);

    expect(tilesText()).toContain("05DAYS03HOURS07MINUTES");
  });

  it("carries a change of hour and day into the other tiles", () => {
    render(<CountdownTiles startsAt={afterNow(24 * 60 * minuteMs + 30_000)} />);
    expect(tilesText()).toContain("01DAYS00HOURS00MINUTES");

    wait(minuteMs);

    expect(tilesText()).toContain("00DAYS23HOURS59MINUTES");
  });
});

describe("CountdownTiles at and after the start (HP-2)", () => {
  it("reaches 00 and hides Coming soon when the start passes while the page is open", () => {
    render(<CountdownTiles startsAt={afterNow(minuteMs + 30_000)} />);
    expect(tilesText()).toContain("00DAYS00HOURS01MINUTES");
    expect(comingSoonLabel()).not.toBeNull();

    wait(2 * minuteMs);

    expect(tilesText()).toContain("00DAYS00HOURS00MINUTES");
    expect(comingSoonLabel()).toBeNull();
  });

  it("shows 00 without Coming soon exactly at the start", () => {
    render(<CountdownTiles startsAt={now} />);

    expect(tilesText()).toContain("00DAYS00HOURS00MINUTES");
    expect(comingSoonLabel()).toBeNull();
  });

  it("shows 00 and never a negative number long after the start", () => {
    render(<CountdownTiles startsAt={afterNow(-400 * 24 * 60 * minuteMs)} />);

    expect(tilesText()).toContain("00DAYS00HOURS00MINUTES");
    expect(tilesText()).not.toContain("-");
    expect(comingSoonLabel()).toBeNull();
  });

  it("treats a missing start as already started and still renders", () => {
    render(<CountdownTiles startsAt={null} />);

    expect(tilesText()).toContain("00DAYS00HOURS00MINUTES");
    expect(comingSoonLabel()).toBeNull();
  });
});

describe("CountdownTiles clean-up", () => {
  it("leaves no timer running after it is removed from the page", () => {
    const { unmount } = render(<CountdownTiles startsAt={afterNow(fiveDaysThreeHoursEightMinutesAndAHalf)} />);
    expect(screen.getByRole("timer")).toBeTruthy();

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});
