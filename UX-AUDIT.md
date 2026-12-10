# Revisão de UX/UI — Grimório RPG

## 1. Problemas encontrados
- A sala empilhava ferramentas sem atalhos e deixava fichas e retorno às campanhas pouco evidentes.
- Fichas repetiam pequenos controles com pouca hierarquia entre identidade, atributos, perícias e inventário.
- Combates tinham estado, mas a próxima ação e o vencedor precisavam ser deduzidos.
- Resultados de testes e dados tinham destaque insuficiente; eventos do histórico eram pouco diferenciados.
- Falhas de consulta em campanhas e fichas podiam parecer listas vazias; vários carregamentos não preservavam espaço.
- Exclusões usavam confirmações nativas com detalhes inconsistentes; retirada de inventário era imediata.
- Controles de 32–36px, linhas densas e editores longos dificultavam uso no celular.
- Mensagens de autenticação e páginas de erro eram inconsistentes; confirmação de e-mail não oferecia retorno.

## 2. Melhorias realizadas
- Retorno às campanhas, papel do usuário e navegações nomeadas; atalhos para dados, testes, combate e histórico na sala.
- Personagens disponíveis no início da sala, link direto para fichas e organização da mestra por áreas.
- Fichas com nome destacado, estado salvo/não salvo, valores de atributos maiores, blocos de perícias/inventário e exclusão separada de salvar.
- Combates com próxima etapa, participantes, atributos, maiores resultados, vencedor e indicação explícita de dano; ações condicionais existentes preservadas.
- Quantidade de d10, atributo, perícia e dificuldade legíveis; resultados destacados e histórico com identificação de tipo, inclusive dano.
- Itens com descrição, dano, propriedades e quantidade diferenciados; criação recolhida para não competir com inventário.
- LoadingState, EmptyState e ErrorState reutilizáveis; falhas com tentativa novamente sem perder contexto.
- AlertDialog compartilhado para excluir ficha/item/perícia/modelo/teste/campanha, remover jogador/campo, retirar item, encerrar combate e regenerar convite. Cancelar preserva os dados e devolve foco ao botão.
- Controles maiores, seletores e confirmações limitados à tela, linhas reorganizadas verticalmente e link para pular ao conteúdo.
- Mensagens técnicas comuns traduzidas sem substituir validações de RPG; erro de login persistente, preenchimento automático e retorno da confirmação de e-mail.

## 3. Arquivos/componentes alterados
- Novos: `src/components/Feedback.tsx`, `src/components/ConfirmProvider.tsx`.
- Componentes: `AppHeader`, `Combat`, `DiceResults`, `Items`, `SuccessTests`, `TemplateEditor`, `TemplatePermissions`.
- Primitivos: `ui/button`, `ui/input`, `ui/select`, `ui/dialog`, `ui/alert-dialog`.
- Telas: `routes/__root`, `auth`, `_authenticated/route`, `painel`, `fichas`, `campanha.$id`, e telas da campanha `index`, `fichas`, `itens`, `mestra`.
- Mensagens: `src/lib/rpg.ts` (apenas apresentação de erros).
- Testes: `src/test/confirm-flow.test.tsx`, `src/test/ux-feedback.test.ts`.
- Documentação: `AGENTS.md`, `roadmap.md`, este relatório.

## 4. Testes executados
- 37 testes automatizados aprovados em dez arquivos, incluindo cancelamento/aprovação da exclusão e mensagens de erro; regressões anteriores preservadas.
- Mestra autenticada temporária: criar campanha, salvar ficha, cancelar exclusão, rolar dados, realizar teste, atacar, escolher/rolar defesa, vitória com dano e registro no histórico, consultar inventário/modelos.
- Jogador autenticado temporário: entrar por convite, criar ficha autorizada, editar atributos/perícia, receber item ao vivo, rolar dados/teste, acessar inventário somente leitura e confirmar exclusão da própria ficha. Ausência dos controles da mestra verificada.
- Editor da mestra: criar modelo, atributo, perícia e teste; criar/editar/entregar/retirar item; cancelar exclusões de modelo, campo, perícia, teste e item. Retirada aprovada executou a ação real.
- Rolagem combinada no celular, resultados individuais/total e histórico observados; quantidade negativa continuou bloqueada.
- Larguras 320, 390, 768 e 1280px: todas as abas da campanha para mestra/jogador sem overflow horizontal. Capturas de fichas, combate, testes, inventário, editor e confirmações inspecionadas.
- Carregamento com requisição temporariamente suspensa, erro de consulta injetado, tentativa novamente e recuperação real; confirmação em 320×568, Enter/Escape, cancelamento e retorno do foco; exclusão real da campanha temporária pela interface.
- Erro de login injetado persistiu em português; isso NÃO certifica login real no provedor.
- Zero exceções de página nas verificações finais de mestra/jogador/editores. Contraste amostrado de texto/fundo: 15,61:1; texto secundário/fundo: 7,19:1. Não é certificação de todos os estados de contraste.
- Lint direcionado dos arquivos de interface/testes alterados: zero erros, três avisos de exports para atualização em desenvolvimento. `bun run lint` completo foi tentado, mas terminou por limite de tempo (SIGTERM); não foi aprovado.
- Compilação/validação automática da plataforma: última entrada `build OK`. Nenhum build/typecheck manual foi executado.
- Metadados das telas de conteúdo revisados e preservados.
- Campanhas de verificação removidas; nenhum dado real do usuário alterado.

## 5. Problemas ainda existentes
- Recuperação de senha continua ausente, conforme a manutenção anterior; não foi criada nesta etapa de interface.
- Algumas ações administrativas mantêm feedback apenas por mensagem discreta e não têm indicador individual de operação.
- A tela da mestra ainda pode ficar longa quando existem muitos modelos/perícias; há atalhos, mas não foi criada uma nova arquitetura de editor.
- Lint geral permanece sem aprovação; nenhuma reformatação global foi feita.

## 6. Validação manual restante
- Leitores de tela reais, ampliação de texto em 200%, teclado virtual em aparelhos físicos e todos os estados de contraste.
- Exclusão efetiva de cada modelo/perícia/teste/item/jogador pela nova confirmação (cancelamentos foram exercitados; exclusões efetivas de ficha, campanha e retirada de item foram verificadas).
- Empate completo/re-rolagem de combate, reconexão de três usuários simultâneos, campanhas com centenas de eventos e caracteres longos em todos os seletores.
- Fluxos reais de cadastro, entrega/confirmação de e-mail e Google; a interface foi revisada, o provedor não foi certificado.

## Preservação de escopo
Sem alterações de logo, paleta, fontes principais, banco, RLS, RPCs ou hooks de realtime. Nenhuma regra de RPG, efeito automático de bônus ou mecânica nova adicionada. A etapa de identidade visual não foi iniciada.