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

# Rodada complementar — 10/12/2026

## Escopo e acesso
- Identidade oficial preservada: nenhuma alteração de logo, asset, paleta, fontes ou dependências.
- Sessão autorizada da pessoa solicitante restaurada; as três campanhas existentes nessa sessão têm papel **Mestra**. Nenhuma conta, campanha, ficha, item ou rolagem foi criada; nenhum dado foi salvo, removido ou alterado.
- Não foi escolhida outra conta nem simulada permissão de Jogador. Esse papel permanece pendente por falta de sessão autorizada disponível.
- Verificação realizada no aplicativo em execução, com Playwright/Chromium: 390px (celular), 768px (tablet), 1280px (desktop, altura 1800px). Capturas de tela e snapshots em `/tmp/browser/brand-review` são evidências temporárias desta execução, não arquivos permanentes do projeto.

## Tabela por área/tela

| Área/tela | Situação | Evidência / limitação |
| --- | --- | --- |
| Painel/listagem de campanhas | Verificada | Três campanhas reais da sessão, todas Mestra; 390/768/1280px sem overflow horizontal. Ações de criação/entrada permaneceram neutras e não foram executadas. |
| Listagem geral de fichas `/fichas` | Verificada | Página acessível nas três larguras, sem overflow. |
| Sala da campanha | Verificada | As três salas existentes foram abertas nas três larguras. Navegação, participantes, controles e seções preservados. |
| Fichas e atributos | Corrigida | Duas fichas existentes na campanha com modelo e atributo foram visualizadas; indicador Salvo e botão Salvar ficha passaram a verde. Botão sem alterações permaneceu disabled, opacidade 0,5. Nenhuma edição foi salva. |
| Modelos/editor de ficha | Corrigida | Modelo existente, campo de atributo, seletor de tipo, remoção e adicionar campo conferidos nas três larguras. Salvar modelo verde; adicionar permanece secundário. |
| Perícias | Verificada / pendente | Formulário de nova perícia e estado disabled conferidos; nenhum modelo acessível tinha perícias cadastradas. Edição de perícia existente e níveis na ficha não foram certificados. Botão de edição usa success, criação permanece primária. |
| Itens | Verificada / pendente | Formulário de criação aberto sem envio e lista vazia conferidos nas três larguras. Nenhuma campanha acessível tinha itens; edição e entrega reais não puderam ser visualizadas. Salvar item/Entregar receberam success, criar continua primário. |
| Inventário | Verificada / pendente | Estado vazio das fichas existentes conferido. Inventário preenchido, quantidades e propriedades aguardam dados existentes acessíveis; nada foi criado para preencher a tela. |
| Dados individuais e combinados | Verificada | Controles, troca de modalidade e quantidades visualizados; rolar permanece roxo. Nenhuma rolagem executada para não adicionar registros. |
| Histórico de dados | Verificada | Histórico existente de rolagem livre e ataque em combate, com autor, personagem, expressão, dados, total e horário; conferido nas três larguras. Não foi criado resultado novo. |
| Testes de sucesso | Verificada / pendente | Formulários de configuração e execução sem testes disponíveis conferidos, incluindo controles disabled. Não existem testes/perícias disponíveis para validar resultado ao vivo ou edição de teste existente. Sucesso já estava verde e não foi recolorido redundante; dados que contam sucesso e borda do resultado foram alinhados ao token semântico. |
| Combate | Verificada / pendente | Combate existente aguardando defesa, participantes, atributo, resultados e próxima etapa visualizados nas três larguras. Nenhuma ação executada. Estados de vitória, empate, dano e demais etapas não certificados nesta rodada. |
| Configurações da mestra | Corrigida | Convites, configurações, jogadores/limites, modelos/perícias, testes e zona de perigo nas três campanhas; Salvar verde. Nenhuma configuração ou convite alterado. |
| Abertura da campanha | Corrigida | Requisição de leitura retida somente no navegador: BrandLogo carregada, 37×48px, fonte original 1102×1428; captura mostra transparência e proporção. Ao liberar a leitura, a sala abriu normalmente. |
| Skeletons locais | Verificada / preservada | Implementação de LoadingState e todos os seus usos locais mantidos; listas não foram substituídas por tela bloqueante. Não foi retida individualmente cada consulta de cada lista. |
| Fluxo Jogador: painel, sala, fichas, itens, testes, combate e histórico | Pendente | A sessão autorizada só possui participação como Mestra; nenhuma sessão Jogador autorizada disponível nesta rodada. |
| Painel da mestra no papel Jogador | Não aplicável | Área exclusiva da Mestra; não houve tentativa de mudar ou contornar permissão. |
| Home/login | Verificadas na etapa anterior | Nenhuma alteração nesta rodada; as evidências anteriores não foram apresentadas como nova execução. |

## Uso semântico do verde
- Botões existentes: Salvar configurações da campanha, Salvar ficha, Salvar modelo, Salvar perícia (edição), Salvar teste (edição), Salvar item (edição) e Entregar item.
- Indicadores: Salvo na ficha; dados que contribuem para sucesso usam `bg-success` com `text-success-foreground`; borda do resultado acompanha Sucesso/Falha.
- Resultado textual Sucesso já usava `text-success`: preservado sem mudança redundante.
- Criação, navegação, links, dados, ataques, defesa e dano continuam nas cores anteriores; cancelar/excluir/encerrar não receberam verde.
- Foreground escuro existente respeitado. Contraste medido no botão Salvar: #171322 sobre #42D392 = **9,51:1**. Hover observado com transparência existente; foco roxo visível e movimentação por Tab conferidos. Com redução de movimento, a transição do botão é `none`.
- Não se trata de certificação completa de contraste/WCAG: medição cobriu o par semântico verde; leitores de tela, todos os controles e todos os estados ainda dependem de auditoria específica.

## Logo em carregamentos e skeletons preservados
- Novo componente de apresentação `PageLoadingState` no arquivo Feedback, reutilizando BrandLogo e LoadingState.
- Aplicado somente no estado **já existente** “Abrindo campanha…” do layout da campanha, sem nova espera assíncrona, atraso, guarda ou animação.
- Mantidos os skeletons locais de campanhas, fichas, personagens, participantes, histórico, modelos, testes, combate, itens e inventário; o skeleton da própria abertura da campanha também foi preservado.
- Não foi criada uma tela global nova nem modificado o comportamento de autenticação/transições.

## Arquivos alterados nesta rodada
- `src/components/Feedback.tsx`
- `src/components/DiceResults.tsx`
- `src/components/TemplateEditor.tsx`
- `src/components/SuccessTests.tsx`
- `src/components/Items.tsx`
- `src/routes/_authenticated/campanha.$id.tsx`
- `src/routes/_authenticated/campanha.$id.fichas.tsx`
- `src/routes/_authenticated/campanha.$id.mestra.tsx`
- `AGENTS.md`, `roadmap.md`, este relatório e memória da identidade aprovada.

## Testes e validação
- `bun run test --maxWorkers=2`: **37 testes aprovados em 10 arquivos**. Não foram adicionados testes de regras, pois nenhuma regra de negócio mudou.
- Validação automática do projeto após as mudanças de código: **build OK**, entrada 12:20:37 UTC em `build-errors.log`. Não foi executado build de produção separado nem lint geral nesta rodada.
- Navegador: 14 páginas acessíveis (painel, listagem geral de fichas e quatro páginas por cada uma das três campanhas) × três larguras; nenhum overflow horizontal detectado. Seções abaixo da dobra também capturadas na campanha com fichas/modelo/combate existentes.
- Botão Salvar: contraste, hover, foco e Tab; Salvar ficha: estado disabled; carregamento de campanha: imagem carregada e retorno ao conteúdo após liberação da requisição de leitura.
- Nenhum erro de página reportado pelos scripts de conferência. A primeira tentativa de espera confundiu o status “Próxima etapa” com carregamento; corrigiu-se somente o seletor do teste. A primeira medição da imagem aconteceu antes do download terminar; conferência posterior aguardou o carregamento real e confirmou a imagem.

## Limitações restantes
- Sessão autorizada de Jogador; perícias/testes existentes; itens/inventário preenchidos; resultados de sucesso e demais etapas de combate/dano não disponíveis para esta verificação visual.
- Não foram executados salvar, entregar, rolar ou excluir: essas ações adicionariam ou modificariam dados existentes, fora do escopo desta rodada.
- Aparelhos físicos, leitores de tela, todos os diálogos/estados e contraste de toda a aplicação não certificados.
- Ausência de dados/sessão foi registrada como limitação de verificação, não como defeito. Nenhuma regra de RPG, permissão, autenticação, tabela, migration, RLS, RPC ou realtime foi alterada.

## Identidade de fantasia sombria — 10/12/2026
- Fontes: **Cormorant Garamond** (títulos h1–h4 e resumos de editores), **Cinzel** apenas em rótulos curtos de navegação (cabeçalho e atalhos), **Inter** para corpo, formulários, números e controles.
- Paleta preservada exatamente (#171322, #24212E, #38245B, #8B5CF6, #42D392); novos tokens `--rule`/`--rule-faint` são só derivados para filetes. Fundo radial suavizado.
- Elementos: `app-panel` com moldura dupla gravada e filete sob o título; `section-group` com filete esmaecido e losango central; ornamento ◆ em títulos de painel sem ícone e ícones Lucide existentes em roxo; botões com relevo interno sutil; cabeçalho com borda dupla. Logo e conteúdos inalterados.
- Arquivos: `src/styles.css`, `src/routes/__root.tsx`, `src/components/ui/button.tsx`, `src/components/AppHeader.tsx`.

| Tela | Situação | Evidência/limite |
| --- | --- | --- |
| Sala, painel da mestra, fichas (Mestra) | Verificadas | 390/768/1280px, sem overflow horizontal, sem erros de página, fonte Cormorant aplicada. Painéis capturados ainda carregando em parte (testes/combate). |
| Cabeçalho no celular | Corrigido | Nome da logo era truncado com Cinzel; rótulos reduzidos no celular. |
| Login, home, painel, itens, Meus itens, papel Jogador, combate ativo, inventário preenchido | Não inspecionadas nesta rodada | Recebem os mesmos estilos globais, mas sem conferência visual. Contraste das novas fontes, leitor de tela e aparelhos físicos não certificados. |

## Terminal híbrido — etapa 1 — 10/12/2026
- Direção: software de estação espacial retrofuturista; linguagem pela estrutura (abas, divisões tipográficas, metadados) e não por decoração. Removidos da ficha parafusos, ventilação, lâmpadas decorativas, moldura pesada, linhas de varredura e "tela falsa".
- Paleta preservada exatamente (#171322, #24212E, #38245B, #8B5CF6, #42D392); roxo só em aba ativa/seleção, verde só em Salvo/Salvar e criação liberada.
- Fontes: Inter para leitura e controles; IBM Plex Mono (carregada só nas rotas da campanha) para rótulos de terminal, metadados e valores. Sem Cinzel/Cormorant nas áreas tocadas; tipografia global e cabeçalho global inalterados.
- Layout da campanha: abas superiores "Campanha", "Personagens", "Equipamentos", "Painel da mestra" (só mestra), com rolagem horizontal contida; nome da campanha e "Papel · Mestra/Jogador".
- Ficha: coluna de identificação (tipo, nome, Salvo/Não salvo, jogador) + abas internas "Visão geral", "Atributos", "Perícias", "Equipamentos", "Anotações" (setas/Home/End). Painéis ocultos com `hidden`, nunca desmontados: um único estado de edição.
- Arquivos: `src/routes/_authenticated/campanha.$id.tsx`, `src/routes/_authenticated/campanha.$id.fichas.tsx`.
- Pendente: demais telas da campanha (sala, itens, mestra) continuam com a identidade de fantasia anterior dentro das novas abas.

## Terminal híbrido — etapa 2 (restante do site) — 10/12/2026
- Global: fontes do site trocadas para Inter + IBM Plex Mono (Cormorant/Cinzel removidas de `__root.tsx`); `--font-display` = Inter; raio base 0,3rem; fundo sem brilho radial; `shadow-glow` neutralizado.
- `app-panel`: superfície plana, sem moldura interna, título em mono maiúsculo com um filete; `section-group`: só filete, sem losango; ornamento ◆ removido; atalhos (`section-nav`) como teclas leves em mono com rolagem horizontal contida; novo utilitário `cx-label`.
- Botões sem relevo interno, cantos mais retos. Totais de dados/dano em mono tabular. Cabeçalho global com borda simples e navegação em mono.
- Página inicial alinhada à esquerda, recursos separados por filetes em vez de cartões; login com borda superior roxa; listagens de campanhas/fichas com marcação lateral no foco/passagem; itens como registros com borda lateral.
- Paleta e logo inalteradas. Arquivos: `src/styles.css`, `src/routes/__root.tsx`, `src/components/ui/button.tsx`, `AppHeader.tsx`, `Combat.tsx`, `DiceResults.tsx`, `Items.tsx`, `TemplateEditor.tsx`, `src/routes/index.tsx`, `auth.tsx`, `_authenticated/painel.tsx`, `_authenticated/fichas.tsx`, `_authenticated/campanha.$id.index.tsx`.
