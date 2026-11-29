# Frequência volta às fichas · Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** No formulário de assinatura, a Frequência volta a ser fichas (como "Como é cobrada"), e a Próxima cobrança volta à largura toda, por extenso, com a frase das próximas datas embaixo.

**Architecture:** Só `src/components/subscriptions/subscription-form-fields.tsx` e o teste dele: troca o `FieldRow` com `Select` + `DatePicker` por um `FormRadioGroup` de fichas seguido do `Field` da data.

**Tech Stack:** Next/React/TS, Tailwind v4, Vitest (`renderToStaticMarkup`, `lerFonte`/`semComentarios`).

**Spec:** `docs/superpowers/specs/2026-11-28-frequencia-em-fichas-design.md`

## Global Constraints

- Frequência: `FormRadioGroup` com `fieldSize="sm"`, `label="Frequência"`, `variant="chip"`, sem `deselectable`, `options={subscriptionBillingChoices(billingInterval)}`, `disabled={saving}`; classes das fichas iguais às de "Como é cobrada" no mesmo arquivo, com a grade `data-[variant=chip]:grid-cols-3 sm:data-[variant=chip]:grid-cols-5`.
- Próxima cobrança: `Field size="sm"` com `FieldLabel` "Próxima cobrança" e o `DatePicker` de hoje, com `displayStyle="relative"` e `showToday`, na largura toda.
- A frase `resumoDaRecorrencia` (`data-slot="resumo-da-recorrencia"`, `aria-live="polite"`) fica logo abaixo da data, sem mudança de texto.
- Saem do arquivo: `FieldRow` e o `Select` (e os imports que ficarem sem uso).
- `AGENTS.md`: tokens, nada de estilo cru. Dev usa o banco de produção: não gravar dados.
- Verificação: `npx tsc --noEmit && npx eslint src/components/subscriptions && npx vitest run src/components/subscriptions` e `npm run ds:audit -- src/components/subscriptions`.
- Commit com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; staging só dos arquivos da tarefa (nunca `CLAUDE.md`, `src/components/ui/top-bar.tsx`, `graphify-out/graph.json`, `docs/design/painel/`). Sem push.

## Review Focus

1. **Editar uma assinatura semanal antiga:** a ficha "Semanal" aparece marcada (já garantido por `subscriptionBillingChoices`; o teste confere a ficha no HTML). Teste na Task 1.
2. **Enter num campo não envia pela ficha:** as fichas são rádios (`type="button"`); nenhuma mudança de submit. Teste de fonte na Task 1.
3. **A frase acompanha a ficha escolhida:** trimestral mostra "a cada 3 meses". Teste na Task 1.

---

### Task 1: Frequência em fichas e a data embaixo

**Files:**
- Modify: `src/components/subscriptions/subscription-form-fields.tsx`
- Test: `src/components/subscriptions/subscription-form-fields.test.ts`

- [ ] **Step 1: Testes que falham** (substituir "frequência e próxima cobrança na mesma linha"):
  - a fonte não contém `<FieldRow` nem `<SelectTrigger`, e contém `label="Frequência"` dentro de um `<FormRadioGroup`;
  - o HTML (props padrão) contém as fichas "Mensal", "Bimestral", "Trimestral", "Semestral", "Anual" e a data por extenso ("28 de novembro de 2026");
  - com `billingInterval: "weekly"`, o HTML contém a ficha "Semanal";
  - com `billingInterval: "quarterly"`, segue contendo "Cobra todo dia 28, a cada 3 meses:".
- [ ] **Step 2:** `npx vitest run src/components/subscriptions/subscription-form-fields.test.ts` → FAIL.
- [ ] **Step 3:** Implementar conforme os Global Constraints.
- [ ] **Step 4:** Verificação dos Global Constraints → PASS, `ds:audit` sem achados.
- [ ] **Step 5: Commit** — `feat(assinaturas): frequência volta às fichas, com a data embaixo`

---

### Task 2: Conferência no navegador (controlador)

- [ ] `http://localhost:3000/subscriptions?new=1`, desktop e 375px, sem salvar: cinco fichas numa linha (3 + 2 no telefone), a data por extenso embaixo e a frase.
- [ ] `graphify update .`
