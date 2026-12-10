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
      { title: "Fichas da campanha — Grimório" },
      { name: "description", content: "Personagens e anotações da sua campanha de RPG." },
      { property: "og:title", content: "Fichas da campanha — Grimório" },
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
          <span className="cx-tag">Nova entrada</span>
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
        <div className="min-w-0 space-y-10">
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
.cx-page{--cx-mono:"IBM Plex Mono",ui-monospace,SFMono-Regular,Menlo,monospace;font-family:Inter,system-ui,sans-serif}
.cx-page h2,.cx-page h3,.cx-page h4{font-family:Inter,system-ui,sans-serif;letter-spacing:-.01em}
.cx-page h2::before{content:none!important}
.cx-tag{font-family:var(--cx-mono);font-size:.68rem;font-weight:500;text-transform:uppercase;letter-spacing:.16em;color:var(--muted-foreground)}
.cx-meta{font-family:var(--cx-mono);font-size:.75rem;color:var(--muted-foreground)}
.cx-pagehead{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:1rem;padding-bottom:.75rem;border-bottom:3px solid var(--brand-secondary);position:relative}
.cx-pagehead::after{content:"";position:absolute;left:0;bottom:-3px;width:5rem;height:3px;background:var(--brand-highlight)}
.cx-title{font-size:clamp(1.75rem,4vw,2.75rem);font-weight:700;line-height:1}
.cx-count{text-align:right;border-left:1px solid var(--border);padding-left:1rem}
.cx-count dd{font-family:var(--cx-mono);font-size:2rem;font-weight:600;line-height:1;font-variant-numeric:tabular-nums}
.cx-intake{display:grid;grid-template-columns:1fr;background:var(--brand-surface);border:1px solid var(--border);border-left:6px solid var(--brand-secondary)}
.cx-intake-label{display:flex;align-items:center;gap:.6rem;padding:.5rem 1rem;background:var(--brand-bg);border-bottom:1px solid var(--border)}
.cx-intake-body{display:flex;flex-direction:column;gap:.9rem;padding:1rem}
@media (min-width:640px){.cx-intake-body{flex-direction:row;align-items:flex-end}}
@media (min-width:1024px){.cx-intake{grid-template-columns:11rem 1fr}.cx-intake-label{flex-direction:column;align-items:flex-start;justify-content:space-between;border-bottom:0;border-right:1px solid var(--border);padding:1rem}}
.cx-field{border-radius:2px!important;background:var(--brand-bg)!important;border-color:var(--border)!important}
.cx-key{border-radius:2px!important;font-family:var(--cx-mono);text-transform:uppercase;letter-spacing:.12em;font-size:.75rem;box-shadow:inset 0 -3px 0 color-mix(in oklab,var(--brand-bg) 45%,transparent)!important}
.cx-lamp{width:.55rem;height:.55rem;border-radius:999px;background:var(--brand-secondary);box-shadow:inset 0 0 0 1px var(--border);flex-shrink:0}
.cx-lamp[data-on=true]{background:var(--brand-action);box-shadow:0 0 6px color-mix(in oklab,var(--brand-action) 55%,transparent)}
.cx-unit{position:relative;min-width:0;background:color-mix(in oklab,var(--brand-surface) 70%,var(--brand-bg));border:1px solid var(--border);padding:0 .5rem .5rem;scroll-margin-top:18rem}
@media (min-width:640px){.cx-unit{padding:0 .9rem .9rem;scroll-margin-top:14rem}}
.cx-screw{position:absolute;width:9px;height:9px;border-radius:999px;background:radial-gradient(circle at 35% 35%,var(--muted-foreground),var(--brand-secondary) 70%);opacity:.55}
.cx-screw::after{content:"";position:absolute;left:1px;right:1px;top:4px;height:1px;background:var(--brand-bg);transform:rotate(-35deg)}
.cx-bar{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:.75rem;padding:.55rem 1.25rem;min-height:2.5rem}
.cx-vent{display:none;height:10px;background:repeating-linear-gradient(90deg,var(--brand-bg) 0 3px,transparent 3px 7px);opacity:.8}
@media (min-width:640px){.cx-vent{display:block}}
.cx-plate{font-family:var(--cx-mono);font-size:.7rem;letter-spacing:.14em;text-transform:uppercase;padding:.15rem .5rem;background:var(--brand-bg);border:1px solid var(--border);color:var(--foreground);white-space:nowrap}
.cx-screen{position:relative;background:var(--brand-bg);border:1px solid var(--border);box-shadow:inset 0 0 0 3px color-mix(in oklab,var(--brand-surface) 80%,transparent),inset 0 18px 40px -20px color-mix(in oklab,var(--brand-secondary) 60%,transparent);display:grid;grid-template-columns:minmax(0,1fr)}
@media (min-width:1024px){.cx-screen{grid-template-columns:minmax(0,22rem) minmax(0,1fr)}}
.cx-zone{min-width:0;padding:1.25rem}
@media (min-width:640px){.cx-zone{padding:1.5rem}}
.cx-zone+.cx-zone{border-top:1px solid var(--border)}
@media (min-width:1024px){.cx-zone+.cx-zone{border-top:0;border-left:1px solid var(--border)}}
.cx-id{background:color-mix(in oklab,var(--brand-secondary) 22%,var(--brand-bg))}
.cx-name{font-size:clamp(1.75rem,3.5vw,2.5rem);font-weight:700;line-height:1.05;overflow-wrap:anywhere}
.cx-h{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:.6rem;margin-bottom:.9rem;font-family:var(--cx-mono)!important;font-size:.72rem!important;font-weight:600!important;text-transform:uppercase;letter-spacing:.2em!important;color:var(--foreground)}
.cx-h::after{content:"";height:1px;background:linear-gradient(90deg,var(--border),transparent)}
.cx-h>span{color:var(--brand-highlight)}
.cx-gauges{display:grid;grid-template-columns:repeat(auto-fill,minmax(8.5rem,1fr));border-top:1px solid var(--border);border-left:1px solid var(--border)}
.cx-gauge{min-width:0;padding:.75rem .85rem .8rem;border-right:1px solid var(--border);border-bottom:1px solid var(--border)}
.cx-gauge input{height:3.25rem;border:0!important;border-radius:0!important;background:transparent!important;padding:0!important;font-family:var(--cx-mono);font-size:2.4rem!important;font-weight:600;font-variant-numeric:tabular-nums;color:var(--foreground);box-shadow:none!important}
.cx-gauge input:focus-visible{outline:2px solid var(--ring);outline-offset:2px}
.cx-meter{position:relative;height:6px;background:repeating-linear-gradient(90deg,var(--brand-surface) 0 calc(10% - 1px),var(--brand-bg) calc(10% - 1px) 10%);border:1px solid var(--border)}
.cx-meter>i{position:absolute;inset:0 auto 0 0;background:var(--brand-highlight)}
.cx-scale{display:flex;justify-content:space-between;font-family:var(--cx-mono);font-size:.6rem;color:var(--muted-foreground);margin-top:.2rem}
.cx-table{width:100%;border-top:1px solid var(--border)}
.cx-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.5rem 1rem;align-items:center;padding:.7rem 0;border-bottom:1px dashed var(--border)}
@media (min-width:768px){.cx-row{grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) auto}}
.cx-row-attr{display:none}
@media (min-width:768px){.cx-row-attr{display:block}}
.cx-level{display:flex;align-items:center;gap:.4rem;font-family:var(--cx-mono);font-size:.8rem;color:var(--muted-foreground)}
.cx-level input{width:4.25rem;text-align:center;font-family:var(--cx-mono);font-size:1.1rem;font-weight:600;border-radius:2px!important;background:var(--brand-surface)!important}
.cx-module{border:1px solid var(--border);background:color-mix(in oklab,var(--brand-surface) 45%,var(--brand-bg));padding:1rem}
.cx-module .section-group{background:none!important;padding-top:0!important}
.cx-module .section-group::before{display:none!important}
.cx-module h4{font-family:var(--cx-mono)!important;font-size:.72rem!important;text-transform:uppercase;letter-spacing:.2em}
.cx-module textarea{border-radius:2px;background:var(--brand-bg)}
.cx-controls{display:flex;flex-direction:column-reverse;gap:.75rem;padding:.75rem .25rem 0}
@media (min-width:640px){.cx-controls{flex-direction:row;align-items:center;justify-content:space-between}}
@media (prefers-reduced-motion:no-preference){.cx-lamp{transition:background-color .3s}}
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
  return (
    <article id={`ficha-${c.id}`} className="cx-unit">
      <span aria-hidden className="cx-screw" style={{ left: 6, top: 6 }} />
      <span aria-hidden className="cx-screw" style={{ right: 6, top: 6 }} />
      <span aria-hidden className="cx-screw" style={{ left: 6, bottom: 6 }} />
      <span aria-hidden className="cx-screw" style={{ right: 6, bottom: 6 }} />
      <div className="cx-bar">
        <span className="cx-plate max-w-[10rem] truncate sm:max-w-none">
          {template?.name ?? "Ficha livre"}
        </span>
        <span aria-hidden className="cx-vent" />
        <span className="flex items-center gap-2">
          <span aria-hidden className="cx-lamp" data-on={dirty ? "false" : "true"} />
          <span className={`cx-tag ${dirty ? "" : "!text-success"}`}>
            {dirty ? "Não salvo" : "Salvo"}
          </span>
        </span>
      </div>
      <div className="cx-screen">
        <div className="cx-zone cx-id space-y-6">
          <header className="space-y-2">
            {owner && <p className="cx-tag">Jogador: {owner}</p>}
            <h3 className="cx-name">{c.name}</h3>
          </header>
          <div className="space-y-3">
            <h4 className="cx-h">
              <span>01</span>Identidade do personagem
            </h4>
            <div className="space-y-1">
              <Label className="cx-tag">Nome do personagem</Label>
              <Input
                aria-label={`Nome de ${c.name}`}
                value={name}
                maxLength={120}
                onChange={(e) => setName(e.target.value)}
                className="cx-field text-lg font-semibold"
              />
            </div>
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
              <p className="cx-meta text-primary">{template?.name ?? "Ficha livre"}</p>
            )}
          </div>
          {infos.length > 0 && (
            <div className="space-y-3">
              {infos.map((f) => (
                <div key={f.id} className="min-w-0 space-y-1">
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
        </div>
        <div className="cx-zone space-y-8">
          {attrs.length > 0 && (
            <section>
              <h4 className="cx-h">
                <span>02</span>Atributos e informações
              </h4>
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
                    <div aria-hidden className="cx-scale">
                      <span>0</span>
                      <span>100</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
          {mySkills.length > 0 && (
            <section>
              <h4 className="cx-h">
                <span>03</span>Perícias
              </h4>
              <div className="cx-table">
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
            </section>
          )}
          <div className="grid min-w-0 gap-4 xl:grid-cols-2">
            <div className="cx-module min-w-0">
              <CharacterItems campaignId={c.campaign_id} characterId={c.id} />
            </div>
            <div className="cx-module min-w-0 space-y-3">
              <Label className="cx-h !mb-0" htmlFor={`notes-${c.id}`}>
                Anotações
              </Label>
              <Textarea
                id={`notes-${c.id}`}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
              />
            </div>
          </div>
          {!valid && (
            <p role="alert" className="text-sm text-destructive">
              Revise os valores: atributos de 0 a 100 e perícias até o nível máximo.
            </p>
          )}
        </div>
      </div>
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
    </article>
  );
}
