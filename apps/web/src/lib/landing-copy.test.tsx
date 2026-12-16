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
    expect(landingCopy.en.features.items).toHaveLength(9);
    expect(landingCopy.id.features.items).toHaveLength(landingCopy.en.features.items.length);
    expect(landingCopy.en.pricing.paidFeatures).toHaveLength(
      landingCopy.id.pricing.paidFeatures.length,
    );
    expect(Object.keys(landingCopy.en.pricing.planDescriptions)).toEqual(
      Object.keys(landingCopy.id.pricing.planDescriptions),
    );
    expect(landingCopy.en.faq.items).toHaveLength(12);
    expect(landingCopy.id.faq.items).toHaveLength(12);
    expect(landingCopy.en.useCases.items).toHaveLength(4);
    expect(landingCopy.id.useCases.items).toHaveLength(4);
    expect(Object.keys(landingCopy.en.pilot.planOptions)).toEqual(
      Object.keys(landingCopy.id.pilot.planOptions),
    );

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

  it("keeps developer jargon and unlaunched self-serve promises off the landing page", () => {
    const serialized = JSON.stringify(landingCopy);
    expect(serialized).not.toMatch(/tenant_id|haversine|crud|otoritatif/i);
    expect(serialized).not.toMatch(/\bMAU\b|\bPII\b/);
    expect(serialized).not.toMatch(
      /tanpa kartu kredit|no credit card|daftar sendiri|sign up yourself/i,
    );
    expect(serialized).not.toMatch(/aktif otomatis|activate automatically/i);
    expect(serialized).not.toMatch(/Rp 20(rb|K)/);
  });
});

describe("LandingView & PrivacyPolicyView", () => {
  it("renders landing page with billing-cycle toggle and privacy link", () => {
    render(
      <Providers>
        <LandingView />
      </Providers>,
    );

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /Attendance & Leave Approvals Without Excel/i,
      }),
    ).toBeTruthy();

    expect(
      screen.getByRole("heading", { level: 2, name: "Transparent per-employee pricing" }),
    ).toBeTruthy();
    expect(screen.getByText("Save Rp 600K/year")).toBeTruthy();
    expect(screen.getByText("Save Rp 1.2M/year")).toBeTruthy();
    expect(screen.getByText("Most Popular")).toBeTruthy();

    // Pricing buttons lead to the pilot form and preselect their plan.
    const growthCta = screen.getByRole("link", {
      name: "Request 14-Day Guided Pilot for the Growth plan",
    });
    expect(growthCta.getAttribute("href")).toBe("#pilot-form");
    fireEvent.click(growthCta);
    expect((screen.getByLabelText("Plan of interest") as HTMLSelectElement).value).toBe("growth");
    fireEvent.click(screen.getByRole("link", { name: /for the Free plan/ }));
    expect((screen.getByLabelText("Plan of interest") as HTMLSelectElement).value).toBe("gratis");

    fireEvent.click(screen.getByRole("button", { name: "Monthly" }));
    expect(screen.getByRole("button", { name: "Monthly" }).getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(screen.getByText("Rp 1.250.000/mo for 50 employees")).toBeTruthy();
    expect(screen.queryByText("Save Rp 600K/year")).toBeNull();

    const roiLink = screen.getByRole("link", { name: /Open siHR ROI Calculator/ });
    expect(roiLink.getAttribute("target")).toBe("_blank");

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
