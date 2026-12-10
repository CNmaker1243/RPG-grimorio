import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useSheetUpdates(id: string) {
  const qc=useQueryClient();
  useEffect(()=>{
    const channels = ["sheet_templates","sheet_skills","member_template_limits","skill_test_requests","characters","campaign_members","campaigns","items","character_items","combats"].map(table =>
      ({table, channel: supabase.channel(`sheets-${id}-${table}-${crypto.randomUUID()}`)}));
    const refresh = () => {
      for(const key of ["sheets","characters","members","campaign","items","roster","combats","skill-requests","rolls"]) void qc.invalidateQueries({queryKey:[key,id]});
      void qc.invalidateQueries({queryKey:["my-characters"]});
      void qc.invalidateQueries({queryKey:["my-campaigns"]});
    };
    for(const {table, channel} of channels) {
      // One binding per table avoids overlapping filter dispatch; RLS still controls delivery.
      channel.on("postgres_changes",{event:"*",schema:"public",table, ...(table === "skill_test_requests" ? {filter: `campaign_id=eq.${id}`} : {})}, payload => {
        const row = payload.new as Record<string, unknown>;
        if (payload.eventType === "DELETE" || table === "sheet_skills" || table === "member_template_limits" ||
          (table === "campaigns" ? row["id"] === id : row["campaign_id"] === id)) refresh();
      });
      channel.subscribe(status => { if (status === "SUBSCRIBED") refresh(); });
    }
    return ()=>{for (const {channel} of channels) void supabase.removeChannel(channel);};
  },[id,qc]);
}