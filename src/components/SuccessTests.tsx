import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Dices } from "lucide-react";
import { LoadingState, EmptyState, ErrorState } from "@/components/Feedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DiceResults } from "@/components/DiceResults";
import { HowItWorks } from "@/components/Help";
import { supabase } from "@/integrations/supabase/client";
import { campaignQuery, charactersQuery, errMsg } from "@/lib/rpg";
import { integerInRange } from "@/lib/validation";
import { sheetsQuery, readFields, readSheet } from "@/lib/sheets";
import {
  skillRequestsQuery,
  testCharacters,
  testSkills,
  type SkillTestRequest,
} from "@/lib/skill-tests";

export function SuccessTestRoller({ id }: { id: string }) {
  const sheets = useQuery(sheetsQuery(id));
  const chars = useQuery(charactersQuery(id));
  const camp = useQuery(campaignQuery(id));
  const [limit, setLimit] = useState(20);
  const requests = useQuery(skillRequestsQuery(id, limit));
  const qc = useQueryClient();
  const [character, setCharacter] = useState("");
  const [skillId, setSkillId] = useState("");
  const [difficulty, setDifficulty] = useState(2);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const requestId = useRef<string | null>(null);
  const isGM = camp.data?.me?.role === "mestra";
  const options = testCharacters(chars.data ?? [], camp.data?.userId);
  const c = options.find((c) => c.id === character);
  const skills = testSkills(sheets.data?.skills ?? [], c);
  const skill = skills.find((s) => s.id === skillId);
  const template = sheets.data?.templates.find((t) => t.id === c?.template_id);
  const attribute =
    template &&
    readFields(template.fields).find((f) => f.id === skill?.attribute_id && f.kind === "attribute");
  const values = c ? readSheet(c.data) : { values: {}, skills: {} };
  const av = attribute ? Number(values.values[attribute.id] ?? 0) : 0;
  const sv = skill ? (values.skills[skill.id] ?? 0) : 0;
  const pending =
    requests.data?.pending.filter((r) => isGM || r.requester_id === camp.data?.userId) ?? [];
  const alreadyPending = requests.data?.pending.some(
    (r) => r.character_id === c?.id && r.skill_id === skill?.id,
  );
  async function refresh() {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["skill-requests", id] }),
      qc.invalidateQueries({ queryKey: ["rolls", id] }),
    ]);
  }
  async function request(e: React.FormEvent) {
    e.preventDefault();
    if (!c || !skill || busy || (isGM && !integerInRange(difficulty, 1, 100))) return;
    setBusy(true);
    setError("");
    requestId.current ??= crypto.randomUUID();
    try {
      const { data, error } = await supabase.rpc("request_skill_test", {
        _request: requestId.current,
        _character: c.id,
        _skill: skill.id,
      });
      if (error) throw error;
      if (!data) throw new Error("Não foi possível confirmar a solicitação. Tente novamente.");
      if (isGM) {
        const result = await supabase.rpc("resolve_skill_test", {
          _request: data.id,
          _difficulty: difficulty,
        });
        if (result.error) throw result.error;
        toast.success("Teste concluído e registrado no histórico");
      } else toast.success("Solicitação enviada à mestra");
      requestId.current = null;
      setSkillId("");
    } catch (e) {
      setError(errMsg(e));
    } finally {
      await refresh();
      setBusy(false);
    }
  }
  if (sheets.isPending || chars.isPending || camp.isPending)
    return <LoadingState label="Carregando testes de perícia…" />;
  if (sheets.isError || chars.isError || camp.isError)
    return (
      <ErrorState
        message="Não foi possível carregar as perícias e personagens."
        retry={() => Promise.all([sheets.refetch(), chars.refetch(), camp.refetch()])}
      />
    );
  return (
    <section id="testes" aria-label="Testes de perícia" className="app-panel space-y-6">
      <div className="space-y-2">
        <h2 className="flex items-center gap-2 text-2xl font-semibold">
          <Dices className="size-6 shrink-0 text-primary" />
          Testes de perícia
        </h2>
        <p className="text-sm text-muted-foreground">
          {isGM
            ? "Defina a dificuldade das solicitações de teste abaixo ou faça um teste direto com um personagem seu."
            : "Escolha uma perícia do seu personagem e envie a solicitação. A mestra define a dificuldade e faz a rolagem."}
        </p>
        <HowItWorks title="Como funciona um teste de perícia">
          <ol className="list-decimal space-y-1 pl-5">
            <li>
              {isGM ? "O jogador escolhe" : "Você escolhe"} o personagem e a perícia e envia a solicitação.
            </li>
            <li>
              A quantidade de dados é <strong className="text-foreground">atributo + nível da perícia</strong>{" "}
              (o atributo é o que a perícia usa na ficha). Ex.: atributo 3 e perícia 2 = 5d10.
            </li>
            <li>
              A solicitação fica pendente até a mestra definir a <strong className="text-foreground">dificuldade</strong>{" "}
              e confirmar. Só então os dados são rolados.
            </li>
            <li>
              Cada d10 com resultado <strong className="text-foreground">6 ou mais</strong> vale 1 sucesso.
              Se os sucessos igualarem ou passarem a dificuldade, o teste passa; senão, falha.
            </li>
            <li>O resultado aparece em “Testes resolvidos” e no histórico de rolagens para todos.</li>
          </ol>
        </HowItWorks>
      </div>
      {!options.length ? (
        <EmptyState title="Você ainda não possui personagens com perícias nesta campanha.">
          Use uma ficha vinculada a um modelo com perícias para realizar testes.
        </EmptyState>
      ) : (
        <form
          onSubmit={request}
          className="section-group"
          aria-label={isGM ? "Teste direto da mestra" : "Solicitar teste"}
        >
          <fieldset disabled={busy} className="grid min-w-0 gap-3 sm:grid-cols-2">
            <div className="min-w-0 space-y-1">
              <Label>Personagem do teste</Label>
              <Select
                value={character}
                onValueChange={(v) => {
                  setCharacter(v);
                  setSkillId("");
                  setError("");
                  requestId.current = null;
                }}
              >
                <SelectTrigger aria-label="Personagem do teste">
                  <SelectValue placeholder="Selecionar personagem próprio" />
                </SelectTrigger>
                <SelectContent>
                  {options.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="min-w-0 space-y-1">
              <Label>Perícia do teste</Label>
              <Select
                value={skillId}
                disabled={!c || !skills.length}
                onValueChange={(v) => {
                  setSkillId(v);
                  setError("");
                  requestId.current = null;
                }}
              >
                <SelectTrigger aria-label="Perícia do teste">
                  <SelectValue placeholder="Selecionar perícia da ficha" />
                </SelectTrigger>
                <SelectContent>
                  {skills.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </fieldset>
          {skill && (
            <div className="space-y-3 border-y border-border py-4">
              {skill.description && (
                <p className="break-words text-sm text-muted-foreground">{skill.description}</p>
              )}
              <dl className="grid grid-cols-2 gap-4">
                <div>
                  <dt className="break-words text-sm text-muted-foreground">
                    Atributo · {attribute?.name}
                  </dt>
                  <dd className="font-mono text-2xl">{av}</dd>
                </div>
                <div>
                  <dt className="break-words text-sm text-muted-foreground">
                    Perícia · {skill.name}
                  </dt>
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
                  <dd className="text-sm">
                    {isGM ? "Definida por você abaixo" : "Definida pela mestra"}
                  </dd>
                </div>
              </dl>
              <p className="text-xs text-muted-foreground">
                Cada resultado ≥ 6 vale um sucesso. Os valores salvos na ficha serão validados ao
                realizar o teste.
              </p>
            </div>
          )}
          {isGM && (
            <div className="max-w-xs space-y-1">
              <Label htmlFor="direct-test-difficulty">Dificuldade do teste direto</Label>
              <Input
                id="direct-test-difficulty"
                type="number"
                min={1}
                max={100}
                required
                disabled={busy}
                value={Number.isNaN(difficulty) ? "" : difficulty}
                onChange={(e) => setDifficulty(e.target.valueAsNumber)}
              />
            </div>
          )}
          <Button
            variant={isGM ? "success" : "default"}
            disabled={
              busy ||
              !c ||
              !skill ||
              !attribute ||
              av + sv > 100 ||
              !!alreadyPending ||
              (isGM && !integerInRange(difficulty, 1, 100))
            }
          >
            <Dices className="size-4" />
            {busy
              ? isGM
                ? "Processando teste…"
                : "Enviando solicitação…"
              : isGM
                ? "Confirmar e realizar teste"
                : "Solicitar teste"}
          </Button>
          {alreadyPending && (
            <p role="status" className="text-sm text-muted-foreground">
              Esta perícia já tem uma solicitação aguardando a mestra.
            </p>
          )}
          {av + sv > 100 && (
            <p role="alert" className="text-sm text-destructive">
              O teste excede o limite de 100 dados.
            </p>
          )}
          {c && !skills.length && (
            <p className="text-sm text-muted-foreground">
              Nenhuma perícia disponível neste modelo de ficha. Consulte a mestra.
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </form>
      )}
      {requests.isPending ? (
        <LoadingState label="Carregando solicitações…" />
      ) : requests.isError ? (
        <ErrorState message="Não foi possível carregar as solicitações." retry={requests.refetch} />
      ) : (
        <>
          <section
            id="solicitacoes"
            aria-label="Solicitações pendentes"
            className="section-group scroll-mt-72 sm:scroll-mt-56"
            aria-live="polite"
          >
            <h3 className="text-xl font-semibold">
              {isGM ? "Solicitações pendentes" : "Suas solicitações pendentes"} · {pending.length}
            </h3>
            {!pending.length ? (
              <EmptyState title="Nenhuma solicitação pendente." />
            ) : (
              pending.map((r) => (
                <PendingRequest key={r.id} request={r} isGM={isGM} refresh={refresh} />
              ))
            )}
          </section>
          <div className="section-group" aria-live="polite">
            <h3 className="text-xl font-semibold">Testes resolvidos</h3>
            {!requests.data?.resolved.length ? (
              <EmptyState title="Nenhum teste de perícia resolvido ainda.">
                Os resultados serão públicos e também aparecerão no histórico da campanha.
              </EmptyState>
            ) : (
              requests.data.resolved.map((r) => (
                <article
                  key={r.id}
                  aria-label={`Teste resolvido ${r.character_name} · ${r.skill_name}`}
                  className="min-w-0 space-y-3 border-b border-border py-4 last:border-b-0"
                >
                  <RequestIdentity request={r} />
                  <Badge variant="secondary" className="text-success">
                    Concluído
                  </Badge>
                  {r.roll ? (
                    <DiceResults roll={r.roll} />
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Resultado indisponível. Consulte o histórico da campanha.
                    </p>
                  )}
                  {r.resolved_at && (
                    <p className="text-xs text-muted-foreground">
                      Resolvido em{" "}
                      <time dateTime={r.resolved_at}>
                        {new Date(r.resolved_at).toLocaleString("pt-BR")}
                      </time>
                    </p>
                  )}
                </article>
              ))
            )}
            {!!requests.data && requests.data.resolved.length >= limit && (
              <Button variant="secondary" onClick={() => setLimit((n) => n + 20)}>
                Ver mais testes resolvidos
              </Button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
function RequestIdentity({ request: r }: { request: SkillTestRequest }) {
  return (
    <div className="min-w-0 space-y-1">
      <h4 className="break-words text-xl">
        {r.character_name} · {r.skill_name}
      </h4>
      <p className="break-words text-sm text-muted-foreground">
        Solicitado por <strong>{r.requester_name}</strong> ·{" "}
        <time dateTime={r.created_at}>{new Date(r.created_at).toLocaleString("pt-BR")}</time>
      </p>
    </div>
  );
}
function PendingRequest({
  request: r,
  isGM,
  refresh,
}: {
  request: SkillTestRequest;
  isGM: boolean;
  refresh: () => Promise<unknown>;
}) {
  const [difficulty, setDifficulty] = useState(2);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const available = !!r.character_id && !!r.skill_id;
  async function resolve(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !integerInRange(difficulty, 1, 100)) return;
    setBusy(true);
    setError("");
    try {
      const { error } = await supabase.rpc("resolve_skill_test", {
        _request: r.id,
        _difficulty: difficulty,
      });
      if (error) throw error;
      toast.success("Teste concluído e registrado no histórico");
    } catch (e) {
      setError(errMsg(e));
    } finally {
      await refresh();
      setBusy(false);
    }
  }
  return (
    <article
      aria-label={`Solicitação ${r.character_name} · ${r.skill_name}`}
      className="min-w-0 space-y-3 border-b border-border py-4 last:border-b-0"
    >
      <RequestIdentity request={r} />
      <Badge variant="secondary">{busy ? "Em processamento" : "Aguardando a mestra"}</Badge>
      {!isGM && (
        <p className="text-sm text-muted-foreground">
          Os dados ainda não foram rolados. Quando a mestra definir a dificuldade, o resultado
          aparece em “Testes resolvidos”.
        </p>
      )}
      {isGM && (
        <form onSubmit={resolve} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="space-y-1 sm:w-40">
            <Label htmlFor={`difficulty-${r.id}`}>Dificuldade</Label>
            <Input
              id={`difficulty-${r.id}`}
              type="number"
              required
              min={1}
              max={100}
              disabled={busy || !available}
              value={Number.isNaN(difficulty) ? "" : difficulty}
              onChange={(e) => setDifficulty(e.target.valueAsNumber)}
            />
          </div>
          <Button
            variant="success"
            disabled={busy || !available || !integerInRange(difficulty, 1, 100)}
          >
            {busy ? "Processando teste…" : "Confirmar e realizar teste"}
          </Button>
        </form>
      )}
      {!available && (
        <p className="text-sm text-destructive">
          O personagem ou a perícia foi removido. Esta solicitação não pode ser realizada.
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </article>
  );
}
