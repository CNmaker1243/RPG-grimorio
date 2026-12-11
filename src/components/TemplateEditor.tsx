import { useConfirm } from "@/components/ConfirmProvider";
import { LoadingState, EmptyState, ErrorState } from "@/components/Feedback";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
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
import { integerInRange } from "@/lib/validation";
import { errMsg } from "@/lib/rpg";
import { readFields, sheetsQuery, type Template, type SheetField, type Skill } from "@/lib/sheets";

export function TemplateEditor({ id }: { id: string }) {
  const query = useQuery(sheetsQuery(id));
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase
      .from("sheet_templates")
      .insert({ campaign_id: id, name: name.trim() });
    setBusy(false);
    if (error) {
      toast.error(errMsg(error));
      return;
    }
    setName("");
    void qc.invalidateQueries({ queryKey: ["sheets", id] });
  }
  return (
    <section id="modelos" className="scroll-mt-48 space-y-5">
      <h2 className="text-3xl font-semibold">Modelos de ficha</h2>
      <p className="text-sm text-muted-foreground">
        Crie um tipo de ficha ou abra um modelo para editar seus campos e perícias.
      </p>
      <form
        onSubmit={create}
        className="app-panel flex flex-col gap-3 sm:flex-row sm:items-end [&>div:first-child]:mb-0 [&>div:first-child]:border-b-0 [&>div:first-child]:pb-0"
      >
        <div className="min-w-0 flex-1 space-y-2">
          <Label htmlFor="template-name">Novo tipo de ficha</Label>
          <Input
            id="template-name"
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Humano, Avatar…"
          />
        </div>
        <Button disabled={busy || !name.trim()}>
          <Plus className="h-4 w-4" />
          Criar modelo
        </Button>
      </form>
      {query.isPending ? (
        <LoadingState label="Carregando modelos…" />
      ) : query.isError ? (
        <ErrorState message="Não foi possível carregar modelos." retry={query.refetch} />
      ) : (
        query.data?.templates.map((t) => (
          <Model
            key={t.id}
            t={t}
            skills={query.data.skills.filter((s) => s.template_id === t.id)}
            refresh={() => qc.invalidateQueries({ queryKey: ["sheets", id] })}
          />
        ))
      )}
      {!query.isPending && !query.isError && !query.data?.templates.length && (
        <EmptyState title="Nenhum modelo criado.">
          Crie um modelo para definir os atributos e as perícias das fichas.
        </EmptyState>
      )}
    </section>
  );
}
function Model({
  t,
  skills,
  refresh,
}: {
  t: Template;
  skills: Skill[];
  refresh: () => Promise<unknown>;
}) {
  const confirm = useConfirm();
  const [name, setName] = useState(t.name);
  const [fields, setFields] = useState<SheetField[]>(readFields(t.fields));
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    const { error } = await supabase
      .from("sheet_templates")
      .update({ name: name.trim(), fields })
      .eq("id", t.id);
    setBusy(false);
    if (error) {
      toast.error(errMsg(error));
      return;
    }
    toast.success("Modelo salvo");
    await refresh();
  }
  async function remove() {
    if (
      !(await confirm({
        title: `Excluir o modelo "${t.name}"?`,
        description:
          "A exclusão é permanente. Modelos utilizados por fichas não podem ser excluídos.",
      }))
    )
      return;
    const { error } = await supabase.from("sheet_templates").delete().eq("id", t.id);
    if (error) {
      toast.error("Não foi possível excluir: o modelo pode estar em uso por fichas.");
      return;
    }
    await refresh();
  }
  return (
    <article className="app-panel">
      <details>
        <summary className="editor-summary">
          <span className="break-words font-semibold">{t.name}</span>
          <span className="mt-1 block font-sans text-sm text-muted-foreground">
            {fields.filter((f) => f.kind === "attribute").length} atributos ·{" "}
            {fields.filter((f) => f.kind !== "attribute").length} outros campos · {skills.length}{" "}
            perícias · Abrir editor
          </span>
        </summary>
        <div className="mt-5 space-y-6">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <Input
              aria-label={`Nome do modelo ${t.name}`}
              value={name}
              maxLength={120}
              onChange={(e) => setName(e.target.value)}
              className="text-xl font-semibold"
            />
            <Button
              variant="ghost"
              className="text-destructive"
              size="icon"
              aria-label={`Excluir modelo ${t.name}`}
              title="Excluir modelo"
              onClick={remove}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
          <div className="space-y-3">
            <h4 className="text-xl font-semibold">Campos e atributos</h4>
            {fields.map((f, i) => (
              <div
                key={f.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[minmax(0,1fr)_12rem_auto]"
              >
                <Input
                  className="col-span-2 sm:col-span-1"
                  placeholder="Nome do campo"
                  aria-label={`Nome do campo ${i + 1}`}
                  value={f.name}
                  maxLength={120}
                  onChange={(e) =>
                    setFields((v) =>
                      v.map((x) => (x.id === f.id ? { ...x, name: e.target.value } : x)),
                    )
                  }
                />
                <Select
                  value={f.kind}
                  onValueChange={(v) =>
                    setFields((fs) =>
                      fs.map((x) => (x.id === f.id ? { ...x, kind: v as SheetField["kind"] } : x)),
                    )
                  }
                >
                  <SelectTrigger aria-label={`Tipo do campo ${i + 1}`} className="sm:w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="attribute">Atributo</SelectItem>
                    <SelectItem value="number">Número</SelectItem>
                    <SelectItem value="text">Texto curto</SelectItem>
                    <SelectItem value="textarea">Texto longo</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="ghost"
                  className="text-destructive"
                  size="icon"
                  aria-label={`Remover campo ${f.name || i + 1}`}
                  title="Remover campo"
                  onClick={async () => {
                    if (
                      !f.name.trim() ||
                      (await confirm({
                        title: `Remover o campo "${f.name}"?`,
                        description:
                          "A remoção será aplicada ao salvar o modelo. O campo deixará de aparecer nas fichas que usam este modelo.",
                        action: "Remover campo",
                      }))
                    )
                      setFields((v) => v.filter((x) => x.id !== f.id));
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <div className="flex flex-wrap gap-3">
              <Button
                variant="secondary"
                onClick={() =>
                  setFields((v) => [...v, { id: crypto.randomUUID(), name: "", kind: "attribute" }])
                }
              >
                <Plus className="h-4 w-4" />
                Adicionar campo
              </Button>
              <Button
                variant="success"
                onClick={save}
                disabled={busy || !name.trim() || fields.some((f) => !f.name.trim())}
              >
                Salvar modelo
              </Button>
            </div>
          </div>
          <div className="space-y-4 border-t border-border pt-4">
            <h4 className="text-xl font-semibold">Perícias</h4>
            {!readFields(t.fields).some((f) => f.kind === "attribute") && (
              <p className="text-sm text-muted-foreground">
                Adicione um atributo e salve o modelo para associar perícias.
              </p>
            )}
            {skills.map((s) => (
              <details
                key={`${s.id}-${s.max_level}-${s.name}-${s.attribute_id}`}
                className="border-b border-border pb-3"
              >
                <summary className="editor-summary text-base">{s.name} · Editar perícia</summary>
                <SkillForm template={t} fields={readFields(t.fields)} skill={s} refresh={refresh} />
              </details>
            ))}
            <SkillForm template={t} fields={readFields(t.fields)} refresh={refresh} />
          </div>
        </div>
      </details>
    </article>
  );
}
function SkillForm({
  template,
  fields,
  skill,
  refresh,
}: {
  template: Template;
  fields: SheetField[];
  skill?: Skill;
  refresh: () => Promise<unknown>;
}) {
  const confirm = useConfirm();
  const [name, setName] = useState(skill?.name ?? "");
  const [description, setDescription] = useState(skill?.description ?? "");
  const [attribute, setAttribute] = useState(skill?.attribute_id ?? "");
  const [max, setMax] = useState(skill?.max_level ?? 5);
  const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !integerInRange(max, 0, 100)) return;
    setBusy(true);
    const patch = {
      template_id: template.id,
      name: name.trim(),
      description,
      attribute_id: attribute,
      max_level: max,
    };
    const { error } = skill
      ? await supabase.from("sheet_skills").update(patch).eq("id", skill.id)
      : await supabase.from("sheet_skills").insert(patch);
    setBusy(false);
    if (error) {
      toast.error(errMsg(error));
      return;
    }
    if (!skill) {
      setName("");
      setDescription("");
    }
    toast.success("Perícia salva");
    await refresh();
  }
  async function remove() {
    if (
      !skill ||
      !(await confirm({
        title: `Excluir a perícia "${skill.name}"?`,
        description:
          "A perícia e seus testes disponíveis serão removidos permanentemente. O histórico será preservado.",
      }))
    )
      return;
    const { error } = await supabase.from("sheet_skills").delete().eq("id", skill.id);
    if (error) {
      toast.error(errMsg(error));
      return;
    }
    await refresh();
  }
  return (
    <form onSubmit={save} className="space-y-4 border-b border-border pb-5">
      <h4 className="font-semibold">{skill ? skill.name : "Nova perícia"}</h4>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label>Nome da perícia</Label>
          <Input
            aria-label="Nome da perícia"
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label>Atributo associado</Label>
          <Select value={attribute} onValueChange={setAttribute}>
            <SelectTrigger aria-label="Atributo associado">
              <SelectValue placeholder="Selecionar atributo" />
            </SelectTrigger>
            <SelectContent>
              {fields
                .filter((f) => f.kind === "attribute")
                .map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    {f.name}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>Nível máximo</Label>
          <Input
            aria-label="Nível máximo"
            required
            type="number"
            min={0}
            max={100}
            value={Number.isNaN(max) ? "" : max}
            onChange={(e) => setMax(e.target.valueAsNumber)}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Descrição</Label>
        <Textarea
          aria-label="Descrição da perícia"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Descrição da perícia"
        />
      </div>
      <div className="flex gap-2">
        <Button
          variant={skill ? "success" : "default"}
          disabled={busy || !attribute || !name.trim() || !integerInRange(max, 0, 100)}
        >
          {skill ? "Salvar perícia" : "Criar perícia"}
        </Button>
        {skill && (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            title="Excluir perícia"
            aria-label={`Excluir perícia ${skill.name}`}
            onClick={remove}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>
    </form>
  );
}
