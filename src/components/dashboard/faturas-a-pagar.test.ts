import { describe, expect, it } from "vitest"

import {
    projectVirtualCreditCardBills,
    type VirtualCreditCardBill,
} from "@/lib/bills/credit-card-bill-projector"
import type { CcTxRow } from "@/lib/credit-cards-workspace-transactions"
import type { CreditCard, CreditCardInvoicePayment } from "@/lib/supabase"

import { faturasDoPainel, listarFaturasAPagar } from "./faturas-a-pagar"

const hoje = new Date(2026, 11, 1, 12)

function fatura(id: string, due: string, amount: number): VirtualCreditCardBill {
    return {
        kind: "credit_card_invoice",
        id: `virtual-cc:${id}:x`,
        workspace_id: "ws-1",
        credit_card_id: id,
        cardName: id,
        last_four: "0000",
        due_date_ymd: due,
        statement_close_date_ymd: "2026-11-20",
        amount_estimated: amount,
        alreadyPaid: false,
    }
}

describe("listarFaturasAPagar", () => {
    it("vence hoje é âmbar (warning), não vencida", () => {
        const { linhas } = listarFaturasAPagar({ bills: [fatura("nu", "2026-12-01", 100)], today: hoje })
        expect(linhas[0]).toMatchObject({ estagio: "vence_em_breve", dias: 0, rotulo: "vence hoje", tom: "warning" })
    })

    it("fechada é info e vencida é destructive", () => {
        const { linhas } = listarFaturasAPagar({
            bills: [fatura("a", "2026-12-10", 1), fatura("b", "2026-11-29", 1)],
            today: hoje,
        })
        expect(linhas.map((l) => [l.bill.credit_card_id, l.tom, l.rotulo])).toEqual([
            ["b", "destructive", "venceu há 2 dias"],
            ["a", "info", "vence em 9 dias"],
        ])
    })

    it("com 3 faturas: 2 linhas, a vencida primeiro, e o resumo de todas", () => {
        const { linhas, resumo } = listarFaturasAPagar({
            bills: [fatura("a", "2026-12-03", 100), fatura("b", "2026-12-09", 200), fatura("c", "2026-11-28", 50.5)],
            today: hoje,
        })
        expect(linhas.map((l) => l.bill.credit_card_id)).toEqual(["c", "a"])
        expect(resumo).toEqual({ total: 350.5, n: 3 })
    })

    it("até 2 faturas não há resumo", () => {
        const { linhas, resumo } = listarFaturasAPagar({ bills: [fatura("a", "2026-12-03", 1)], today: hoje })
        expect(linhas).toHaveLength(1)
        expect(resumo).toBeNull()
    })

    it("a fatura paga some e volta quando o pagamento é desmarcado", () => {
        const card = {
            id: "itau", workspace_id: "ws-1", user_id: "u-1", name: "Itaú", last_four: "0000", brand: null,
            closing_day: 20, due_day: 28, credit_limit: 5000, is_active: true, created_at: "", updated_at: "",
        } as CreditCard
        const ccRows = [{
            type: "expense", amount: 900, date: "2026-11-05T12:00:00.000Z", payment_method: "credit_card",
            payment_credit_card_id: "itau", installment_plan_id: null, installment_sequence: null,
        } as CcTxRow]
        const pago = { credit_card_id: "itau", statement_close_date: "2026-11-20", status: "paid" } as CreditCardInvoicePayment
        const listar = (invoicePayments: CreditCardInvoicePayment[]) =>
            listarFaturasAPagar({
                bills: projectVirtualCreditCardBills({
                    workspaceId: "ws-1", creditCards: [card], ccRows, installmentPlans: [], invoicePayments, today: hoje,
                }),
                today: hoje,
            }).linhas

        expect(listar([pago])).toEqual([])
        const voltou = listar([])
        expect(voltou).toHaveLength(1)
        expect(voltou[0].bill).toMatchObject({ credit_card_id: "itau", statement_close_date_ymd: "2026-11-20", amount_estimated: 900 })
    })
})

describe("faturasDoPainel", () => {
    const card = {
        id: "itau", workspace_id: "ws-1", user_id: "u-1", name: "Itaú", last_four: "0000", brand: null,
        closing_day: 20, due_day: 28, credit_limit: 5000, is_active: true, created_at: "", updated_at: "",
    } as CreditCard
    const ccRows = [{
        type: "expense", amount: 900, date: "2026-11-05T12:00:00.000Z", payment_method: "credit_card",
        payment_credit_card_id: "itau", installment_plan_id: null, installment_sequence: null,
    } as CcTxRow]
    const pronto = {
        workspaceId: "ws-1", creditCards: [card], ccRows, installmentPlans: [],
        invoicePayments: [] as CreditCardInvoicePayment[], statementTotals: [], today: hoje,
    }

    it("com tudo carregado, projeta a fatura não paga", () => {
        expect(faturasDoPainel(pronto).linhas).toHaveLength(1)
    })

    it("sem os pagamentos ainda (carregando), não mostra nada", () => {
        expect(faturasDoPainel({ ...pronto, invoicePayments: undefined })).toEqual({ linhas: [], resumo: null })
    })

    it("com a consulta dos pagamentos falhada (null), não mostra nada", () => {
        expect(faturasDoPainel({ ...pronto, invoicePayments: null })).toEqual({ linhas: [], resumo: null })
    })

    it.each(["workspaceId", "creditCards", "ccRows", "installmentPlans", "statementTotals"] as const)(
        "sem %s ainda, não mostra nada",
        (campo) => {
            expect(faturasDoPainel({ ...pronto, [campo]: undefined })).toEqual({ linhas: [], resumo: null })
        },
    )
})
