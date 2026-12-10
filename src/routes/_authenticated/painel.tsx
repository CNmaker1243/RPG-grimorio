import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { LoadingState, ErrorState, EmptyState } from "@/components/Feedback";
import { Crown, Plus, LogIn, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { myCampaignsQuery, errMsg, createCampaign } from "@/lib/rpg";

export const Route = createFileRoute("/_authenticated/painel")({
  head: () => ({
    meta: [
      { title: "Painel — Grimório PC" },
      { name: "description", content: "Suas campanhas de RPG." },
      { property: "og:title", content: "Painel — Grimório PC" },
      { property: "og:description", content: "Suas campanhas de RPG." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Painel,
});

function Painel() {
  const { data, isLoading, isError, refetch } = useQuery(myCampaignsQuery());
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !name.trim()) return;
    setBusy(true);
    try {
      const id = await createCampaign(name);
      setName("");
      await qc.invalidateQueries({ queryKey: ["my-campaigns"] });
      await navigate({ to: "/campanha/$id", params: { id } });
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusy(false);
    }
  }

  async function join(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { data: id, error } = await supabase.rpc("join_campaign", { _code: code });
    setBusy(false);
    if (error) {
      toast.error(errMsg(error));
      return;
    }
    setCode("");
    qc.invalidateQueries({ queryKey: ["my-campaigns"] });
    navigate({ to: "/campanha/$id", params: { id: id as string } });
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-border pb-3">
        <p className="cx-label">Registro de campanhas</p>
        <h1 className="text-3xl font-bold sm:text-4xl">Minhas campanhas</h1>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <form onSubmit={create} className="space-y-3 border-b border-border pb-6">
          <h2 className="flex items-center gap-2 text-2xl font-semibold">
            <Plus className="h-5 w-5 text-primary" /> Nova campanha
          </h2>
          <Label htmlFor="cname">Nome da campanha</Label>
          <Input
            id="cname"
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Button type="submit" disabled={busy || !name.trim()}>
            {busy ? "Aguarde…" : "Criar como mestra"}
          </Button>
        </form>
        <form onSubmit={join} className="space-y-3 border-b border-border pb-6">
          <h2 className="flex items-center gap-2 text-2xl font-semibold">
            <LogIn className="h-5 w-5 text-primary" /> Entrar com convite
          </h2>
          <Label htmlFor="code">Código de convite</Label>
          <Input
            id="code"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            className="font-mono tracking-normal"
          />
          <Button type="submit" variant="secondary" disabled={busy || !code.trim()}>
            {busy ? "Aguarde…" : "Entrar como jogador"}
          </Button>
        </form>
      </div>

      <section>
        <h2 className="mb-3 text-3xl font-semibold">Suas mesas</h2>
        {isLoading ? (
          <LoadingState label="Carregando suas campanhas…" />
        ) : isError ? (
          <ErrorState message="Não foi possível carregar suas campanhas." retry={refetch} />
        ) : !data?.length ? (
          <EmptyState title="Você ainda não participa de nenhuma campanha.">
            Crie uma mesa ou entre com um convite acima.
          </EmptyState>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.map(({ role, campaign }) => (
              <Link
                key={campaign.id}
                to="/campanha/$id"
                params={{ id: campaign.id }}
                className="rounded-[4px] border-l-2 border-transparent bg-card p-5 transition-colors hover:border-primary"
              >
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                  <h3 className="min-w-0 break-words text-2xl font-semibold">{campaign.name}</h3>
                  <Badge variant={role === "mestra" ? "default" : "secondary"} className="shrink-0">
                    {role === "mestra" ? (
                      <Crown className="mr-1 h-3 w-3" />
                    ) : (
                      <User className="mr-1 h-3 w-3" />
                    )}
                    {role === "mestra" ? "Mestra" : "Jogador"}
                  </Badge>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
