import { Button } from "@/components/ui/button";
import { LoadingState, ErrorState, EmptyState } from "@/components/Feedback";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { campaignQuery, charactersQuery } from "@/lib/rpg";
import { ItemsManager, CharacterItems } from "@/components/Items";
import { useSheetUpdates } from "@/hooks/use-sheet-updates";

export const Route = createFileRoute("/_authenticated/campanha/$id/itens")({
  head: () => ({
    meta: [
      { title: "Itens da campanha — Grimório PC" },
      {
        name: "description",
        content: "Itens, bônus, propriedades e fórmulas de dano definidos pela mestra.",
      },
      { property: "og:title", content: "Itens da campanha — Grimório PC" },
      {
        property: "og:description",
        content: "Itens, bônus, propriedades e fórmulas de dano definidos pela mestra.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Itens,
});

function Itens() {
  const { id } = Route.useParams();
  useSheetUpdates(id);
  const camp = useQuery(campaignQuery(id));
  const chars = useQuery(charactersQuery(id));
  if (chars.isPending) return <LoadingState label="Carregando inventário…" />;
  if (chars.isError)
    return <ErrorState message="Não foi possível carregar seu inventário." retry={chars.refetch} />;
  if (camp.data?.me?.role === "mestra") return <ItemsManager id={id} />;
  const mine = chars.data?.filter((c) => c.owner_id === camp.data?.userId) ?? [];
  return (
    <div className="space-y-6">
      {!mine.length ? (
        <EmptyState
          title="Você ainda não tem fichas nesta campanha."
          action={
            <Button asChild variant="secondary">
              <Link to="/campanha/$id/fichas" params={{ id }}>
                Ver fichas
              </Link>
            </Button>
          }
        >
          Os itens são entregues pela mestra aos personagens.
        </EmptyState>
      ) : (
        mine.map((c) => (
          <section key={c.id} className="min-w-0 border-b border-border pb-6">
            <h2 className="break-words text-2xl font-semibold">{c.name}</h2>
            <CharacterItems campaignId={id} characterId={c.id} />
          </section>
        ))
      )}
    </div>
  );
}
