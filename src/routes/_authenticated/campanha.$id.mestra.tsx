import { useConfirm } from "@/components/ConfirmProvider";
import { LoadingState, EmptyState, ErrorState } from "@/components/Feedback";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Copy, Crown, RefreshCw, ShieldMinus, ShieldPlus, UserMinus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { campaignQuery, membersQuery, errMsg } from "@/lib/rpg";
import { TemplateEditor } from "@/components/TemplateEditor";
import { TemplatePermissions } from "@/components/TemplatePermissions";
import { integerInRange } from "@/lib/validation";
import { useSheetUpdates } from "@/hooks/use-sheet-updates";
import { SetupChecklist } from "@/components/SetupChecklist";

export const Route = createFileRoute("/_authenticated/campanha/$id/mestra")({
  head: () => ({
    meta: [
      { title: "Painel da mestra — Grimório PC" },
      {
        name: "description",
        content: "Configurações, convites e participantes da campanha no Grimório PC.",
      },
      { property: "og:title", content: "Painel da mestra — Grimório PC" },
      {
        property: "og:description",
        content: "Configurações, convites e participantes da campanha no Grimório PC.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PainelMestra,
});

function PainelMestra() {
  const confirm = useConfirm();
  const { id } = Route.useParams();
  useSheetUpdates(id);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const camp = useQuery(campaignQuery(id));
  const members = useQuery(membersQuery(id));
  const c = camp.data?.campaign;
  const [name, setName] = useState("");
  const [limit, setLimit] = useState(1);
  useEffect(() => {
    if (c) {
      setName(c.name);
      setLimit(c.max_characters_per_player);
    }
  }, [c]);

  if (camp.data?.me?.role !== "mestra")
    return <p className="text-muted-foreground">Área exclusiva das mestras da campanha.</p>;
  if (!c) return null;
  const isOwner = camp.data.userId === c.owner_id;
  const masters = members.data?.filter((m) => m.role === "mestra") ?? [];
  const link = `${window.location.origin}/convite/${c.invite_code}`;
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["campaign", id] });
    qc.invalidateQueries({ queryKey: ["members", id] });
    qc.invalidateQueries({ queryKey: ["my-campaigns"] });
  };

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !integerInRange(limit, 0, 50)) return;
    const { error } = await supabase
      .from("campaigns")
      .update({ name: name.trim(), max_characters_per_player: limit })
      .eq("id", id);
    if (error) {
      toast.error(errMsg(error));
      return;
    }
    toast.success("Configurações salvas");
    refresh();
  }
  async function regen() {
    if (
      !(await confirm({
        title: "Gerar novo convite?",
        description:
          "O código e o link atuais deixarão de funcionar. Os participantes da campanha não serão removidos.",
        action: "Gerar novo convite",
      }))
    )
      return;
    const { error } = await supabase.rpc("regenerate_invite", { _campaign: id });
    if (error) {
      toast.error(errMsg(error));
      return;
    }
    toast.success("Novo código gerado; o anterior deixou de funcionar");
    refresh();
  }
  async function updateMember(
    mid: string,
    patch: { can_create_characters?: boolean; max_characters?: number | null },
  ) {
    if (
      patch.max_characters !== undefined &&
      patch.max_characters !== null &&
      !integerInRange(patch.max_characters, 0, 50)
    )
      return;
    const { error } = await supabase.from("campaign_members").update(patch).eq("id", mid);
    if (error) {
      toast.error(errMsg(error));
      return;
    }
    refresh();
  }
  async function setRole(mid: string, n: string, role: "mestra" | "jogador") {
    const promote = role === "mestra";
    if (
      !(await confirm({
        title: promote ? `Tornar "${n}" co-mestra?` : `Voltar "${n}" a jogador?`,
        description: promote
          ? "Ela terá as mesmas ferramentas de mestra: verá todas as fichas e inventários e poderá gerenciar modelos, itens, combates e testes. Só você pode alterar papéis ou remover pessoas."
          : "Ela perderá as ferramentas de mestra e passará a ver só as próprias fichas.",
        action: promote ? "Tornar co-mestra" : "Voltar a jogador",
      }))
    )
      return;
    const { error } = await supabase.from("campaign_members").update({ role }).eq("id", mid);
    if (error) {
      toast.error(errMsg(error));
      return;
    }
    toast.success(promote ? "Agora é co-mestra" : "Agora é jogador");
    refresh();
  }
  async function removeMember(mid: string, n: string) {
    if (
      !(await confirm({
        title: `Remover "${n}" da campanha?`,
        description:
          "O jogador perderá acesso à campanha e às suas fichas. O histórico será preservado.",
        action: "Remover jogador",
      }))
    )
      return;
    const { error } = await supabase.from("campaign_members").delete().eq("id", mid);
    if (error) {
      toast.error(errMsg(error));
      return;
    }
    refresh();
  }
  async function deleteCampaign() {
    if (
      !(await confirm({
        title: `Excluir a campanha "${c?.name}"?`,
        description:
          "Todos os personagens, modelos, itens, combates e rolagens desta campanha serão apagados permanentemente. Isso não pode ser desfeito.",
      }))
    )
      return;
    const { error } = await supabase.from("campaigns").delete().eq("id", id);
    if (error) {
      toast.error(errMsg(error));
      return;
    }
    qc.invalidateQueries({ queryKey: ["my-campaigns"] });
    navigate({ to: "/painel" });
  }
  const copy = (t: string) =>
    navigator.clipboard
      .writeText(t)
      .then(() => toast.success("Copiado"))
      .catch(() =>
        toast.error("Não foi possível copiar. Selecione o código ou link e copie manualmente."),
      );

  return (
    <div className="space-y-8">
      <h2 className="text-3xl">Painel da mestra</h2>
      <nav aria-label="Configurações da mestra" className="section-nav">
        {[
          ["preparacao", "Preparação"],
          ["convites", "Convites"],
          ["configuracoes", "Configurações"],
          ["mestras", "Mestras"],
          ["jogadores", "Jogadores e limites"],
          ["modelos", "Modelos e perícias"],
          ["testes-livres", "Testes de perícia"],
          ["perigo", "Zona de perigo"],
        ].map(([anchor, text]) => (
          <Button asChild variant="secondary" key={anchor}>
            <a href={`#${anchor}`}>{text}</a>
          </Button>
        ))}
      </nav>
      <SetupChecklist id={id} />
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
        <section id="convites" className="app-panel space-y-4">
          <h2 className="text-2xl font-semibold">Convite</h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-border bg-muted px-3 py-2 font-mono text-lg tracking-normal">
              {c.invite_code}
            </span>
            <Button variant="secondary" size="sm" onClick={() => copy(c.invite_code)}>
              <Copy className="h-4 w-4" /> Código
            </Button>
            <Button variant="secondary" size="sm" onClick={() => copy(link)}>
              <Copy className="h-4 w-4" /> Link
            </Button>
            <Button variant="ghost" size="sm" onClick={regen}>
              <RefreshCw className="h-4 w-4" /> Gerar novo
            </Button>
          </div>
          <p className="break-all text-sm text-muted-foreground">{link}</p>
        </section>

        <form id="configuracoes" onSubmit={saveSettings} className="app-panel space-y-4">
          <h2 className="text-2xl font-semibold">Configurações da campanha</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="n">Nome</Label>
              <Input
                id="n"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="l">Fichas por jogador (padrão)</Label>
              <Input
                id="l"
                type="number"
                min={0}
                max={50}
                required
                value={Number.isNaN(limit) ? "" : limit}
                onChange={(e) => setLimit(e.target.valueAsNumber)}
              />
            </div>
          </div>
          <Button
            variant="success"
            type="submit"
            disabled={!name.trim() || !integerInRange(limit, 0, 50)}
          >
            Salvar
          </Button>
        </form>
      </div>

      <section id="mestras" className="app-panel">
        <h2 className="mb-3 text-2xl font-semibold">Mestras</h2>
        <ul className="divide-y divide-border">
          {masters.map((m) => {
            const creator = m.user_id === c.owner_id;
            return (
              <li key={m.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:flex-wrap sm:items-center">
                <span className="flex min-w-0 items-center gap-2 font-semibold sm:w-48">
                  <Crown aria-hidden className="h-4 w-4 shrink-0 text-primary" />
                  <span className="break-words">{m.name}</span>
                </span>
                <span className="cx-label">{creator ? "Criadora" : "Co-mestra"}</span>
                {isOwner && !creator && (
                  <div className="flex flex-wrap gap-2 sm:ml-auto">
                    <Button variant="secondary" size="sm" onClick={() => setRole(m.id, m.name, "jogador")}>
                      <ShieldMinus className="h-4 w-4" /> Voltar a jogador
                    </Button>
                    <Button variant="ghost" size="sm" className="text-destructive" onClick={() => removeMember(m.id, m.name)}>
                      <UserMinus className="h-4 w-4" /> Remover
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-sm text-muted-foreground">
          {isOwner
            ? "Só você, como criadora, pode tornar jogadores co-mestras, rebaixá-las ou remover participantes."
            : "Só a criadora da campanha pode alterar papéis ou remover participantes."}
        </p>
      </section>

      <section id="jogadores" className="app-panel">
        <h2 className="mb-3 text-2xl font-semibold">Jogadores</h2>
        {members.isPending ? (
          <LoadingState label="Carregando jogadores…" />
        ) : members.isError ? (
          <ErrorState message="Não foi possível carregar os jogadores." retry={members.refetch} />
        ) : null}
        <ul className="divide-y divide-border">
          {members.data
            ?.filter((m) => m.role === "jogador")
            .map((m) => (
              <li
                key={m.id}
                className="flex flex-col gap-4 py-5 sm:flex-row sm:flex-wrap sm:items-center"
              >
                <span className="break-words font-semibold sm:w-48">{m.name}</span>
                <label className="flex items-center gap-2 text-sm">
                  <Switch
                    checked={m.can_create_characters}
                    onCheckedChange={(v) => updateMember(m.id, { can_create_characters: v })}
                  />
                  Pode criar fichas
                </label>
                <label className="flex items-center gap-2 text-sm">
                  Limite próprio
                  <Input
                    type="number"
                    min={0}
                    max={50}
                    className="w-20"
                    key={`${m.id}-${m.max_characters}`}
                    defaultValue={m.max_characters ?? ""}
                    placeholder={String(c.max_characters_per_player)}
                    onBlur={(e) => {
                      const v = e.target.value === "" ? null : Number(e.target.value);
                      if (v !== null && !integerInRange(v, 0, 50)) {
                        e.target.value = m.max_characters === null ? "" : String(m.max_characters);
                        return;
                      }
                      if (v !== m.max_characters) updateMember(m.id, { max_characters: v });
                    }}
                  />
                </label>
                {isOwner && (
                  <div className="flex flex-wrap gap-2 sm:ml-auto">
                    <Button variant="secondary" size="sm" onClick={() => setRole(m.id, m.name, "mestra")}>
                      <ShieldPlus className="h-4 w-4" /> Tornar co-mestra
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => removeMember(m.id, m.name)}
                    >
                      <UserMinus className="h-4 w-4" /> Remover
                    </Button>
                  </div>
                )}
                <TemplatePermissions id={id} memberId={m.id} />
              </li>
            ))}
          {!members.data?.some((m) => m.role === "jogador") && (
            <li className="py-2 text-sm text-muted-foreground">
              Nenhum jogador ainda. Compartilhe o convite.
            </li>
          )}
        </ul>
      </section>

      <TemplateEditor id={id} />
      <section id="testes-livres" className="app-panel space-y-3">
        <h2 className="text-2xl">Testes de perícia</h2>
        <p className="text-sm text-muted-foreground">
          As solicitações de teste e a definição da dificuldade ficam na sala da campanha. Não é
          preciso cadastrar testes antes.
        </p>
        <Button asChild variant="secondary">
          <Link to="/campanha/$id" params={{ id }} hash="testes">
            Abrir solicitações de teste
          </Link>
        </Button>
      </section>

      {camp.data.userId === c.owner_id && (
        <section id="perigo" className="app-panel border-destructive/50">
          <h2 className="text-2xl font-semibold text-destructive">Zona de perigo</h2>
          <Button variant="destructive" className="mt-3" onClick={deleteCampaign}>
            Excluir campanha
          </Button>
        </section>
      )}
    </div>
  );
}
