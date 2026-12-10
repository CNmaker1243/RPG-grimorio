import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { criticalDamage, decideDuel, isCriticalHit } from "@/lib/combat";
import { hasDamage } from "@/lib/items";

const sql = readFileSync("drizzle/migrations/0012_weapon_critical_hits.sql", "utf8");

describe("Acerto crítico", () => {
  it("maior ataque abaixo da margem não é crítico", () => {
    const atk = [12, 17];
    expect(isCriticalHit(atk, decideDuel(atk, [5], 3, 2), 18, 2)).toBe(false);
  });
  it("maior ataque na margem é crítico só se vencer a defesa", () => {
    expect(isCriticalHit([18], decideDuel([18], [10], 2, 2), 18, 2)).toBe(true);
    expect(isCriticalHit([18], decideDuel([18], [18], 3, 2), 18, 2)).toBe(true); // vence pelo desempate de atributo
  });
  it("atinge a margem mas perde a defesa: sem crítico", () => {
    expect(isCriticalHit([19], decideDuel([19], [20], 3, 2), 19, 2)).toBe(false);
    expect(isCriticalHit([19], decideDuel([19], [19], 2, 2), 19, 2)).toBe(false); // empate total -> nova rolagem
  });
  it("considera apenas o maior d20 natural", () => {
    // regra: só o maior; aqui o maior (20) atinge, mas em [19, 15] com margem 20 nada atinge
    expect(isCriticalHit([15, 19], "attacker_won", 20, 2)).toBe(false);
    expect(sql).toContain("cb.attack_highest>=cb.crit_threshold");
  });
  it("multiplicador afeta só a quantidade de dados (1d6+2 ×2 = 2d6+2)", () => {
    expect(criticalDamage("1d6+2", 2)).toEqual({ dice: [{ sides: 6, count: 2 }], modifier: 2 });
    expect(criticalDamage("2d6 + 1d8 - 1", 3)).toEqual({ dice: [{ sides: 6, count: 6 }, { sides: 8, count: 3 }], modifier: -1 });
    expect(sql).toContain("(g->>'count')::integer*cb.crit_multiplier");
  });
  it("arma sem configuração e outras categorias não geram crítico", () => {
    expect(isCriticalHit([20], "attacker_won", null, null)).toBe(false);
    expect(sql).toMatch(/IF NEW\.category_type<>'arma' OR NOT NEW\.deals_damage THEN\s*NEW\.crit_threshold:=NULL; NEW\.crit_multiplier:=NULL;/);
    expect(sql).toContain("CASE WHEN it.category_type='arma' AND it.deals_damage");
  });
  it("item sem dano não gera crítico nem rolagem de dano", () => {
    expect(hasDamage({ deals_damage: false, damage_formula: "" })).toBe(false);
    expect(isCriticalHit([20], "attacker_won", 18, 2, false)).toBe(false);
    expect(sql).toContain("Este ataque não usa item com dano");
    expect(sql).toContain("cb.damage_formula<>''");
  });
  it("valores do combate são snapshot e mantêm a sequência atual", () => {
    expect(sql).toMatch(/INSERT INTO public\.combats\([^)]*crit_threshold,crit_multiplier\)/);
    expect(sql).toContain("O dano só pode ser rolado após o atacante vencer");
    expect(sql).toContain("outcome:='awaiting_reroll'");
  });
});
