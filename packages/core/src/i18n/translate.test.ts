import { describe, expect, it } from "vitest";
import { en } from "./en";
import { id } from "./id";
import { createTranslator, interpolate, missingKeys } from "./translate";

describe("i18n", () => {
  it("interpolates placeholders", () => {
    expect(interpolate("Page {page} of {pages}", { page: 2, pages: 5 })).toBe("Page 2 of 5");
    expect(interpolate("Hello {name}", {})).toBe("Hello {name}");
  });

  it("translates to Indonesian and falls back to English for missing keys", () => {
    const t = createTranslator("id");
    expect(t("common.save")).toBe("Simpan");
    expect(t("nav.employees")).toBe("Karyawan");
    const untranslated = missingKeys("id")[0];
    if (untranslated) expect(t(untranslated)).toBe(en[untranslated]);
  });

  it("has no Indonesian key that does not exist in English", () => {
    const keys = new Set(Object.keys(en));
    expect(Object.keys(id).filter((k) => !keys.has(k))).toEqual([]);
  });

  it("keeps the same placeholders in translations", () => {
    const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    for (const [k, v] of Object.entries(id)) {
      expect(vars(v ?? ""), k).toEqual(vars(en[k as keyof typeof en]));
    }
  });
});
