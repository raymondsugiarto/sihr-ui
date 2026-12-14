import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { LandingView } from "@/components/landing/landing-view";
import { Providers } from "@/components/providers";
import { PrivacyPolicyView } from "@/components/privacy/privacy-policy-view";
import { landingCopy, privacyCopy } from "./landing-copy";

beforeAll(() => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

afterEach(() => {
  cleanup();
});

describe("siHR bilingual content & PRD guardrails", () => {
  it("keeps EN and ID structural parity across landing and privacy content", () => {
    expect(landingCopy.en.portals.items).toHaveLength(3);
    expect(landingCopy.id.portals.items).toHaveLength(3);
    expect(landingCopy.en.features.items.length).toBeGreaterThan(20);
    expect(landingCopy.id.features.items).toHaveLength(landingCopy.en.features.items.length);
    expect(landingCopy.en.pricing.tiers).toHaveLength(3);
    expect(landingCopy.id.pricing.tiers).toHaveLength(3);
    expect(landingCopy.en.faq.items).toHaveLength(6);
    expect(landingCopy.id.faq.items).toHaveLength(6);

    expect(privacyCopy.en.sections).toHaveLength(8);
    expect(privacyCopy.id.sections).toHaveLength(8);
    expect(privacyCopy.en.dataTableRows).toHaveLength(7);
    expect(privacyCopy.id.dataTableRows).toHaveLength(7);
  });

  it("does not claim out-of-range clock-in photo capture or background GPS tracking", () => {
    const serialized = JSON.stringify({ landingCopy, privacyCopy });
    expect(serialized).not.toMatch(/optional photo|foto opsional/i);
    expect(serialized).toContain("ACCESS_BACKGROUND_LOCATION");
  });
});

describe("LandingView & PrivacyPolicyView", () => {
  it("renders landing page with currency toggle and privacy link", () => {
    render(
      <Providers>
        <LandingView />
      </Providers>,
    );

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /Replace Attendance Spreadsheets/i,
      }),
    ).toBeTruthy();

    const usdButton = screen.getByRole("button", { name: "USD" });
    fireEvent.click(usdButton);
    expect(screen.getByText("$25 / mo")).toBeTruthy();

    const privacyLinks = screen.getAllByRole("link", { name: /Privacy/i });
    expect(privacyLinks.length).toBeGreaterThan(0);
  });

  it("renders bilingual privacy policy and switches to Indonesian", () => {
    render(
      <Providers>
        <PrivacyPolicyView />
      </Providers>,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Privacy Policy — siHR" })).toBeTruthy();

    const idButton = screen.getByRole("button", { name: /^id$/i });
    fireEvent.click(idButton);

    expect(
      screen.getByRole("heading", { level: 1, name: "Kebijakan Privasi — siHR" }),
    ).toBeTruthy();
  });
});
