import { useConfirm } from "@/components/ConfirmProvider";
import { LoadingState, EmptyState, ErrorState } from "@/components/Feedback";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Shield, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { campaignQuery, charactersQuery, errMsg, type Character } from "@/lib/rpg";
import { sheetsQuery, readFields, readSheet, type Template } from "@/lib/sheets";
import { attackItems, hasDamage } from "@/lib/items";
import { combatActor, combatSteps, combatsQuery, itemsQuery, rosterQuery, STATUS_LABEL, type Combat } from "@/lib/combat";

function attributesOf(c: Character | undefined, templates: Template[]) {
  const t = templates.find((t) => t.id === c?.template_id);
  const values = c ? readSheet(c.data).values : {};
  return t
    ? readFields(t.fields)
        .filter((f) => f.kind === "attribute")
        .map((f) => ({ id: f.id, name: f.name, value: Number(values[f.id] ?? 0) }))
    : [];
}

function Dice({ results, highest }: { results: number[]; highest: number | null }) {
  let marked = false;
  return (
    <span className="flex flex-wrap gap-1">
      {results.map((r, i) => {
        const top = !marked && r === highest;
        if (top) marked = true;
        return (
          <span
            key={i}
            aria-label={`d20: ${r}`}
            className={`flex h-8 min-w-8 items-center justify-center rounded-md border px-1 font-mono text-sm font-semibold ${top ? "border-primary bg-primary text-primary-foreground" : "border-border bg-secondary"}`}
          >
            {r}
          </span>
        );
      })}
    </span>
  );
}

export function CombatPanel({ id }: { id: string }) {
  const qc = useQueryClient();
  const camp = useQuery(campaignQuery(id));
  const chars = useQuery(charactersQuery(id));
  const sheets = useQuery(sheetsQuery(id));
  const items = useQuery(itemsQuery(id));
  const roster = useQuery(rosterQuery(id));
  const combats = useQuery(combatsQuery(id));
  const [attacker, setAttacker] = useState("");
  const [attr, setAttr] = useState("");
  const [item, setItem] = useState("none");
  const [defender, setDefender] = useState("");
  const [busy, setBusy] = useState(false);
  const master = camp.data?.me?.role === "mestra";
  const uid = camp.data?.userId;
  const templates = sheets.data?.templates ?? [];
  const mine = chars.data?.filter((c) => c.template_id && (c.owner_id === uid || master)) ?? [];
  const a = mine.find((c) => c.id === attacker);
  const attrs = attributesOf(a, templates);
  const chosen = attrs.find((x) => x.id === attr);
  const weapons = attackItems(items.data?.items ?? [], items.data?.links ?? [], attacker);
  const controls = (charId: string | null) =>
    !!charId && (master || roster.data?.some((r) => r.id === charId && r.owner_id === uid));

  async function call(fn: () => PromiseLike<{ error: unknown }>, ok?: string) {
    if (busy) return;
    setBusy(true);
    try {
      const { error } = await fn();
      if (error) throw error;
      if (ok) toast.success(ok);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["combats", id] }),
        qc.invalidateQueries({ queryKey: ["rolls", id] }),
      ]);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  }
  function attack(e: React.FormEvent) {
    e.preventDefault();
    if (!a || !chosen || !defender) return;
    void call(() =>
      supabase.rpc("combat_attack", {
        _attacker: a.id,
        _attribute: chosen.id,
        _defender: defender,
        ...(item !== "none" ? { _item: item } : {}),
      }),
    );
  }

  if (chars.isPending || sheets.isPending || roster.isPending || combats.isPending)
    return <LoadingState label="Carregando combate…" />;
  if (chars.isError || sheets.isError || roster.isError || combats.isError)
    return (
      <ErrorState
        message="Não foi possível carregar o combate."
        retry={() =>
          Promise.all([chars.refetch(), sheets.refetch(), roster.refetch(), combats.refetch()])
        }
      />
    );
  return (
    <section id="combate" className="app-panel space-y-5" aria-label="Combate">
      <h2 className="flex items-center gap-2 text-2xl font-semibold">
        <Swords className="h-6 w-6 text-primary" />
        Combate
      </h2>
      <p className="text-sm text-muted-foreground">
        Escolha atacante, atributo, item (opcional) e defensor. Cada combate abaixo mostra a etapa atual e quem precisa agir.
      </p>
      <form onSubmit={attack} className="section-group">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label>Atacante</Label>
            <Select
              value={attacker}
              onValueChange={(v) => {
                setAttacker(v);
                setAttr("");
                setItem("none");
              }}
            >
              <SelectTrigger aria-label="Atacante">
                <SelectValue placeholder="Seu personagem" />
              </SelectTrigger>
              <SelectContent>
                {mine.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Atributo de ataque</Label>
            <Select value={attr} onValueChange={setAttr} disabled={!a}>
              <SelectTrigger aria-label="Atributo de ataque">
                <SelectValue placeholder="Selecionar atributo" />
              </SelectTrigger>
              <SelectContent>
                {attrs.map((x) => (
                  <SelectItem key={x.id} value={x.id}>
                    {x.name} ({x.value})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Item</Label>
            <Select value={item} onValueChange={setItem} disabled={!a}>
              <SelectTrigger aria-label="Item do ataque">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Sem item</SelectItem>
                {weapons.map((i) => (
                  <SelectItem key={i.id} value={i.id}>
                    {i.name} · {hasDamage(i) ? `dano ${i.damage_formula}` : "sem dano"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Defensor</Label>
            <Select value={defender} onValueChange={setDefender}>
              <SelectTrigger aria-label="Defensor">
                <SelectValue placeholder="Alvo do ataque" />
              </SelectTrigger>
              <SelectContent>
                {roster.data
                  ?.filter((r) => r.id !== attacker)
                  .map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        {chosen && (
          <p className="font-mono text-sm text-muted-foreground">
            {chosen.name} {chosen.value} → {chosen.value}d20
          </p>
        )}
        <Button
          disabled={busy || !a || !chosen || !defender || chosen.value < 1 || chosen.value > 100}
        >
          <Swords className="h-4 w-4" />
          {busy ? "Processando…" : "Atacar"}
        </Button>
        {chosen && chosen.value < 1 && (
          <p className="text-sm text-destructive">O atributo precisa ser pelo menos 1.</p>
        )}
        {!mine.length && (
          <p className="text-sm text-muted-foreground">
            Você precisa de uma ficha com modelo para combater.
          </p>
        )}
      </form>
      {!combats.data?.length && <EmptyState title="Nenhum combate registrado." />}
      {!!combats.data?.length && (
        <ul className="section-group space-y-4">
          {combats.data.map((cb) => (
            <CombatCard
              key={cb.id}
              cb={cb}
              master={master}
              controlsAttacker={!!controls(cb.attacker_character_id)}
              controlsDefender={!!controls(cb.defender_character_id)}
              defenderAttrs={attributesOf(
                chars.data?.find((c) => c.id === cb.defender_character_id),
                templates,
              )}
              busy={busy}
              call={call}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function CombatCard({
  cb,
  master,
  controlsAttacker,
  controlsDefender,
  defenderAttrs,
  busy,
  call,
}: {
  cb: Combat;
  master: boolean;
  controlsAttacker: boolean;
  controlsDefender: boolean;
  defenderAttrs: { id: string; name: string; value: number }[];
  busy: boolean;
  call: (fn: () => PromiseLike<{ error: unknown }>, ok?: string) => Promise<void>;
}) {
  const confirm = useConfirm();
  const [def, setDef] = useState("");
  const validDef = defenderAttrs.some(
    (x) => x.id === def && Number.isInteger(x.value) && x.value >= 1 && x.value <= 100,
  );
  const open = ["awaiting_defense_attribute", "awaiting_defense", "awaiting_reroll"].includes(
    cb.status,
  );
  const tone =
    cb.status === "attacker_won" || cb.status === "damage_rolled"
      ? "text-primary"
      : cb.status === "defender_won"
        ? "text-destructive"
        : "text-muted-foreground";
  const actor = combatActor(cb.status === "attacker_won" && !cb.damage_formula ? "" : cb.status);
  const actorName =
    actor === "mestra"
      ? "Mestra"
      : actor === "defensor"
        ? `${cb.defender_name} (defensor) ou a mestra`
        : actor === "atacante"
          ? `${cb.attacker_name} (atacante)`
          : "";
  const youAct =
    (actor === "mestra" && master) ||
    (actor === "defensor" && (controlsDefender || master)) ||
    (actor === "atacante" && controlsAttacker);
  const crit = cb.is_critical ? ` com acerto crítico (×${cb.crit_multiplier} nos dados de dano)` : "";
  const [headline, detail] =
    cb.status === "awaiting_defense_attribute"
      ? [`Aguardando a mestra escolher o atributo de defesa de ${cb.defender_name}.`, "O ataque já foi rolado. A defesa usa um atributo da ficha do defensor, escolhido pela mestra."]
      : cb.status === "awaiting_defense"
        ? [`Aguardando a rolagem de defesa de ${cb.defender_name}.`, `A defesa rola ${cb.defender_value ?? "?"}d20 (${cb.defender_attribute_name ?? "atributo"}). Vence quem tiver o maior dado; em empate, o maior atributo.`]
        : cb.status === "awaiting_reroll"
          ? ["Empate total: mesmo maior dado e mesmo atributo.", `${cb.attacker_name} precisa rolar o ataque de novo para desempatar.`]
          : cb.status === "attacker_won"
            ? cb.damage_formula
              ? [`Vitória do atacante: ${cb.attacker_name} venceu${crit}.`, `Falta rolar o dano (${cb.damage_formula}).`]
              : [`Vitória do atacante: ${cb.attacker_name} venceu${crit}.`, "O item usado não causa dano, então a disputa termina aqui."]
            : cb.status === "defender_won"
              ? [`Defesa bem-sucedida: ${cb.defender_name} venceu.`, "O ataque falhou e não há rolagem de dano."]
              : cb.status === "damage_rolled"
                ? [`Concluído: ${cb.attacker_name} venceu${crit} e o dano foi rolado.`, "O resultado está registrado no histórico."]
                : ["Combate encerrado pela mestra.", "As rolagens já feitas continuam no histórico."];
  return (
    <li
      className={`space-y-3 rounded-[4px] border p-4 ${open || (cb.status === "attacker_won" && cb.damage_formula) ? "border-primary bg-card" : "border-border"}`}
      data-combat-id={cb.id}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="break-words">
          <strong>{cb.attacker_name}</strong> ataca <strong>{cb.defender_name}</strong>
          {cb.item_name && <span className="text-muted-foreground"> com {cb.item_name}</span>}
        </p>
        <span className={`text-sm font-semibold ${tone}`}>
          {STATUS_LABEL[cb.status]}
          {cb.round > 1 && ` · rodada ${cb.round}`}
        </span>
      </div>
      <ol aria-label="Etapas do combate" className="grid grid-cols-3 gap-1 sm:grid-cols-6">
        {combatSteps(cb).map((st, i) => (
          <li
            key={st.key}
            className={`border-t-2 pt-1.5 text-xs ${st.state === "done" ? "border-success text-foreground" : st.state === "current" ? "border-primary font-semibold text-primary" : "border-border text-muted-foreground"} ${st.state === "skipped" ? "opacity-60" : ""}`}
          >
            <span className="font-mono tabular-nums">{i + 1}</span> {st.label}
            <span className="sr-only">
              {st.state === "done" ? " — concluída" : st.state === "current" ? " — etapa atual" : st.state === "skipped" ? " — não se aplica" : " — ainda não aconteceu"}
            </span>
          </li>
        ))}
      </ol>
      <div role="status" className={`space-y-1 border-l-2 pl-3 ${cb.is_critical ? "border-success" : cb.status === "defender_won" ? "border-destructive" : "border-primary"}`}>
        <p className="text-base font-medium">{headline}</p>
        {detail && <p className="text-sm text-muted-foreground">{detail}</p>}
        {actor && (
          <p className="text-sm">
            <span className="cx-label">Quem age agora</span>{" "}
            <strong>{actorName}</strong>
            {youAct && <span className="text-primary"> · é a sua vez</span>}
          </p>
        )}
      </div>
      <div className="grid gap-4 text-base sm:grid-cols-2">
        <div className="space-y-2">
          <p className="font-semibold break-words">Atacante · {cb.attacker_name}</p>
          <p className="text-muted-foreground">
            <Swords className="mr-1 inline h-3 w-3" />
            {cb.attacker_attribute_name} {cb.attacker_value} · {cb.attack_results.length}d20 · maior{" "}
            {cb.attack_highest ?? "—"}
          </p>
          <Dice results={cb.attack_results} highest={cb.attack_highest} />
        </div>
        <div className="space-y-2">
          <p className="font-semibold break-words">Defensor · {cb.defender_name}</p>
          <p className="text-muted-foreground">
            <Shield className="mr-1 inline h-3 w-3" />
            {cb.defender_attribute_name
              ? `${cb.defender_attribute_name} ${cb.defender_value} · ${cb.defender_value}d20`
              : "Defesa a definir"}
            {cb.defense_highest != null && ` · maior ${cb.defense_highest}`}
          </p>
          <Dice results={cb.defense_results} highest={cb.defense_highest} />
        </div>
      </div>
      {cb.tiebreak && <p className="text-sm">Desempate: {cb.tiebreak}</p>}
      {cb.crit_threshold != null && cb.crit_multiplier != null && (
        <p className={cb.is_critical ? "text-sm font-semibold text-success" : "text-sm text-muted-foreground"}>
          {cb.is_critical ? "Acerto crítico" : "Crítico possível"} · margem{" "}
          <span className="font-mono">{cb.crit_threshold}–20</span> · multiplicador{" "}
          <span className="font-mono">×{cb.crit_multiplier}</span>
        </p>
      )}
      {cb.damage_total != null && (
        <p className="text-lg">
          Dano final:{" "}
          <strong className="font-[family-name:var(--cx-mono)] tabular-nums text-3xl text-primary">{cb.damage_total}</strong>{" "}
          <span className="font-mono text-sm text-muted-foreground">({cb.damage_formula}{cb.is_critical ? ` · crítico ×${cb.crit_multiplier}` : ""})</span>
        </p>
      )}
      <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:flex-wrap sm:items-center">
        {cb.status === "awaiting_defense_attribute" && master && (
          <>
            <Select value={def} onValueChange={setDef}>
              <SelectTrigger
                className="w-full sm:w-56"
                aria-label={`Atributo de defesa de ${cb.defender_name}`}
              >
                <SelectValue placeholder="Atributo de defesa" />
              </SelectTrigger>
              <SelectContent>
                {defenderAttrs
                  .filter((x) => x.value >= 1 && x.value <= 100)
                  .map((x) => (
                    <SelectItem key={x.id} value={x.id}>
                      {x.name} ({x.value})
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            <Button
              disabled={busy || !validDef}
              onClick={() =>
                call(() => supabase.rpc("combat_set_defense", { _combat: cb.id, _attribute: def }))
              }
            >
              Definir defesa
            </Button>
          </>
        )}
        {cb.status === "awaiting_defense" && (controlsDefender || master) && (
          <Button
            disabled={busy}
            onClick={() => call(() => supabase.rpc("combat_defend", { _combat: cb.id }))}
          >
            <Shield className="h-4 w-4" />
            Rolar defesa
          </Button>
        )}
        {cb.status === "awaiting_reroll" && controlsAttacker && (
          <Button
            disabled={busy}
            onClick={() => call(() => supabase.rpc("combat_reroll_attack", { _combat: cb.id }))}
          >
            <Swords className="h-4 w-4" />
            Rolar ataque novamente
          </Button>
        )}
        {cb.status === "attacker_won" && cb.damage_formula && controlsAttacker && (
          <Button
            disabled={busy}
            onClick={() => call(() => supabase.rpc("combat_damage", { _combat: cb.id }))}
          >
            Rolar dano ({cb.damage_formula})
          </Button>
        )}
        {(open || (cb.status === "attacker_won" && !!cb.damage_formula)) && master && (
          <Button
            variant="ghost"
            className="text-destructive sm:ml-auto"
            size="sm"
            disabled={busy}
            onClick={async () => {
              if (
                await confirm({
                  title: `Encerrar ${cb.attacker_name} × ${cb.defender_name}?`,
                  description:
                    "Este combate será encerrado e não poderá continuar. As rolagens já registradas serão preservadas.",
                  action: "Encerrar combate",
                })
              )
                await call(() => supabase.rpc("combat_cancel", { _combat: cb.id }));
            }}
          >
            Encerrar
          </Button>
        )}
      </div>
    </li>
  );
}
