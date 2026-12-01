import { describe, expect, it } from "vitest"
import type { CcTxRow } from "@/lib/credit-cards-workspace-transactions"
import type { CreditCard, CreditCardInvoicePayment, WorkspaceInstallmentPlan } from "@/lib/supabase"
import { montarCartoesDaLista, proximosVencimentos, resumoDosCartoes } from "./lista"

const hoje = new Date(2026, 11, 1, 12) // 01/12/2026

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

function plano(id: string, cardId: string, n: number, valor: number, primeira: string, dia: number) {
    return {
        id,
        is_active: true,
        payment_method: "credit_card",
        payment_credit_card_id: cardId,
        total_installments: n,
        generated_count: 0,
        installment_amount: valor,
        final_installment_amount: valor,
        next_billing_date: primeira,
        billing_anchor_day: dia,
    } as unknown as WorkspaceInstallmentPlan
}

function pago(cardId: string, statement_close_date: string) {
    return { credit_card_id: cardId, statement_close_date, status: "paid" } as CreditCardInvoicePayment
}

const nubank = cartao("nu", "Nubank", 8000, 27, 4)
const itau = cartao("itau", "Itaú", 5000, 20, 28)
const inter = cartao("inter", "Inter", 3000, 1, 9)

const ccRows = [
    compra("nu", "2026-11-10", 2184.3), // fechada em 27/11, vence 04/12
    compra("nu", "2026-11-29", 1150), // aberta
    compra("itau", "2026-11-05", 900), // fechada em 20/11, paga
    compra("itau", "2026-11-25", 1240), // aberta
    compra("inter", "2026-11-15", 640), // fechada em 01/12, vence 09/12
    compra("inter", "2026-12-02", 312), // aberta
]
const installmentPlans = [
    plano("p-nu", "nu", 4, 190, "2027-01-05", 5), // 760 depois de 27/12
    plano("p-itau", "itau", 2, 240, "2027-01-10", 10), // 480 depois de 20/12
]
const invoicePayments = [pago("itau", "2026-11-20")]

function montar(over: Partial<Parameters<typeof montarCartoesDaLista>[0]> = {}) {
    return montarCartoesDaLista({
        cards: [itau, inter, nubank],
        ccRows,
        installmentPlans,
        invoicePayments,
        statementTotals: [],
        today: hoje,
        somenteLeitura: false,
        ...over,
    })
}

describe("montarCartoesDaLista", () => {
    it("ordena Nubank, Inter, Itaú", () => {
        expect(montar().map((c) => c.card.name)).toEqual(["Nubank", "Inter", "Itaú"])
    })

    it("Nubank: a pagar, selo âmbar 'vence em 3 dias'", () => {
        const nu = montar()[0]
        expect(nu.estagio).toBe("vence_em_breve")
        expect(nu.principal).toEqual({
            rotulo: "A pagar · vence 4 dez",
            valor: 2184.3,
            selo: { texto: "vence em 3 dias", tom: "ambar" },
        })
        expect(nu.aberta).toBe(1150)
        expect(nu.limite!.disponivel).toBe(3905.7)
        expect(nu.inativo).toBe(false)
    })

    it("Inter: fechada com selo neutro", () => {
        const it = montar()[1]
        expect(it.estagio).toBe("fechada")
        expect(it.principal.selo).toEqual({ texto: "vence em 8 dias", tom: "neutro" })
        expect(it.limite!.disponivel).toBe(2048)
    })

    it("Itaú: aberta com selo verde 'anterior paga'", () => {
        const ita = montar()[2]
        expect(ita.estagio).toBeNull()
        expect(ita.faturas).toHaveLength(0)
        expect(ita.principal).toEqual({
            rotulo: "Aberta · fecha 20 dez",
            valor: 1240,
            selo: { texto: "anterior paga", tom: "verde" },
        })
        expect(ita.limite!.disponivel).toBe(3280)
    })

    it("sem pagamento e sem fatura fechada: aberta sem selo", () => {
        const ita = montar({ invoicePayments: [] }).find((c) => c.card.id === "itau")!
        // o ciclo de 20/11 não pago vira conta vencida
        expect(ita.estagio).toBe("vencida")
        const semFechada = montar({
            invoicePayments: [],
            ccRows: ccRows.filter((r) => r.date !== "2026-11-05T12:00:00.000Z"),
        }).find((c) => c.card.id === "itau")!
        expect(semFechada.principal.selo).toBeNull()
    })

    it("fatura não paga de 3 ciclos atrás aparece vencida, selo vermelho", () => {
        const nu = montar({ ccRows: [compra("nu", "2026-09-15", 300)], cards: [nubank] })[0]
        expect(nu.faturas).toHaveLength(1)
        expect(nu.estagio).toBe("vencida")
        expect(nu.principal).toEqual({
            rotulo: "A pagar · vence 4 out",
            valor: 300,
            selo: { texto: "venceu há 58 dias", tom: "vermelho" },
        })
    })

    it("vencida vem antes das outras", () => {
        const velho = cartao("velho", "Velho", 1000, 27, 4)
        const lista = montar({ cards: [itau, inter, nubank, velho], ccRows: [...ccRows, compra("velho", "2026-09-15", 10)] })
        expect(lista.map((c) => c.card.name)).toEqual(["Velho", "Nubank", "Inter", "Itaú"])
    })

    it("inativo vai por último e não entra no resumo", () => {
        const morto = cartao("morto", "Aaa", 2000, 5, 12, false)
        const lista = montar({ cards: [morto, itau, inter, nubank], ccRows: [...ccRows, compra("morto", "2026-11-20", 999)] })
        expect(lista.map((c) => c.card.name)).toEqual(["Nubank", "Inter", "Itaú", "Aaa"])
        expect(lista[3].inativo).toBe(true)
        expect(resumoDosCartoes(lista)).toEqual(resumoDosCartoes(montar()))
    })

    it("somenteLeitura: limite null e disponivel null", () => {
        const lista = montar({ somenteLeitura: true })
        expect(lista.every((c) => c.limite === null)).toBe(true)
        expect(resumoDosCartoes(lista).disponivel).toBeNull()
    })

    it("somenteLeitura: sem pagamentos (a RLS os esconde), nenhuma fatura vira 'a pagar'", () => {
        // O convidado não lê `credit_card_invoice_payments`: as fechadas pagas pareceriam vencidas.
        const lista = montar({ somenteLeitura: true, invoicePayments: [] })
        for (const c of lista) {
            expect(c.faturas).toEqual([])
            expect(c.estagio).toBeNull()
            expect(c.principal.valor).toBeNull()
            expect(c.principal.selo).toBeNull()
            expect(c.principal.rotulo).toMatch(/^Aberta · fecha \d+ \w+$/)
            expect(c.aberta).toBe(0)
        }
        expect(lista.find((c) => c.card.id === "itau")!.principal.rotulo).toBe("Aberta · fecha 20 dez")
        expect(resumoDosCartoes(lista)).toEqual({
            aPagar: 0,
            nFaturas: 0,
            proximoVencimentoYmd: null,
            disponivel: null,
            abertas: 0,
        })
    })

    it("o adulto sem pagamentos continua vendo as fechadas a pagar", () => {
        const lista = montar({ invoicePayments: [] })
        expect(lista.find((c) => c.card.id === "itau")!.estagio).toBe("vencida")
        expect(lista.every((c) => c.principal.valor != null)).toBe(true)
    })

    it("não usa Date.now", () => {
        const a = montar()
        const b = montar()
        expect(a).toEqual(b)
    })
})

describe("resumoDosCartoes", () => {
    it("números do mockup", () => {
        expect(resumoDosCartoes(montar())).toEqual({
            aPagar: 2824.3,
            nFaturas: 2,
            proximoVencimentoYmd: "2026-12-04",
            disponivel: 9233.7,
            abertas: 2702,
        })
    })

    it("cartão sem limite não quebra o resumo", () => {
        const semLimite = cartao("sl", "Sem limite", null, 27, 4)
        const r = resumoDosCartoes(montar({ cards: [itau, inter, nubank, semLimite] }))
        expect(r.disponivel).toBe(9233.7)
        const so = resumoDosCartoes(montar({ cards: [semLimite] }))
        expect(so.disponivel).toBeNull()
        expect(so).toMatchObject({ aPagar: 0, nFaturas: 0, proximoVencimentoYmd: null, abertas: 0 })
    })
})

describe("proximosVencimentos", () => {
    it("vencimentos e fechamentos em 30 dias, por data", () => {
        expect(proximosVencimentos(montar(), hoje)).toEqual([
            { tipo: "vence", cardId: "nu", ymd: "2026-12-04", valor: 2184.3 },
            { tipo: "vence", cardId: "inter", ymd: "2026-12-09", valor: 640 },
            { tipo: "fecha", cardId: "itau", ymd: "2026-12-20", valor: 1240 },
            { tipo: "fecha", cardId: "nu", ymd: "2026-12-27", valor: 1150 },
        ])
    })

    it("no máximo 5 linhas", () => {
        const muitos = [1, 2, 3, 4, 5, 6, 7].map((d) => cartao(`c${d}`, `C${d}`, 1000, d + 5, d + 10))
        const lista = montar({ cards: muitos, ccRows: [], installmentPlans: [], invoicePayments: [] })
        expect(proximosVencimentos(lista, hoje)).toHaveLength(5)
    })
})
