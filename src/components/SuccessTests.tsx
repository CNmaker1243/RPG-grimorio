import { useConfirm } from "@/components/ConfirmProvider";
import { LoadingState, EmptyState, ErrorState } from "@/components/Feedback";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Dices, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DiceResults } from "@/components/DiceResults";
import { supabase } from "@/integrations/supabase/client";
import { campaignQuery, charactersQuery, errMsg, type DiceRoll } from "@/lib/rpg";
import { integerInRange } from "@/lib/validation";
import { sheetsQuery, readFields, readSheet, type SuccessTest } from "@/lib/sheets";
export function SuccessTestEditor({ id }: { id: string }) {
  const query = useQuery(sheetsQuery(id));
  const { data } = query;
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [skill, setSkill] = useState("");
  const [difficulty, setDifficulty] = useState(2);
  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!integerInRange(difficulty, 1, 100)) return;
    const { error } = await supabase
      .from("success_tests")
      .insert({ campaign_id: id, name: name.trim(), skill_id: skill, difficulty });
    if (error) {
      toast.error(errMsg(error));
      return;
    }
    setName("");
    void qc.invalidateQueries({ queryKey: ["sheets", id] });
  }
  return (
    <section id="config-testes" className="scroll-mt-28 space-y-4 border-t border-border pt-6">
      <h2 className="text-3xl">Testes de sucesso</h2>
      <form onSubmit={create} className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor="test-name">Nome do teste</Label>
          <Input
            id="test-name"
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label>Perícia do teste</Label>
          <Select value={skill} onValueChange={setSkill}>
            <SelectTrigger aria-label="Perícia do teste">
              <SelectValue placeholder="Selecionar perícia" />
            </SelectTrigger>
            <SelectContent>
              {data?.skills.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {data.templates.find((t) => t.id === s.template_id)?.name} · {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="test-difficulty">Dificuldade</Label>
          <Input
            id="test-difficulty"
            type="number"
            required
            min={1}
            max={100}
            value={Number.isNaN(difficulty) ? "" : difficulty}
            onChange={(e) => setDifficulty(e.target.valueAsNumber)}
          />
        </div>
        <Button disabled={!name.trim() || !skill || !integerInRange(difficulty, 1, 100)}>
          Criar teste
        </Button>
      </form>
      {query.isPending ? (
        <LoadingState label="Carregando testes…" />
      ) : query.isError ? (
        <ErrorState message="Não foi possível carregar os testes." retry={query.refetch} />
      ) : !data?.tests.length ? (
        <EmptyState title="Nenhum teste de sucesso criado." />
      ) : null}
      <ul className="divide-y divide-border">
        {data?.tests.map((t) => (
          <TestSettings
            key={`${t.id}-${t.difficulty}-${t.name}`}
            test={t}
            refresh={() => qc.invalidateQueries({ queryKey: ["sheets", id] })}
          />
        ))}
      </ul>
    </section>
  );
}
function TestSettings({ test, refresh }: { test: SuccessTest; refresh: () => Promise<unknown> }) {
  const confirm = useConfirm();
  const [name, setName] = useState(test.name);
  const [difficulty, setDifficulty] = useState(test.difficulty);
  async function save() {
    if (!integerInRange(difficulty, 1, 100)) return;
    const { error } = await supabase
      .from("success_tests")
      .update({ name: name.trim(), difficulty })
      .eq("id", test.id);
    if (error) {
      toast.error(errMsg(error));
      return;
    }
    await refresh();
    toast.success("Teste salvo");
  }
  async function remove() {
    if (
      !(await confirm({
        title: `Excluir o teste "${test.name}"?`,
        description:
          "Ele não estará mais disponível para novas rolagens. O histórico será preservado. A exclusão é permanente.",
      }))
    )
      return;
    const { error } = await supabase.from("success_tests").delete().eq("id", test.id);
    if (error) {
      toast.error(errMsg(error));
      return;
    }
    await refresh();
  }
  return (
    <li className="grid gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_7rem_auto_auto] sm:items-end">
      <div className="min-w-0 flex-1 space-y-1">
        <Label>Teste</Label>
        <Input
          aria-label={`Nome do teste ${test.name}`}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div className="space-y-1">
        <Label>Dificuldade</Label>
        <Input
          aria-label={`Dificuldade de ${test.name}`}
          type="number"
          min={1}
          max={100}
          value={Number.isNaN(difficulty) ? "" : difficulty}
          onChange={(e) => setDifficulty(e.target.valueAsNumber)}
        />
      </div>
      <Button
        variant="success"
        onClick={save}
        disabled={
          !name.trim() || !Number.isInteger(difficulty) || difficulty < 1 || difficulty > 100
        }
      >
        Salvar teste
      </Button>
      <Button
        size="icon"
        className="text-destructive"
        variant="ghost"
        aria-label={`Excluir teste ${test.name}`}
        title="Excluir teste"
        onClick={remove}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </li>
  );
}
export function SuccessTestRoller({ id }: { id: string }) {
  const sheets = useQuery(sheetsQuery(id));
  const chars = useQuery(charactersQuery(id));
  const camp = useQuery(campaignQuery(id));
  const qc = useQueryClient();
  const [character, setCharacter] = useState("");
  const [testId, setTestId] = useState("");
  const [busy, setBusy] = useState(false);
  const [latest, setLatest] = useState<DiceRoll | null>(null);
  const c = chars.data?.find((c) => c.id === character);
  const tests =
    sheets.data?.tests.filter((t) =>
      sheets.data.skills.some((s) => s.id === t.skill_id && s.template_id === c?.template_id),
    ) ?? [];
  const test = tests.find((t) => t.id === testId);
  const skill = sheets.data?.skills.find((s) => s.id === test?.skill_id);
  const template = sheets.data?.templates.find((t) => t.id === c?.template_id);
  const attribute =
    template && readFields(template.fields).find((f) => f.id === skill?.attribute_id);
  const values = c ? readSheet(c.data) : { values: {}, skills: {} };
  const av = attribute ? Number(values.values[attribute.id] ?? 0) : 0;
  const sv = skill ? (values.skills[skill.id] ?? 0) : 0;
  async function roll(e: React.FormEvent) {
    e.preventDefault();
    if (!test || !c || busy) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc("roll_success_test", {
        _test: test.id,
        _character: c.id,
      });
      if (error) throw error;
      if (data) setLatest(data);
      await qc.invalidateQueries({ queryKey: ["rolls", id] });
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  }
  if (sheets.isPending || chars.isPending)
    return <LoadingState label="Carregando testes de sucesso…" />;
  if (sheets.isError || chars.isError)
    return (
      <ErrorState
        message="Não foi possível carregar os testes de sucesso."
        retry={() => Promise.all([sheets.refetch(), chars.refetch()])}
      />
    );
  return (
    <section id="testes" className="scroll-mt-28 space-y-4 border-y border-border py-6">
      <h2 className="flex items-center gap-2 text-3xl">
        <Dices className="h-6 w-6 text-primary" />
        Testes de sucesso
      </h2>
      <form onSubmit={roll} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label>Personagem do teste</Label>
            <Select
              value={character}
              onValueChange={(v) => {
                setCharacter(v);
                setTestId("");
              }}
            >
              <SelectTrigger aria-label="Personagem do teste">
                <SelectValue placeholder="Selecionar personagem" />
              </SelectTrigger>
              <SelectContent>
                {chars.data
                  ?.filter(
                    (c) =>
                      c.template_id &&
                      (c.owner_id === camp.data?.userId || camp.data?.me?.role === "mestra"),
                  )
                  .map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Teste disponível</Label>
            <Select value={testId} disabled={!c || !tests.length} onValueChange={setTestId}>
              <SelectTrigger aria-label="Teste disponível">
                <SelectValue placeholder="Selecionar teste" />
              </SelectTrigger>
              <SelectContent>
                {tests.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name} · dificuldade {t.difficulty}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        {test && (
          <dl className="grid grid-cols-2 gap-4 border-y border-border py-4">
            <div>
              <dt className="text-sm text-muted-foreground">Atributo · {attribute?.name}</dt>
              <dd className="font-mono text-2xl">{av}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Perícia · {skill?.name}</dt>
              <dd className="font-mono text-2xl">{sv}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Quantidade de dados</dt>
              <dd className="font-mono text-2xl text-primary">
                {av + sv}d10{" "}
                <span className="text-sm text-muted-foreground">
                  ({av} + {sv})
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Dificuldade</dt>
              <dd className="font-mono text-2xl">{test.difficulty}</dd>
            </div>
          </dl>
        )}
        <Button disabled={busy || !test || !c || av + sv > 100}>
          <Dices className="h-4 w-4" />
          {busy ? "Rolando…" : "Realizar teste"}
        </Button>
        {c && !tests.length && !!sheets.data?.tests.length && (
          <p className="text-sm text-muted-foreground">
            Nenhum teste disponível para o modelo desta ficha.
          </p>
        )}
        {!sheets.data?.tests.length && (
          <p className="text-sm text-muted-foreground">Nenhum teste definido pela mestra.</p>
        )}
      </form>
      {latest && (
        <div
          aria-label="Resultado do teste"
          aria-live="polite"
          className="space-y-3 border-y-2 border-primary bg-secondary/30 p-4"
        >
          <DiceResults roll={latest} />
        </div>
      )}
    </section>
  );
}
