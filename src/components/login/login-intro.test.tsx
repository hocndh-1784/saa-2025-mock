// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { LoginIntro } from "./login-intro";

const logoSrc = "/placeholders/logo.svg";

afterEach(cleanup);

describe("LoginIntro", () => {
  it("shows the brand logo with its accessible name", () => {
    render(<LoginIntro logoSrc={logoSrc} />);

    const logo = screen.getByRole("img", { name: "Sun* Annual Awards 2025" });
    expect(logo.getAttribute("src")).toBe(logoSrc);
  });

  it("shows the subtitle and the tagline", () => {
    render(<LoginIntro logoSrc={logoSrc} />);

    expect(screen.getByText("Bắt đầu hành trình của bạn cùng SAA 2025.")).toBeTruthy();
    expect(screen.getByText("Đăng nhập để khám phá!")).toBeTruthy();
  });

  it("shows one login button named LOGIN With Google that submits nothing", () => {
    render(<LoginIntro logoSrc={logoSrc} />);

    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(1);
    expect(screen.getByRole("button", { name: "LOGIN With Google" }).getAttribute("type")).toBe(
      "button",
    );
  });

  it("shows the copyright line", () => {
    render(<LoginIntro logoSrc={logoSrc} />);

    expect(screen.getByText("Bản quyền thuộc về Sun* © 2025")).toBeTruthy();
  });
});
