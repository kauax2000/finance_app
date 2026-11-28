import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

import { lerFonte, semComentarios } from "@/test/fonte"
import {
  SubscriptionFormFields,
  type SubscriptionFormFieldsProps,
} from "./subscription-form-fields"

vi.mock("@/lib/supabase", () => ({ supabase: {} }))

const noop = () => {}
const base: SubscriptionFormFieldsProps = {
  saving: false,
  editingSubscription: null,
  expenseCategories: [],
  incomeCategories: [],
  categoriesHref: "/categories",
  creditCards: [],
  creditCardsHref: "/cards",
  name: "",
  setName: noop,
  amount: "",
  setAmount: noop,
  billingInterval: "monthly",
  setBillingInterval: noop,
  billingDate: "2026-11-28",
  setBillingDate: noop,
  categoryId: "",
  setCategoryId: noop,
  notes: "",
  setNotes: noop,
  paymentMethod: null,
  setPaymentMethod: noop,
  paymentCreditCardId: "",
  setPaymentCreditCardId: noop,
  kind: "expense",
  setKind: noop,
}
const render = (p: Partial<SubscriptionFormFieldsProps> = {}) =>
  renderToStaticMarkup(h(SubscriptionFormFields, { ...base, ...p }))

describe("SubscriptionFormFields", () => {
  it("segue a ordem do lançamento", () => {
    const html = render()
    let at = -1
    for (const t of [
      "Nome",
      "Valor",
      "Repete",
      "Próxima cobrança",
      "Categoria",
      "Como é cobrada",
      "Adicionar observação",
      "Cadastre como conta a pagar",
    ]) {
      const i = html.indexOf(t, at + 1)
      expect(i, t).toBeGreaterThan(at)
      at = i
    }
  })

  it("não traz o texto antigo", () => {
    const html = render()
    for (const t of [
      "Conta ou assinatura?",
      "Periodicidade",
      "Forma de cobrança",
      "Usamos esta data",
      "Define como o lançamento",
    ])
      expect(html).not.toContain(t)
  })

  it("ajuda da data pelo tipo; receita sem Crédito", () => {
    expect(render()).toContain(
      "A cobrança entra sozinha neste dia, e repete a partir dele."
    )
    const inc = render({ kind: "income" })
    expect(inc).toContain("Entra sozinha neste dia, como o salário.")
    expect(inc).not.toContain("Crédito")
  })

  it("o link do fim fica na linha, sem a caixa do botão", () => {
    const html = render()
    expect(html).toMatch(/<a [^>]*class="[^"]*\bh-auto\b[^"]*\bpx-0\b[^"]*"[^>]*href="[^"]*new=1"|<a [^>]*href="[^"]*new=1"[^>]*class="[^"]*\bh-auto\b[^"]*\bpx-0\b/)
    expect(html).toContain("Cadastre como conta a pagar</span></a>.")
  })

  it("a observação abre pelo texto, não só no primeiro render", () => {
    const src = semComentarios(
      lerFonte("src/components/subscriptions/subscription-form-fields.tsx")
    )
    expect(src).not.toContain("defaultOpen")
    expect(src).toContain('open={obsAberta || notes.trim() !== ""}')
    expect(render({ notes: "" })).not.toMatch(/collapsible-row"[^>]*data-state="open"/)
  })

  it("crédito sem cartão oferece cadastrar", () => {
    expect(render({ paymentMethod: "credit_card" })).toContain("Cadastrar cartão")
  })

  it("observação preenchida abre o recolhido", () => {
    const html = render({ notes: "Plano família" })
    expect(html).toMatch(/data-slot="collapsible-row"[^>]*data-state="open"|data-state="open"[^>]*data-slot="collapsible-row"/)
  })

  it("forma: vazio vira null e fora do crédito limpa o cartão", () => {
    const src = semComentarios(
      lerFonte("src/components/subscriptions/subscription-form-fields.tsx")
    )
    expect(src).toContain('(next || null) as PaymentMethod | null')
    expect(src).toContain('setPaymentCreditCardId("")')
  })

  it("o hook não carrega mais a descrição do cabeçalho", () => {
    expect(
      lerFonte("src/components/subscriptions/use-subscription-form.ts")
    ).not.toContain("Serviços e cobranças recorrentes")
  })
})
