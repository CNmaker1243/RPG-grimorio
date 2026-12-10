import { Button } from "@/components/ui/button";
import { LoadingState, ErrorState, EmptyState } from "@/components/Feedback";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { currentUserId } from "@/lib/rpg";

export const Route = createFileRoute("/_authenticated/fichas")({
  head: () => ({
    meta: [
      { title: "Minhas fichas — Grimório PC" },
      { name: "description", content: "Todas as suas fichas de personagem." },
      { property: "og:title", content: "Minhas fichas — Grimório PC" },
      { property: "og:description", content: "Todas as suas fichas de personagem." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MinhasFichas,
});

function MinhasFichas() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["my-characters"],
    queryFn: async () => {
      const uid = await currentUserId();
      if (!uid) throw new Error("Entre para acessar suas fichas.");
      const { data, error } = await supabase
        .from("characters")
        .select("*, campaign:campaigns(name)")
        .eq("owner_id", uid)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  return (
    <div className="space-y-4">
      <div className="border-b border-border pb-3">
        <p className="cx-label">Registro de personagens</p>
        <h1 className="text-3xl font-bold sm:text-4xl">Minhas fichas</h1>
      </div>
      {isLoading ? (
        <LoadingState label="Carregando suas fichas…" />
      ) : isError ? (
        <ErrorState message="Não foi possível carregar suas fichas." retry={refetch} />
      ) : !data?.length ? (
        <EmptyState
          title="Você ainda não possui fichas."
          action={
            <Button asChild variant="secondary">
              <Link to="/painel">Ver minhas campanhas</Link>
            </Button>
          }
        >
          Crie seu personagem dentro de uma campanha.
        </EmptyState>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((c) => (
            <Link
              key={c.id}
              to="/campanha/$id/fichas"
              params={{ id: c.campaign_id }}
              className="rounded-[4px] border-l-2 border-transparent bg-card p-5 hover:border-primary"
            >
              <h3 className="break-words text-2xl font-semibold">{c.name}</h3>
              <p className="text-sm text-muted-foreground">{c.campaign?.name}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
