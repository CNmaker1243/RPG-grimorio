import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageLoadingState, ErrorState, EmptyState } from "@/components/Feedback";
import { ArrowLeft, Crown } from "lucide-react";
import { campaignQuery } from "@/lib/rpg";

export const Route = createFileRoute("/_authenticated/campanha/$id")({
  head: () => ({
    meta: [
      { title: "Sala da campanha — Grimório" },
      { name: "description", content: "Sala da campanha de RPG." },
      { property: "og:title", content: "Sala da campanha — Grimório" },
      { property: "og:description", content: "Sala da campanha de RPG." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CampaignLayout,
});

export function useCampaign() {
  const { id } = Route.useParams();
  return useQuery(campaignQuery(id));
}

function CampaignLayout() {
  const { id } = Route.useParams();
  const { data, isLoading, isError, refetch } = useCampaign();
  if (isLoading) return <PageLoadingState label="Abrindo campanha…" />;
  if (isError)
    return (
      <ErrorState
        message="Não foi possível abrir a campanha. Verifique sua conexão e tente novamente."
        retry={refetch}
      />
    );
  if (!data || !data.me)
    return (
      <EmptyState
        title="Campanha indisponível"
        action={
          <Button asChild variant="secondary">
            <Link to="/painel">Voltar às campanhas</Link>
          </Button>
        }
      >
        Ela pode ter sido removida ou você não participa mais dela.
      </EmptyState>
    );
  const isMestra = data.me.role === "mestra";
  const tab =
    "rounded-md px-3 py-3 text-sm font-medium hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  const active = { className: "bg-secondary text-primary" };
  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <Button asChild variant="link" className="h-auto min-h-0 px-0">
          <Link to="/painel">
            <ArrowLeft /> Minhas campanhas
          </Link>
        </Button>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <h1 className="min-w-0 break-words text-3xl font-bold sm:text-4xl">
            {data.campaign.name}
          </h1>
          <Badge className="mt-2 shrink-0" variant={isMestra ? "default" : "secondary"}>
            {isMestra ? "Mestra" : "Jogador"}
          </Badge>
        </div>
      </header>
      <nav
        aria-label="Navegação da campanha"
        className="flex flex-wrap gap-1 border-b border-border pb-2"
      >
        <Link
          to="/campanha/$id"
          params={{ id }}
          activeOptions={{ exact: true }}
          className={tab}
          activeProps={active}
        >
          Sala da campanha
        </Link>
        <Link to="/campanha/$id/fichas" params={{ id }} className={tab} activeProps={active}>
          {isMestra ? "Fichas" : "Minhas fichas"}
        </Link>
        <Link to="/campanha/$id/itens" params={{ id }} className={tab} activeProps={active}>
          {isMestra ? "Itens" : "Meus itens"}
        </Link>
        {isMestra && (
          <Link
            to="/campanha/$id/mestra"
            params={{ id }}
            className={`${tab} flex items-center gap-1`}
            activeProps={active}
          >
            <Crown className="h-4 w-4" /> Painel da mestra
          </Link>
        )}
      </nav>
      <Outlet />
    </div>
  );
}
