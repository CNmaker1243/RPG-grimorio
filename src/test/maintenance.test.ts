import { describe, expect, it } from "vitest";
import { integerInRange } from "@/lib/validation";
import { validSheetDraft, type Skill } from "@/lib/sheets";
import { validCombinedQuantities } from "@/lib/dice";

describe("Maintenance numeric guards", () => {
  it("rejects cleared, negative and oversized attributes while retaining zero", () => {
    const fields = [{ id: "strength", name: "Strength", kind: "attribute" as const }];
    for (const value of [NaN, -1, 101, 1.5, ""]) {
      expect(validSheetDraft({ values: { strength: value }, skills: {} }, fields, [])).toBe(false);
    }
    expect(validSheetDraft({ values: { strength: 0 }, skills: {} }, fields, [])).toBe(true);
    expect(validSheetDraft({ values: { strength: 100 }, skills: {} }, fields, [])).toBe(true);
  });
  it("respects a skill maximum of five", () => {
    const skill: Skill = { id: "skill", template_id: "template", name: "Skill", description: "", attribute_id: "strength", max_level: 5 };
    expect(validSheetDraft({ values: {}, skills: { skill: 5 } }, [], [skill])).toBe(true);
    for (const value of [6, NaN, -1]) expect(validSheetDraft({ values: {}, skills: { skill: value } }, [], [skill])).toBe(false);
  });
  it("does not silently drop negative or cleared combined quantities", () => {
    expect(validCombinedQuantities({ 6: 2, 8: 0 })).toBe(true);
    expect(validCombinedQuantities({ 6: 2, 8: -1 })).toBe(false);
    expect(validCombinedQuantities({ 6: 2, 8: NaN })).toBe(false);
  });
  it("enforces item quantities from one through 9999", () => {
    expect(integerInRange(1, 1, 9999)).toBe(true);
    expect(integerInRange(9999, 1, 9999)).toBe(true);
    for (const value of [0, 10000, NaN, 1.5]) expect(integerInRange(value, 1, 9999)).toBe(false);
  });
});