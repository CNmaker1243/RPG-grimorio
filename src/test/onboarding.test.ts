import { describe, expect, it } from "vitest";
import { setupSteps } from "@/lib/setup";
import { combatActor, combatSteps } from "@/lib/combat";

const base = { campaign: { max_characters_per_player: 1 }, members: [{ role: "mestra", max_characters: null }], templates: [], skills: [], templateLimits: [], items: [] };
const state = (d: Parameters<typeof setupSteps>[0]) => Object.fromEntries(setupSteps(d).map((s) => [s.key, s.done]));

describe("Campaign preparation checklist", () => {
  it("a brand-new campaign has no step done", () => {
    expect(Object.values(state(base)).some(Boolean)).toBe(false);
  });
  it("marks steps only from existing data", () => {
    const s = state({
      ...base,
      campaign: { max_characters_per_player: 3 },
      members: [...base.members, { role: "jogador", max_characters: null }],
      templates: [{ fields: [{ id: "a", name: "Força", kind: "attribute" }] }],
      skills: [{}],
      items: [{}],
    });
    expect(s).toEqual({ configuracoes: true, modelos: true, pericias: true, itens: true, convites: true });
  });
  it("skills without any attribute field do not complete attributes and skills", () => {
    expect(state({ ...base, templates: [{ fields: [{ id: "n", name: "Notas", kind: "text" }] }], skills: [{}] })["pericias"]).toBe(false);
  });
});

const cb = (status: string, extra: Partial<Parameters<typeof combatSteps>[0]> = {}) =>
  Object.fromEntries(combatSteps({ status, defender_attribute_name: null, defense_highest: null, damage_formula: "1d6", ...extra }).map((s) => [s.key, s.state]));

describe("Combat flow", () => {
  it("awaiting defense attribute: future steps are not done", () => {
    expect(cb("awaiting_defense_attribute")).toMatchObject({ ataque: "done", atributo: "current", defesa: "todo", resultado: "todo" });
    expect(combatActor("awaiting_defense_attribute")).toBe("mestra");
  });
  it("full tie shows comparison as current and the attacker acts", () => {
    expect(cb("awaiting_reroll", { defender_attribute_name: "Agi", defense_highest: 18 })).toMatchObject({ defesa: "done", comparacao: "current", dano: "todo" });
    expect(combatActor("awaiting_reroll")).toBe("atacante");
  });
  it("defender win skips damage", () => {
    expect(cb("defender_won", { defender_attribute_name: "Agi", defense_highest: 18 })).toMatchObject({ dano: "skipped", resultado: "done" });
  });
  it("attacker win with damage waits for damage; without damage it is finished", () => {
    expect(cb("attacker_won", { defender_attribute_name: "Agi", defense_highest: 3 })).toMatchObject({ dano: "current", resultado: "todo" });
    expect(cb("attacker_won", { defender_attribute_name: "Agi", defense_highest: 3, damage_formula: "" })).toMatchObject({ dano: "skipped", resultado: "done" });
  });
});
