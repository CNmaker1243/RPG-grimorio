import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { setupSteps } from "@/lib/setup";

const sql = readFileSync("drizzle/migrations/0013_co_mestras_owner_managed_roles.sql", "utf8");
const base = { campaign: { max_characters_per_player: 1 }, templates: [], skills: [], templateLimits: [], items: [] };

describe("Co-mestras: role management restricted to the campaign creator", () => {
  it("lets only the creator change roles (promote/demote); a co-mestra calling the database directly is refused", () => {
    expect(sql).toMatch(/new\.role <> old\.role then[\s\S]*uid is distinct from owner then raise exception 'Só a criadora da campanha pode alterar papéis'/);
  });
  it("keeps the creator as mestra and blocks self role changes", () => {
    expect(sql).toContain("'A criadora da campanha permanece mestra'");
    expect(sql).toContain("'Você não pode alterar seu próprio papel'");
  });
  it("lets only the creator remove other participants, never herself; members may still leave", () => {
    expect(sql).toContain("'A criadora não pode ser removida da campanha'");
    expect(sql).toMatch(/old\.user_id <> uid and uid is distinct from owner[\s\S]*'Só a criadora da campanha pode remover participantes'/);
  });
  it("compares against the owner of the row's own campaign (isolation between campaigns)", () => {
    expect(sql).toMatch(/where id = coalesce\(new\.campaign_id, old\.campaign_id\)/);
  });
  it("still lets campaign deletion cascade member rows", () => {
    expect((sql.match(/exists\(select 1 from campaigns where id = old\.campaign_id\)/g) ?? []).length).toBe(2);
  });
  it("counts only players in the invitation checklist step, so co-mestras do not complete it", () => {
    const step = (members: { role: string; max_characters: number | null }[]) =>
      setupSteps({ ...base, members }).find((s) => s.key === "convites")!;
    expect(step([{ role: "mestra", max_characters: null }, { role: "mestra", max_characters: null }]).done).toBe(false);
    expect(step([{ role: "mestra", max_characters: null }, { role: "jogador", max_characters: null }]).done).toBe(true);
  });
});
