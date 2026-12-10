import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { CharacterItem, Item } from "@/lib/combat";
import { attackItems, canUseConsumable, categoryLabel, damageTypeLabel, hasDamage } from "@/lib/items";

const base: Item = {
  id: "i", campaign_id: "c", name: "Corda", category: "", category_type: "ferramenta", description: "",
  damage_formula: "", deals_damage: false, damage_type: "", damage_type_custom: "", consumable_mode: "manual",
  effect_description: "", crit_threshold: null, crit_multiplier: null, bonuses: [], attributes: [], properties: [], created_at: "", updated_at: "",
};
const link = (item_id: string, character_id = "a", quantity = 1): CharacterItem =>
  ({ id: `l-${item_id}-${character_id}`, campaign_id: "c", character_id, item_id, quantity, created_at: "" });
const sql = readFileSync("drizzle/migrations/0011_item_categories_damage_consumables.sql", "utf8");

describe("Items in attacks", () => {
  const rope = base, sword = { ...base, id: "s", name: "Espada", category_type: "arma", deals_damage: true, damage_formula: "1d8" };
  it("an item without damage can be selected for an attack", () => {
    expect(attackItems([rope, sword], [link("i"), link("s")], "a").map(i => i.id)).toEqual(["i", "s"]);
    expect(hasDamage(rope)).toBe(false);
  });
  it("an item with damage keeps the damage roll", () => {
    expect(hasDamage(sword)).toBe(true);
    expect(sql).toMatch(/CASE WHEN it\.deals_damage THEN coalesce\(it\.damage_formula,''\) ELSE '' END/);
  });
  it("an item not linked to the attacker cannot be selected", () => {
    expect(attackItems([rope, sword], [link("s", "b")], "a")).toEqual([]);
    expect(sql).toContain("Este item não está na ficha do atacante");
  });
});

describe("Manual consumables", () => {
  const potion = { ...base, id: "p", category_type: "consumivel", effect_description: "Cura leve" };
  it("players use only their own character's items; the mestra keeps access", () => {
    expect(canUseConsumable(potion, link("p"), "u1", "u1", false)).toBe(true);
    expect(canUseConsumable(potion, link("p"), "u2", "u1", false)).toBe(false);
    expect(canUseConsumable(potion, link("p"), "u2", "m", true)).toBe(true);
    expect(sql).toContain("Você só pode usar itens dos seus personagens");
  });
  it("automatic effects are not usable yet and non-consumables are not used", () => {
    expect(canUseConsumable({ ...potion, consumable_mode: "automatic" }, link("p"), "u1", "u1", false)).toBe(false);
    expect(canUseConsumable(base, link("i"), "u1", "u1", false)).toBe(false);
  });
  it("use removes one unit once, under a row lock, with an idempotent history entry", () => {
    expect(sql).toMatch(/FROM public\.character_items WHERE id=_link FOR UPDATE/);
    expect(sql).toContain("remaining:=l.quantity-1");
    expect(sql).toMatch(/SELECT \* INTO r FROM public\.dice_rolls WHERE id=_request;\s*IF FOUND THEN/);
    expect(sql).toContain("'item_use'");
  });
});

describe("Legacy items", () => {
  it("keep their formula as damage and their free category as a custom label", () => {
    expect(sql).toContain("SET deals_damage = (damage_formula <> '')");
    expect(categoryLabel({ category_type: "outro", category: "Relíquia" })).toBe("Relíquia");
    expect(categoryLabel({ category_type: "arma", category: "" })).toBe("Arma");
    expect(damageTypeLabel({ damage_type: "outro", damage_type_custom: "Sônico" })).toBe("Sônico");
  });
});
