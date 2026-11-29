import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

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

const props = (s: WorkspaceSubscriptionListRow) => ({ subscription: s, cards: [], hojeYmd: HOJE, onOpen: () => {} })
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

  it("raiz é button com o mesmo aria-label da linha", () => {
    for (const s of [sub(), sub({ kind: "income" }), sub({ is_active: false })]) {
      const html = card(s)
      const rotulo = (x: string) => /aria-label="([^"]*)"/.exec(x)?.[1]
      expect(html).toMatch(/<button type="button"/)
      expect(rotulo(html)).toBe(rotulo(renderToStaticMarkup(h(SubscriptionRow, props(s)))))
    }
  })
})
