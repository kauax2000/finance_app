import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { lerFonte, semComentarios } from "@/test/fonte"
import { acoesDaAssinatura } from "./subscription-actions"
import type { WorkspaceSubscriptionListRow } from "@/lib/supabase"
import { SubscriptionCard } from "./subscription-card"
import { SubscriptionRow } from "./subscription-row"

const HOJE = "2026-11-28"

function sub(over: Partial<WorkspaceSubscriptionListRow> = {}): WorkspaceSubscriptionListRow {
  return {
    id: "s",
    workspace_id: "w",
    user_id: "u",
    name: "Jiu Jitsu",
    amount: 273,
    billing_interval: "monthly",
    currency: "BRL",
    start_date: "2026-01-01",
    next_billing_date: "2026-12-02",
    day_of_month: null,
    category_id: null,
    notes: null,
    payment_method: null,
    payment_credit_card_id: null,
    is_active: true,
    kind: "expense",
    created_at: "",
    updated_at: "",
    ...over,
  } as WorkspaceSubscriptionListRow
}

const props = (s: WorkspaceSubscriptionListRow) => ({ subscription: s, cards: [], hojeYmd: HOJE, onOpen: () => {}, onEdit: () => {}, onToggleActive: () => {}, onDelete: () => {} })
const card = (s: WorkspaceSubscriptionListRow) => renderToStaticMarkup(h(SubscriptionCard, props(s)))
const classeDe = (html: string, texto: string) =>
  new RegExp(`class="([^"]*)"[^>]*>${texto}<`).exec(html)?.[1] ?? ""

describe("SubscriptionCard", () => {
  it("despesa mensal: cartão, ladrilho, nome, sufixo, data e distância em aviso", () => {
    const html = card(sub())
    expect(html).toContain('data-slot="card"')
    expect(html).toContain('data-slot="color-tile"')
    expect(html).toContain("Jiu Jitsu")
    expect(html).toContain("/mês")
    expect(html).toContain("2 dez")
    expect(classeDe(html, "em 4 dias")).toContain("text-warning-muted-foreground")
    expect(classeDe(html, "Jiu Jitsu")).toContain("truncate")
  })

  it("o corpo usa o CardContent, que dá o recuo --card-px", () => {
    expect(card(sub())).toContain('data-slot="card-content"')
  })

  it("receita: selo e tom income", () => {
    const html = card(sub({ kind: "income" }))
    expect(html).toContain("Receita")
    expect(html).toContain("text-income")
  })

  it("pausada: Pausada no lugar da distância, cartão inativo", () => {
    const html = card(sub({ is_active: false }))
    expect(html).toContain("Pausada")
    expect(html).not.toContain("em 4")
    expect(html).toContain("data-inactive")
  })

  it("atrasada: tom destrutivo", () => {
    const html = card(sub({ next_billing_date: "2026-11-26" }))
    expect(classeDe(html, "atrasada há 2 dias")).toContain("text-destructive")
  })

  it("sem botão aninhado: o nome é o CardLink e o ⋯ é outro botão", () => {
    const html = card(sub())
    expect(html).toContain('data-slot="card-link"')
    expect(html).not.toMatch(/<button[^>]*>(?:(?!<\/button>)[\s\S])*<button/)
  })

  it("o ⋯ só aparece no cursor, e sempre no toque", () => {
    const html = card(sub())
    const c = /<button[^>]*aria-label="Opções da assinatura Jiu Jitsu"[^>]*class="([^"]*)"|class="([^"]*)"[^>]*aria-label="Opções da assinatura Jiu Jitsu"/.exec(html)
    const classes = c?.[1] ?? c?.[2] ?? ""
    for (const k of ["opacity-0", "group-hover:opacity-100", "pointer-coarse:opacity-100"]) expect(classes).toContain(k)
  })

  it("realce no cursor e seta depois do nome", () => {
    const html = card(sub())
    expect(html).toContain("hover:bg-muted/40")
    expect(html).toMatch(/Jiu Jitsu<\/button><svg[^>]*class="[^"]*group-hover:opacity-100/)
  })

  it("o botão do nome tem o mesmo aria-label da linha", () => {
    for (const s of [sub(), sub({ kind: "income" }), sub({ is_active: false })]) {
      const doCard = /<button type="button" aria-label="([^"]*)"/.exec(card(s))?.[1]
      const daLinha = /aria-label="([^"]*)"/.exec(renderToStaticMarkup(h(SubscriptionRow, props(s))))?.[1]
      expect(doCard).toBe(daLinha)
    }
  })

  it("o ⋯ para a propagação do ponteiro", () => {
    const f = semComentarios(lerFonte("src/components/subscriptions/subscription-card.tsx"))
    expect(f).toContain("onPointerDown={(e) => e.stopPropagation()}")
  })

  it("as ações: Pausar numa ativa, Reativar numa pausada", () => {
    const a = { onEdit: () => {}, onToggleActive: () => {}, onDelete: () => {} }
    expect(acoesDaAssinatura(sub(), a).map((x) => x.rotulo)).toEqual(["Editar", "Pausar", "Excluir"])
    expect(acoesDaAssinatura(sub({ is_active: false }), a).map((x) => x.rotulo)).toContain("Reativar")
  })
})
