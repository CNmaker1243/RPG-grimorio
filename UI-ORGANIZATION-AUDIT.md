# Auditoria de organização visual — Grimório RPG

## Escopo
Revisão de apresentação em 10/12/2026, após leitura de UX-AUDIT.md, BRAND-AUDIT.md e componentes atuais. Paleta, fontes, logo, regras, consultas, validações, ações, permissões e realtime preservados. Nenhum dado, conta, campanha, personagem, item, solicitação ou rolagem foi criado, salvo ou removido.

## Problemas observados e decisões
| Problema observado | Ajuste de organização |
| --- | --- |
| A sala reservava uma coluna lateral inteira para poucos participantes; dados, combate e testes tinham tratamentos diferentes. | Personagens e participantes ficam juntos no início, em áreas independentes; ferramentas usam a largura disponível e a mesma superfície principal. |
| Combate e testes se confundiam com uma sequência de divisores; a ordem das áreas não acompanhava os atalhos. | Dados, testes, combate e histórico têm áreas próprias; ordem alinhada aos atalhos. Testes mantêm solicitação, pendentes e resolvidos como grupos relacionados, não como cards aninhados. |
| Participantes iam para o fim da página no celular. | Área deslocada para junto dos personagens, antes das ferramentas, em coluna no celular e duas colunas a partir de tablet. |
| Atalhos desapareciam durante a leitura. | Navegação fixa durante a rolagem com links para personagens, participantes, dados, testes, pendentes, combate e histórico. Distância das âncoras ajustada para não encobrir títulos em 390/768/1280px. |
| Configurações e modelos da mestra formavam um formulário contínuo. | Convite e configurações independentes, lado a lado no desktop; jogadores/limites, modelos, testes livres e zona de perigo separados. |
| Todos os editores de modelos/perícias ficavam abertos. | Resumos de modelo mostram nome e contagens com “Abrir editor”; editor recolhível nativo, sem desmontar formulários. Perícias existentes têm “Editar perícia”; criação permanece disponível dentro do modelo aberto. |
| No celular, o nome “Personagem” em limites se quebrava em várias linhas. | Nome e permissão na primeira linha; limite na segunda. Mesmos controles e handlers. |
| A identidade editável da ficha se misturava ao cabeçalho e as anotações pareciam parte do inventário. | Identidade, atributos/informações, perícias, itens e anotações têm grupos claros e títulos subordinados ao personagem. Perícias apresentadas como linhas; cards das fichas alinhados pelo topo. |
| Salvar e excluir disputavam espaço no celular. | Salvar ocupa uma linha própria, com excluir separado abaixo; apresentação desktop preserva distanciamento. |

## Hierarquia compartilhada
- Nível 1: `app-panel` para funcionalidades independentes, superfície oficial, uma borda externa e espaçamento interno consistente.
- Nível 2: `section-group` para conteúdos relacionados, com divisor e respiro; resultados/solicitações são listas, não cards duplicados.
- Nível 3: campos, indicadores e ações preservados. Títulos de grupos menores que títulos de áreas e do personagem.
- `section-nav` e `editor-summary` padronizam atalhos e editores; nenhum estado assíncrono novo, dependência ou atraso foi introduzido.

## Telas inspecionadas
Campanha real “a volta dos q n foram”, sessões autorizadas da mestra e jogador de Gerson Pastelão. Todas as verificações abaixo foram realizadas no Chromium do aplicativo em execução; não são simulação de permissões.

| Área | Situação | Evidência e limite |
| --- | --- | --- |
| Sala — mestra | Verificada e corrigida | Personagens, participantes, dados, testes, pendentes, combate e histórico em 390/768/1280px; atalhos usados sem alterações de dados. |
| Sala — jogador | Verificada e corrigida | Personagem próprio; seleção de Gerson Pastelão e Gerson 2, quantidade 10d10 e dificuldade definida pela mestra; botão Solicitar teste habilitado, mas NÃO enviado. Painel da mestra ausente. |
| Testes resolvidos e histórico | Verificados e corrigidos | Resultados reais existentes visualizados, com identidade, valores, dados e resultado preservados; nenhuma nova rolagem. |
| Solicitações pendentes | Vazio verificado; preenchido pendente | Zero pendentes disponíveis. Não se criou solicitação para certificar formulário de aprovação preenchido. |
| Combate | Formulário e vazio verificados | Não havia combate registrado nesta campanha nesta rodada. Estados ativos, vitória, empate e dano NÃO certificados visualmente. |
| Painel da mestra | Verificado e corrigido | Convite, configurações, jogador e limites, modelo recolhido/aberto, perícia existente, nova perícia, testes livres e zona de perigo; três larguras. Nenhuma configuração salva. |
| Fichas — mestra | Verificadas e corrigidas | Gerson Pastelão e sidney disponíveis; ficha de Gerson inspecionada nas três larguras, grupos e estado Salvar ficha desativado. |
| Ficha — jogador | Verificada e corrigida | Somente ficha própria; sidney ausente; atributos, perícia, inventário vazio, anotações e ações nas três larguras. |
| Meus itens — jogador | Vazio verificado | Rota aberta em 390/768/1280px. Inventário preenchido pendente, sem itens existentes acessíveis. |
| Itens — mestra | Não verificada nesta rodada | Página não alterada; apenas a apresentação compartilhada CharacterItems foi harmonizada e exercitada na ficha/Meus itens. |
| Painel geral/lista de campanhas | Acesso verificado; revisão visual não certificada | Aberto para confirmar a sessão e localizar a campanha; nenhuma alteração nesta página. |
| Home, autenticação, outras campanhas | Fora da inspeção visual desta rodada | Não modificadas nem apresentadas como novamente validadas. |

## Testes e resultados reais
- `bun run test --maxWorkers=2`: **46 testes aprovados em 12 arquivos**, executados novamente após os últimos ajustes; inclui testes livres, dados, combate, manutenção, realtime, confirmação e permissões existentes.
- ESLint direcionado dos oito arquivos TSX alterados: **zero erros e zero avisos**. Lint geral não executado.
- Validação automática após a última alteração de código: **build OK**, entrada 14:14:57 UTC. Build de produção separado não executado.
- Navegador: sala/fichas/mestra como mestra e sala/fichas/itens como jogador em **390, 768 e 1280px**, sem overflow horizontal detectado; zero exceções de página nos scripts finais.
- Editores de modelo/perícia abertos e fechados, incluindo Enter no resumo da perícia. Campos continuam acessíveis após reabrir; nenhum salvar/excluir executado.
- Atalhos da sala usados para testes, pendentes, combate e histórico; barra permanece visível. Posição do título dos testes comparada com o fim da barra nas três larguras para o jogador.
- Estados desativados: Salvar ficha sem alterações; seletores sem escolha e ações incompletas observados. Não foi feito levantamento completo de todos os estados disabled/hover/focus.
- Capturas de antes/depois e scripts em `/tmp/browser/organization` foram inspecionados durante esta execução; são evidências temporárias, não artefatos permanentes.
- Dois ajustes surgiram na validação: a barra encobria o título no celular e, após o primeiro ajuste, por 2px no tablet. Distâncias corrigidas e a mesma verificação passou; não foi relaxada a condição.

## Limitações restantes
- Muitos atributos, muitos modelos/perícias, nomes extremos, grandes grupos de participantes e centenas de eventos não certificados com dados reais. Nenhum conteúdo fictício foi acrescentado.
- Inventário preenchido, solicitação pendente com aprovação e estados ativos de combate dependem de dados reais disponíveis para inspeção sem mutações.
- A barra ocupa três linhas em 390px; foi mantida para que todos os atalhos permaneçam visíveis. O histórico e os resultados completos continuam longos porque nenhuma informação foi removida.
- Contraste integral, leitor de tela, zoom 200%, aparelhos físicos e todas as combinações de teclado não certificados. Cores/fontes aprovadas preservadas.
- Ações de salvar, excluir, solicitar, aprovar, rolar e dano NÃO foram executadas nesta rodada visual; a suíte de regressão passou, mas não equivale a recertificação funcional integral.

## Arquivos alterados
- `src/styles.css`
- `src/components/Combat.tsx`
- `src/components/Items.tsx` (apenas CharacterItems e formatação)
- `src/components/SuccessTests.tsx`
- `src/components/TemplateEditor.tsx`
- `src/components/TemplatePermissions.tsx`
- `src/routes/_authenticated/campanha.$id.index.tsx`
- `src/routes/_authenticated/campanha.$id.mestra.tsx`
- `src/routes/_authenticated/campanha.$id.fichas.tsx`
- `AGENTS.md`, `roadmap.md`, este relatório e memória de organização visual na identidade aprovada.

Nenhum arquivo de regras, teste, banco, migration, RLS, RPC, autenticação ou hook de realtime foi alterado.

## Verificação de lacunas — 10/12/2026 14:40 UTC
Os seis pontos do novo pedido (sala, painel da mestra, fichas, cartões/divisores, responsividade e identidade) foram comparados ao código atual e a este relatório. Todos já estão atendidos pelo commit `b4dcce8` (o commit real não se chama “Refinou organização da UI”). Nenhum arquivo de interface foi alterado. Nenhum cartão dentro de cartão foi encontrado no código (`app-panel` aninhado). Nesta rodada, a suíte de testes foi executada novamente; a inspeção visual não foi repetida porque nada mudou desde a verificação registrada acima. As limitações listadas acima continuam valendo.

## Terminal híbrido — etapa 1 — verificado em 10/12/2026
- Verificado como Mestra, campanha real "a volta dos q n foram" (2 fichas, 1 atributo e 1 perícia cada), em 390/768/1280px: sem overflow horizontal, sem erros de página; abas da campanha navegam para Personagens; nome editado sem salvar persistiu ao alternar Visão geral → Atributos → Perícias → Visão geral, com "Não salvo" exibido; alteração desfeita, nada salvo.
- Não verificado: visão do Jogador, abas Equipamentos/Anotações com conteúdo preenchido, campos informativos de texto do modelo, mensagem de valores inválidos, leitor de tela e aparelhos físicos.

## Terminal híbrido — etapa 2 — verificado em 10/12/2026
- Como Mestra (sessão existente), em 390/768/1280px: início, painel de campanhas, fichas gerais, sala, personagens, equipamentos e painel da mestra da campanha "a volta dos q n foram"; login em 390px sem sessão. Sem overflow horizontal, sem erros de página, títulos em Inter, nenhuma das palavras inglesas verificadas (status, online, dashboard, inventory, settings, loading, save, cancel, delete, submit, login, logout) no texto visível.
- Não verificado: papel Jogador, convite público, confirmação de e-mail, combate aguardando ação do jogador, inventário preenchido, leitor de tela e aparelhos físicos. Nenhuma ação foi executada nem dado alterado.
