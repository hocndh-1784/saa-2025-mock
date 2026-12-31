// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { AppModalProvider, useAppModals } from "./app-modal-context";

function ModalControls() {
  const { openModal, open, close } = useAppModals();
  return (
    <>
      <output>{openModal ?? "none"}</output>
      <button type="button" onClick={() => open("compose")}>
        compose
      </button>
      <button type="button" onClick={() => open("rules")}>
        rules
      </button>
      <button type="button" onClick={close}>
        close
      </button>
    </>
  );
}

const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const openModalName = () => screen.getByRole("status").textContent;

afterEach(cleanup);

describe("app modal state", () => {
  it("starts with no modal open", () => {
    render(<ModalControls />, { wrapper: AppModalProvider });

    expect(openModalName()).toBe("none");
  });

  it("opens one modal, replaces it with another, and closes", () => {
    render(<ModalControls />, { wrapper: AppModalProvider });

    click("compose");
    expect(openModalName()).toBe("compose");

    click("rules");
    expect(openModalName()).toBe("rules");

    click("close");
    expect(openModalName()).toBe("none");
  });
});
