# O dropdown do Titular: avatar e respiro — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O `Select` do Titular mostra a casa com ícone, um fio, e as pessoas num grupo "Pessoas", cada uma com avatar de 24.

**Architecture:** Só `TitularDoCartaoField` muda. A mídia (círculo da casa, `Avatar`) mora dentro do filho do `SelectItem`, que vira o `ItemText`; o `SelectValue` a copia para o gatilho. O diretório de membros (`useMemberDirectoryQuery`) já traz `avatar_url` e `avatar_color`.

**Tech Stack:** React 19, Next 16, Tailwind v4, Radix Select, Heroicons, vitest (regex no fonte com `lerFonte`).

**Spec:** `docs/superpowers/specs/2026-12-04-titular-dropdown-design.md`

## Global Constraints

- Rótulo da casa: "Cartão da casa" (sem "(sem titular)"); o valor sentinela continua `casa`.
- Rótulo do grupo: "Pessoas". A linha de fora continua "<nome> (fora da carteira)".
- Casa: círculo de 24px `bg-muted` com `HomeIcon` de `@heroicons/react/16/solid`, `size-3.5 text-muted-foreground`, `aria-hidden`.
- Pessoa: `Avatar size="xs"` com `AvatarImage` (`avatar_url`) e `AvatarFallback` com `getInitials(nome)` (`@/lib/utils`) no tom `identityToneFor(avatar_color, user_id)` (`@/lib/avatar`), como `src/components/members/pessoas-secao.tsx`.
- Entre as linhas das pessoas, `gap-1` no `SelectGroup`. Nada muda em `src/components/ui/`.
- Arquivos do dono que não se tocam nem se commitam: `AGENTS.md`, `CLAUDE.md`, `graphify-out/graph.json`, `src/components/subscriptions/subscription-charges-chart(.test).ts(x)`, `src/components/ui/chart.tsx`, `src/components/ui/chart-versions.test.ts`, `src/components/ui/top-bar.tsx`, `docs/design/assinaturas/*`, `docs/design/painel/*`.
- `git add` só por caminho explícito; sem push; commit termina com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. O gatilho fechado com o avatar: não pode cortar o nome nem passar da altura do campo (36; 44 no toque).
2. O nome do `ItemText` vira o texto do `SelectValue`: o avatar não pode duplicar o nome lido (iniciais de fallback ficam `aria-hidden` ou o leitor diz "KL Kauã Leandro").
3. Carteira só com o dono: o grupo "Pessoas" tem uma linha; com zero ids (carregando), o grupo e o fio não aparecem vazios.
4. Foco da linha: o `focus:**:text-accent-foreground` do `SelectItem` não pode apagar as iniciais coloridas do avatar.
5. "(fora da carteira)": o diretório pode não ter a pessoa; o avatar cai nas iniciais de "Membro".

---

### Task 1: Avatar, fio e grupo no Titular

**Files:**
- Modify: `src/components/credit-cards/titular-do-cartao-field.tsx`
- Create: `src/components/credit-cards/titular-do-cartao-field.test.ts`

**Interfaces:**
- Consumes: `SelectGroup`, `SelectLabel`, `SelectSeparator` de `@/components/ui/select`; `Avatar`, `AvatarImage`, `AvatarFallback` de `@/components/ui/avatar`.
- Produces: nada novo exportado.

- [ ] **Step 1: Write the failing tests**

```ts
import { describe, expect, it } from "vitest"
import { lerFonte, semComentarios } from "@/test/fonte"

const SRC = semComentarios(lerFonte("src/components/credit-cards/titular-do-cartao-field.tsx"))

describe("Titular do cartão: avatar e grupo", () => {
  it("a casa vem primeiro, com ícone, antes do fio", () => {
    expect(SRC).toContain(">Cartão da casa<")
    expect(SRC).not.toContain("(sem titular)")
    expect(SRC).toContain("HomeIcon")
    expect(SRC.indexOf("Cartão da casa")).toBeLessThan(SRC.indexOf("<SelectSeparator"))
  })

  it("as pessoas ficam num grupo Pessoas, com respiro de 4px", () => {
    expect(SRC).toMatch(/<SelectGroup[^>]*gap-1/)
    expect(SRC).toMatch(/<SelectLabel[^>]*>Pessoas</)
    expect(SRC.indexOf("<SelectSeparator")).toBeLessThan(SRC.indexOf("<SelectGroup"))
  })

  it("cada pessoa leva o avatar de 24 no tom dela", () => {
    expect(SRC).toContain('size="xs"')
    expect(SRC).toContain("identityToneFor(")
    expect(SRC).toContain("getInitials(")
    expect(SRC).toContain("<AvatarImage")
  })

  it("sem adultos carregados, o fio e o grupo não aparecem vazios", () => {
    expect(SRC).toMatch(/ids\.length > 0|temPessoas/)
  })
})
```

- [ ] **Step 2: Run, expect FAIL**

Run: `npx vitest run src/components/credit-cards/titular-do-cartao-field.test.ts`
Expected: FAIL (ainda há "(sem titular)", sem `HomeIcon`).

- [ ] **Step 3: Implement** em `titular-do-cartao-field.tsx`

- Uma função local `AvatarDoMembro({ uid }: { uid: string })` que acha a linha no diretório e desenha o `Avatar size="xs"` (fallback `aria-hidden` nas iniciais se o leitor as ler junto do nome).
- Casa: `SelectItem value={CASA}` com o círculo + "Cartão da casa".
- Se houver pessoas (`ids.length > 0` ou a linha de fora): `SelectSeparator`, depois `SelectGroup className="flex flex-col gap-1"` com `SelectLabel` "Pessoas" e os itens.
- Confira no navegador (Review Focus 1 e 4); se o foco apagar as iniciais, prenda a tinta da fallback no próprio avatar (classe local), sem mexer em `ui/`.

- [ ] **Step 4: Run, expect PASS**

Run: `npx vitest run src/components/credit-cards && npx tsc --noEmit && npx eslint src/components/credit-cards/titular-do-cartao-field.tsx && npm run ds:audit -- src/components/credit-cards/titular-do-cartao-field.tsx`
Expected: tudo verde, auditor sem achado novo.

- [ ] **Step 5: Commit**

```bash
git add src/components/credit-cards/titular-do-cartao-field.tsx src/components/credit-cards/titular-do-cartao-field.test.ts docs/superpowers/specs/2026-12-04-titular-dropdown-design.md docs/superpowers/plans/2026-12-04-titular-dropdown.md docs/design/cartoes/titular-dropdown-opcoes.html
git commit -m "feat(cartoes): o Titular mostra avatar, a casa separada e respiro entre as pessoas"
```
