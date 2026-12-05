# Cadastrar o limite sem sair da tela — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O limite de um cartão sem limite se cadastra em Cartões mesmo: num diálogo curto pelo painel Limite e num campo no próprio passo da lista.

**Architecture:** Um arquivo novo, `src/components/credit-cards/limite-rapido.tsx`, com `salvarLimite` (sobre `updateCreditCard`), o `LimiteDialog` e o `PassoDoLimite`. O `PainelLimite` (`cartoes-paineis.tsx`) troca os `Link` de `?editar=1` pelo diálogo; o `PrimeirosPassos` (`cartao-da-grade.tsx`) troca o seu `Link` pelo `PassoDoLimite`.

**Tech Stack:** React 19, Next 16, Tailwind v4, design system de `src/components/ui` (`Dialog`, `Form`, `FormInput money`, `DropdownMenu`, `Button`), vitest (SSR com `renderToStaticMarkup` e regex no fonte com `lerFonte`/`semComentarios` de `@/test/fonte`).

**Spec:** `docs/superpowers/specs/2026-12-05-limite-cadastro-design.md`

## Global Constraints

- Título do diálogo: `Limite do ${card.name}`; descrição: `${card.name} · final ${card.last_four}`; ação: "Salvar".
- Toast de sucesso, nos dois caminhos: `Limite do ${card.name} salvo` (`toastSuccess` de `@/lib/toast`, `id: "salvar-limite"`).
- Valor vazio, inválido ou ≤ 0 não salva: o submit fica desabilitado.
- O valor vem do `Input money` como texto; converte com `parseMoneyBrl` (`@/lib/money-brl`).
- O diálogo é `Dialog surface="auto"` com `DialogContent size="sm"`; o campo é `FormInput money` com `autoFocus`.
- No painel, com dois ou mais cartões sem limite, o `DropdownMenu` "Qual cartão?" de hoje fica (título, `CartaoLadrilho size="xs"`, nome, "final NNNN", `align="end" size="lg"`); só a linha deixa de ser `Link` e passa a abrir o diálogo do cartão. Sem pílulas de cartão no diálogo, sem chips de valor, sem linha "Em aberto hoje".
- Nenhum dos dois caminhos aponta mais para `?editar=1`; o `?editar=1` do detalhe continua existindo.
- Sem mudança de banco, RPC ou rota. Nada em `src/components/ui/`.
- Arquivos do dono que não se tocam nem se commitam: `AGENTS.md`, `CLAUDE.md`, `graphify-out/graph.json`, `src/components/subscriptions/subscription-charges-chart(.test).ts(x)`, `src/components/ui/chart.tsx`, `src/components/ui/chart-versions.test.ts`, `src/components/ui/top-bar.tsx`, `docs/design/assinaturas/*`, `docs/design/painel/*`.
- `git add` só por caminho explícito; sem push; commit termina com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. Tocar no passo ou no campo do passo não abre o detalhe do cartão (a linha mora dentro do link esticado do cartão da grade): `stopPropagation` + `preventDefault` em todo clique e no `keydown` do passo aberto.
2. Escolher uma linha do menu "Qual cartão?" abre o diálogo **depois** de o menu fechar, e o foco vai ao campo (menu do Radix devolvendo o foco ao gatilho não pode roubá-lo).
3. Salvar com rede caída: `updateCreditCard` enfileira (`queued`) e devolve `ok: true` — tratar como sucesso, mesmo toast.
4. Duplo Enter ou duplo clique no Salvar não manda duas mutações (o `FormSubmit` com `pending`; no passo, o ✓ desabilitado enquanto salva).
5. Esc no campo do passo fecha só o campo, não um diálogo de fora; Esc no diálogo fecha o diálogo.

---

### Task 1: `salvarLimite` e o diálogo no painel Limite

**Files:**
- Create: `src/components/credit-cards/limite-rapido.tsx`
- Create: `src/components/credit-cards/limite-rapido.test.ts`
- Modify: `src/components/credit-cards/cartoes-paineis.tsx` (`PainelLimite`, ~linhas 204-260)
- Modify: `src/components/credit-cards/cartoes-paineis.test.ts` (`describe("PainelLimite")`, ~linhas 162-185)

**Interfaces:**
- Produces:
  - `valorDoLimite(texto: string): number | null` — `parseMoneyBrl`; devolve `null` para vazio, inválido ou ≤ 0.
  - `salvarLimite(input: { workspaceId: string; cardId: string; valor: number }): Promise<{ ok: true } | { ok: false; errorMessage: string }>` — `updateCreditCard({ workspaceId, cardId, patch: { credit_limit: valor } })`; `queued` conta como `ok`.
  - `LimiteDialog({ card, open, onOpenChange }: { card: CreditCard; open: boolean; onOpenChange: (open: boolean) => void })` — o diálogo da spec; no sucesso chama o toast e `onOpenChange(false)`; no erro mostra `FormError` e fica aberto.

- [ ] **Step 1: Write the failing tests**

Em `limite-rapido.test.ts` (com `vi.mock("@/lib/credit-cards/mutations")`, `vi.mock("@/lib/toast")`, `vi.mock("@/lib/supabase", () => ({ supabase: {} }))`):

```ts
it("valorDoLimite aceita o valor e recusa vazio, zero e lixo", () => {
    expect(valorDoLimite("12.000,00")).toBe(12000)
    expect(valorDoLimite("")).toBeNull()
    expect(valorDoLimite("0,00")).toBeNull()
    expect(valorDoLimite("abc")).toBeNull()
})
it("salvarLimite manda só o credit_limit", async () => {
    update.mockResolvedValue({ ok: true })
    await expect(salvarLimite({ workspaceId: "ws-1", cardId: "nu", valor: 12000 })).resolves.toEqual({ ok: true })
    expect(update).toHaveBeenCalledWith({ workspaceId: "ws-1", cardId: "nu", patch: { credit_limit: 12000 } })
})
it("salvarLimite na fila conta como salvo", async () => {
    update.mockResolvedValue({ ok: true, queued: true })
    await expect(salvarLimite({ workspaceId: "ws-1", cardId: "nu", valor: 1 })).resolves.toEqual({ ok: true })
})
it("salvarLimite devolve o erro", async () => {
    update.mockResolvedValue({ ok: false, errorMessage: "falhou" })
    await expect(salvarLimite({ workspaceId: "ws-1", cardId: "nu", valor: 1 })).resolves.toEqual({ ok: false, errorMessage: "falhou" })
})
it("o diálogo diz o cartão, abre no campo e salva", () => {
    const src = semComentarios(lerFonte("src/components/credit-cards/limite-rapido.tsx"))
    expect(src).toMatch(/<Dialog[^>]*surface="auto"/)
    expect(src).toMatch(/<DialogContent[^>]*size="sm"/)
    expect(src).toMatch(/`Limite do \$\{card\.name\}`/)
    expect(src).toMatch(/final \$\{card\.last_four\}/)
    expect(src).toMatch(/<FormInput[^>]*money[^>]*autoFocus|<FormInput[^>]*autoFocus[^>]*money/)
    expect(src).toMatch(/`Limite do \$\{card\.name\} salvo`/)
    expect(src).not.toContain("editar=1")
})
```

Em `cartoes-paineis.test.ts`, trocar os dois testes de `PainelLimite` que esperam link/`?editar=1`:

```ts
it("sem limite com um cartão: o botão abre o diálogo, sem link", () => {
    const html = limite([semLimite("itau", "Itaú")])
    expect(html).toContain("Nenhum cartão com limite cadastrado")
    expect(header(html)).toContain("Cadastrar limite")
    expect(html).not.toContain("?editar=1")
    expect(header(html)).not.toContain("<a ")
})
it("o menu continua, e cada linha abre o diálogo do cartão", () => {
    const src = semComentarios(lerFonte("src/components/credit-cards/cartoes-paineis.tsx"))
    expect(src).toContain('<DropdownMenuHeader title="Qual cartão?"')
    expect(src).toContain("<LimiteDialog")
    expect(src).not.toContain("editar=1")
    expect(src).not.toMatch(/<Tabs|<ToggleGroup/)
})
```

(O teste "sem limite com dois cartões: gatilho do menu" e "o menu de cadastrar limite nomeia a escolha…" ficam como estão.)

- [ ] **Step 2: Run, expect FAIL** — `npx vitest run src/components/credit-cards/limite-rapido.test.ts src/components/credit-cards/cartoes-paineis.test.ts` (módulo `./limite-rapido` não existe; painel ainda com `?editar=1`).

- [ ] **Step 3: Implement** `limite-rapido.tsx` (`"use client"`) com as três peças do Interfaces, `useWorkspace()` para o `workspaceId`, `Form` com `onSubmit` que devolve a `Promise` (liga o `pending` sozinho) e o submit desabilitado com `valorDoLimite(texto) === null`; reabrir zera o campo. Em `PainelLimite`: um estado `const [cartaoDoLimite, setCartaoDoLimite] = useState<CreditCard | null>(null)`; o botão de um cartão vira `Button variant="secondary" size="sm" onClick`; a linha do menu vira `DropdownMenuItem onSelect={() => setCartaoDoLimite(c.card)}` com o mesmo conteúdo de hoje (sem `asChild`/`Link`); um `<LimiteDialog>` no fim do cartão, aberto quando `cartaoDoLimite` existe. Tirar `editar` e o import de `Link`/`creditCardDetailPath` se sobrarem sem uso.

- [ ] **Step 4: Run, expect PASS** — `npx vitest run src/components/credit-cards && npx tsc --noEmit && npx eslint src/components/credit-cards/limite-rapido.tsx src/components/credit-cards/cartoes-paineis.tsx && npm run ds:audit -- src/components/credit-cards/limite-rapido.tsx src/components/credit-cards/cartoes-paineis.tsx`

- [ ] **Step 5: Commit** — `git add src/components/credit-cards/limite-rapido.tsx src/components/credit-cards/limite-rapido.test.ts src/components/credit-cards/cartoes-paineis.tsx src/components/credit-cards/cartoes-paineis.test.ts docs/superpowers/specs/2026-12-05-limite-cadastro-design.md docs/superpowers/plans/2026-12-05-limite-cadastro.md docs/design/cartoes/limite-cadastro-opcoes.html`; mensagem `feat(cartoes): o limite se cadastra num diálogo curto pelo painel Limite`.

---

### Task 2: O passo "Cadastrar o limite" vira campo no lugar

**Files:**
- Modify: `src/components/credit-cards/limite-rapido.tsx` (acrescenta `PassoDoLimite`)
- Modify: `src/components/credit-cards/cartao-da-grade.tsx` (`PrimeirosPassos`, ~linhas 152-165)
- Modify: `src/components/credit-cards/cartao-da-grade.test.ts` (~linhas 200-230)
- Test: `src/components/credit-cards/limite-rapido.test.ts`

**Interfaces:**
- Consumes: `valorDoLimite`, `salvarLimite` (Task 1).
- Produces: `PassoDoLimite({ card, className }: { card: CreditCard; className: string })` — fechado, um `<button type="button">` com a `Marca` vazia, o `Texto` "Cadastrar o limite" / "Para ver quanto ainda dá para gastar" e o chevron (o mesmo desenho do passo de hoje; `className` recebe `${PASSO} ${PASSO_VIVO}`); aberto, um `Form` com `FormInput money` (`autoFocus`, `aria-label="Limite do ${card.name}"`) e `Button size="icon-sm" type="submit" aria-label="Salvar limite"` com `CheckIcon`. Esc ou `blur` com campo vazio fecham. Salvo, mostra o toast; o passo feito vem dos dados recarregados (o `PrimeirosPassos` já desenha "feito" quando `limite` existe). `Marca` e `Texto` passam a ser exportados de `cartao-da-grade.tsx`, ou movidos para `limite-rapido.tsx` e importados de lá — o implementador escolhe o que não cria import circular.

- [ ] **Step 1: Write the failing tests**

Em `cartao-da-grade.test.ts`, trocar a expectativa de link (`/href="[^"]*\?editar=1"/`, ~linha 206) por:

```ts
expect(html).toContain("Cadastrar o limite")
expect(html).not.toContain("?editar=1")
expect(html).toMatch(/<button[^>]*type="button"[^>]*>[\s\S]*Cadastrar o limite/)
```

Em `limite-rapido.test.ts`:

```ts
it("o passo abre um campo no lugar e não deixa o clique chegar ao cartão", () => {
    const src = semComentarios(lerFonte("src/components/credit-cards/limite-rapido.tsx"))
    expect(src).toMatch(/export function PassoDoLimite/)
    expect(src).toMatch(/aria-label="Salvar limite"/)
    expect(src).toMatch(/stopPropagation\(\)/)
    expect(src).toMatch(/key === "Escape"/)
})
```

- [ ] **Step 2: Run, expect FAIL** — `npx vitest run src/components/credit-cards/cartao-da-grade.test.ts src/components/credit-cards/limite-rapido.test.ts`

- [ ] **Step 3: Implement** `PassoDoLimite` e troque o `<Link href={…?editar=1}>` de `PrimeirosPassos` por `<PassoDoLimite card={card} className={`${PASSO} ${PASSO_VIVO}`} />`. O passo aberto segura `click`, `pointerdown` e `keydown` (`stopPropagation`; `preventDefault` só no clique da casca, para o link esticado do cartão não navegar). O Esc no campo chama `stopPropagation` antes de fechar.

- [ ] **Step 4: Run, expect PASS** — `npx vitest run src/components/credit-cards && npx tsc --noEmit && npx eslint src/components/credit-cards && npm run ds:audit -- src/components/credit-cards/limite-rapido.tsx src/components/credit-cards/cartao-da-grade.tsx`

- [ ] **Step 5: Commit** — `git add src/components/credit-cards/limite-rapido.tsx src/components/credit-cards/limite-rapido.test.ts src/components/credit-cards/cartao-da-grade.tsx src/components/credit-cards/cartao-da-grade.test.ts`; mensagem `feat(cartoes): o passo de cadastrar o limite vira campo no próprio lugar`.

---

### Task 3: A jornada de Cartões no mapa

**Files:**
- Modify: `docs/JORNADAS.md` (linha ~1110, a regra "Ponte lista → detalhe com `?editar=1` (2/dez/2026)"; o fluxograma da jornada 6, onde "Cadastrar limite" leva ao detalhe)
- Modify: `docs/atlas/template.html` (~linha 699, "Da lista ao Editar"; a data da capa)
- Generate: `docs/atlas/atlas-jornadas.html` (`python3 docs/atlas/build.py`)

**Interfaces:** nenhuma.

- [ ] **Step 1: Edit** — a regra e o atlas passam a dizer: "Cadastrar limite" (painel Limite) abre um diálogo só do limite em Cartões, um por cartão escolhido no menu "Qual cartão?"; o passo "Cadastrar o limite" do cartão sem lançamento vira campo no lugar; nenhum dos dois leva mais ao `?editar=1`, que segue abrindo o Editar no detalhe (data 5/dez/2026). No fluxograma, o nó de "Cadastrar limite" deixa de apontar para o detalhe e aponta para um nó de diálogo/campo em Cartões.

- [ ] **Step 2: Verify** — `python3 docs/atlas/build.py` termina sem erro, e `grep -c "05/12\|5/dez" docs/JORNADAS.md` acha a data nova.

- [ ] **Step 3: Commit** — `git add docs/JORNADAS.md docs/atlas/template.html docs/atlas/atlas-jornadas.html`; mensagem `docs(jornadas): o limite do cartão se cadastra em Cartões`. (Republicar o Atlas no mesmo URL é do controlador, com a ferramenta de Artifact.)
