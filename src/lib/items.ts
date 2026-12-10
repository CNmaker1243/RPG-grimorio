import type { CharacterItem, Item } from "@/lib/combat";

export const ITEM_CATEGORIES = [
  ["arma", "Arma"],
  ["armadura", "Armadura"],
  ["consumivel", "Consumível"],
  ["ferramenta", "Ferramenta"],
  ["acessorio", "Acessório"],
  ["equipamento", "Equipamento"],
  ["outro", "Outro"],
] as const;
export type CategoryType = (typeof ITEM_CATEGORIES)[number][0];

export const DAMAGE_TYPES = [
  ["cortante", "Cortante"],
  ["perfurante", "Perfurante"],
  ["impacto", "Impacto"],
  ["fogo", "Fogo"],
  ["gelo", "Gelo"],
  ["eletrico", "Elétrico"],
  ["veneno", "Veneno"],
  ["magico", "Mágico"],
  ["outro", "Outro"],
] as const;

export const COMMON_FORMULAS = ["1d4", "1d6", "1d8", "1d10", "1d12", "1d20"] as const;

type ItemLike = Pick<Item, "category_type" | "category" | "deals_damage" | "damage_formula" | "damage_type" | "damage_type_custom" | "consumable_mode">;

/** Display label; "Outro" shows the custom name typed by the mestra. Classification only — no rules attached. */
export function categoryLabel(i: Pick<Item, "category_type" | "category">) {
  if (i.category_type === "outro") return i.category || "Outro";
  return ITEM_CATEGORIES.find(([k]) => k === i.category_type)?.[1] ?? "Outro";
}
export function damageTypeLabel(i: Pick<Item, "damage_type" | "damage_type_custom">) {
  if (!i.damage_type) return "";
  if (i.damage_type === "outro") return i.damage_type_custom || "Outro";
  return DAMAGE_TYPES.find(([k]) => k === i.damage_type)?.[1] ?? "";
}
export const hasDamage = (i: Pick<ItemLike, "deals_damage" | "damage_formula">) => i.deals_damage && !!i.damage_formula;
export const isUsableConsumable = (i: Pick<ItemLike, "category_type" | "consumable_mode">) =>
  i.category_type === "consumivel" && i.consumable_mode === "manual";

/** Every item linked to the attacker can be chosen for an attack, with or without damage. */
export function attackItems(items: Item[], links: CharacterItem[], attackerId: string) {
  const ids = new Set(links.filter((l) => l.character_id === attackerId).map((l) => l.item_id));
  return items.filter((i) => ids.has(i.id));
}

/** Mirrors use_consumable: owner of the character or the mestra, manual consumable, quantity ≥ 1. */
export function canUseConsumable(item: Item, link: CharacterItem, ownerId: string | undefined, uid: string | undefined, master: boolean) {
  return isUsableConsumable(item) && link.quantity >= 1 && !!uid && (master || ownerId === uid);
}
