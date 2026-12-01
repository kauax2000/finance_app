import { describe, expect, it } from "vitest"
import { projectVirtualCreditCardBills } from "@/lib/bills/credit-card-bill-projector"
import type { CcTxRow } from "@/lib/credit-cards-workspace-transactions"
import type { CreditCard, CreditCardInvoicePayment, CreditCardStatementTotal } from "@/lib/supabase"
import { lerFonte, semComentarios } from "@/test/fonte"

const card = {
    id: "card-1",
    workspace_id: "ws-1",
    user_id: "u-1",
    name: "Roxinho",
    last_four: "1111",
    brand: null,
    closing_day: 10,
    due_day: 15,
    credit_limit: null,
    is_active: true,
    created_at: "",
    updated_at: "",
} as CreditCard

function compra(ymd: string, amount: number): CcTxRow {
    return {
        type: "expense",
        amount,
        date: `${ymd}T12:00:00.000Z`,
        payment_method: "credit_card",
        payment_credit_card_id: card.id,
        installment_plan_id: null,
        installment_sequence: null,
    } as CcTxRow
}

function estorno(ymd: string, amount: number): CcTxRow {
    return { ...compra(ymd, amount), type: "income" } as CcTxRow
}

const hoje = new Date(2026, 8, 14, 12)

function projetar(
    ccRows: CcTxRow[],
    invoicePayments: CreditCardInvoicePayment[] = [],
    statementTotals: CreditCardStatementTotal[] = [],
    lookbackCycles?: number,
) {
    return projectVirtualCreditCardBills({
        workspaceId: "ws-1",
        creditCards: [card],
        ccRows,
        installmentPlans: [],
        invoicePayments,
        statementTotals,
        today: hoje,
        lookbackCycles,
    })
}

function totalDoBanco(statement_close_date: string, bank_total: number) {
    return { credit_card_id: card.id, statement_close_date, bank_total } as CreditCardStatementTotal
}

describe("projectVirtualCreditCardBills", () => {
    it("a conta é a fatura fechada, que vence depois do fechamento (no mesmo mês)", () => {
        const [conta, ...resto] = projetar([compra("2026-09-05", 200), compra("2026-09-12", 50)])
        expect(resto).toHaveLength(0)
        expect(conta.statement_close_date_ymd).toBe("2026-09-10")
        expect(conta.due_date_ymd).toBe("2026-09-15")
        expect(conta.amount_estimated).toBe(200)
    })

    it("fatura fechada já paga sai da lista", () => {
        const pagamento = { credit_card_id: card.id, statement_close_date: "2026-09-10" } as CreditCardInvoicePayment
        expect(projetar([compra("2026-09-05", 200)], [pagamento])).toHaveLength(0)
    })

    it("compra só na fatura aberta ainda não vira conta", () => {
        expect(projetar([compra("2026-09-12", 50)])).toHaveLength(0)
    })

    it("estorno no ciclo fechado abate a conta", () => {
        const [conta] = projetar([compra("2026-09-05", 200), estorno("2026-09-07", 30)])
        expect(conta.amount_estimated).toBe(170)
    })

    it("o total do banco vale sobre o calculado", () => {
        const [conta] = projetar([compra("2026-09-05", 200)], [], [totalDoBanco("2026-09-10", 233.5)])
        expect(conta.amount_estimated).toBe(233.5)
    })

    it("o total do banco de outro fechamento não conta", () => {
        const [conta, ...resto] = projetar([compra("2026-09-05", 200)], [], [totalDoBanco("2026-08-10", 999)], 1)
        expect(resto).toHaveLength(0)
        expect(conta.amount_estimated).toBe(200)
    })

    it("com o total do banco, a conta existe mesmo sem compras lançadas", () => {
        const [conta] = projetar([], [], [totalDoBanco("2026-09-10", 80)])
        expect(conta.amount_estimated).toBe(80)
    })
})

describe("projectVirtualCreditCardBills: janela de ciclos fechados", () => {
    const pagamento = (statement_close_date: string) =>
        ({ credit_card_id: card.id, statement_close_date }) as CreditCardInvoicePayment

    it("a fatura do ciclo anterior, não paga e vencida, aparece junto da última fechada", () => {
        const contas = projetar([compra("2026-08-05", 100), compra("2026-09-05", 200)])
        expect(contas.map((c) => c.statement_close_date_ymd)).toEqual(["2026-08-10", "2026-09-10"])
        expect(contas.map((c) => c.due_date_ymd)).toEqual(["2026-08-15", "2026-09-15"])
        expect(contas.map((c) => c.amount_estimated)).toEqual([100, 200])
        expect(contas[0].id).toBe("virtual-cc:card-1:2026-08-10")
    })

    it("a fatura anterior com pagamento registrado não aparece", () => {
        const contas = projetar(
            [compra("2026-08-05", 100), compra("2026-09-05", 200)],
            [pagamento("2026-08-10")],
        )
        expect(contas.map((c) => c.statement_close_date_ymd)).toEqual(["2026-09-10"])
    })

    it("lookbackCycles: 1 só olha a última fechada (comportamento antigo)", () => {
        const contas = projetar([compra("2026-08-05", 100), compra("2026-09-05", 200)], [], [], 1)
        expect(contas.map((c) => c.statement_close_date_ymd)).toEqual(["2026-09-10"])
    })

    it("o padrão olha 3 ciclos fechados, e não 4", () => {
        const contas = projetar([
            compra("2026-06-05", 10),
            compra("2026-07-05", 20),
            compra("2026-08-05", 30),
            compra("2026-09-05", 40),
        ])
        expect(contas.map((c) => c.statement_close_date_ymd)).toEqual(["2026-07-10", "2026-08-10", "2026-09-10"])
    })

    it("fechamento no dia 31 devolve ciclos distintos, sem repetir o fechamento", () => {
        const cartao31 = { ...card, closing_day: 31, due_day: 10 } as CreditCard
        const compraEm = (ymd: string, amount: number) => compra(ymd, amount)
        const contas = projectVirtualCreditCardBills({
            workspaceId: "ws-1",
            creditCards: [cartao31],
            ccRows: [compraEm("2026-11-15", 10), compraEm("2026-12-15", 20), compraEm("2027-01-15", 30)],
            installmentPlans: [],
            invoicePayments: [],
            today: new Date(2027, 1, 5, 12),
        })
        const fechamentos = contas.map((c) => c.statement_close_date_ymd)
        expect(fechamentos).toEqual(["2026-11-30", "2026-12-31", "2027-01-31"])
        expect(new Set(fechamentos).size).toBe(fechamentos.length)
        expect(contas.map((c) => c.amount_estimated)).toEqual([10, 20, 30])
    })

    it("ciclo anterior com total ≤ 0 não vira fatura", () => {
        const contas = projetar([estorno("2026-08-05", 40), compra("2026-09-05", 200)])
        expect(contas.map((c) => c.statement_close_date_ymd)).toEqual(["2026-09-10"])
    })
})

describe("a página de contas recebe os estornos do cartão", () => {
    it("a RPC nova devolve receita e despesa de cartão", () => {
        const sql = lerFonte("supabase/migrations/20261022121000_bills_bundle_estornos.sql")
        expect(sql).toMatch(/create or replace function public\.rpc_fetch_bills_page_bundle\(p_workspace_id uuid\)/)
        expect(sql).toMatch(/and t\.type in \('expense','income'\)/)
        expect(sql).not.toMatch(/and t\.type = 'expense'/)
        expect(sql).toMatch(/grant execute on function public\.rpc_fetch_bills_page_bundle\(uuid\) to authenticated, service_role/)
    })

    it("o fallback do cliente também lê receita e despesa", () => {
        const fonte = semComentarios(lerFonte("src/lib/queries/fetch-bills-page-bundle.ts"))
        expect(fonte).toMatch(/\.in\("type", \["expense", "income"\]\)/)
        expect(fonte).not.toMatch(/\.eq\("type", "expense"\)/)
    })
})
