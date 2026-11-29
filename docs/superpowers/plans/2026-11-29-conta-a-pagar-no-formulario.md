# A dica de conta a pagar sob "Como é cobrada" · Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tirar a frase de conta a pagar do pé do formulário de assinatura e pô-la logo abaixo das fichas de "Como é cobrada", só na despesa, com o link "Criar conta →".

**Architecture:** Só `src/components/subscriptions/subscription-form-fields.tsx` (e o teste), mais JORNADAS §8, o template do Atlas e o Atlas gerado.

**Tech Stack:** Next/React/TS, Tailwind v4, Vitest (`renderToStaticMarkup`, `lerFonte`/`semComentarios`).

**Spec:** `docs/superpowers/specs/2026-11-29-conta-a-pagar-no-formulario-design.md`

## Global Constraints

- Copy exata: `"Boleto ou Pix que você mesmo paga é uma conta a pagar."` e o link `"Criar conta"` seguido do `ArrowRightIcon` de `@heroicons/react/16/solid` (`aria-hidden`), apontando para `` `${ROUTES.BILLS}?new=1` ``.
- O link é `Button variant="underline" asChild` com `Link`, `className="h-auto px-0 text-sm"`, na linha do texto (`text-sm text-muted-foreground`).
- A linha fica logo abaixo das fichas, dentro do mesmo bloco do campo "Como é cobrada", e só quando `kind !== "income"`.
- Sai do arquivo a frase do pé ("Paga você mesmo todo mês, por boleto ou Pix? … Cadastre como conta a pagar.").
- `AGENTS.md`: tokens; nada de estilo cru. Dev usa o banco de produção: não gravar dados.
- Docs (`AGENTS.md`, "Jornadas do app"): atualizar em `docs/JORNADAS.md` §8 e em `docs/atlas/template.html` todo texto que cite a frase antiga ou o fim do formulário, prefixar no `<dd>` da "Data" da capa "29 nov 2026 · no formulário de assinatura, a dica de conta a pagar sobe para baixo das fichas de "Como é cobrada", só na despesa; " e rodar `python3 docs/atlas/build.py`. Não republicar (o controlador republica).
- Verificação: `npx tsc --noEmit && npx eslint src/components/subscriptions && npx vitest run src/components/subscriptions` e `npm run ds:audit -- src/components/subscriptions`.
- Commit com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; staging só dos arquivos da tarefa (nunca `CLAUDE.md`, `src/components/ui/top-bar.tsx`, `graphify-out/graph.json`, `docs/design/painel/`). Sem push.

## Review Focus

1. **Receita:** a dica não aparece. Teste na Task 1.
2. **Trocar para receita e voltar:** a dica some e volta (é derivada de `kind`, sem estado). Teste de render nos dois tipos na Task 1.
3. **O link continua inline:** `h-auto` e `px-0` no `<a>`. Teste na Task 1.

---

### Task 1: A dica sob as fichas

**Files:**
- Modify: `src/components/subscriptions/subscription-form-fields.tsx`, `docs/JORNADAS.md`, `docs/atlas/template.html`, `docs/atlas/atlas-jornadas.html` (gerado)
- Test: `src/components/subscriptions/subscription-form-fields.test.ts`

- [ ] **Step 1: Testes que falham** (ajustar os que citam a frase antiga):
  - despesa: o HTML contém "Boleto ou Pix que você mesmo paga é uma conta a pagar." e "Criar conta", e não contém "Paga você mesmo todo mês";
  - a dica vem depois de "Pix Automático" e antes de "Adicionar observação" no HTML;
  - o `<a>` com `href` terminado em `new=1` tem `h-auto` e `px-0`;
  - receita: o HTML não contém "Boleto ou Pix que você mesmo paga".
- [ ] **Step 2:** `npx vitest run src/components/subscriptions/subscription-form-fields.test.ts` → FAIL.
- [ ] **Step 3:** Implementar e atualizar as docs (Global Constraints).
- [ ] **Step 4:** Verificação dos Global Constraints → PASS, `ds:audit` sem achados.
- [ ] **Step 5: Commit** — `feat(assinaturas): a dica de conta a pagar sob as formas de cobrança`

---

### Task 2: Conferência e Atlas (controlador)

- [ ] `http://localhost:3000/subscriptions?new=1`, desktop e 375px, sem salvar: a dica sob as fichas na despesa; some na receita.
- [ ] Republicar o Atlas (`https://claude.ai/artifact/1N43LFYP1YSVsWaRMaNTRL`) e `graphify update .`.
