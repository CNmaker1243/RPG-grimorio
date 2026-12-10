import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import type { Character, DiceRoll } from "@/lib/rpg";
import type { Skill } from "@/lib/sheets";

export type SkillTestRequest = Tables<"skill_test_requests"> & { roll: DiceRoll | null };
export function testCharacters(characters: Character[], userId: string | undefined) {
  return characters.filter((c) => c.owner_id === userId && !!c.template_id);
}
export function testSkills(skills: Skill[], character: Character | undefined) {
  return skills.filter((s) => s.template_id === character?.template_id);
}
export const skillRequestsQuery = (id: string, limit = 20) =>
  queryOptions({
    queryKey: ["skill-requests", id, limit],
    refetchInterval: 30000,
    queryFn: async () => {
      const select = "*, roll:dice_rolls(*)" as const;
      const [pending, resolved] = await Promise.all([
        supabase
          .from("skill_test_requests")
          .select(select)
          .eq("campaign_id", id)
          .eq("status", "pending")
          .order("created_at"),
        supabase
          .from("skill_test_requests")
          .select(select)
          .eq("campaign_id", id)
          .eq("status", "resolved")
          .order("resolved_at", { ascending: false })
          .limit(limit),
      ]);
      if (pending.error) throw pending.error;
      if (resolved.error) throw resolved.error;
      return { pending: pending.data ?? [], resolved: resolved.data ?? [] };
    },
  });
