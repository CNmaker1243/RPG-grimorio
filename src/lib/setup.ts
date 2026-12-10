import type { Json } from "@/integrations/supabase/types";
import { readFields } from "@/lib/sheets";

export type SetupKey = "configuracoes" | "modelos" | "pericias" | "itens" | "convites";
export type SetupStep = { key: SetupKey; label: string; done: boolean; optional?: boolean; detail: string };

type Input = {
  campaign: { max_characters_per_player: number };
  members: { role: string; max_characters: number | null }[];
  templates: { fields: Json }[];
  skills: unknown[];
  templateLimits: unknown[];
  items: unknown[];
};

/** Default limit set by the campaigns table; a step counts only when real data differs from creation defaults. */
export const DEFAULT_CHARACTER_LIMIT = 1;

export function setupSteps(d: Input): SetupStep[] {
  const players = d.members.filter((m) => m.role === "jogador");
  const limitsTouched =
    d.campaign.max_characters_per_player !== DEFAULT_CHARACTER_LIMIT ||
    players.some((m) => m.max_characters !== null) ||
    d.templateLimits.length > 0;
  const hasAttributes = d.templates.some((t) => readFields(t.fields).some((f) => f.kind === "attribute"));
  return [
    {
      key: "configuracoes",
      label: "Informações e limites",
      done: limitsTouched,
      detail: limitsTouched ? "Limites ajustados" : "Usando o limite padrão de 1 ficha por jogador",
    },
    {
      key: "modelos",
      label: "Modelos de ficha",
      done: d.templates.length > 0,
      detail: d.templates.length ? `${d.templates.length} modelo(s)` : "Nenhum modelo criado",
    },
    {
      key: "pericias",
      label: "Atributos e perícias",
      done: hasAttributes && d.skills.length > 0,
      detail: !hasAttributes
        ? "Nenhum atributo nos modelos"
        : d.skills.length
          ? `${d.skills.length} perícia(s)`
          : "Atributos criados, nenhuma perícia",
    },
    {
      key: "itens",
      label: "Itens",
      optional: true,
      done: d.items.length > 0,
      detail: d.items.length ? `${d.items.length} item(ns)` : "Opcional · nenhum item",
    },
    {
      key: "convites",
      label: "Jogadores convidados",
      done: players.length > 0,
      detail: players.length ? `${players.length} jogador(es)` : "Ninguém entrou pelo convite ainda",
    },
  ];
}
