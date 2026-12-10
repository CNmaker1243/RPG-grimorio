import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { PageLoadingState, ErrorState, EmptyState } from "@/components/Feedback";
import { ArrowLeft, Crown } from "lucide-react";
import { campaignQuery } from "@/lib/rpg";

export const Route = createFileRoute("/_authenticated/campanha/$id")({
  head: () => ({
    meta: [
      { title: "Sala da campanha — Grimório PC" },
      { name: "description", content: "Sala da campanha de RPG." },
      { property: "og:title", content: "Sala da campanha — Grimório PC" },
      { property: "og:description", content: "Sala da campanha de RPG." },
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
    "shrink-0 border-b-2 border-transparent px-4 py-3 font-[family-name:var(--cx-mono)] text-xs uppercase tracking-[0.1em] text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";
  const active = { className: "!border-primary !text-foreground" };
  return (
    <div className="space-y-6" style={{ ["--cx-mono" as string]: '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace' }}>
      <header className="space-y-3">
        <Button asChild variant="link" className="h-auto min-h-0 px-0">
          <Link to="/painel">
            <ArrowLeft /> Minhas campanhas
          </Link>
        </Button>
        <div className="rounded-[4px] bg-card">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 px-4 pt-4 pb-3 sm:px-5">
            <div className="min-w-0">
              <p className="font-[family-name:var(--cx-mono)] text-[0.7rem] uppercase tracking-[0.12em] text-muted-foreground">
                Campanha
              </p>
              <h1 className="min-w-0 break-words font-sans text-2xl font-bold sm:text-3xl">
                {data.campaign.name}
              </h1>
            </div>
            <p className="shrink-0 font-[family-name:var(--cx-mono)] text-xs uppercase tracking-[0.1em]">
              <span className="text-muted-foreground">Papel · </span>
              <span className={isMestra ? "text-primary" : "text-foreground"}>
                {isMestra ? "Mestra" : "Jogador"}
              </span>
            </p>
          </div>
          <nav aria-label="Navegação da campanha" className="flex overflow-x-auto border-t border-border px-1">
            <Link to="/campanha/$id" params={{ id }} activeOptions={{ exact: true }} className={tab} activeProps={active}>
              Campanha
            </Link>
            <Link to="/campanha/$id/fichas" params={{ id }} className={tab} activeProps={active}>
              Personagens
            </Link>
            <Link to="/campanha/$id/itens" params={{ id }} className={tab} activeProps={active}>
              Equipamentos
            </Link>
            {isMestra && (
              <Link to="/campanha/$id/mestra" params={{ id }} className={`${tab} flex items-center gap-1`} activeProps={active}>
                <Crown className="h-3.5 w-3.5" /> Painel da mestra
              </Link>
            )}
          </nav>
        </div>
      </header>
      <Outlet />
    </div>
  );
}
