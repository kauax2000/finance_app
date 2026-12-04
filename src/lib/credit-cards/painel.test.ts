import { describe, expect, it } from "vitest"

import type { VirtualCreditCardBill } from "@/lib/bills/credit-card-bill-projector"
import type { CcTxRow } from "@/lib/credit-cards-workspace-transactions"
import type { CartaoDaLista } from "@/lib/credit-cards/lista"
import type { CreditCard, WorkspaceInstallmentPlan } from "@/lib/supabase"

import {
    faturaMaisAntiga,
    fraseDaSituacao,
    gastoDosCartoes,
    mesmoPontoDaFaturaAnterior,
    serieDasFaturas,
} from "./painel"

function cartao(id: string, closing_day: number, due_day: number, created_at = "2020-01-01T12:00:00.000Z") {
    return { id, name: id, closing_day, due_day, created_at, is_active: true } as CreditCard
}

function compra(cardId: string, ymd: string, amount: number, type: "expense" | "income" = "expense", plan?: string): CcTxRow {
    return {
        type,
        amount,
        date: `${ymd}T12:00:00.000Z`,
        payment_method: "credit_card",
        payment_credit_card_id: cardId,
        installment_plan_id: plan ?? null,
        installment_sequence: plan ? 1 : null,
    } as CcTxRow
}

const semPlanos: WorkspaceInstallmentPlan[] = []
const dia = (ymd: string) => new Date(`${ymd}T12:00:00`)

describe("serieDasFaturas", () => {
    it("soma dois cartões no mesmo mês de fechamento e corta os meses vazios do começo", () => {
        const a = cartao("a", 27, 4)
        const b = cartao("b", 27, 4)
        const tx = [
            compra("a", "2026-10-10", 100),
            compra("b", "2026-10-15", 50),
            compra("a", "2026-11-10", 200),
            compra("a", "2026-12-01", 30),
        ]
        const serie = serieDasFaturas({ cards: [a, b], transactions: tx, installmentPlans: semPlanos, today: dia("2026-12-02"), meses: 6 })
        expect(serie.map((m) => [m.ym, m.valor, m.aberta])).toEqual([
            ["2026-10", 150, false],
            ["2026-11", 200, false],
            ["2026-12", 30, true],
        ])
        expect(serie[0].rotulo).toBeTruthy()
    })
})

describe("mesmoPontoDaFaturaAnterior", () => {
    const card = cartao("a", 27, 4)
    const hoje = dia("2026-12-04") // aberta [28/11, 27/12]: dia 6; anterior [28/10, 27/11]; corte 03/11

    it("a avulsa até o corte entra, a de depois não; a parcela do anterior entra inteira", () => {
        const tx = [
            compra("a", "2026-10-31", 100), // antes do corte
            compra("a", "2026-11-05", 500), // depois do corte: fora
            compra("a", "2026-11-20", 300, "expense", "p1"), // parcela: inteira
            compra("a", "2026-11-01", 20, "income"), // estorno até o corte
            compra("a", "2026-12-01", 80), // aberta
        ]
        const r = mesmoPontoDaFaturaAnterior({ card, transactions: tx, installmentPlans: semPlanos, today: hoje })
        expect(r).toEqual({ atual: 80, anterior: 100 - 20 + 300, ymAnterior: "2026-11" })
    })

    it("ciclo de 31 dias contra 28: o corte é o fechamento anterior", () => {
        // fecha dia 31; hoje 30/03: aberta [01/03, 31/03] (dia 29), anterior [01/02, 28/02]: 01/02 + 29 passa de 28/02
        const c = cartao("a", 31, 5)
        const tx = [compra("a", "2027-02-20", 5), compra("a", "2027-02-28", 9), compra("a", "2027-03-01", 4)]
        const r = mesmoPontoDaFaturaAnterior({ card: c, transactions: tx, installmentPlans: semPlanos, today: dia("2027-03-30") })
        expect(r).toEqual({ atual: 4, anterior: 14, ymAnterior: "2027-02" })
    })

    it("cartão criado depois do fechamento anterior não tem anterior", () => {
        const novo = cartao("a", 27, 4, "2026-11-28T12:00:00.000Z")
        const r = mesmoPontoDaFaturaAnterior({ card: novo, transactions: [compra("a", "2026-11-05", 100)], installmentPlans: semPlanos, today: hoje })
        expect(r.anterior).toBeNull()
    })

    it("janela anterior sem despesa nem parcela não tem anterior", () => {
        const r = mesmoPontoDaFaturaAnterior({ card, transactions: [compra("a", "2026-12-01", 80)], installmentPlans: semPlanos, today: hoje })
        expect(r.anterior).toBeNull()
        expect(r.atual).toBe(80)
    })

    it("created_at vazio conta como cartão antigo", () => {
        const r = mesmoPontoDaFaturaAnterior({ card: cartao("a", 27, 4, ""), transactions: [compra("a", "2026-10-30", 60)], installmentPlans: semPlanos, today: hoje })
        expect(r.anterior).toBe(60)
    })
})

describe("gastoDosCartoes", () => {
    it("um cartão sem anterior entra em atual e fica fora da variação", () => {
        const a = cartao("a", 27, 4)
        const novo = cartao("n", 27, 4, "2026-11-28T12:00:00.000Z")
        const tx = [
            compra("a", "2026-10-30", 100), // anterior de a
            compra("a", "2026-12-01", 90), // atual de a
            compra("n", "2026-12-01", 500), // atual de n
        ]
        const g = gastoDosCartoes({ cards: [a, novo], transactions: tx, installmentPlans: semPlanos, today: dia("2026-12-04") })
        expect(g.atual).toBe(590)
        expect(g.anterior).toBe(100)
        expect(g.variacao).toBeCloseTo(-0.1)
        expect(g.ymAnterior).toBe("2026-11")
        expect(g.fechaAteYmd).toBe("2026-12-27")
    })

    it("sem nenhum anterior, anterior e variação são null", () => {
        const g = gastoDosCartoes({ cards: [cartao("a", 27, 4)], transactions: [compra("a", "2026-12-01", 90)], installmentPlans: semPlanos, today: dia("2026-12-04") })
        expect([g.atual, g.anterior, g.variacao]).toEqual([90, null, null])
    })

    it("anterior no ponto <= 0 (estorno): mantém o anterior e a variação é null", () => {
        const g = gastoDosCartoes({
            cards: [cartao("a", 27, 4)],
            transactions: [compra("a", "2026-10-29", 50, "income"), compra("a", "2026-11-20", 30), compra("a", "2026-12-01", 90)],
            installmentPlans: semPlanos,
            today: dia("2026-12-04"),
        })
        expect(g.anterior).not.toBeNull()
        expect(g.anterior!).toBeLessThanOrEqual(0)
        expect(g.variacao).toBeNull()
    })

    it("ignora cartões inativos", () => {
        const off = { ...cartao("o", 27, 4), is_active: false } as CreditCard
        const g = gastoDosCartoes({ cards: [off], transactions: [compra("o", "2026-12-01", 90)], installmentPlans: semPlanos, today: dia("2026-12-04") })
        expect(g.atual).toBe(0)
        expect(g.fechaAteYmd).toBeNull()
    })
})

function bill(cardId: string, due: string, valor = 100): VirtualCreditCardBill {
    return {
        kind: "credit_card_invoice",
        id: `${cardId}-${due}`,
        workspace_id: "w",
        credit_card_id: cardId,
        cardName: cardId,
        last_four: "0000",
        due_date_ymd: due,
        statement_close_date_ymd: due,
        amount_estimated: valor,
        alreadyPaid: false,
    }
}
function item(id: string, faturas: VirtualCreditCardBill[], over: Partial<CartaoDaLista> = {}): CartaoDaLista {
    return {
        semCompras: false,
        card: cartao(id, 27, 4),
        faturas,
        estagio: null,
        principal: { rotulo: "", valor: 0, selo: null },
        limite: null,
        aberta: 0,
        inativo: false,
        ...over,
    }
}
const texto = (p: { texto: string }[] | null) => p?.map((x) => x.texto).join("").replace(/[  ]/g, " ")
const hoje = dia("2026-12-02")

describe("fraseDaSituacao", () => {
    it("vencida, no plural", () => {
        const f = fraseDaSituacao(
            [item("a", [bill("a", "2026-10-10"), bill("a", "2026-11-10")]), item("b", [bill("b", "2026-12-04")])],
            hoje,
        )
        expect(texto(f)).toBe("Você tem 3 faturas para pagar; a mais antiga venceu há 53 dias.")
        expect(f![1]).toEqual({ texto: "3 faturas para pagar", forte: true })
    })

    it("vencida, no singular", () => {
        expect(texto(fraseDaSituacao([item("a", [bill("a", "2026-11-30")])], hoje))).toBe(
            "Você tem 1 fatura para pagar; ela venceu há 2 dias.",
        )
    })

    it("fechada no prazo soma as que vencem no mesmo dia", () => {
        const l = [item("a", [bill("a", "2026-12-05", 1000.4)]), item("b", [bill("b", "2026-12-05", 7281)])]
        expect(texto(fraseDaSituacao(l, hoje))).toBe("A próxima fatura vence em 3 dias (R$ 8.281).")
    })

    it("hoje e amanhã", () => {
        expect(texto(fraseDaSituacao([item("a", [bill("a", "2026-12-02", 50)])], hoje))).toBe("A próxima fatura vence hoje (R$ 50).")
        expect(texto(fraseDaSituacao([item("a", [bill("a", "2026-12-03", 50)])], hoje))).toBe("A próxima fatura vence amanhã (R$ 50).")
    })

    it("nada a pagar diz quando a próxima fecha", () => {
        // fecha dia 27: hoje 02/12 → 27/12 = 25 dias
        expect(texto(fraseDaSituacao([item("a", [])], hoje))).toBe("Nenhuma fatura para pagar. A próxima fecha em 25 dias.")
    })

    it("sem cartões ativos, null", () => {
        expect(fraseDaSituacao([], hoje)).toBeNull()
        expect(fraseDaSituacao([item("a", [bill("a", "2026-10-10")], { inativo: true })], hoje)).toBeNull()
    })
})

describe("faturaMaisAntiga", () => {
    it("a de menor vencimento; empate fica com a primeira da lista; inativos ficam fora", () => {
        const a = item("a", [bill("a", "2026-11-10")])
        const b = item("b", [bill("b", "2026-11-10")])
        const velho = item("v", [bill("v", "2026-01-01")], { inativo: true })
        const r = faturaMaisAntiga([velho, b, a])
        expect(r?.card.id).toBe("b")
        expect(r?.bill.due_date_ymd).toBe("2026-11-10")
        expect(faturaMaisAntiga([item("a", [])])).toBeNull()
    })
})
