# Brand audit — nova identidade visual

## Tokens (src/styles.css)
- `--brand-bg #171322` → background; `--brand-surface #24212E` → card/popover/sidebar; `--brand-secondary #38245B` → secondary, bordas (mistura); `--brand-highlight #8B5CF6` → primary, ring, links; `--brand-action #42D392` → novo token `success` (`bg-success`, `text-success`, botão `variant="success"`).
- Derivados só para estados: muted, accent, border/input (color-mix das cores oficiais).
- Fontes: Space Grotesk (`--font-display`, h1–h4), Inter (`--font-sans`, corpo), carregadas por `<link>` em `__root.tsx`.
- Foco visível global em roxo (`:focus-visible`).

## Logo
- Arquivo original transparente enviado ao CDN (`src/assets/grimorio-logo.png.asset.json`), sem edição; componente `BrandLogo` preserva proporção (`w-auto`).
- Usada em: cabeçalho interno (`AppHeader`), página inicial, login/cadastro.
- Favicon: `public/favicon.png` 64×64 recortado e centralizado sem deformar; `favicon.ico` antigo removido.

## Componentes ajustados
- Todos os componentes shadcn herdam os tokens; overlays de Sheet/Drawer passaram a usar `bg-background/80`.
- Resultado "Sucesso" dos testes agora em verde de ação.

## Testes
- Página inicial e login em 390px e 1280px: logo carregada com fundo transparente, Space Grotesk aplicada, sem rolagem horizontal.
- Suíte automatizada: 37 testes em 10 arquivos aprovados.

## Pendências
- Telas internas (sala, fichas, combate, itens, mestra) não foram conferidas visualmente com sessão nesta etapa; herdam os tokens, mas precisam de revisão manual.
- Tela de carregamento com logo não existe (carregamentos usam skeletons).
- Nenhuma regra, permissão, banco ou realtime foi alterado.
