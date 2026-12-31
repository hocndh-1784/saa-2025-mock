// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useSecretBoxOpening } from "./use-secret-box-opening";

// What the browser tests cannot reach: a dialog closed or opened again while the server is still answering (SB-2, SB-6).

type OpenBox = Parameters<typeof useSecretBoxOpening>[1];
type OpenBoxAnswer = Awaited<ReturnType<OpenBox>>;

const messages = { notSignedIn: "sign in", profileRequired: "no profile", unexpected: "unexpected" };
const stayGold: OpenBoxAnswer = { ok: true, data: { badgeName: "Stay Gold", boxesLeft: 1 } };

function startHook() {
  const answers: Array<{ resolve: (answer: OpenBoxAnswer) => void; reject: (reason: Error) => void }> = [];
  const openBox = vi.fn<OpenBox>(() => new Promise((resolve, reject) => answers.push({ resolve, reject })));
  const onAnswer = vi.fn<() => void>();
  const view = renderHook(({ isShown }) => useSecretBoxOpening(isShown, openBox, messages, onAnswer), {
    initialProps: { isShown: true },
  });
  return { ...view, answers, openBox, onAnswer };
}

afterEach(cleanup);

describe("useSecretBoxOpening", () => {
  it("sends one request for two calls in the same moment, and another only after the answer", async () => {
    const { result, answers, openBox } = startHook();

    act(() => {
      void result.current.openOne();
      void result.current.openOne();
    });
    expect(openBox).toHaveBeenCalledTimes(1);
    expect(result.current.isOpening).toBe(true);
    await act(async () => answers[0].resolve(stayGold));

    expect(result.current.isOpening).toBe(false);
    expect(result.current.answer).toEqual({ boxesLeft: 1, receivedBadge: "Stay Gold", errorMessage: null });
    act(() => void result.current.openOne());
    expect(openBox).toHaveBeenCalledTimes(2);
  });

  it("stays locked while closed and shows no badge of a dialog that was closed, but refreshes the page", async () => {
    const { result, rerender, answers, openBox, onAnswer } = startHook();
    act(() => void result.current.openOne());

    rerender({ isShown: false });
    act(() => void result.current.openOne());
    expect(openBox).toHaveBeenCalledTimes(1);
    await act(async () => answers[0].resolve(stayGold));

    expect(result.current.answer.receivedBadge).toBeNull();
    expect(onAnswer).toHaveBeenCalledTimes(1);
  });

  it("keeps the last badge and count, reports the error and refreshes the page when an answer is lost", async () => {
    const { result, answers, onAnswer } = startHook();
    act(() => void result.current.openOne());
    await act(async () => answers[0].resolve(stayGold));
    act(() => void result.current.openOne());

    await act(async () => answers[1].reject(new TypeError("Failed to fetch")));

    expect(result.current.answer).toEqual({ boxesLeft: 1, receivedBadge: "Stay Gold", errorMessage: "unexpected" });
    expect(result.current.isOpening).toBe(false);
    expect(onAnswer).toHaveBeenCalledTimes(2);
  });
});
