# Auditoria — testes livres de perícia

Data: 10/12/2026.

## Resultado e escopo

O fluxo de cadastro antecipado foi substituído, na interface, por solicitações livres na sala da campanha. O jogador escolhe somente personagem próprio e perícia do respectivo modelo; a mestra recebe a solicitação, define a dificuldade e confirma a rolagem automática. A mestra também tem formulário de teste direto para personagens próprios com perícias.

A identidade, autenticação, fichas, itens, combate, dano e demais regras não foram reformulados. As definições antigas de `success_tests` e o histórico anterior foram preservados. A antiga RPC `roll_success_test` foi mantida como legada, mas deixou de ser executável pelos usuários do aplicativo para não contornar o novo fluxo.

## Alterações

- Nova tabela `skill_test_requests`: conceito separado das definições antigas; guarda solicitante, personagem/perícia identificados, estado, dificuldade da mestra e vínculo ao resultado.
- `request_skill_test`: valida participação ativa, propriedade do personagem e perícia pertencente à ficha. Repetir o identificador retorna a mesma solicitação; uma solicitação pendente por personagem/perícia evita duplicidade de envio, inclusive entre abas.
- `resolve_skill_test`: exclusiva da mestra, bloqueia a linha durante a resolução, revalida participante/personagem/modelo/perícia e deriva o cálculo dos dados salvos. Repetir a resolução devolve o resultado existente, sem mudar a dificuldade nem gerar outra rolagem.
- Rolagem criptograficamente segura reaproveita `roll_dice_combined`; resultado e todos os detalhes são registrados em `dice_rolls` com o jogador solicitante, não atribuídos incorretamente à mestra que aprovou.
- Leitura das solicitações limitada pela RLS aos membros ativos da campanha. Não há políticas de criação, alteração ou exclusão direta para usuários; operações válidas usam as RPCs.
- Canal independente de solicitações, filtrado pela campanha, invalida solicitações e histórico. Reconexão atualiza consultas; a consulta também revalida periodicamente.
- Pendentes sem limite de quantidade na consulta; resolvidos recentes paginados separadamente, com acesso ao histórico completo da sala.
- Estados aguardando, processamento local e concluído; dificuldade somente para mestra; erros preservam a solicitação para nova tentativa.
- O painel da mestra agora aponta para as solicitações da sala, sem cadastro antecipado.

## Regras preservadas

Quantidade de d10 = atributo associado + nível da perícia. Cada dado ≥ 6 representa exatamente um sucesso, inclusive 10. Aprovação quando sucessos ≥ dificuldade da mestra. Mantido limite existente de 100 dados e dificuldade de 1 a 100. Nenhuma regra de Fome, crítico especial, modificador adicional ou outra mecânica foi adicionada. Um conjunto de zero dados segue a regra anterior: zero sucessos.

Os valores são derivados e validados na resolução, não aceitos do navegador. A solicitação conserva a identificação original, enquanto o histórico registra os nomes/valores efetivamente usados na rolagem. Remover ou transferir personagem/perícia, ou remover o solicitante da campanha, impede a resolução se o vínculo já não for válido.

## Arquivos alterados

- `src/components/SuccessTests.tsx`: solicitações, aprovação, teste direto e resultados.
- `src/lib/skill-tests.ts`: consultas e seleção de personagens/perícias.
- `src/lib/sheets.ts`: deixa de consultar definições antecipadas na interface.
- `src/hooks/use-sheet-updates.ts`: atualização de solicitações e histórico.
- `src/routes/_authenticated/campanha.$id.mestra.tsx`: retirada do cadastro e acesso à sala.
- `src/test/skill-tests.test.ts`, `src/test/free-test-flow.test.tsx`, `src/test/realtime-maintenance.test.tsx`: testes de seleção, aprovação, validação, processamento e refresh.
- `drizzle/migrations/0010_free_skill_test_requests.sql`: migração aplicada pelo serviço; metadados/tipos atualizados automaticamente.
- `src/integrations/supabase/types.ts`: tipos gerados da nova estrutura.
- `AGENTS.md`, `roadmap.md` e este relatório: arquitetura e verificação.

## Testes automatizados

`bun run test --maxWorkers=2`: **46 testes aprovados em 12 arquivos** na execução final.

Novas verificações cobrem seleção somente de personagens próprios, perícias do modelo correto, separação de pendentes e resolvidos, envio da dificuldade escolhida pela mestra, ausência de controles de dificuldade para jogador, clique duplicado enquanto processa, dificuldade inválida e solicitação preservada após erro. O teste do hook confirma refresh das solicitações e do histórico ao resolver.

As respostas das RPCs nos testes de interface são simuladas; essas verificações não são apresentadas como prova das regras do servidor. Os testes reais abaixo exercitaram as RPCs e a RLS.

Validação automática final: **build OK** (entrada de 14:01:21 UTC). Lint direcionado dos arquivos novos e do componente de testes: aprovado, sem avisos/erros, com a regra de formatação desativada; os arquivos foram formatados separadamente. Build de produção separado e lint geral não foram executados.

## Verificações reais com sessões autorizadas

Foram usadas a sessão da mestra solicitante e, após autorização, a sessão do jogador dono de **Gerson Pastelão**. Nenhuma conta, personagem, perícia, modelo ou campanha demonstrativa foi criado ou alterado. Os dois testes reais produziram duas solicitações e duas rolagens, mantidas no histórico da campanha existente.

| Cenário | Resultado | Evidência ou limite |
| --- | --- | --- |
| Jogador solicita teste | Verificado | Selecionou Gerson Pastelão e Gerson 2 na interface. |
| Mestra recebe sem atualizar página | Verificado | Solicitação apareceu na segunda sessão aberta. |
| Mestra define dificuldade e confirma | Verificado | Dificuldade 2 enviada pelo formulário e preservada na resolução. |
| Rolagem automática correta | Verificado | Força 7 + perícia 3 = 10d10; dez resultados, cinco sucessos, aprovação contra dificuldade 2. |
| Resultado público para os participantes | Verificado | Resultado apareceu ao vivo para o jogador e na sessão da mestra; entrou no histórico da sala. A campanha testada possui esses dois participantes. |
| Jogador tenta definir dificuldade | Bloqueado | RPC respondeu que somente a mestra pode definir e realizar. |
| Jogador solicita com personagem alheio/de outra campanha | Bloqueado | RPC rejeitou personagem não próprio; nenhum registro foi criado por essa tentativa. |
| Envio duplicado | Verificado | Outro identificador para a mesma perícia pendente retornou a solicitação existente; repetir a solicitação resolvida retornou o mesmo identificador e estado. |
| Solicitações simultâneas da mesma dupla personagem/perícia | Verificado | Duas chamadas concorrentes retornaram uma única solicitação pendente. |
| Resoluções simultâneas | Verificado | Duas aprovações concorrentes, com dificuldades 3 e 4, retornaram a mesma rolagem e snapshot; permaneceu dificuldade 3. |
| Repetir resolução com outra dificuldade | Verificado | Repetição com dificuldade 99 devolveu resultado anterior com dificuldade 2, sem nova rolagem. |
| Jogador desconectado durante resolução | Verificado no retorno | Sessão do jogador foi fechada antes da segunda resolução; ao retornar com a mesma sessão, os dois resultados persistidos estavam disponíveis. Não certifica reconexão de WebSocket na mesma aba. |
| Alteração direta da solicitação | Bloqueado por RLS | Tentativa de mudar dificuldade para 99 afetou zero linhas; nova leitura confirmou dificuldade 2. |
| Alteração direta do histórico | Bloqueado | Tentativa dirigida somente à rolagem criada nesta verificação foi rejeitada por falta de permissão; registro intacto. |
| Isolamento na leitura | Verificado | Jogador não recebeu solicitações de campanha à qual não pertence. |
| Fluxo legado não contorna a mestra | Bloqueado | Execução de `roll_success_test` pela sessão do aplicativo foi negada. |
| História anterior | Preservada e visível | A sala ainda exibiu teste anterior e rolagens livres já existentes, além das duas novas. |
| Mobile/tablet/desktop | Verificado | 390, 768 e 1280px; formulário do jogador, aprovação pendente da mestra e resultados sem overflow horizontal. Capturas dos resultados inspecionadas. |
| Navegação e estados vazios da mestra | Verificado | Link do painel abriu solicitações; ausência de personagens próprios com perícias não oculta a fila de aprovações. |
| Erros de página | Nenhum nas sessões do fluxo | Captura de erros em ambas as páginas durante a verificação real. |

Consulta posterior confirmou exatamente **uma rolagem por solicitação**:

- `85567ae8-0ef8-4259-abe8-99b336ff77be` → `bae2dacc-d01b-4a29-b05a-028227f4e174`, dificuldade 2.
- `cb3d368c-f23e-4b03-836e-cd0b10a09cc0` → `9d8b29a6-d55b-4180-8f32-550b39d1b17d`, dificuldade 3.

## Pendências de certificação

- Teste direto completo da mestra: não há personagem próprio dela com perícia nos dados disponíveis. O formulário está implementado e compartilha as RPCs verificadas, mas esse caminho específico não foi executado com dados reais.
- Duas solicitações simultâneas de personagens/perícias **diferentes**: a ficha autorizada possui uma única perícia disponível. Foi verificada concorrência da mesma dupla, não de duas duplas diferentes.
- Desconexão e reconexão automática na mesma aba, sem reabrir a página: não certificada; o retorno à sessão e a persistência foram verificados.
- Exclusão/transferência de personagem, remoção de perícia ou saída do solicitante entre solicitação e aprovação: validações implementadas, mas não exercitadas em dados reais para evitar modificar fichas e permissões existentes.
- Zero dados, pool acima de 100 no servidor e dificuldade inválida em uma solicitação real pendente: não certificados nesta campanha; cálculo e validações têm cobertura de testes locais e inspeção do servidor.
- Aparelhos físicos e leitor de tela não foram certificados.

Essas pendências são limites da verificação, não falhas observadas. Não foi criado conteúdo fictício para preenchê-las.
