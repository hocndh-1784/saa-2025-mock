// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { awaitArrivalAtTop, forgetAwaitedArrival } from "../../lib/navigation/arrival-at-top-of-page";
import { TopOfPageOnArrival } from "./top-of-page-on-arrival";

const openPage = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("next/navigation", () => ({ usePathname: () => openPage.pathname }));

function renderOn(pathname: string) {
  openPage.pathname = pathname;
  window.history.replaceState(null, "", pathname);
  const { rerender } = render(<TopOfPageOnArrival />);
  return (nextPathname: string, hash = "") => {
    openPage.pathname = nextPathname;
    window.history.replaceState(null, "", `${nextPathname}${hash}`);
    rerender(<TopOfPageOnArrival />);
  };
}

beforeEach(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  forgetAwaitedArrival();
  vi.restoreAllMocks();
});

describe("top of the page on arrival (CM-9, HP-3, AW-4)", () => {
  it("opens the page a route link led to at its top, without animation", () => {
    const arriveAt = renderOn("/awards");

    awaitArrivalAtTop("/");
    arriveAt("/");

    expect(window.scrollTo).toHaveBeenCalledTimes(1);
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  });

  it("leaves a page alone when it opens", () => {
    renderOn("/awards");

    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it("leaves a page alone when no route link led to it, as on back and forward", () => {
    const arriveAt = renderOn("/awards");

    arriveAt("/");

    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it("leaves the page alone when the visitor went back instead of arriving", () => {
    const arriveAt = renderOn("/awards");

    awaitArrivalAtTop("/");
    window.dispatchEvent(new PopStateEvent("popstate"));
    arriveAt("/");

    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it("leaves an address with a hash to its own target", () => {
    const arriveAt = renderOn("/");

    awaitArrivalAtTop("/awards");
    arriveAt("/awards", "#best-manager");

    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it("drops the wait when the visitor arrives somewhere else", () => {
    const arriveAt = renderOn("/");

    awaitArrivalAtTop("/awards");
    arriveAt("/login");
    arriveAt("/awards");

    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it("moves the page once for one followed link", () => {
    const arriveAt = renderOn("/awards");

    awaitArrivalAtTop("/");
    arriveAt("/");
    arriveAt("/awards");
    arriveAt("/");

    expect(window.scrollTo).toHaveBeenCalledTimes(1);
  });

  it("stops listening to the history once it is gone", () => {
    renderOn("/awards");
    cleanup();

    awaitArrivalAtTop("/");
    window.dispatchEvent(new PopStateEvent("popstate"));
    renderOn("/");

    expect(window.scrollTo).toHaveBeenCalledTimes(1);
  });
});
