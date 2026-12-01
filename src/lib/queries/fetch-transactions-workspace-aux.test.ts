import { beforeEach, describe, expect, it, vi } from "vitest"

type Resposta = { data: unknown; error: unknown; count?: number }
const respostas: Record<string, Resposta> = {}

// Cada tabela devolve a sua resposta; qualquer encadeamento (eq, order, select...) segue na mesma cadeia.
vi.mock("@/lib/supabase", () => {
    const cadeia = (tabela: string): unknown =>
        new Proxy(() => {}, {
            get: (_, prop) =>
                prop === "then"
                    ? (resolve: (r: Resposta) => unknown) =>
                          resolve(respostas[tabela] ?? { data: [], error: null, count: 0 })
                    : () => cadeia(tabela),
        })
    return { supabase: { from: (tabela: string) => cadeia(tabela) } }
})
vi.mock("@/lib/toast", () => ({ toastError: vi.fn() }))

const { fetchTransactionsWorkspaceAux } = await import("@/lib/queries/fetch-transactions-workspace-aux")

describe("fetchTransactionsWorkspaceAux: pagamentos de fatura", () => {
    beforeEach(() => {
        for (const k of Object.keys(respostas)) delete respostas[k]
    })

    it("devolve os pagamentos lidos", async () => {
        const p = { credit_card_id: "c1", statement_close_date: "2026-11-20", status: "paid" }
        respostas.credit_card_invoice_payments = { data: [p], error: null }
        expect((await fetchTransactionsWorkspaceAux("w")).invoicePayments).toEqual([p])
    })

    it("consulta que falha devolve null (não sabemos o que está pago), não []", async () => {
        respostas.credit_card_invoice_payments = { data: null, error: { code: "XX000", message: "boom" } }
        expect((await fetchTransactionsWorkspaceAux("w")).invoicePayments).toBeNull()
    })

    it("tabela ausente (antes da migração) devolve [], sem pagamento nenhum", async () => {
        respostas.credit_card_invoice_payments = {
            data: null,
            error: { code: "PGRST205", message: "Could not find the table in the schema cache" },
        }
        expect((await fetchTransactionsWorkspaceAux("w")).invoicePayments).toEqual([])
    })
})
