import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Check, Circle } from "lucide-react";
import { campaignQuery, membersQuery } from "@/lib/rpg";
import { sheetsQuery } from "@/lib/sheets";
import { itemsQuery } from "@/lib/combat";
import { setupSteps, type SetupKey } from "@/lib/setup";

function StepLink({ id, k, children }: { id: string; k: SetupKey; children: ReactNode }) {
  const cls = "underline-offset-4 hover:underline focus-visible:underline";
  if (k === "itens")
    return (
      <Link to="/campanha/$id/itens" params={{ id }} className={cls}>
        {children}
      </Link>
    );
  return (
    <Link to="/campanha/$id/mestra" params={{ id }} hash={k === "pericias" ? "modelos" : k} className={cls}>
      {children}
    </Link>
  );
}

/** Mestra-only campaign preparation progress read from real campaign data. */
export function SetupChecklist({ id, compact = false }: { id: string; compact?: boolean }) {
  const camp = useQuery(campaignQuery(id));
  const members = useQuery(membersQuery(id));
  const sheets = useQuery(sheetsQuery(id));
  const items = useQuery(itemsQuery(id));
  const c = camp.data?.campaign;
  if (camp.data?.me?.role !== "mestra" || !c || !members.data || !sheets.data || !items.data) return null;
  const steps = setupSteps({
    campaign: c,
    members: members.data,
    templates: sheets.data.templates,
    skills: sheets.data.skills,
    templateLimits: sheets.data.limits,
    items: items.data.items,
  });
  const required = steps.filter((s) => !s.optional);
  const done = required.filter((s) => s.done).length;
  if (compact) {
    if (done === required.length) return null;
    return (
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 border-l-2 border-primary pl-3 text-sm">
        <span className="cx-label">Preparação</span>
        <span className="font-mono tabular-nums">{done}/{required.length}</span>
        <span className="text-muted-foreground">etapas essenciais prontas.</span>
        <Link to="/campanha/$id/mestra" params={{ id }} hash="preparacao" className="font-medium text-primary underline-offset-4 hover:underline">
          Ver o que falta
        </Link>
      </p>
    );
  }
  return (
    <details id="preparacao" className="app-panel scroll-mt-72 sm:scroll-mt-56" open={done < required.length}>
      <summary className="flex cursor-pointer flex-wrap items-baseline justify-between gap-2">
        <h2 className="inline text-2xl font-semibold">Preparação da campanha</h2>
        <span className="font-mono text-sm tabular-nums text-muted-foreground">
          {done}/{required.length} essenciais
        </span>
      </summary>
      <p className="mt-2 text-sm text-muted-foreground">
        Faça na ordem que preferir. Nada fica bloqueado se você pular uma etapa.
      </p>
      <ol className="mt-3 divide-y divide-border">
        {steps.map((s) => (
          <li key={s.key} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 py-2.5">
            {s.done ? (
              <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
            ) : (
              <Circle aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            )}
            <div className="min-w-0">
              <StepLink id={id} k={s.key}>
                <span className="font-medium">{s.label}</span>
              </StepLink>
              <span className="sr-only">{s.done ? " — concluída" : " — pendente"}</span>
              <p className="text-xs text-muted-foreground">{s.detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </details>
  );
}
