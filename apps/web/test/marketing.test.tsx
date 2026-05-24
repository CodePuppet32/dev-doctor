import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import MarketingPage from "../app/page";

beforeEach(() => {
  class MockIntersectionObserver {
    readonly root = null;
    readonly rootMargin = "";
    readonly thresholds: ReadonlyArray<number> = [];

    disconnect() {}
    observe() {}
    takeRecords(): IntersectionObserverEntry[] {
      return [];
    }
    unobserve() {}
  }

  class MockResizeObserver {
    disconnect() {}
    observe() {}
    unobserve() {}
  }

  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
  vi.stubGlobal("ResizeObserver", MockResizeObserver);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("marketing page", () => {
  it("renders the landing page navigation and primary CTA", () => {
    render(<MarketingPage />);

    expect(screen.getByRole("navigation", { name: "Primary" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Product" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Try the CLI" })).toHaveProperty(
      "hash",
      "#quickstart",
    );
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Make every repo setup-clean.",
      }),
    ).toBeTruthy();
  });

  it("starts the interactive mocked run from the hero", () => {
    render(<MarketingPage />);

    const runButton = screen.getAllByRole("button", { name: "Run check" })[0]!;
    fireEvent.click(runButton);

    expect(screen.getByRole("button", { name: "Running..." })).toBeTruthy();
    expect(
      screen.getAllByText("$ devdoctor check --profile api --no-upload").length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText("Collecting sanitized evidence").length,
    ).toBeGreaterThan(0);
  });

  it("expands premium interactive cards", () => {
    render(<MarketingPage />);

    const featureButton = screen.getByRole("button", {
      name: /Expand Provider-based stack detection/,
    });
    fireEvent.click(featureButton);

    expect(featureButton.getAttribute("aria-expanded")).toBe("true");
    expect(
      screen.getByText(/Provider-based detection lets each stack own/),
    ).toBeTruthy();
  });

  it("renders pricing tiers and privacy claims", () => {
    render(<MarketingPage />);

    expect(screen.getByRole("heading", { name: "Starter" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Pro" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Enterprise" })).toBeTruthy();
    expect(screen.getAllByText(/No remote execution/).length).toBeGreaterThan(
      0,
    );
    expect(screen.getByText(/Secrets, env values, DSNs, tokens/)).toBeTruthy();
  });

  it("toggles FAQ answers with keyboard-accessible buttons", () => {
    render(<MarketingPage />);

    const button = screen.getByRole("button", {
      name: /Does DevDoctor upload secrets/,
    });
    const panelId = button.getAttribute("aria-controls") ?? "";
    const panel = document.getElementById(panelId);

    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(panel?.hasAttribute("hidden")).toBe(true);

    fireEvent.click(button);

    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(panel?.hasAttribute("hidden")).toBe(false);
  });
});
