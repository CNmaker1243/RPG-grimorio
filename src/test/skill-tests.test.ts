import { beforeEach, describe, expect, it, vi } from "vitest";
import { testCharacters, testSkills, skillRequestsQuery } from "@/lib/skill-tests";
import type { Character } from "@/lib/rpg";
import type { Skill } from "@/lib/sheets";
const mocks = vi.hoisted(() => ({
  queries: [] as { status: string; limit?: number }[],
  results: { pending: [] as unknown[], resolved: [] as unknown[] },
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => {
      const state = { status: "" } as { status: string; limit?: number };
      mocks.queries.push(state);
      const query = {
        select: () => query,
        eq: (key: string, value: string) => {
          if (key === "status") state.status = value;
          return query;
        },
        order: () => query,
        limit: (n: number) => {
          state.limit = n;
          return query;
        },
        then: (resolve: (v: unknown) => unknown) =>
          Promise.resolve({
            data: state.status === "pending" ? mocks.results.pending : mocks.results.resolved,
            error: null,
          }).then(resolve),
      };
      return query;
    },
  },
}));
const own: Character = {
  id: "56c432f1-1c99-46b1-a65b-3ce61491e861",
  campaign_id: "bdcaf0e8-153e-48c4-aadc-c70ad91116ad",
  owner_id: "7d6b4bef-ec28-4f0b-b7de-de73286c6190",
  name: "Gerson Pastelão",
  notes: "",
  data: {},
  template_id: "cc6f9b85-c01d-48a4-a0d5-81a1a33a7b56",
  created_at: "",
  updated_at: "",
};
const skill: Skill = {
  id: "eca79adb-d893-4d53-8c9e-737bfc20ee58",
  name: "Gerson 2",
  description: "Gerson",
  template_id: own.template_id!,
  attribute_id: "2e1bac19-38e3-42a7-bac0-15ebc33b4caf",
  max_level: 8,
};
describe("Free test selection and loading", () => {
  beforeEach(() => {
    mocks.queries.length = 0;
    mocks.results.pending = [];
    mocks.results.resolved = [];
  });
  it("offers only owned characters even to a game master", () => {
    expect(testCharacters([own], own.owner_id)).toEqual([own]);
    expect(testCharacters([own], "44c4e78d-3ec6-4b7d-b4cc-903a0eef3c66")).toEqual([]);
    expect(testCharacters([own], undefined)).toEqual([]);
  });
  it("does not offer skills from another sheet template", () => {
    expect(testSkills([skill], own)).toEqual([skill]);
    expect(testSkills([skill], { ...own, template_id: null })).toEqual([]);
    expect(testSkills([skill], undefined)).toEqual([]);
  });
  it("does not let recent resolved tests hide any pending requests", async () => {
    mocks.results.pending = [{ id: "pending" }];
    mocks.results.resolved = Array.from({ length: 20 }, (_, id) => ({ id }));
    const query = skillRequestsQuery(own.campaign_id);
    const result = await query.queryFn!({} as never);
    expect(result.pending).toHaveLength(1);
    expect(result.resolved).toHaveLength(20);
    expect(mocks.queries.find((q) => q.status === "pending")?.limit).toBeUndefined();
    expect(mocks.queries.find((q) => q.status === "resolved")?.limit).toBe(20);
  });
});
