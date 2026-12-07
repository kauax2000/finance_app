import { QueryClient } from "@tanstack/react-query"
import { beforeEach, describe, expect, it, vi } from "vitest"

const h = vi.hoisted(() => ({ toastError: vi.fn() }))
vi.mock("@/lib/toast", () => ({ toastError: (...a: unknown[]) => h.toastError(...a) }))

import { billsPageBundleKeys, creditCardsPageBundleKeys, transactionsWorkspaceAuxKeys } from "@/lib/queries/keys"
import { escreverPagamentoDaFatura, marcarFaturaNosPagamentos } from "./fatura-otimista"

const WS = "ws1"
const AUX = transactionsWorkspaceAuxKeys.detail(WS)
const CONTAS = billsPageBundleKeys.bundle(WS)
const CARTOES = creditCardsPageBundleKeys.bundle(WS)
const PAGA = { credit_card_id: "c1", statement_close_date: "2026-11-10", status: "paid" as const }
const OUTRA = { credit_card_id: "c2", statement_close_date: "2026-11-10", status: "paid" as const }

function adiado() {
    let resolver!: (v: string | null) => void
    let rejeitar!: (e: unknown) => void
    const p = new Promise<string | null>((res, rej) => {
        resolver = res
        rejeitar = rej
    })
    return { p, resolver, rejeitar }
}

function cliente(pagamentos: (typeof PAGA)[]) {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    qc.setQueryData(AUX, { invoicePayments: pagamentos })
    qc.setQueryData(CONTAS, { bills: [], invoicePayments: pagamentos })
    qc.setQueryData(CARTOES, { creditCards: [], invoicePayments: pagamentos })
    return qc
}

const pagos = (qc: QueryClient, k: readonly unknown[]) =>
    (qc.getQueryData(k) as { invoicePayments: (typeof PAGA)[] | null }).invoicePayments

beforeEach(() => h.toastError.mockReset())

describe("marcarFaturaNosPagamentos", () => {
    it("marca sem repetir e desmarca só a fatura do cartão", () => {
        const alvo = { cardId: "c1", closeYmd: "2026-11-10", userId: "u1" }
        expect(marcarFaturaNosPagamentos([OUTRA], { ...alvo, pago: true })).toHaveLength(2)
        expect(marcarFaturaNosPagamentos([PAGA, OUTRA], { ...alvo, pago: true })).toHaveLength(2)
        expect(marcarFaturaNosPagamentos([PAGA, OUTRA], { ...alvo, pago: false })).toEqual([OUTRA])
    })
})

describe("escreverPagamentoDaFatura", () => {
    const base = { workspaceId: WS, cardId: "c1", closeYmd: "2026-11-10", userId: "u1", mensagemDeErro: "Não foi possível marcar a fatura como paga" }

    it("marcar como paga aparece antes da resposta", async () => {
        const qc = cliente([OUTRA])
        const d = adiado()
        const escrita = escreverPagamentoDaFatura({ ...base, queryClient: qc, pago: true, escrever: () => d.p })
        await new Promise((r) => setTimeout(r, 0))
        for (const k of [AUX, CONTAS, CARTOES]) {
            expect(pagos(qc, k)?.some((p) => p.credit_card_id === "c1" && p.status === "paid")).toBe(true)
        }
        d.resolver(null)
        expect(await escrita).toBe(true)
        expect(h.toastError).not.toHaveBeenCalled()
    })

    it("marcar como paga volta no erro, com um toast só", async () => {
        const qc = cliente([OUTRA])
        const ok = await escreverPagamentoDaFatura({ ...base, queryClient: qc, pago: true, escrever: async () => "boom do servidor" })
        expect(ok).toBe(false)
        for (const k of [AUX, CONTAS, CARTOES]) expect(pagos(qc, k)).toEqual([OUTRA])
        expect(h.toastError).toHaveBeenCalledTimes(1)
        const [, opts] = h.toastError.mock.calls[0] as [string, { id: string; description?: string }]
        expect(opts.id).toBe("pagamento-fatura")
        expect(opts.description).toBe("boom do servidor")
    })

    it("desmarcar aparece antes da resposta", async () => {
        const qc = cliente([PAGA, OUTRA])
        const d = adiado()
        const escrita = escreverPagamentoDaFatura({ ...base, queryClient: qc, pago: false, escrever: () => d.p })
        await new Promise((r) => setTimeout(r, 0))
        for (const k of [AUX, CONTAS, CARTOES]) expect(pagos(qc, k)).toEqual([OUTRA])
        d.resolver(null)
        expect(await escrita).toBe(true)
    })

    it("desmarcar volta no erro", async () => {
        const qc = cliente([PAGA, OUTRA])
        const ok = await escreverPagamentoDaFatura({
            ...base,
            queryClient: qc,
            pago: false,
            escrever: () => Promise.reject(new Error("rede")),
        })
        expect(ok).toBe(false)
        for (const k of [AUX, CONTAS, CARTOES]) expect(pagos(qc, k)).toEqual([PAGA, OUTRA])
        expect(h.toastError).toHaveBeenCalledTimes(1)
    })

    it("pagamentos que não se sabe (null) ficam como estão", async () => {
        const qc = cliente([])
        qc.setQueryData(AUX, { invoicePayments: null })
        const d = adiado()
        const escrita = escreverPagamentoDaFatura({ ...base, queryClient: qc, pago: true, escrever: () => d.p })
        await new Promise((r) => setTimeout(r, 0))
        expect(pagos(qc, AUX)).toBeNull()
        d.resolver(null)
        await escrita
    })
})
