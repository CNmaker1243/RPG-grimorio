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
    <div className="space-y-6">
      <h2 className="text-3xl">{master ? "Fichas da campanha" : "Minhas fichas"}</h2>
      <form
        onSubmit={create}
        className="flex flex-col gap-3 border-b border-border pb-6 sm:flex-row sm:items-end"
      >
        <div className="min-w-0 flex-1 space-y-1">
          <Label htmlFor="cn">Nova ficha</Label>
          <Input
            id="cn"
            required
            maxLength={120}
            placeholder="Nome do personagem"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          {!master && (
            <p className="text-sm text-muted-foreground">
              {me?.can_create_characters
                ? `Você usou ${mine.length} de ${limit} fichas permitidas.`
                : "A mestra desativou a criação de fichas para você."}
            </p>
          )}
        </div>
        {templates.length > 0 && (
          <div className="space-y-1 sm:w-56">
            <Label>Tipo de ficha</Label>
            <Select value={template} onValueChange={setTemplate}>
              <SelectTrigger aria-label="Tipo de ficha">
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
        <Button disabled={!canCreate || !name.trim() || busy}>
          <Plus className="h-4 w-4" />
          {busy ? "Criando…" : "Criar ficha"}
        </Button>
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
        <div className="grid min-w-0 items-start gap-6 xl:grid-cols-2">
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
  return (
    <article id={`ficha-${c.id}`} className="app-panel space-y-6">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <h3 className="min-w-0 break-words text-3xl font-semibold">{c.name}</h3>
        <span className={`pt-2 text-sm ${dirty ? "text-muted-foreground" : "text-success"}`}>
          {dirty ? "Não salvo" : "Salvo"}
        </span>
      </header>
      {owner && <p className="text-sm text-muted-foreground">Jogador: {owner}</p>}
      <div className="section-group">
        <h4 className="text-xl font-semibold">Identidade do personagem</h4>
        <Label>Nome do personagem</Label>
        <Input
          aria-label={`Nome de ${c.name}`}
          value={name}
          maxLength={120}
          onChange={(e) => setName(e.target.value)}
          className="font-display text-2xl"
        />
        {master ? (
          <Select
            value={templateId || "legacy"}
            onValueChange={(v) => {
              setTemplateId(v === "legacy" ? "" : v);
              setData({ values: {}, skills: {} });
            }}
          >
            <SelectTrigger aria-label={`Modelo de ${c.name}`}>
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
          <p className="text-sm text-primary">{template?.name ?? "Ficha livre"}</p>
        )}
      </div>
      {fields.length > 0 && (
        <section className="section-group">
          <h4 className="text-xl font-semibold">Atributos e informações</h4>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              ...fields.filter((f) => f.kind === "attribute"),
              ...fields.filter((f) => f.kind !== "attribute"),
            ].map((f) => (
              <div
                key={f.id}
                className={`space-y-2 ${f.kind === "textarea" ? "sm:col-span-2" : ""}`}
              >
                <Label htmlFor={`${c.id}-${f.id}`}>{f.name}</Label>
                {f.kind === "textarea" ? (
                  <Textarea
                    id={`${c.id}-${f.id}`}
                    value={data.values[f.id] ?? ""}
                    onChange={(e) =>
                      setData((d) => ({ ...d, values: { ...d.values, [f.id]: e.target.value } }))
                    }
                  />
                ) : (
                  <Input
                    className={
                      f.kind === "attribute"
                        ? "h-14 border-0 border-b border-input rounded-none bg-secondary/40 text-center font-mono text-2xl md:text-2xl"
                        : ""
                    }
                    aria-invalid={
                      (f.kind === "attribute" || f.kind === "number") &&
                      (Number.isNaN(data.values[f.id]) ||
                        Number(data.values[f.id] ?? 0) < 0 ||
                        Number(data.values[f.id] ?? 0) > 100)
                    }
                    id={`${c.id}-${f.id}`}
                    type={f.kind === "attribute" || f.kind === "number" ? "number" : "text"}
                    min={0}
                    max={100}
                    step={1}
                    value={
                      Number.isNaN(data.values[f.id])
                        ? ""
                        : (data.values[f.id] ?? (f.kind === "text" ? "" : 0))
                    }
                    onChange={(e) =>
                      setData((d) => ({
                        ...d,
                        values: {
                          ...d.values,
                          [f.id]: f.kind === "text" ? e.target.value : e.target.valueAsNumber,
                        },
                      }))
                    }
                  />
                )}
              </div>
            ))}
          </div>
        </section>
      )}
      {mySkills.length > 0 && (
        <div className="section-group">
          <h4 className="text-xl font-semibold">Perícias</h4>
          <div className="divide-y divide-border">
            {mySkills.map((s) => (
              <div
                key={s.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 py-4 first:pt-0 last:pb-0"
              >
                <div className="min-w-0 flex-1">
                  <Label htmlFor={`${c.id}-${s.id}`}>{s.name}</Label>
                  <p className="break-words text-sm text-muted-foreground">
                    {fields.find((f) => f.id === s.attribute_id)?.name} · máximo {s.max_level}
                  </p>
                  {s.description && (
                    <p className="break-words text-sm text-muted-foreground">{s.description}</p>
                  )}
                </div>
                <Input
                  id={`${c.id}-${s.id}`}
                  className="w-20 shrink-0"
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
              </div>
            ))}
          </div>
        </div>
      )}
      <CharacterItems campaignId={c.campaign_id} characterId={c.id} />
      <div className="section-group">
        <Label className="font-display text-xl font-semibold" htmlFor={`notes-${c.id}`}>
          Anotações
        </Label>
        <Textarea
          id={`notes-${c.id}`}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={4}
        />
      </div>
      {!valid && (
        <p role="alert" className="text-sm text-destructive">
          Revise os valores: atributos de 0 a 100 e perícias até o nível máximo.
        </p>
      )}
      <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
        <Button className="text-destructive" variant="ghost" size="sm" onClick={remove}>
          <Trash2 className="h-4 w-4" />
          Excluir
        </Button>
        <Button
          variant="success"
          onClick={save}
          disabled={busy || !dirty || !valid || !name.trim()}
        >
          {busy ? "Salvando…" : "Salvar ficha"}
        </Button>
      </div>
      <Button asChild variant="link" className="px-0">
        <Link to="/campanha/$id" params={{ id: c.campaign_id }}>
          Dados, testes e combate da campanha
        </Link>
      </Button>
    </article>
  );
}
