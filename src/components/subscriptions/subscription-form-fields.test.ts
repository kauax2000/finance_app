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
      "Frequência",
      "Próxima cobrança",
      "Categoria",
      "Como é cobrada",
      "Pix Automático",
      "Boleto ou Pix que você mesmo paga é uma conta a pagar.",
      "Adicionar observação",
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

  it("a frase sob a frequência e a data diz o verbo pelo tipo e as próximas datas; receita sem Crédito", () => {
    const html = render({ billingInterval: "quarterly" })
    expect(html).toContain("Cobra todo dia 28, a cada 3 meses:")
    expect(html).toContain("28 nov · 28 fev · 28 mai")
    const inc = render({ kind: "income" })
    expect(inc).toContain("Entra todo dia 28:")
    expect(inc).not.toContain("Crédito")
  })

  it("despesa só com formas que cobram sozinhas; receita com como entra", () => {
    const exp = render()
    expect(exp).toContain("Como é cobrada")
    expect(exp).toContain("Pix Automático")
    expect(exp).toContain("Débito em conta")
    expect(exp).not.toContain("Dinheiro")
    const inc = render({ kind: "income" })
    expect(inc).toContain("Como é recebida")
    expect(inc).toContain("Dinheiro")
    expect(inc).not.toContain("Pix Automático")
    expect(exp).toContain("Boleto ou Pix que você mesmo paga é uma conta a pagar.")
    expect(exp).toContain("Criar conta")
    expect(exp).not.toContain("Paga você mesmo todo mês")
    expect(inc).not.toContain("Boleto ou Pix que você mesmo paga")
  })

  it("frequência em fichas e a data embaixo", () => {
    const src = semComentarios(lerFonte("src/components/subscriptions/subscription-form-fields.tsx"))
    expect(src).not.toContain("<FieldRow")
    expect(src).not.toContain("<SelectTrigger")
    const grupo = src.slice(src.indexOf("<FormRadioGroup"))
    expect(grupo.slice(0, grupo.indexOf("/>"))).toContain('label="Frequência"')
    const html = render()
    for (const t of ["Mensal", "Bimestral", "Trimestral", "Semestral", "Anual", "28 de novembro de 2026"])
      expect(html).toContain(t)
    expect(render({ billingInterval: "weekly" })).toContain("Semanal")
    expect(render({ billingInterval: "quarterly" })).toContain("Cobra todo dia 28, a cada 3 meses:")
  })

  it("o link do fim fica na linha, sem a caixa do botão", () => {
    const html = render()
    expect(html).toMatch(/<a [^>]*class="[^"]*\bh-auto\b[^"]*\bpx-0\b[^"]*"[^>]*href="[^"]*new=1"|<a [^>]*href="[^"]*new=1"[^>]*class="[^"]*\bh-auto\b[^"]*\bpx-0\b/)
    expect(html).toContain("Criar conta")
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
