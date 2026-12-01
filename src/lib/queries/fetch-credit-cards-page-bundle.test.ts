import { beforeEach, describe, expect, it, vi } from "vitest"

type Resposta = { data: unknown; error: unknown }
const respostas: Record<string, Resposta> = {}

// Cada tabela devolve a sua resposta; qualquer encadeamento (eq, order, not...) segue na mesma cadeia.
vi.mock("@/lib/supabase", () => {
    const cadeia = (tabela: string): unknown =>
        new Proxy(() => {}, {
            get: (_, prop) =>
                prop === "then"
                    ? (resolve: (r: Resposta) => unknown) =>
                          resolve(respostas[tabela] ?? { data: [], error: null })
                    : () => cadeia(tabela),
        })
    return { supabase: { from: (tabela: string) => cadeia(tabela) } }
})

const { fetchCreditCardsPageBundle } = await import(
    "@/lib/queries/fetch-credit-cards-page-bundle"
)

const pagamento = {
    id: "p1",
    workspace_id: "w",
    credit_card_id: "c1",
    statement_close_date: "2026-11-20",
    status: "paid",
    paid_at: "2026-11-25T12:00:00.000Z",
    created_by: "u",
    created_at: "2026-11-25T12:00:00.000Z",
    updated_at: "2026-11-25T12:00:00.000Z",
}
const total = {
    id: "t1",
    workspace_id: "w",
    credit_card_id: "c1",
    statement_close_date: "2026-11-20",
    amount: 1234.5,
}

describe("fetchCreditCardsPageBundle: pagamentos e total do banco", () => {
    beforeEach(() => {
        for (const k of Object.keys(respostas)) delete respostas[k]
    })

    it("devolve os pagamentos das faturas e os totais do banco", async () => {
        respostas.credit_card_invoice_payments = { data: [pagamento], error: null }
        respostas.credit_card_statement_totals = { data: [total], error: null }
        const b = await fetchCreditCardsPageBundle("w")
        expect(b.invoicePayments).toEqual([pagamento])
        expect(b.statementTotals).toEqual([total])
    })

    it("erro na consulta de pagamentos lança a mensagem da tela", async () => {
        respostas.credit_card_invoice_payments = {
            data: null,
            error: { message: "boom", code: "XX000" },
        }
        await expect(fetchCreditCardsPageBundle("w")).rejects.toThrow(
            "Não foi possível carregar os pagamentos das faturas.",
        )
    })

    it("tabela de totais ausente devolve [] sem lançar", async () => {
        respostas.credit_card_statement_totals = {
            data: null,
            error: { code: "PGRST205", message: "Could not find the table in the schema cache" },
        }
        const b = await fetchCreditCardsPageBundle("w")
        expect(b.statementTotals).toEqual([])
    })

    it("totais do banco que falham caem no calculado ([]), como no Painel", async () => {
        respostas.credit_card_statement_totals = { data: null, error: { code: "XX000", message: "boom" } }
        const b = await fetchCreditCardsPageBundle("w")
        expect(b.statementTotals).toEqual([])
    })
})
