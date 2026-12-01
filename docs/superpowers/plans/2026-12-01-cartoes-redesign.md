# Cartões: lista redesenhada, conta do limite e fatura não paga no Painel — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refazer `/credit-cards` (pilha da Carteira no telefone, grade com legenda no desktop, resumo em segunda tela), corrigir a conta que a lista mostra (fatura paga, limite disponível, ordem) e levar a fatura fechada não paga ao Painel e a um aviso depois do vencimento.

**Architecture:** Toda regra nova mora em funções puras em `src/lib/credit-cards/` (e no espelho Deno em `supabase/functions/_shared/credit-card-cycle.ts`), testadas sem tela. A lista, a segunda tela e o Painel só consomem essas funções. A base de "fatura a pagar" é o `projectVirtualCreditCardBills` que o Contas a pagar já usa, ganhando uma janela de ciclos para trás; assim as três telas e o aviso concordam.

**Tech Stack:** Next.js 16 (App Router, ler `node_modules/next/dist/docs/` antes de mexer em rota), React, TanStack Query, Supabase (Edge Functions em Deno), vitest, `deno test`, design system próprio em `src/components/ui/`.

**Spec:** `docs/superpowers/specs/2026-12-01-cartoes-redesign-design.md` (mockup: `docs/design/cartoes/layout-opcoes-6.html`).

## Global Constraints

- Português do Brasil e BRL em toda a interface; dinheiro por `currencyBRL` / `MoneyDisplay`, datas por `src/lib/transaction-date.ts`.
- Design system é a régua: rodar `npm run ds:catalog` antes de escrever JSX; zero literal de cor ou medida; ícones só do Heroicons; nada de componente em `src/app/`. Peça nova em `ui/` entra na mesma mudança com `registry.ts`, página em `src/app/designsystem/docs/`, `npm run ds:docs-map` e `<comp>-versions.test.ts` (autorização permanente do dono, 21/11/2026).
- O convidado (`somenteLeitura`) vê só as compras dele: sem limite disponível, sem totais, sem ações, sem o bloco do Painel.
- Tom do prazo: âmbar de 0 a 4 dias até o vencimento, neutro antes, vermelho "venceu há N dias" quando vencida e não paga. O push `cc_payment_due_soon` mantém a janela de 3 dias que já existe (o spec cita 3 e 4; o plano usa 4 só para o tom da tela).
- `disponível = limite − faturas fechadas não pagas − committedOpenTotal − parcelas depois do próximo fechamento`; fechada com total ≤ 0 conta 0; cartão sem limite não mostra barra nem "disponível".
- Aviso de atraso: 1º dia depois do vencimento e a cada 7 dias (`shouldSendOverdue`, `overdueDedupeBucket`), corte em 90 dias, silêncio quando a fatura é paga; texto do total do banco só para titular e donos (`usaBanco` / `leitoresDoCartao`).
- Painel: uma linha por fatura (até 2; com mais, linha de resumo que leva a Contas a pagar › Pendentes); ações "Já paguei" e "Ver fatura"; na vencida, "Sim, já paguei" e "Ainda não paguei" (não grava nada); sem botão de dispensar.
- Telefone: alvo de 44, área segura, movimento reduzido respeitado. Tema claro e escuro com paridade.
- Nenhuma rota nova. `docs/JORNADAS.md`, `docs/atlas/template.html` e `python3 docs/atlas/build.py` mudam na mesma entrega.
- Sem E2E inteiro (decisão do dono). Verificação por tarefa: teste dirigido + `npx tsc --noEmit`; no fim `npm run lint`, `npm run test:unit`, `npm run ds:audit -- <arquivos tocados>` e `npm run test:edge`.

## Review Focus

Entradas que o spec deixa em silêncio e que mais provavelmente quebram, com o teste na tarefa dona:

1. **Janela de ciclos em meses curtos** (fechamento dia 31, fevereiro): a lista de faturas para trás não pode repetir nem pular ciclo. Task 1.
2. **Vence hoje não é vencida:** `dias = 0` é âmbar "vence hoje"; só `dias < 0` é vermelho. Task 2.
3. **Limite zero ou ausente, e fatura negativa:** nunca divide por zero, nunca mostra barra, e a fatura credora não abate o limite. Tasks 3 e 4.
4. **"Já paguei" sem conexão:** `executePayBillFlow` falha offline com mensagem; a linha continua, o toast diz o motivo, nada fica marcado pela metade. Task 10.
5. **Desmarcar o pagamento reabre o ciclo:** a fatura volta ao Painel, à lista e ao aviso na mesma rodada. Tasks 1 e 11.

---

### Task 1: Faturas não pagas olham alguns ciclos para trás

**Files:**
- Modify: `src/lib/bills/credit-card-bill-projector.ts` (função `projectVirtualCreditCardBills`, hoje só lê `snap.lastClose`)
- Test: `src/lib/bills/credit-card-bill-projector.test.ts`

**Interfaces:**
- Consumes: `buildCardCycleSnapshot(card, tx, today, { installmentPlans })` e `previousStatementCloseBefore(closeDate, closingDay)` de `src/lib/credit-card-billing.ts`; `totalComBanco`, `bancoTotalDoCiclo` de `src/lib/fatura/total-com-banco.ts`.
- Produces: `projectVirtualCreditCardBills(args & { lookbackCycles?: number })` com `lookbackCycles` padrão **3** (cada ciclo fechado vira, no máximo, uma `VirtualCreditCardBill`; o tipo não muda). A ordenação continua por `due_date_ymd`. Os ciclos mais velhos são avaliados chamando `buildCardCycleSnapshot` com `today` = fechamento do ciclo + 1 dia.

- [ ] **Step 1: Write the failing tests** em `credit-card-bill-projector.test.ts`: (a) fatura do ciclo anterior, não paga e já vencida, aparece junto da última fechada; (b) a mesma fatura com pagamento em `credit_card_invoice_payments` não aparece; (c) `lookbackCycles: 1` reproduz o comportamento antigo (só a última fechada); (d) cartão com `closing_day: 31` em dezembro e janeiro devolve ciclos distintos, sem duplicata de `statement_close_date_ymd` (Review Focus 1); (e) total ≤ 0 não vira fatura.
- [ ] **Step 2: Run** `npx vitest run src/lib/bills/credit-card-bill-projector.test.ts` — Expected: FAIL nos casos (a) e (d).
- [ ] **Step 3: Implement** o laço sobre os fechamentos, reaproveitando o corpo atual por ciclo (total do banco vale sobre o calculado, pago e total ≤ 0 saem). Não alterar o chamador em `src/app/(app)/bills/page-client.tsx:231`: ele passa a herdar o padrão 3, que é a decisão do spec ("mesma regra do Contas a pagar").
- [ ] **Step 4: Run** o mesmo comando — Expected: PASS, e os testes antigos do arquivo seguem verdes.
- [ ] **Step 5: Commit** `feat(cartoes): faturas fechadas não pagas olham 3 ciclos para trás`

### Task 2: Estágio e prazo da fatura

**Files:**
- Create: `src/lib/credit-cards/fatura-estagio.ts`
- Test: `src/lib/credit-cards/fatura-estagio.test.ts`

**Interfaces:**
- Consumes: strings `YYYY-MM-DD` (a `due_date_ymd` da Task 1).
- Produces:
  - `type EstagioDaFatura = "fechada" | "vence_em_breve" | "vencida"`
  - `estagioDaFatura(dueYmd: string, todayYmd: string): { estagio: EstagioDaFatura; dias: number }` — `dias` = vencimento − hoje (negativo quando vencida); `vence_em_breve` de 0 a 4; `fechada` acima de 4.
  - `rotuloDoPrazo(estagio: EstagioDaFatura, dias: number): string` — "vence em 3 dias", "vence amanhã", "vence hoje", "venceu há 2 dias", "venceu ontem".
  - `ATRASO_MAXIMO_DIAS = 90`.

- [ ] **Step 1: Write the failing tests:** `dias: 4` → `vence_em_breve`; `dias: 5` → `fechada`; `dias: 0` → `vence_em_breve` com rótulo "vence hoje" (Review Focus 2); `dias: -1` → `vencida` com "venceu ontem"; `dias: -2` → "venceu há 2 dias"; virada de mês e de ano (`2026-12-30` → `2027-01-02`).
- [ ] **Step 2: Run** `npx vitest run src/lib/credit-cards/fatura-estagio.test.ts` — Expected: FAIL (módulo inexistente).
- [ ] **Step 3: Implement** com `Date.UTC` para a diferença de dias, sem depender do fuso do navegador.
- [ ] **Step 4: Run** o mesmo comando — Expected: PASS.
- [ ] **Step 5: Commit** `feat(cartoes): estágio e rótulo do prazo da fatura`

### Task 3: Limite disponível

**Files:**
- Create: `src/lib/credit-cards/limite.ts`
- Test: `src/lib/credit-cards/limite.test.ts`

**Interfaces:**
- Consumes: `forecastCreditCardInstallmentsForWindow(cardId, windowStart, windowEnd, plans, transactions)` de `src/lib/credit-card-installment-projection.ts`; `CardCycleSnapshot` (`nextClose`, `committedOpenTotal`) de `src/lib/credit-card-billing.ts`.
- Produces:
  - `parcelasFuturasDoCartao(args: { cardId: string; nextClose: Date; plans: WorkspaceInstallmentPlan[]; transactions: InstallmentDedupeTx[] }): number` — soma das cobranças ainda não lançadas com data **depois** de `nextClose`, até 5 anos à frente.
  - `type LimiteDoCartao = { limite: number; disponivel: number; segmentos: { fechada: number; aberta: number; parcelas: number }; usoPct: number }`
  - `limiteDisponivel(args: { limite: number | null; fechadasNaoPagas: number[]; abertaComprometida: number; parcelasFuturas: number }): LimiteDoCartao | null` — `null` quando `limite` é `null` ou ≤ 0; cada fechada negativa conta 0; `disponivel` pode ser negativo (limite estourado) e `usoPct` vai de 0 a 100.

- [ ] **Step 1: Write the failing tests:** limite 8000, fechada 2184,30, aberta 1150, parcelas 760 → `disponivel` 3905,70 e `usoPct` ≈ 51; `limite: null` e `limite: 0` → `null` (Review Focus 3); fechada negativa conta 0; soma maior que o limite → `disponivel` negativo e `usoPct` 100; uma parcela de plano cuja data cai antes de `nextClose` não entra (sem contar duas vezes); parcela já lançada não entra.
- [ ] **Step 2: Run** `npx vitest run src/lib/credit-cards/limite.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** as duas funções; dinheiro em centavos inteiros (`roundCents` de `src/lib/money-brl.ts`) para a soma não vazar `0,1+0,2`.
- [ ] **Step 4: Run** o mesmo comando — Expected: PASS.
- [ ] **Step 5: Commit** `feat(cartoes): limite disponível e parcelas futuras`

### Task 4: O modelo da lista (ordem, estado, resumo)

**Files:**
- Create: `src/lib/credit-cards/lista.ts`
- Test: `src/lib/credit-cards/lista.test.ts`

**Interfaces:**
- Consumes: Tasks 1 a 3; `buildCardCycleSnapshot`; `chavesDeFaturasPagas`.
- Produces:
  - `type CartaoDaLista = { card: CreditCard; faturas: VirtualCreditCardBill[]; estagio: EstagioDaFatura | null; principal: { rotulo: string; valor: number; selo: { texto: string; tom: "ambar" | "vermelho" | "verde" | "neutro" } | null }; limite: LimiteDoCartao | null; inativo: boolean }`
  - `montarCartoesDaLista(args: { cards: CreditCard[]; ccRows: CcTxRow[]; installmentPlans: WorkspaceInstallmentPlan[]; invoicePayments: CreditCardInvoicePayment[]; statementTotals: CreditCardStatementTotal[]; today: Date; somenteLeitura: boolean }): CartaoDaLista[]` — já ordenado: com fatura fechada não paga (vencida primeiro, depois por vencimento), depois abertas por fechamento, depois em dia, inativos por último. `principal` segue a tabela do spec ("A pagar · vence DD mmm" / "Aberta · fecha DD mmm" / selo "anterior paga"). Com `somenteLeitura`, `limite` é `null`.
  - `resumoDosCartoes(lista: CartaoDaLista[]): { aPagar: number; nFaturas: number; proximoVencimentoYmd: string | null; disponivel: number | null; abertas: number }`
  - `proximosVencimentos(lista: CartaoDaLista[], today: Date): Array<{ tipo: "vence" | "fecha"; cardId: string; ymd: string; valor: number }>` — vencimentos das fechadas não pagas e fechamentos das abertas nos próximos 30 dias, no máximo 5, por data.

- [ ] **Step 1: Write the failing tests** com os dados do mockup (Nubank 8000 com fechada 2184,30; Itaú 5000 com anterior paga e aberta 1240; Inter 3000 com fechada 640): ordem Nubank, Inter, Itaú; Nubank com selo âmbar "vence em 3 dias" (hoje 2026-12-01); Itaú com selo verde "anterior paga"; `resumoDosCartoes` → `aPagar` 2824,30 e `disponivel` 9233,70; inativo vai ao fim e não entra em `resumo`; `somenteLeitura` zera `limite` e `disponivel` (`null`); cartão sem limite não quebra o resumo; `proximosVencimentos` devolve no máximo 5 linhas.
- [ ] **Step 2: Run** `npx vitest run src/lib/credit-cards/lista.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** compondo `projectVirtualCreditCardBills`, `estagioDaFatura`, `limiteDisponivel`, `parcelasFuturasDoCartao`. Nenhum acesso a `Date.now()` dentro: o `today` entra por argumento.
- [ ] **Step 4: Run** o mesmo comando — Expected: PASS.
- [ ] **Step 5: Commit** `feat(cartoes): modelo da lista com ordem por urgência e resumo`

### Task 5: O bundle da lista traz pagamentos e total do banco

**Files:**
- Modify: `src/lib/queries/fetch-credit-cards-page-bundle.ts`, `src/lib/queries/use-credit-cards-page-bundle.ts`
- Modify (se a chave de cache pedir): `src/lib/queries/keys.ts`
- Test: `src/lib/queries/fetch-credit-cards-page-bundle.test.ts` (novo, no padrão dos outros testes de `src/lib/queries/`)

**Interfaces:**
- Consumes: `fetchStatementTotals(workspaceId)` de `src/lib/credit-cards-workspace-transactions.ts`; a consulta de `credit_card_invoice_payments` que `src/lib/queries/fetch-bills-page-bundle.ts` já faz (colunas `created_at, created_by, credit_card_id, id, paid_at, statement_close_date, status, updated_at, workspace_id`).
- Produces: `CreditCardsPageBundle` ganha `invoicePayments: CreditCardInvoicePayment[]` e `statementTotals: CreditCardStatementTotal[]`; a falha da tabela de totais antes da migração continua devolvendo `[]` (já é o que `fetchStatementTotals` faz).

- [ ] **Step 1: Write the failing test:** com o cliente Supabase simulado, o bundle devolve `invoicePayments` e `statementTotals`; erro na consulta de pagamentos lança "Não foi possível carregar os pagamentos das faturas."; tabela de totais ausente devolve `[]` sem lançar.
- [ ] **Step 2: Run** `npx vitest run src/lib/queries/fetch-credit-cards-page-bundle.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** as duas consultas dentro do `Promise.all` existente; se a consulta de pagamentos do Contas a pagar for reaproveitável, extraí-la para uma função compartilhada em vez de copiar.
- [ ] **Step 4: Run** o mesmo comando e `npx tsc --noEmit` — Expected: PASS e sem erros de tipo nos consumidores do bundle.
- [ ] **Step 5: Commit** `feat(cartoes): bundle da lista traz pagamentos e total do banco`

### Task 6: Peça nova do design system: a pilha de cartões

**Files:**
- Create: `src/components/ui/card-stack.tsx`, `src/components/ui/card-stack-versions.test.ts`, página em `src/app/designsystem/docs/card-stack.tsx`
- Modify: `src/app/designsystem/registry.ts` (camada Organismos, ordem alfabética), depois `npm run ds:docs-map`

**Interfaces:**
- Consumes: `RegisteredCreditCardFace` (`src/components/credit-cards/registered-credit-card-face.tsx`) como o conteúdo do cartão, passado por slot.
- Produces: `CardStack` (`items: Array<{ id: string; strip: ReactNode; face: ReactNode }>`, `onSelect(id: string): void`, `selectedId?: string`, `aria-label: string`) e `CardStackItem`. Todos os itens menos o último mostram só `strip` (62px de altura, nome e valor), o último mostra `face` inteira; o item é um `button` com alvo de 44; `strip` e `face` não declaram cor (vêm do cartão). Movimento por `MOLA` de `src/lib/spring.ts`, desligado em `prefers-reduced-motion`.

- [ ] **Step 1: Rodar `npm run ds:catalog`** e confirmar que nenhum componente existente cobre a pilha (`Carousel`, `Item`, `Card interactive` não cobrem). Registrar o resultado no corpo do commit.
- [ ] **Step 2: Write the failing test** `card-stack-versions.test.ts` no padrão dos outros `*-versions.test.ts` (usar `src/test/fonte.ts`): o arquivo não usa `rounded-xl|2xl`, não escreve cor crua, declara `data-slot`, e a página de docs e o `registry.ts` o citam.
- [ ] **Step 3: Run** `npx vitest run src/components/ui/card-stack-versions.test.ts` — Expected: FAIL.
- [ ] **Step 4: Implement** `CardStack`, a página de docs na forma fixa (Usage, "Na tela" com Eixo/Interruptores, "No telefone" no `IphoneFrame`, esqueleto, `PropsTable`) e a entrada no `registry.ts`; rodar `npm run ds:docs-map`.
- [ ] **Step 5: Run** `npx vitest run src/components/ui src/app/designsystem` e `npm run ds:audit -- src/components/ui/card-stack.tsx` — Expected: PASS e zero violações.
- [ ] **Step 6: Commit** `feat(ds): CardStack, a pilha de cartões da Carteira`

### Task 7: A barra do limite com a composição

**Files:**
- Create (só se o catálogo não servir): `src/components/ui/limit-bar.tsx` + versões + docs, como na Task 6
- Modify: `src/lib/budget-bands.ts` apenas se um corte novo for necessário (não deve ser)

**Interfaces:**
- Consumes: `LimiteDoCartao.segmentos` (Task 3).
- Produces: `LimitBar` (ou o `ChartSplit`/`Progress` existente configurado) que desenha três trechos (fechada a pagar em âmbar, aberta em tinta, parcelas tracejadas) sobre o limite total, com legenda de três itens e texto "R$ X disponível de R$ Y".

- [ ] **Step 1: Decidir pelo catálogo:** `npm run ds:catalog`; se `ChartSplit` (ou `Progress` com `zones`) aceita três trechos com tom por trecho, usá-lo **sem peça nova** e pular os steps seguintes, anotando a decisão no commit.
- [ ] **Step 2: Write the failing test** (`limit-bar-versions.test.ts`) no padrão da Task 6 e um teste de renderização das larguras: 27% / 14% / 9,5% para o Nubank do mockup.
- [ ] **Step 3: Run** — Expected: FAIL.
- [ ] **Step 4: Implement** a peça, a página de docs, o `registry.ts` e `npm run ds:docs-map`.
- [ ] **Step 5: Run** os testes do design system e `npm run ds:audit -- src/components/ui/limit-bar.tsx` — Expected: PASS.
- [ ] **Step 6: Commit** `feat(ds): barra do limite com a composição`

### Task 8: A lista no telefone (pilha, resumo, histórico)

**Files:**
- Modify: `src/app/(app)/credit-cards/page-client.tsx` (hoje 447 linhas, com cadastro, abas e grade de tiles)
- Create: `src/components/credit-cards/cartoes-pilha.tsx`, `cartoes-resumo.tsx`, `cartoes-proximos-vencimentos.tsx`
- Delete: `src/components/credit-cards/credit-cards-view-segment.tsx` (a aba Histórico vira seção; `CreditCardsHistoryChart` passa a ser renderizado abaixo)
- Test: `src/components/credit-cards/cartoes-pilha.test.ts`

**Interfaces:**
- Consumes: `montarCartoesDaLista`, `resumoDosCartoes`, `proximosVencimentos` (Task 4); `CardStack` (Task 6); `useCreditCardsPageBundle` com o bundle novo (Task 5); `useIsMobile`.
- Produces: `CartoesPilha({ lista: CartaoDaLista[]; somenteLeitura: boolean })` (faixa = nome + `principal.valor` + rótulo curto; toque navega para `creditCardDetailPath(card.id)`); `CartoesResumo({ resumo })`; `CartoesProximosVencimentos({ itens })`. O diálogo de cadastro, o `?new=1` e o estado vazio ficam como estão.

- [ ] **Step 1: Write the failing test** `cartoes-pilha.test.ts`: dada a lista da Task 4, a faixa do Nubank mostra "R$ 2.184,30" e "vence 4 dez", o item de baixo é o inteiro, o convidado não vê limite nem ação, inativos aparecem recolhidos ("Cartões inativos · N").
- [ ] **Step 2: Run** `npx vitest run src/components/credit-cards/cartoes-pilha.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** os três componentes e a troca no `page-client.tsx` (abaixo de 768px: pilha, resumo, próximos vencimentos, histórico). Toda peça visual vem do catálogo (`Card`, `Item`, `DescriptionList`, `MoneyDisplay`); nada de markup solto.
- [ ] **Step 4: Run** o teste, `npx tsc --noEmit` e `npm run ds:audit -- src/app/\(app\)/credit-cards src/components/credit-cards` — Expected: PASS e zero violações.
- [ ] **Step 5: Verificar no navegador** em 390px (preview do app): pilha, toque no cartão, resumo e histórico, tema claro e escuro.
- [ ] **Step 6: Commit** `feat(cartoes): lista no telefone com a pilha da Carteira`

### Task 9: A lista no desktop (grade com legenda)

**Files:**
- Modify: `src/app/(app)/credit-cards/page-client.tsx`, `src/components/credit-cards/credit-cards-page-skeleton.tsx`
- Create: `src/components/credit-cards/cartao-da-grade.tsx`
- Delete: `src/components/credit-cards/credit-card-tile.tsx` (e seu `CreditCardTileSkeleton`), depois de trocar todos os importadores (`grep -rn credit-card-tile src`)
- Test: `src/components/credit-cards/cartao-da-grade.test.ts`

**Interfaces:**
- Consumes: `CartaoDaLista`, `resumoDosCartoes` (Task 4); a barra do limite escolhida na Task 7 (`LimitBar` ou o `ChartSplit`/`Progress` configurado; nas Tasks 9 e 10 "`LimitBar`" quer dizer essa escolha); `CreditCardFaceTilt` + `RegisteredCreditCardFace`.
- Produces: `CartaoDaGrade({ item: CartaoDaLista; somenteLeitura: boolean })`: o cartão (`Card interactive asChild` com `<Link>` para o detalhe) e a legenda (rótulo, selo, valor, barra do limite). Grade de três colunas (duas abaixo de `lg`), linha fina de totais no topo.

- [ ] **Step 1: Write the failing test:** a legenda do Nubank mostra "A pagar · vence 4 dez", "R$ 2.184,30", o selo "vence em 3 dias" e "R$ 3.905,70 disponível"; cartão sem limite não renderiza a barra; convidado não renderiza barra nem totais.
- [ ] **Step 2: Run** `npx vitest run src/components/credit-cards/cartao-da-grade.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** `CartaoDaGrade`, a grade e o esqueleto na mesma forma; remover a "Comparação", a % do ciclo, o selo "Ativo" e o bloco "Total registrado + Parcelas previstas". O brilho do cartão só com `(hover: hover)` (`ehCursor`).
- [ ] **Step 4: Run** o teste, `npx tsc --noEmit`, `npm run ds:audit -- src/components/credit-cards` — Expected: PASS.
- [ ] **Step 5: Verificar no navegador** em 1280px: grade, legenda, totais, hover, esqueleto, estado vazio, tema claro e escuro.
- [ ] **Step 6: Commit** `feat(cartoes): grade de cartões com legenda no desktop`

### Task 10: A segunda tela (resumo do cartão)

**Files:**
- Modify: `src/app/(app)/credit-cards/[cardId]/page-client.tsx` (946 linhas, mantém o próprio fetch), `src/components/credit-cards/credit-card-detail-view.tsx`, `credit-card-detail-skeleton.tsx`
- Test: `src/components/credit-cards/credit-card-detail-view.test.ts` (novo)

**Interfaces:**
- Consumes: `limiteDisponivel`, `parcelasFuturasDoCartao` (Task 3), `estagioDaFatura` e `rotuloDoPrazo` (Task 2), `LimitBar` (Task 7), `executePayBillFlow` com `input: { kind: "virtual_cc", virtual }` de `src/lib/bills/pay-bill-flow.ts`.
- Produces: no desktop, cartão grande à esquerda (preso ao rolar) e à direita o que pagar com "Marcar como paga" / "Ver fatura" / "Conferir", o limite com a composição, a fatura (aberta, parcelas futuras, **melhor dia de compra** = dia seguinte ao fechamento) e os últimos lançamentos; o painel de análise, a conferência e as parcelas continuam abaixo. A conta do limite sai das mesmas funções puras da lista.

- [ ] **Step 1: Write the failing test:** o corpo "melhor dia de compra" mostra o dia seguinte ao fechamento (fechamento dia 27 → "dia 28"; dia 31 em mês de 30 dias → dia 1); o limite do detalhe e o da lista são iguais para os mesmos dados; "Marcar como paga" offline mostra o erro que o fluxo devolve e não altera a tela (Review Focus 4).
- [ ] **Step 2: Run** `npx vitest run src/components/credit-cards/credit-card-detail-view.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** a reorganização do layout e a troca da conta local do limite pelas funções puras; `?fatura=` e a navegação de ciclos não mudam.
- [ ] **Step 4: Run** o teste, `npx tsc --noEmit`, `npm run ds:audit -- src/components/credit-cards src/app/\(app\)/credit-cards` — Expected: PASS.
- [ ] **Step 5: Verificar no navegador** em 1280px e 390px: cartão sticky, ações, limite, melhor dia, tema claro e escuro.
- [ ] **Step 6: Commit** `feat(cartoes): segunda tela com cartão grande e resumo`

### Task 11: O bloco de fatura a pagar no Painel

**Files:**
- Create: `src/components/dashboard/dashboard-faturas-a-pagar.tsx`, `src/components/dashboard/faturas-a-pagar.ts` (modelo puro)
- Modify: `src/components/dashboard/use-dashboard-data.ts` (já tem `creditCards`, `ccRows`, `installmentPlans`, `invoicePaymentsFromQuery` e `statementTotalsQuery.data`), `src/app/(app)/dashboard/page-client.tsx`
- Test: `src/components/dashboard/faturas-a-pagar.test.ts`, `src/components/dashboard/dashboard-faturas-a-pagar.test.ts`

**Interfaces:**
- Consumes: `projectVirtualCreditCardBills` (Task 1), `estagioDaFatura` e `rotuloDoPrazo` (Task 2), `executePayBillFlow` (virtual_cc). A visibilidade por titular segue o **mesmo predicado** que o detalhe do cartão já usa para o total do banco (procurar `holder_user_id` em `credit-cards/[cardId]/page-client.tsx` e em `credit-card-invoice-analytics-panel.tsx`).
- Produces:
  - `type FaturaAPagar = { bill: VirtualCreditCardBill; estagio: EstagioDaFatura; dias: number; rotulo: string; tom: "info" | "warning" | "destructive" }`
  - `listarFaturasAPagar(args: { bills: VirtualCreditCardBill[]; today: Date }): { linhas: FaturaAPagar[]; resumo: { total: number; n: number } | null }` — até 2 linhas; com mais, `resumo` preenchido.
  - `DashboardFaturasAPagar({ linhas, resumo, onPaid })`: `Alert` com `AlertAction`; vencida pergunta "Venceu em 4 dez. Você já pagou?" com "Sim, já paguei" e "Ainda não paguei"; sem ×.

- [ ] **Step 1: Write the failing tests:** (modelo) 3 faturas → 2 linhas e `resumo` `{ total, n: 3 }`; vencida ordena antes; fatura paga some e **volta** quando o pagamento é desmarcado (Review Focus 5); (componente) "Já paguei" chama `executePayBillFlow` com `kind: "virtual_cc"` e `paidDateYmd` de hoje, "Ainda não paguei" não chama nada, a linha não tem botão de dispensar, o convidado não renderiza o bloco.
- [ ] **Step 2: Run** `npx vitest run src/components/dashboard/faturas-a-pagar.test.ts src/components/dashboard/dashboard-faturas-a-pagar.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** o modelo, o componente e a ligação em `use-dashboard-data.ts`/`page-client.tsx` (bloco no topo, antes dos KPIs); depois do pagamento, invalidar o que o handler de `virtual_cc` em `src/app/(app)/bills/page-client.tsx` invalida.
- [ ] **Step 4: Run** os testes, `npx tsc --noEmit`, `npm run ds:audit -- src/components/dashboard` — Expected: PASS.
- [ ] **Step 5: Verificar no navegador** com um cartão cuja fatura venceu (ajustar o dia de vencimento do cartão de teste): âmbar, vermelho, "Já paguei" e a linha some, tema claro e escuro, 390px.
- [ ] **Step 6: Commit** `feat(painel): fatura não paga com ações e a pergunta depois do vencimento`

### Task 12: O aviso depois do vencimento (Edge)

**Files:**
- Modify: `supabase/functions/_shared/credit-card-cycle.ts`, `supabase/functions/_shared/notification-copy.ts`, `supabase/functions/credit-card-calendar-alerts/index.ts`
- Test: `supabase/functions/_shared/credit-card-cycle.test.ts`, `supabase/functions/_shared/notification-copy.test.ts`

**Interfaces:**
- Consumes: `shouldSendOverdue`, `overdueDedupeBucket` de `_shared/notification-schedule.ts`; `statementCloseOnOrBefore`, `previousStatementCloseBefore`, `estimatedDueYmdForClose`, `diffCalendarDays` de `_shared/credit-card-cycle.ts`.
- Produces:
  - `overdueCyclesBefore(today: Ymd, closingDay: number, dueDay: number, maxDiasDeAtraso = 90): Array<{ close: Ymd; due: Ymd; diasDeAtraso: number }>` — ciclos fechados cujo vencimento estimado já passou há 1 a 90 dias.
  - `invoiceCopy` aceita `evento: 'overdue'` (`dias` = dias de atraso): título e corpo "A fatura do {cartão} venceu em {dd/mm} ({valor}). Você já pagou? Marque como paga ou veja a fatura."; `valor <= 0` devolve `null` como nos outros eventos.
  - Em `buildCardEvents`: evento `kind: 'cc_payment_overdue'`, `evento: 'overdue'`, `checkPaid: true`, `dedupeKey: cal:overdue:${due}:c:${cardId}:b:${overdueDedupeBucket(diasDeAtraso)}`, só quando `shouldSendOverdue(diasDeAtraso)`; o `href` continua `/credit-cards/{id}` com `?fatura={close}` acrescentado.

- [ ] **Step 1: Write the failing tests (Deno):** `overdueCyclesBefore` devolve o ciclo fechado em 27/11 com vencimento 04/12 como atrasado 1 dia em 05/12 e **não** devolve em 04/12; some em 91 dias; trata `closingDay` 31 em fevereiro; `invoiceCopy({ evento: 'overdue', ... })` devolve o texto acima e `null` para valor 0; `shouldSendOverdue` já cobre dias 1, 2, 8, 9, 15 (teste existente).
- [ ] **Step 2: Run** `npm run test:edge` — Expected: FAIL nos casos novos.
- [ ] **Step 3: Implement** o ajudante, a cópia e o evento; o tipo `InvoiceEvent` ganha `'overdue'` e `isClosedCycle` o trata como fechada (leva o total do banco, `usaBanco`).
- [ ] **Step 4: Run** `npm run test:edge` — Expected: PASS, sem mexer nos testes dos eventos antigos.
- [ ] **Step 5: Commit** `feat(avisos): cc_payment_overdue depois do vencimento da fatura`

### Task 13: O aviso aparece no sino

**Files:**
- Modify: `src/lib/notification-visuals.tsx` (união `AppNotificationKind`, `ALL_KINDS`, o tom e o ícone por kind), `supabase/functions/_shared/notification-types.ts` (rota do kind, se `kind` mapeia link)
- Test: `src/lib/notification-visuals.test.ts`

**Interfaces:**
- Consumes: o kind `cc_payment_overdue` da Task 12.
- Produces: o kind reconhecido como `destructive` com o ícone `ClockIcon`/`ExclamationCircleIcon` (o mesmo vocabulário de `cc_limit_exceeded`); sem preferência nova: o aviso segue `notify_credit_card_calendar`.

- [ ] **Step 1: Write the failing test** em `notification-visuals.test.ts`: `cc_payment_overdue` é um kind válido, tom `destructive`, ícone definido.
- [ ] **Step 2: Run** `npx vitest run src/lib/notification-visuals.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** nas quatro listas do arquivo (união, `ALL_KINDS`, tom, ícone).
- [ ] **Step 4: Run** o mesmo comando — Expected: PASS.
- [ ] **Step 5: Commit** `feat(avisos): cc_payment_overdue no sino`

### Task 14: Jornadas, Atlas e a verificação final

**Files:**
- Modify: `docs/JORNADAS.md` (seção 6 Cartões e faturas, a jornada do Painel e a de Notificações), `docs/atlas/template.html`
- Generate: `python3 docs/atlas/build.py` → `docs/atlas/atlas-jornadas.html`

**Interfaces:**
- Consumes: tudo acima.
- Produces: fluxogramas e regras técnicas atualizados (aba Histórico → seção; ficha → pilha e grade; bloco da fatura no Painel e suas saídas; `?fatura=` vindo do Painel e do aviso; `cc_payment_overdue`; faturas fechadas não pagas olhando 3 ciclos no Contas a pagar), com `%%{init}%%` em todo bloco Mermaid.

- [ ] **Step 1: Atualizar** `docs/JORNADAS.md` nas três jornadas e a tabela de lacunas (a lacuna "fatura vencida não avisa" sai).
- [ ] **Step 2: Atualizar** `docs/atlas/template.html` (explicação, pontos de atenção, apêndices, data e contagens da capa) e rodar `python3 docs/atlas/build.py`.
- [ ] **Step 3: Verificação final:** `npx tsc --noEmit && npm run lint && npm run test:unit && npm run test:edge && npm run ds:audit -- src/components/credit-cards src/components/dashboard src/components/ui/card-stack.tsx` — Expected: tudo verde.
- [ ] **Step 4: Republicar** o Atlas no mesmo URL (`https://claude.ai/artifact/1N43LFYP1YSVsWaRMaNTRL`) com a ferramenta de Artifact; sem ela, dizer no fim que o Atlas ficou desatualizado.
- [ ] **Step 5: Commit** `docs(jornadas): cartões, painel e avisos de fatura`
