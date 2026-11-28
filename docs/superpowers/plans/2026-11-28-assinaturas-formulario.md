# Assinaturas — o formulário (opção A) · Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refazer o corpo do formulário de assinatura com as peças do formulário de lançamento: fichas para periodicidade e forma, seletor de cartão com bandeira, categoria com ladrilho, ajuda curta, observação recolhida e a frase de "conta a pagar" no fim.

**Architecture:** `CreditCardRows` passa a ser exportado de `transaction-form-fields.tsx` e usado pelos dois formulários. O seletor de categoria de assinatura troca o ponto pintado à mão pelo `ColorTile` com o ícone. `SubscriptionFormFields` é reescrito na ordem nova; o payload não muda.

**Tech Stack:** Next/React/TS, Tailwind v4, Vitest (`environment: "node"`, testes de componente com `renderToStaticMarkup` e de fonte com `lerFonte`/`semComentarios` de `@/test/fonte`).

**Spec:** `docs/superpowers/specs/2026-11-28-assinaturas-formulario-design.md` · mockup `docs/design/assinaturas/formulario-opcoes.html` (A).

## Global Constraints

- `AGENTS.md` é a regra: tokens, Heroicons pelo tamanho, nada de `style={{ backgroundColor }}` (cor da pessoa é `ColorTile`), forms pelo `Form`/`FormRadioGroup`, `type="button"` em todo botão que não envia.
- Rótulos exatos: "Nome", "Valor", "Repete", "Próxima cobrança", "Categoria" (opcional), "Como é cobrada" (opcional), "Cartão", "Adicionar observação", e a frase final "Paga por boleto ou Pix todo mês? Cadastre como conta a pagar." com o link em "Cadastre como conta a pagar" para `` `${ROUTES.BILLS}?new=1` ``.
- Ajuda da data: despesa "A cobrança entra sozinha neste dia, e repete a partir dele."; receita "Entra sozinha neste dia, como o salário."
- Saem: a descrição do cabeçalho "Serviços e cobranças recorrentes (streaming, software, etc.).", o `Collapsible` "Conta ou assinatura?", os parágrafos de ajuda da data e da forma, os `Select` de periodicidade, forma e cartão, e o aviso solto de receita.
- O payload salvo não muda (mesmos campos e valores: `billingInterval`, `paymentMethod` `null` quando nada marcado, `paymentCreditCardId` `""` fora do crédito).
- Dev usa o banco de produção: não gravar dados. Verificação: `npx tsc --noEmit && npx eslint src/components/subscriptions src/components/transactions/transaction-form-fields.tsx && npx vitest run src/components/subscriptions src/components/transactions` e `npm run ds:audit -- src/components/subscriptions`.
- Commit com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; staging só dos arquivos da tarefa (a pasta tem mudanças de outra sessão em `CLAUDE.md`, `src/components/ui/top-bar.tsx`, `graphify-out/graph.json` e `docs/design/painel/`). Sem push.

## Review Focus

1. **Receita:** a ficha "Crédito" não aparece, e trocar para receita com crédito marcado limpa forma e cartão (já feito pelo `SubscriptionFormKindSegment`; o teste confere que a grade filtra). Teste na Task 2.
2. **Desmarcar a forma:** tocar na ficha marcada volta a `null` ("não informado"); o cartão some. Teste na Task 2.
3. **Editar com observação:** a observação existente abre o recolhido já aberto. Teste na Task 2.
4. **Sem cartões:** com Crédito e nenhum cartão ativo, o vazio "Cadastrar cartão" de hoje continua. Teste na Task 2.
5. **Categoria sem cor/ícone:** o ladrilho cai na cor e no ícone padrão sem quebrar. Teste na Task 1.

---

### Task 1: Peças compartilhadas (cartão e categoria)

**Files:**
- Modify: `src/components/transactions/transaction-form-fields.tsx` (exportar `CreditCardRows`)
- Modify: `src/components/subscriptions/subscription-form-pickers.tsx`
- Modify: `src/components/subscriptions/subscription-form-shared.ts` (`ExpenseCategoryOption` ganha `icon`)
- Modify: quem monta `expenseCategories`/`incomeCategories` para o formulário (procurar com `graphify query` e grep), para passar `icon`
- Test: `src/components/subscriptions/subscription-form-pickers.test.ts` (novo)

**Interfaces:**
- Produces: `export function CreditCardRows(props: { cards: CreditCard[]; value: string; onPick: (id: string) => void; purchaseIso: string | null; embedInScrollContainer?: boolean })` em `transaction-form-fields.tsx` (assinatura inalterada).
- Produces: `ExpenseCategoryOption = Pick<Category, "id" | "name" | "color" | "icon">`.

- [ ] **Step 1: Testes que falham**
  - `SubscriptionCategoryPicker` renderizado (`renderToStaticMarkup`, com `value` de uma categoria `{ id, name: "Streaming", color: null, icon: null }`) contém `data-slot="color-tile"` e "Streaming", e a fonte do arquivo não contém `backgroundColor`.
  - A fonte de `transaction-form-fields.tsx` contém `export function CreditCardRows`.
- [ ] **Step 2:** `npx vitest run src/components/subscriptions/subscription-form-pickers.test.ts` → FAIL.
- [ ] **Step 3:** No gatilho e nas linhas do seletor de categoria, trocar o ponto por `<ColorTile size="xs" color={corDaCategoria(c)}><CategoryIconPreview name={normalizeCategoryIcon(c.icon)} /></ColorTile>`, como em `transaction-form-fields.tsx:135`. O rótulo do gatilho vazio continua "Nenhuma". Exportar `CreditCardRows`.
- [ ] **Step 4:** Verificação dos Global Constraints → PASS.
- [ ] **Step 5: Commit** — `refactor(assinaturas): categoria com ladrilho e seletor de cartão compartilhado`

---

### Task 2: O formulário na ordem nova

Abrir `docs/design/assinaturas/formulario-opcoes.html` (A) antes de começar.

**Files:**
- Modify: `src/components/subscriptions/subscription-form-fields.tsx`
- Modify: `src/components/subscriptions/use-subscription-form.ts` (`formDescription` sempre `undefined`)
- Modify: `docs/JORNADAS.md` §8 (o "Conta ou assinatura?, linha que abre: Nova conta a pagar" vira a frase do fim), `docs/atlas/template.html` (mesma jornada e a data da capa), depois `python3 docs/atlas/build.py`
- Test: `src/components/subscriptions/subscription-form-fields.test.ts` (novo)

**Interfaces:**
- Consumes: `CreditCardRows` (Task 1), `paymentMethodChipOptions()` de `@/lib/payment-methods`, `FormRadioGroup` de `@/components/ui/form` (como em `transaction-form-fields.tsx:850`), `SUBSCRIPTION_BILLING_OPTIONS`.
- Produces: `SubscriptionFormFields` com as mesmas props de hoje.

Ordem do corpo: Nome · Valor (largura toda) · Repete (`FormRadioGroup variant="chip"`, 4 colunas, sem `deselectable`) · Próxima cobrança (`DatePicker` de hoje + `FieldDescription` com a ajuda pelo tipo) · Categoria (rótulo "Categoria", opcional) · Como é cobrada (`FormRadioGroup variant="chip" deselectable`, grade 3 colunas, mesmas classes do lançamento; em receita sem `credit_card`) · Cartão (só com crédito: `Popover` + `FormPickerPopoverTrigger` com a bandeira e "•••• 1234" + `CreditCardRows` com `purchaseIso={null}` e o rodapé "Cadastrar cartão"; sem cartões, o `EmptyState` de hoje) · `Collapsible` "Adicionar observação" (`CollapsibleRow underline={false}`, `defaultOpen` quando `notes.trim() !== ""`, com o `FormInput` de observações dentro, rótulo "Observações" só para leitor de tela se precisar) · a frase final (`Muted` com `Button variant="underline" asChild` + `Link`).

- [ ] **Step 1: Testes que falham** (fonte e `renderToStaticMarkup` com props mínimas)
  - contém, nesta ordem no HTML: "Nome", "Valor", "Repete", "Próxima cobrança", "Categoria", "Como é cobrada", "Adicionar observação", "Cadastre como conta a pagar";
  - não contém "Conta ou assinatura?", "Periodicidade", "Forma de cobrança", "Usamos esta data", "Define como o lançamento";
  - despesa mostra "A cobrança entra sozinha neste dia, e repete a partir dele."; receita mostra "Entra sozinha neste dia, como o salário." e não mostra a ficha "Crédito";
  - com `paymentMethod: "credit_card"` e nenhum cartão ativo, contém "Cadastrar cartão";
  - com `notes: "Plano família"`, o recolhido sai aberto (`data-state="open"` no `collapsible-row`);
  - fonte: o `onValueChange` da forma leva `""` a `null` e limpa `setPaymentCreditCardId("")` fora do crédito;
  - `use-subscription-form.ts` não contém "Serviços e cobranças recorrentes".
- [ ] **Step 2:** `npx vitest run src/components/subscriptions/subscription-form-fields.test.ts` → FAIL.
- [ ] **Step 3:** Implementar a ordem e as peças acima; atualizar JORNADAS, template e gerar o Atlas.
- [ ] **Step 4:** Verificação dos Global Constraints → PASS, `ds:audit` sem achados.
- [ ] **Step 5: Commit** — `feat(assinaturas): formulário com as peças do lançamento`

---

### Task 3: Conferência no navegador (controlador)

- [ ] `http://localhost:3000/subscriptions?new=1` no desktop e a 375px (gaveta), só leitura: fichas, ajuda pelo tipo, Crédito → Cartão, desmarcar a forma, observação recolhida, o link da frase final (sem salvar nada).
- [ ] Comparar com o mockup A lado a lado; corrigir pela Task 2.
- [ ] Republicar o Atlas (`https://claude.ai/artifact/1N43LFYP1YSVsWaRMaNTRL`) e `graphify update .`.
