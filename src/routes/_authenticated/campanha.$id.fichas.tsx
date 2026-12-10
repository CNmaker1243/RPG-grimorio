import { useConfirm } from "@/components/ConfirmProvider";
import { LoadingState, EmptyState, ErrorState } from "@/components/Feedback";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { campaignQuery, charactersQuery, membersQuery, errMsg, type Character } from "@/lib/rpg";
import {
  sheetsQuery,
  readFields,
  readSheet,
  canCreateType,
  validSheetDraft,
  type Template,
  type Skill,
} from "@/lib/sheets";
import { useSheetUpdates } from "@/hooks/use-sheet-updates";
import { CharacterItems } from "@/components/Items";

export const Route = createFileRoute("/_authenticated/campanha/$id/fichas")({
  head: () => ({
    meta: [
      { title: "Fichas da campanha — Grimório PC" },
      { name: "description", content: "Personagens e anotações da sua campanha de RPG." },
      { property: "og:title", content: "Fichas da campanha — Grimório PC" },
      { property: "og:description", content: "Personagens e anotações da sua campanha de RPG." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&display=swap",
      },
    ],
  }),
  component: Fichas,
});

function Fichas() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const camp = useQuery(campaignQuery(id));
  const chars = useQuery(charactersQuery(id));
  const members = useQuery(membersQuery(id));
  const sheets = useQuery(sheetsQuery(id));
  useSheetUpdates(id);
  const [name, setName] = useState("");
  const [template, setTemplate] = useState("");
  const [busy, setBusy] = useState(false);
  const master = camp.data?.me?.role === "mestra";
  const me = camp.data?.me;
  const mine = chars.data?.filter((c) => c.owner_id === camp.data?.userId) ?? [];
  const limit = me?.max_characters ?? camp.data?.campaign.max_characters_per_player ?? 0;
  const templates = sheets.data?.templates ?? [];
  const allowed = templates.filter(
    (t) =>
      master ||
      canCreateType(
        mine.length,
        limit,
        mine.filter((c) => c.template_id === t.id).length,
        sheets.data?.limits.find((l) => l.member_id === me?.id && l.template_id === t.id)
          ?.max_characters,
      ),
  );
  const canCreate =
    !!camp.data &&
    (master || (!!me?.can_create_characters && mine.length < limit)) &&
    (!templates.length || allowed.some((t) => t.id === template));
  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!camp.data || !canCreate || busy) return;
    setBusy(true);
    const { error } = await supabase.from("characters").insert({
      campaign_id: id,
      owner_id: camp.data.userId,
      name: name.trim(),
      template_id: template || null,
      data: { values: {}, skills: {} },
    });
    setBusy(false);
    if (error) {
      toast.error(errMsg(error));
      return;
    }
    setName("");
    void qc.invalidateQueries({ queryKey: ["characters", id] });
    void qc.invalidateQueries({ queryKey: ["my-characters"] });
  }
  return (
    <div className="cx-page space-y-8">
      <style>{CX_CSS}</style>
      <header className="cx-pagehead">
        <div className="min-w-0">
          <p className="cx-tag">Registro de personagens</p>
          <h2 className="cx-title">{master ? "Fichas da campanha" : "Minhas fichas"}</h2>
        </div>
        <dl className="cx-count">
          <dt className="cx-tag">Fichas</dt>
          <dd>{chars.data?.length ?? "—"}</dd>
        </dl>
      </header>
      <form onSubmit={create} className="cx-intake">
        <div className="cx-intake-label" aria-hidden>
          <span className="cx-lamp" data-on={canCreate ? "true" : "false"} />
          <span className="cx-tag">Criar personagem</span>
        </div>
        <div className="cx-intake-body">
          <div className="min-w-0 flex-1 space-y-1">
            <Label htmlFor="cn" className="cx-tag">
              Nova ficha
            </Label>
            <Input
              id="cn"
              required
              maxLength={120}
              placeholder="Nome do personagem"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="cx-field"
            />
            {!master && (
              <p className="cx-meta">
                {me?.can_create_characters
                  ? `Você usou ${mine.length} de ${limit} fichas permitidas.`
                  : "A mestra desativou a criação de fichas para você."}
              </p>
            )}
          </div>
          {templates.length > 0 && (
            <div className="space-y-1 sm:w-56">
              <Label className="cx-tag">Tipo de ficha</Label>
              <Select value={template} onValueChange={setTemplate}>
                <SelectTrigger aria-label="Tipo de ficha" className="cx-field">
                  <SelectValue placeholder="Selecionar modelo" />
                </SelectTrigger>
                <SelectContent>
                  {allowed.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <Button className="cx-key" disabled={!canCreate || !name.trim() || busy}>
            <Plus className="h-4 w-4" />
            {busy ? "Criando…" : "Criar ficha"}
          </Button>
        </div>
      </form>
      {templates.length > 0 && !allowed.length && !master && (
        <p className="text-muted-foreground">
          Nenhum tipo de ficha disponível nas suas permissões atuais.
        </p>
      )}
      {chars.isPending || sheets.isPending ? (
        <LoadingState label="Carregando fichas…" />
      ) : chars.isError || sheets.isError ? (
        <ErrorState
          message="Não foi possível carregar as fichas."
          retry={() => Promise.all([chars.refetch(), sheets.refetch()])}
        />
      ) : !chars.data?.length ? (
        <EmptyState
          title={
            master
              ? "A campanha ainda não tem personagens."
              : "Você ainda não possui personagens nesta campanha."
          }
        >
          {master
            ? "Crie uma ficha acima ou configure os modelos no painel da mestra."
            : "Crie uma ficha acima quando autorizado pela mestra."}
        </EmptyState>
      ) : (
        <div className="min-w-0 space-y-6">
          {chars.data.map((c) => (
            <CharacterCard
              key={c.id}
              c={c}
              master={master}
              owner={
                master ? (members.data?.find((m) => m.user_id === c.owner_id)?.name ?? "") : ""
              }
              templates={templates}
              skills={sheets.data?.skills ?? []}
            />
          ))}
        </div>
      )}
    </div>
  );
}

const CX_CSS = `
.cx-page{--cx-mono:"IBM Plex Mono",ui-monospace,SFMono-Regular,Menlo,monospace;font-family:var(--font-sans)}
.cx-page h2,.cx-page h3,.cx-page h4{font-family:var(--font-display);letter-spacing:0}
.cx-page h2::before,.cx-page h3::before,.cx-page h4::before{content:none!important}
.cx-tag{font-family:var(--cx-mono);font-size:.7rem;font-weight:500;text-transform:uppercase;letter-spacing:.12em;color:var(--muted-foreground)}
.cx-meta{font-family:var(--cx-mono);font-size:.75rem;color:var(--muted-foreground)}
.cx-pagehead{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:1rem;padding-bottom:.75rem;border-bottom:1px solid var(--border)}
.cx-title{font-size:clamp(1.5rem,3.5vw,2.25rem);font-weight:700;line-height:1.1}
.cx-count{text-align:right}
.cx-count dd{font-family:var(--cx-mono);font-size:1.75rem;font-weight:600;line-height:1;font-variant-numeric:tabular-nums}
.cx-intake{display:grid;grid-template-columns:1fr;background:var(--brand-surface);border-left:2px solid var(--brand-highlight)}
.cx-intake-label{display:flex;align-items:center;gap:.6rem;padding:.75rem 1rem 0}
.cx-intake-body{display:flex;flex-direction:column;gap:.9rem;padding:.75rem 1rem 1rem}
@media (min-width:640px){.cx-intake-body{flex-direction:row;align-items:flex-end}}
.cx-field{border-radius:3px!important;background:var(--brand-bg)!important}
.cx-key{border-radius:3px!important;box-shadow:none!important}
.cx-lamp{width:.5rem;height:.5rem;border-radius:999px;background:var(--brand-secondary);flex-shrink:0}
.cx-lamp[data-on=true]{background:var(--brand-action)}
.cx-unit{min-width:0;display:grid;grid-template-columns:minmax(0,1fr);background:var(--brand-surface);border-radius:4px;scroll-margin-top:18rem}
@media (min-width:640px){.cx-unit{scroll-margin-top:14rem}}
@media (min-width:1024px){.cx-unit{grid-template-columns:17rem minmax(0,1fr)}}
.cx-side{min-width:0;padding:1.25rem;background:color-mix(in oklab,var(--brand-surface) 55%,var(--brand-bg));display:flex;flex-direction:column;gap:1.25rem}
.cx-name{font-size:clamp(1.5rem,3vw,2rem);font-weight:700;line-height:1.1;overflow-wrap:anywhere}
.cx-kv{display:grid;grid-template-columns:auto minmax(0,1fr);gap:.35rem .9rem;align-items:baseline}
.cx-kv dd{font-family:var(--cx-mono);font-size:.8rem;overflow-wrap:anywhere}
.cx-main{min-width:0;display:flex;flex-direction:column}
.cx-tabs{display:flex;overflow-x:auto;border-bottom:1px solid var(--border);scrollbar-width:thin}
.cx-tab{flex-shrink:0;min-height:2.75rem;padding:0 1rem;font-family:var(--font-sans);font-weight:500;font-size:.75rem;text-transform:uppercase;letter-spacing:.1em;color:var(--muted-foreground);border-bottom:2px solid transparent;margin-bottom:-1px}
.cx-tab:hover{color:var(--foreground)}
.cx-tab[aria-selected=true]{color:var(--foreground);border-bottom-color:var(--brand-highlight)}
.cx-tab:focus-visible{outline:2px solid var(--ring);outline-offset:-2px}
.cx-tab small{margin-left:.4rem;color:var(--muted-foreground);font-size:.7rem}
.cx-panel{padding:1.25rem;min-width:0}
@media (min-width:640px){.cx-panel{padding:1.5rem}}
.cx-h{font-family:var(--font-display)!important;font-size:.85rem!important;font-weight:600!important;text-transform:uppercase;letter-spacing:.12em!important;color:var(--muted-foreground);margin-bottom:1rem}
.cx-gauges{display:grid;grid-template-columns:repeat(auto-fill,minmax(9rem,1fr));gap:1.25rem 1.5rem}
.cx-gauge{min-width:0;border-top:1px solid var(--border);padding-top:.6rem}
.cx-gauge input{height:3rem;border:0!important;border-radius:0!important;background:transparent!important;padding:0!important;font-family:var(--cx-mono);font-size:2.25rem!important;font-weight:600;font-variant-numeric:tabular-nums;box-shadow:none!important}
.cx-gauge input:focus-visible{outline:2px solid var(--ring);outline-offset:2px}
.cx-meter{height:3px;background:var(--brand-bg);border-radius:2px;overflow:hidden}
.cx-meter>i{display:block;height:100%;background:var(--brand-highlight)}
.cx-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.5rem 1rem;align-items:center;padding:.75rem 0;border-bottom:1px solid var(--border)}
.cx-row:last-child{border-bottom:0}
@media (min-width:768px){.cx-row{grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) auto}}
.cx-row-attr{display:none}
@media (min-width:768px){.cx-row-attr{display:block}}
.cx-level{display:flex;align-items:center;gap:.4rem;font-family:var(--cx-mono);font-size:.8rem;color:var(--muted-foreground)}
.cx-level input{width:4.25rem;text-align:center;font-family:var(--cx-mono);font-size:1.05rem;font-weight:600;border-radius:3px!important;background:var(--brand-bg)!important}
.cx-panel .section-group{background:none!important;padding:0!important;border:0!important}
.cx-panel .section-group::before,.cx-panel .section-group::after{display:none!important}
.cx-panel textarea{border-radius:3px;background:var(--brand-bg)}
.cx-controls{display:flex;flex-direction:column-reverse;gap:.75rem;padding:1rem 1.25rem;border-top:1px solid var(--border);margin-top:auto}
@media (min-width:640px){.cx-controls{flex-direction:row;align-items:center;justify-content:space-between;padding:1rem 1.5rem}}
`;

function CharacterCard({
  c,
  master,
  owner,
  templates,
  skills,
}: {
  c: Character;
  master: boolean;
  owner: string;
  templates: Template[];
  skills: Skill[];
}) {

  const confirm = useConfirm();
  const qc = useQueryClient();
  const [name, setName] = useState(c.name);
  const [notes, setNotes] = useState(c.notes);
  const [templateId, setTemplateId] = useState(c.template_id ?? "");
  const [data, setData] = useState(readSheet(c.data));
  const [busy, setBusy] = useState(false);
  const [section, setSection] = useState<"geral" | "atributos" | "pericias" | "equipamentos" | "anotacoes">("geral");
  useEffect(() => {
    setName(c.name);
    setNotes(c.notes);
    setData(readSheet(c.data));
    setTemplateId(c.template_id ?? "");
  }, [c.name, c.notes, c.data, c.template_id]);
  const template = templates.find((t) => t.id === templateId);
  const fields = template ? readFields(template.fields) : [];
  const mySkills = skills.filter((s) => s.template_id === templateId);
  const valid = validSheetDraft(data, fields, mySkills);
  const dirty =
    name !== c.name ||
    notes !== c.notes ||
    templateId !== (c.template_id ?? "") ||
    JSON.stringify(data) !== JSON.stringify(readSheet(c.data));
  async function save() {
    if (busy || !valid || !name.trim()) return;
    setBusy(true);
    const { error } = await supabase
      .from("characters")
      .update({
        name: name.trim(),
        notes,
        template_id: templateId || null,
        ...(templateId ? { data } : {}),
      })
      .eq("id", c.id);
    setBusy(false);
    if (error) {
      toast.error(errMsg(error));
      return;
    }
    toast.success("Ficha salva");
    void qc.invalidateQueries({ queryKey: ["characters", c.campaign_id] });
    void qc.invalidateQueries({ queryKey: ["my-characters"] });
  }
  async function remove() {
    if (
      !(await confirm({
        title: `Excluir a ficha "${c.name}"?`,
        description:
          "A ficha e seu inventário serão removidos permanentemente. O histórico de rolagens será preservado.",
      }))
    )
      return;
    const { error } = await supabase.from("characters").delete().eq("id", c.id);
    if (error) {
      toast.error(errMsg(error));
      return;
    }
    void qc.invalidateQueries({ queryKey: ["characters", c.campaign_id] });
    void qc.invalidateQueries({ queryKey: ["my-characters"] });
  }
  const attrs = fields.filter((f) => f.kind === "attribute");
  const infos = fields.filter((f) => f.kind !== "attribute");
  const numInvalid = (v: unknown) =>
    Number.isNaN(v) || Number(v ?? 0) < 0 || Number(v ?? 0) > 100;
  const numValue = (f: (typeof fields)[number]) =>
    Number.isNaN(data.values[f.id]) ? "" : (data.values[f.id] ?? (f.kind === "text" ? "" : 0));
  const onValue = (f: (typeof fields)[number]) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setData((d) => ({
      ...d,
      values: {
        ...d.values,
        [f.id]: f.kind === "text" ? e.target.value : e.target.valueAsNumber,
      },
    }));
  const pct = (v: unknown) => Math.min(100, Math.max(0, Number(v) || 0));
  const sections = [
    { key: "geral", label: "Visão geral" },
    { key: "atributos", label: "Atributos", count: attrs.length },
    { key: "pericias", label: "Perícias", count: mySkills.length },
    { key: "equipamentos", label: "Equipamentos" },
    { key: "anotacoes", label: "Anotações" },
  ] as const;
  const tabId = (k: string) => `${c.id}-aba-${k}`;
  const panelId = (k: string) => `${c.id}-secao-${k}`;
  function onTabKey(e: React.KeyboardEvent, i: number) {
    const n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? sections.length - 1 : null;
    if (n === null) return;
    e.preventDefault();
    const next = sections[(n + sections.length) % sections.length]!.key;
    setSection(next);
    document.getElementById(tabId(next))?.focus();
  }
  return (
    <article id={`ficha-${c.id}`} className="cx-unit" aria-label={`Ficha de ${c.name}`}>
      <div className="cx-side">
        <header className="space-y-2">
          <p className="cx-tag">{template?.name ?? "Ficha livre"}</p>
          <h3 className="cx-name">{c.name}</h3>
          <p className="flex items-center gap-2" aria-live="polite">
            <span aria-hidden className="cx-lamp" data-on={dirty ? "false" : "true"} />
            <span className={`cx-tag ${dirty ? "" : "!text-success"}`}>
              {dirty ? "Não salvo" : "Salvo"}
            </span>
          </p>
        </header>
        <dl className="cx-kv">
          {owner && (
            <>
              <dt className="cx-tag">Jogador</dt>
              <dd>{owner}</dd>
            </>
          )}
        </dl>
      </div>
      <div className="cx-main">
        <div role="tablist" aria-label={`Seções da ficha de ${c.name}`} className="cx-tabs">
          {sections.map((s, i) => (
            <button
              key={s.key}
              type="button"
              role="tab"
              id={tabId(s.key)}
              aria-selected={section === s.key}
              aria-controls={panelId(s.key)}
              tabIndex={section === s.key ? 0 : -1}
              className="cx-tab"
              onClick={() => setSection(s.key)}
              onKeyDown={(e) => onTabKey(e, i)}
            >
              {s.label}
              {"count" in s && <small>{s.count}</small>}
            </button>
          ))}
        </div>
        <section role="tabpanel" id={panelId("geral")} aria-labelledby={tabId("geral")} hidden={section !== "geral"} className="cx-panel space-y-5">
          <h4 className="cx-h">Identificação</h4>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="min-w-0 space-y-1">
              <Label className="cx-tag">Nome do personagem</Label>
              <Input
                aria-label={`Nome de ${c.name}`}
                value={name}
                maxLength={120}
                onChange={(e) => setName(e.target.value)}
                className="cx-field text-lg font-semibold"
              />
            </div>
            <div className="min-w-0 space-y-1">
              <p className="cx-tag">Tipo de ficha</p>
              {master ? (
                <Select
                  value={templateId || "legacy"}
                  onValueChange={(v) => {
                    setTemplateId(v === "legacy" ? "" : v);
                    setData({ values: {}, skills: {} });
                  }}
                >
                  <SelectTrigger aria-label={`Modelo de ${c.name}`} className="cx-field">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="legacy">Ficha livre</SelectItem>
                    {templates.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <p className="cx-meta py-2 text-primary">{template?.name ?? "Ficha livre"}</p>
              )}
            </div>
          </div>
          {infos.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2">
              {infos.map((f) => (
                <div key={f.id} className={`min-w-0 space-y-1 ${f.kind === "textarea" ? "md:col-span-2" : ""}`}>
                  <Label htmlFor={`${c.id}-${f.id}`} className="cx-tag">
                    {f.name}
                  </Label>
                  {f.kind === "textarea" ? (
                    <Textarea
                      id={`${c.id}-${f.id}`}
                      className="cx-field"
                      value={data.values[f.id] ?? ""}
                      onChange={(e) =>
                        setData((d) => ({ ...d, values: { ...d.values, [f.id]: e.target.value } }))
                      }
                    />
                  ) : (
                    <Input
                      id={`${c.id}-${f.id}`}
                      className="cx-field"
                      aria-invalid={f.kind === "number" && numInvalid(data.values[f.id])}
                      type={f.kind === "number" ? "number" : "text"}
                      min={0}
                      max={100}
                      step={1}
                      value={numValue(f)}
                      onChange={onValue(f)}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
        <section role="tabpanel" id={panelId("atributos")} aria-labelledby={tabId("atributos")} hidden={section !== "atributos"} className="cx-panel">
          <h4 className="cx-h">Atributos do modelo · escala 0 a 100</h4>
          <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
            Atributos são as capacidades básicas do personagem. Cada perícia usa um deles, e o valor
            entra na quantidade de dados dos testes de perícia e no número de d20 do combate.
          </p>
          {attrs.length > 0 ? (
            <div className="cx-gauges">
              {attrs.map((f) => (
                <div key={f.id} className="cx-gauge">
                  <Label htmlFor={`${c.id}-${f.id}`} className="cx-tag block break-words">
                    {f.name}
                  </Label>
                  <Input
                    aria-invalid={numInvalid(data.values[f.id])}
                    id={`${c.id}-${f.id}`}
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    value={numValue(f)}
                    onChange={onValue(f)}
                  />
                  <div aria-hidden className="cx-meter">
                    <i style={{ width: `${pct(data.values[f.id])}%` }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Este tipo de ficha não define atributos.</p>
          )}
        </section>
        <section role="tabpanel" id={panelId("pericias")} aria-labelledby={tabId("pericias")} hidden={section !== "pericias"} className="cx-panel">
          <h4 className="cx-h">Perícias do modelo</h4>
          <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
            Perícias são treinos específicos. Cada uma está ligada a um atributo (mostrado ao lado do
            nome) e tem um nível de 0 até o máximo definido pela mestra. Num teste de perícia, rola-se
            atributo + nível em d10; cada 6 ou mais é um sucesso.
          </p>
          {mySkills.length > 0 ? (
            <div>
              {mySkills.map((s) => (
                <div key={s.id} className="cx-row">
                  <div className="min-w-0">
                    <Label htmlFor={`${c.id}-${s.id}`} className="font-semibold">
                      {s.name}
                    </Label>
                    <p className="cx-meta break-words md:hidden">
                      {fields.find((f) => f.id === s.attribute_id)?.name} · máximo {s.max_level}
                    </p>
                    {s.description && (
                      <p className="break-words text-sm text-muted-foreground">{s.description}</p>
                    )}
                  </div>
                  <p className="cx-row-attr cx-meta min-w-0 break-words">
                    {fields.find((f) => f.id === s.attribute_id)?.name} · máximo {s.max_level}
                  </p>
                  <div className="cx-level">
                    <Input
                      id={`${c.id}-${s.id}`}
                      type="number"
                      min={0}
                      max={s.max_level}
                      step={1}
                      value={Number.isNaN(data.skills[s.id]) ? "" : (data.skills[s.id] ?? 0)}
                      onChange={(e) =>
                        setData((d) => ({
                          ...d,
                          skills: { ...d.skills, [s.id]: e.target.valueAsNumber },
                        }))
                      }
                    />
                    <span aria-hidden>/ {s.max_level}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Este tipo de ficha não tem perícias.</p>
          )}
        </section>
        <section role="tabpanel" id={panelId("equipamentos")} aria-labelledby={tabId("equipamentos")} hidden={section !== "equipamentos"} className="cx-panel">
          <CharacterItems campaignId={c.campaign_id} characterId={c.id} />
        </section>
        <section role="tabpanel" id={panelId("anotacoes")} aria-labelledby={tabId("anotacoes")} hidden={section !== "anotacoes"} className="cx-panel space-y-3">
          <Label className="cx-h !mb-0 block" htmlFor={`notes-${c.id}`}>
            Anotações
          </Label>
          <Textarea
            id={`notes-${c.id}`}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={6}
          />
        </section>
        {!valid && (
          <p role="alert" className="px-5 pb-3 text-sm text-destructive sm:px-6">
            Revise os valores: atributos de 0 a 100 e perícias até o nível máximo.
          </p>
        )}
        <div className="cx-controls">
          <div className="flex flex-col-reverse gap-1 sm:flex-row sm:items-center sm:gap-4">
            <Button className="cx-key text-destructive" variant="ghost" size="sm" onClick={remove}>
              <Trash2 className="h-4 w-4" />
              Excluir
            </Button>
            <Button asChild variant="link" className="cx-meta px-0">
              <Link to="/campanha/$id" params={{ id: c.campaign_id }}>
                Dados, testes e combate da campanha
              </Link>
            </Button>
          </div>
          <Button
            variant="success"
            className="cx-key"
            onClick={save}
            disabled={busy || !dirty || !valid || !name.trim()}
          >
            {busy ? "Salvando…" : "Salvar ficha"}
          </Button>
        </div>
      </div>
    </article>
  );
}
