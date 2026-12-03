import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

import type { CcTxRow } from "@/lib/credit-cards-workspace-transactions"
import { montarCartoesDaLista } from "@/lib/credit-cards/lista"
import type { CreditCard, CreditCardInvoicePayment } from "@/lib/supabase"
import { lerFonte, semComentarios } from "@/test/fonte"

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }))

import { CartoesPilha } from "./cartoes-pilha"

/** Os dados da Task 4 (`lista.test.ts`), em 1 dez 2026, mais um cartão inativo. */
const hoje = new Date(2026, 11, 1, 12)

function cartao(id: string, name: string, credit_limit: number | null, closing_day: number, due_day: number, is_active = true) {
    return {
        id,
        workspace_id: "ws-1",
        user_id: "u-1",
        name,
        last_four: "0000",
        brand: null,
        closing_day,
        due_day,
        credit_limit,
        is_active,
        created_at: "",
        updated_at: "",
    } as CreditCard
}

function compra(cardId: string, ymd: string, amount: number): CcTxRow {
    return {
        type: "expense",
        amount,
        date: `${ymd}T12:00:00.000Z`,
        payment_method: "credit_card",
        payment_credit_card_id: cardId,
        installment_plan_id: null,
        installment_sequence: null,
    } as CcTxRow
}

const cards = [
    cartao("itau", "Itaú", 5000, 20, 28),
    cartao("inter", "Inter", 3000, 1, 9),
    cartao("nu", "Nubank", 8000, 27, 4),
    cartao("velho", "Velho C6", 2000, 5, 12, false),
]
const ccRows = [
    compra("nu", "2026-11-10", 2184.3),
    compra("nu", "2026-11-29", 1150),
    compra("itau", "2026-11-05", 900),
    compra("itau", "2026-11-25", 1240),
    compra("inter", "2026-11-15", 640),
    compra("inter", "2026-12-02", 312),
]
const invoicePayments = [
    { credit_card_id: "itau", statement_close_date: "2026-11-20", status: "paid" } as CreditCardInvoicePayment,
]

const lista = (somenteLeitura: boolean) =>
    montarCartoesDaLista({ cards, ccRows, installmentPlans: [], invoicePayments, statementTotals: [], today: hoje, somenteLeitura })

const render = (somenteLeitura = false) =>
    // O `Intl` separa "R$" do número com espaço rígido.
    renderToStaticMarkup(h(CartoesPilha, { lista: lista(somenteLeitura), somenteLeitura })).replace(/ /g, " ")

/** Os botões da pilha, na ordem. */
const botoes = (html: string) => html.split('data-slot="card-stack-item"').slice(1)

describe("CartoesPilha", () => {
    it("a faixa do Nubank mostra o valor e o prazo", () => {
        const nubank = botoes(render()).find((b) => b.includes("Nubank"))!
        expect(nubank).toContain('data-slot="card-stack-strip"')
        expect(nubank).toContain("R$ 2.184,30")
        expect(nubank).toContain("vence 4 dez")
    })

    it("o de baixo da pilha dos ativos é o rosto inteiro", () => {
        const ativos = render().split('data-slot="collapsible"')[0]
        const itens = botoes(ativos)
        expect(itens).toHaveLength(3)
        expect(itens[2]).toContain('data-slot="card-stack-face"')
        expect(itens.slice(0, 2).every((b) => b.includes('data-slot="card-stack-strip"'))).toBe(true)
    })

    it("o de baixo da pilha escreve o nome à vista, fora do rosto (o rosto só traz o banco)", () => {
        const ativos = botoes(render().split('data-slot="collapsible"')[0])
        const deBaixo = ativos[2]
        const nome = deBaixo.split('data-slot="cartao-pilha-nome"')[1]
        expect(nome).toBeDefined()
        const [, nomeDoCartao] = deBaixo.match(/aria-label="([^,]+),/)!
        expect(nome).toContain(`>${nomeDoCartao}</span>`)
        expect(nome).toContain("final 0000")
        // Visível: não mora no `sr-only` da faixa.
        expect(deBaixo.split('data-slot="card-stack-face"')[1]).toContain('data-slot="cartao-pilha-nome"')
    })

    it("todo item tem nome acessível: nome, estado e valor", () => {
        const itens = botoes(render())
        expect(itens).toHaveLength(4)
        for (const b of itens) expect(b).toMatch(/aria-label="[^"]+, [^"]+, R\$/)
        expect(render()).toContain('aria-label="Nubank, A pagar · vence 4 dez, R$ 2.184,30"')
    })

    it("o convidado não vê link, botão nem limite, e ainda lê cada cartão", () => {
        const html = render(true)
        expect(html).not.toMatch(/<button[^>]*data-slot="card-stack-item"/)
        expect(html.split('data-slot="collapsible"')[0]).not.toContain("<button")
        // Sem os pagamentos (RLS de adulto), o convidado vê o ciclo, sem valor nem selo.
        expect(html).toContain('<span class="sr-only">Nubank, Aberta · fecha 27 dez</span>')
        expect(html).not.toContain("R$")
        expect(html).not.toMatch(/a pagar|venceu|vence em/i)
        expect(html).not.toContain("<a ")
        expect(html).not.toContain("href=")
        expect(html).not.toMatch(/limite|dispon[ií]vel/i)
    })

    it("os inativos ficam no grupo recolhido, com a contagem", () => {
        const html = render()
        const [ativos, grupo] = html.split('data-slot="collapsible"')
        expect(ativos).not.toContain("Velho C6")
        expect(grupo).toContain("Cartões inativos · 1")
        expect(grupo).toContain('data-state="closed"')
        expect(grupo).toContain("Velho C6")
    })

    it("a faixa traz a cor do cartão sem vidro (o borrão deixa os cantos retos no Chrome)", () => {
        const fonte = semComentarios(lerFonte("src/components/credit-cards/cartoes-pilha.tsx"))
        expect(fonte).toContain("coresDoCartao")
        expect(fonte).not.toMatch(/backdrop|blur/)
    })

    it("a faixa pinta com a cor do cartão pelo nome (Nubank Ultravioleta)", () => {
        // Dois, para o primeiro ser faixa (o último da pilha é o rosto inteiro).
        const ultra = [cartao("uv", "Nubank Ultravioleta", 9000, 10, 17), cartao("uv2", "Nubank Ultravioleta", 9000, 10, 17)]
        const l = montarCartoesDaLista({ cards: ultra, ccRows: [], installmentPlans: [], invoicePayments: [], statementTotals: [], today: hoje, somenteLeitura: false })
        const html = renderToStaticMarkup(h(CartoesPilha, { lista: l, somenteLeitura: false }))
        expect(botoes(html).find((b) => b.includes('data-slot="card-stack-strip"'))).toContain("#2a0f45")
    })
})
