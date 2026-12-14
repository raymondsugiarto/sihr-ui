import { describe, expect, it } from "vitest";
import type { EmployeeOutput, TemplateOutput } from "@hr/api/merchant";
import { summarizeDays } from "./attendance-summary";
import { precheckEmployeeCsv, parseCsvLine } from "./csv";
import { employeeToValues, emptyEmployeeValues, valuesToEmployeeInput } from "./employee-form";
import { haversineMeters, roundCoord } from "./geo";
import { resizeDays, templateToValues, valuesToTemplateInput } from "./template-form";

describe("employee form mapping", () => {
  it("round-trips nulls as empty strings and defaults the primary location", () => {
    const out: EmployeeOutput = {
      id: "e1",
      employeeNumber: "E1",
      fullName: "Budi",
      email: "",
      phone: "",
      hasPhoto: false,
      gender: "",
      birthDate: null,
      address: "",
      emergencyContact: { name: "", phone: "", relation: "" },
      departmentId: null,
      positionId: null,
      managerId: null,
      workLocationIds: ["w1", "w2"],
      primaryWorkLocationId: null,
      joinDate: "2026-01-05",
      employmentType: "contract",
      status: "active",
      terminationDate: null,
      createdAt: "",
      updatedAt: "",
    };
    const v = employeeToValues(out);
    expect(v.birthDate).toBe("");
    expect(v.departmentId).toBe("");
    const input = valuesToEmployeeInput(v);
    expect(input.primaryWorkLocationId).toBe("w1");
    expect(input.workLocationIds).toEqual(["w1", "w2"]);
  });

  it("starts new employees as active permanent staff joining today", () => {
    const v = emptyEmployeeValues("2026-11-30");
    expect(v).toMatchObject({
      joinDate: "2026-11-30",
      employmentType: "permanent",
      status: "active",
    });
  });
});

describe("template form mapping", () => {
  it("resizes the cycle and drops unassigned days on save", () => {
    const days = resizeDays([{ dayIndex: 0, type: "shift", shiftId: "s1" }], 3);
    expect(days.map((d) => d.type)).toEqual(["shift", "none", "none"]);
    const input = valuesToTemplateInput({ name: "T", description: "", cycleDays: 3, days });
    expect(input.days).toEqual([{ dayIndex: 0, type: "shift", shiftId: "s1" }]);
    expect(input.description).toBeUndefined();
  });

  it("loads templates with unlisted days as unassigned", () => {
    const tpl: TemplateOutput = {
      id: "t",
      name: "Weekly",
      description: "",
      cycleDays: 7,
      days: [{ dayIndex: 5, type: "day_off", shiftId: null }],
      createdAt: "",
      updatedAt: "",
    };
    const v = templateToValues(tpl);
    expect(v.days).toHaveLength(7);
    expect(v.days[5]).toEqual({ dayIndex: 5, type: "day_off", shiftId: "" });
    expect(v.days[0]?.type).toBe("none");
  });
});

describe("CSV precheck", () => {
  it("parses quoted cells", () => {
    expect(parseCsvLine('a,"b, c","d ""e"""')).toEqual(["a", "b, c", 'd "e"']);
  });

  it("reports missing required columns and counts rows", () => {
    const r = precheckEmployeeCsv("﻿employeeNumber,fullName,foo\nE1,Budi,x\n\n");
    expect(r.dataRows).toBe(1);
    expect(r.missingRequired).toEqual(["joinDate", "employmentType"]);
    expect(r.unknownColumns).toEqual(["foo"]);
  });
});

describe("attendance summary", () => {
  it("counts present, late, absent and pending days", () => {
    expect(
      summarizeDays([
        { status: "present", isLate: true },
        { status: "present", isLate: false },
        { status: "absent", isLate: false },
        { status: "pending_approval", isLate: false },
      ]),
    ).toEqual({ present: 2, late: 1, absent: 1, pending: 1, scheduled: 0 });
  });
});

describe("geo", () => {
  it("rounds coordinates and computes Haversine distance", () => {
    expect(roundCoord(-6.1753924999)).toBe(-6.175392);
    const d = haversineMeters(
      { lat: -6.175392, lng: 106.827153 },
      { lat: -6.176292, lng: 106.827153 },
    );
    expect(Math.round(d)).toBe(100);
  });
});
