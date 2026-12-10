import { createFileRoute } from "@tanstack/react-router";
import type { CSSProperties } from "react";

// Isolated typography preview (option 3). Fonts load only on this route; nothing here touches data.
const HEAD = "'Chakra Petch', ui-sans-serif, system-ui, sans-serif";
const BODY = "'IBM Plex Sans', ui-sans-serif, system-ui, sans-serif";
const MONO = "'IBM Plex Mono', ui-monospace, monospace";
const h: CSSProperties = { fontFamily: HEAD };
const m: CSSProperties = { fontFamily: MONO };

export const Route = createFileRoute("/_authenticated/teste-tipografia")({
  head: () => ({
    meta: [{ title: "Prévia tipográfica — Grimório PC" }, { name: "robots", content: "noindex" }],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;600;700&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap",
      },
    ],
  }),
  component: TypePreview,
});

const ATRIBUTOS = [
  ["Força", 42],
  ["Destreza", 67],
  ["Intelecto", 81],
  ["Vontade", 55],
] as const;
const PERICIAS = [
  ["Eletrônica", 3, 5],
  ["Medicina de campo", 2, 5],
  ["Pilotagem", 4, 5],
] as const;
const ABAS = ["Visão geral", "Atributos", "Perícias", "Equipamentos", "Anotações"];

function Role({ children }: { children: string }) {
  return (
    <span
      style={m}
      className="ml-2 align-middle text-[0.6rem] font-normal normal-case tracking-normal text-muted-foreground"
    >
      [{children}]
    </span>
  );
}

function TypePreview() {
  return (
    <div style={{ fontFamily: BODY }} className="space-y-6">
      <p
        style={m}
        role="note"
        className="border-l-2 border-success bg-card px-3 py-2 text-xs uppercase tracking-[0.08em] text-success"
      >
        PRÉVIA TIPOGRÁFICA — CONTEÚDO ILUSTRATIVO, NÃO É UMA FICHA REAL
      </p>

      <header className="space-y-2">
        <p style={m} className="text-xs uppercase tracking-[0.12em] text-muted-foreground">
          Opção 3 · Chakra Petch + IBM Plex Sans + IBM Plex Mono
        </p>
        <h1 style={h} className="text-3xl font-bold uppercase tracking-[0.02em] sm:text-4xl">
          Registro de tripulante<Role>Chakra Petch · título</Role>
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          Subtítulo e descrições usam IBM Plex Sans, pensada para leitura prolongada em telas.
          <Role>IBM Plex Sans · descrição</Role>
        </p>
      </header>

      <div role="presentation" className="flex gap-1 overflow-x-auto border-b border-border">
        {ABAS.map((a, i) => (
          <span
            key={a}
            style={h}
            className={`shrink-0 whitespace-nowrap px-3 py-2 text-sm font-semibold uppercase tracking-[0.06em] ${i === 0 ? "border-b-2 border-primary text-primary" : "text-muted-foreground"}`}
          >
            {a}
          </span>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <section className="rounded-[4px] bg-card p-4 sm:p-6">
          <h2
            style={h}
            className="border-b border-border pb-3 text-lg font-semibold uppercase tracking-[0.04em]"
          >
            Identificação<Role>título de painel</Role>
          </h2>
          <dl className="mt-4 space-y-3">
            <div>
              <dt className="text-xs font-medium text-muted-foreground">
                Nome do personagem <Role>label</Role>
              </dt>
              <dd style={h} className="text-xl font-semibold">
                Exemplo Ilustrativo
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Identificador</dt>
              <dd style={m} className="text-sm">
                REG-0000-DEMO
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">
                Situação <Role>status</Role>
              </dt>
              <dd style={m} className="text-xs uppercase tracking-[0.1em] text-success">
                ● Salvo · 10/12 16:12
              </dd>
            </div>
          </dl>
          <p className="mt-4 text-sm leading-relaxed">
            Texto corrido de exemplo: anotações, descrições de itens e explicações de regras
            aparecem nesta fonte, com espaçamento confortável para parágrafos mais longos.
          </p>
          <button
            type="button"
            disabled
            style={h}
            className="mt-4 min-h-11 w-full cursor-not-allowed rounded-[4px] bg-success px-4 text-sm font-semibold uppercase tracking-[0.08em] text-success-foreground opacity-90"
          >
            Salvar alterações (sem ação)
          </button>
        </section>

        <section className="rounded-[4px] bg-card p-4 sm:p-6">
          <h2
            style={h}
            className="border-b border-border pb-3 text-lg font-semibold uppercase tracking-[0.04em]"
          >
            Atributos<Role>título de painel</Role>
          </h2>
          <ul className="mt-4 grid grid-cols-2 gap-3">
            {ATRIBUTOS.map(([n, v]) => (
              <li key={n} className="border-l-2 border-primary bg-background px-3 py-2">
                <span className="block text-xs text-muted-foreground">{n}</span>
                <span style={m} className="text-2xl font-semibold tabular-nums">
                  {v}
                </span>
                <span style={m} className="text-xs text-muted-foreground">
                  {" "}
                  /100
                </span>
              </li>
            ))}
          </ul>
          <h3 style={h} className="mt-6 text-base font-semibold uppercase tracking-[0.04em]">
            Perícias
          </h3>
          <table className="mt-2 w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th className="py-1 font-medium">Perícia</th>
                <th className="py-1 text-right font-medium">
                  Nível <Role>mono</Role>
                </th>
              </tr>
            </thead>
            <tbody>
              {PERICIAS.map(([n, l, max]) => (
                <tr key={n} className="border-t border-border">
                  <td className="py-2">{n}</td>
                  <td style={m} className="py-2 text-right tabular-nums">
                    <span className="text-primary">{l}</span>
                    <span className="text-muted-foreground">/{max}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
