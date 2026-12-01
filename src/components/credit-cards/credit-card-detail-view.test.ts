import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

import type { CcTxRow } from "@/lib/credit-cards-workspace-transactions"
import { montarCartoesDaLista } from "@/lib/credit-cards/lista"
import { fetchWorkspaceInstallmentPlansForCard } from "@/lib/credit-cards-workspace-transactions"
import { comprandoHojeVence, melhorDiaDeCompra, montarResumoDoCartao, usoDoLimiteNoPainel } from "@/lib/credit-cards/resumo"
import type { CreditCard, CreditCardInvoicePayment, WorkspaceInstallmentPlan } from "@/lib/supabase"

import { CreditCardResumo } from "./credit-card-resumo"

vi.mock("@/lib/supabase", () => ({ supabase: {} }))
vi.mock("@/lib/offline/mutation-gateway", () => ({
    assertActionAllowedOffline: () => {
        throw new Error("Pagar conta precisa de conexão.")
    },
}))

const hoje = new Date(2026, 11, 1, 12) // 01/12/2026

function cartao(id: string, credit_limit: number | null, closing_day: number, due_day: number) {
    return {
        id,
        workspace_id: "ws-1",
        user_id: "u-1",
        name: `Cartão ${id}`,
        last_four: "4821",
        brand: "visa",
        closing_day,
        due_day,
        credit_limit,
        is_active: true,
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

const plano = {
    id: "p-nu",
    is_active: true,
    payment_method: "credit_card",
    payment_credit_card_id: "nu",
    total_installments: 4,
    generated_count: 0,
    installment_amount: 190,
    final_installment_amount: 190,
    next_billing_date: "2027-01-05",
    billing_anchor_day: 5,
} as unknown as WorkspaceInstallmentPlan

const nubank = cartao("nu", 8000, 27, 4)
const ccRows = [compra("nu", "2026-11-10", 2184.3), compra("nu", "2026-11-29", 1150)]

function resumo(over: Partial<Parameters<typeof montarResumoDoCartao>[0]> = {}) {
    return montarResumoDoCartao({
        card: nubank,
        ccRows,
        installmentPlans: [plano],
        invoicePayments: [],
        statementTotals: [],
        today: hoje,
        ...over,
    })
}

// O `Intl` separa "R$" do número com espaço rígido.
const limpa = (html: string) => html.replace(/[  ]/g, " ")
const tela = (r = resumo(), podeConferir = true) =>
    limpa(renderToStaticMarkup(h(CreditCardResumo, { resumo: r, podeConferir, onMarcarPaga: () => {} })))

describe("melhorDiaDeCompra", () => {
    it("o dia seguinte ao fechamento", () => {
        expect(melhorDiaDeCompra(27, hoje)).toBe(28)
        expect(melhorDiaDeCompra(20, hoje)).toBe(21)
    })

    it("fechamento 31 num mês de 30 dias: dia 1", () => {
        expect(melhorDiaDeCompra(31, new Date(2026, 10, 15, 12))).toBe(1)
    })
})

describe("comprandoHojeVence", () => {
    it("a compra de hoje cai na fatura que fecha 27 dez e vence 4 jan", () => {
        expect(comprandoHojeVence(nubank, hoje)).toBe("4 jan")
    })
})

describe("montarResumoDoCartao", () => {
    it("o limite é o mesmo da lista para os mesmos dados", () => {
        const [daLista] = montarCartoesDaLista({
            cards: [nubank],
            ccRows,
            installmentPlans: [plano],
            invoicePayments: [],
            statementTotals: [],
            today: hoje,
            somenteLeitura: false,
        })
        const r = resumo()
        expect(r.item.limite).toEqual(daLista.limite)
        expect(r.item.limite!.disponivel).toBe(3905.7)
        expect(r.parcelasFuturas).toBe(760)
    })

    it("sem limite: parcelas futuras continuam contadas", () => {
        const r = resumo({ card: { ...nubank, credit_limit: null } })
        expect(r.item.limite).toBeNull()
        expect(r.parcelasFuturas).toBe(760)
    })
})

describe("parcelas ancoradas no fim do mês", () => {
    it("a busca do detalhe traz o billing_anchor_day, que a projeção usa", async () => {
        let colunas = ""
        const q = {
            select: (c: string) => ((colunas = c), q),
            eq: () => q,
            or: () => q,
            order: () => Promise.resolve({ data: [], error: null }),
        }
        await fetchWorkspaceInstallmentPlansForCard({ from: () => q } as never, "ws-1", "nu")
        expect(colunas.split(",").map((c) => c.trim())).toContain("billing_anchor_day")
    })

    it("âncora 31: o limite do detalhe é o da lista", () => {
        const plano31 = { ...plano, next_billing_date: "2027-02-28", billing_anchor_day: 31 } as WorkspaceInstallmentPlan
        const [daLista] = montarCartoesDaLista({
            cards: [nubank],
            ccRows,
            installmentPlans: [plano31],
            invoicePayments: [],
            statementTotals: [],
            today: hoje,
            somenteLeitura: false,
        })
        const r = resumo({ installmentPlans: [plano31] })
        expect(r.item.limite).toEqual(daLista.limite)
        expect(r.parcelasFuturas).toBe(daLista.limite!.segmentos.parcelas)
    })
})

describe("usoDoLimiteNoPainel", () => {
    it("no ciclo de hoje, o uso real do limite (o mesmo da barra)", () => {
        const r = resumo()
        expect(usoDoLimiteNoPainel(r, 0)).toBe(r.item.limite!.usoPct)
        expect(usoDoLimiteNoPainel(r, 0)).toBeCloseTo(51.18, 1)
    })

    it("em outro ciclo, ou sem limite, nada", () => {
        expect(usoDoLimiteNoPainel(resumo(), -1)).toBeNull()
        expect(usoDoLimiteNoPainel(resumo(), 1)).toBeNull()
        expect(usoDoLimiteNoPainel(resumo({ card: { ...nubank, credit_limit: null } }), 0)).toBeNull()
        expect(usoDoLimiteNoPainel(null, 0)).toBeNull()
    })
})

describe("CreditCardResumo", () => {
    it("fatura fechada que vence em 3 dias: rótulo, selo âmbar e as três ações", () => {
        const html = tela()
        expect(html).toContain("A pagar · vence 4 dez")
        expect(html).toContain("vence em 3 dias")
        expect(html).toMatch(/data-tone="warning"|tone-warning|warning/)
        expect(html).toContain("Marcar como paga")
        expect(html).toContain("Ver fatura")
        expect(html).toContain("Conferir")
    })

    it("fatura vencida: selo vermelho 'venceu há N dias'", () => {
        const html = tela(resumo({ today: new Date(2026, 11, 10, 12) }))
        expect(html).toContain("venceu há 6 dias")
        expect(html).toContain("destructive")
    })

    it("sem fatura fechada a pagar, sem 'Marcar como paga'", () => {
        const html = tela(resumo({ invoicePayments: [{ credit_card_id: "nu", statement_close_date: "2026-11-27", status: "paid" } as CreditCardInvoicePayment] }))
        expect(html).toContain("Aberta · fecha 27 dez")
        expect(html).not.toContain("Marcar como paga")
    })

    it("sem limite, sem barra e sem 'disponível'", () => {
        const html = tela(resumo({ card: { ...nubank, credit_limit: null } }))
        expect(html).not.toContain('data-slot="limit-bar"')
        expect(html).not.toContain("disponível")
    })

    it("com limite, a barra e o disponível de 3.905,70", () => {
        const html = tela()
        expect(html).toContain('data-slot="limit-bar"')
        expect(html).toContain("R$ 3.905,70 disponível")
    })

    it("a fatura: aberta, parcelas futuras, melhor dia de compra e comprando hoje", () => {
        const html = tela()
        expect(html).toContain("Parcelas futuras")
        expect(html).toContain("R$ 760,00")
        expect(html).toContain("Melhor dia de compra")
        expect(html).toContain("dia 28")
        expect(html).toContain("Comprando hoje, vence")
        expect(html).toContain("4 jan")
    })

    it("sem conferência (sem workspace), sem 'Conferir'", () => {
        expect(tela(resumo(), false)).not.toContain("Conferir")
    })
})

describe("Marcar como paga offline", () => {
    it("o fluxo recusa com a mensagem e não toca no banco", async () => {
        const { executePayBillFlow } = await import("@/lib/bills/pay-bill-flow")
        const from = vi.fn()
        const fatura = resumo().item.faturas[0]
        const res = await executePayBillFlow({
            supabase: { from } as never,
            user: { id: "u-1" } as never,
            workspaceId: "ws-1",
            input: { kind: "virtual_cc", virtual: fatura },
            payload: {
                amount: fatura.amount_estimated,
                paidDateYmd: "2026-01-01",
                categoryId: null,
                paymentMethod: null,
                paymentCreditCardId: null,
                description: null,
            },
        })
        expect(res).toEqual({ ok: false, error: "Pagar conta precisa de conexão." })
        expect(from).not.toHaveBeenCalled()
    })
})

describe("o medidor de limite do painel da fatura", () => {
    it("diz 'Limite comprometido': ele soma fechadas, aberta e parcelas, não uma estimativa da fatura", async () => {
        const { lerFonte } = await import("@/test/fonte")
        const fonte = lerFonte("src/components/credit-cards/credit-card-invoice-analytics-panel.tsx")
        expect(fonte).toContain("<ProgressLabel>Limite comprometido</ProgressLabel>")
        expect(fonte).not.toContain("Uso do limite estimado")
        expect(fonte).not.toContain("na fatura planejada")
    })
})
