import { QueryClient } from "@tanstack/react-query"
import { beforeEach, describe, expect, it, vi } from "vitest"

const h = vi.hoisted(() => ({ toastError: vi.fn(), update: vi.fn(), ponte: vi.fn() }))
vi.mock("@/lib/toast", () => ({ toastError: (...a: unknown[]) => h.toastError(...a) }))
vi.mock("@/lib/workspace-data-events", () => ({ dispatchFinanceCreditCardsMutated: () => h.ponte() }))
vi.mock("@/lib/offline/mutation-gateway", () => ({
    executeMutation: async (o: { onlineFn: () => Promise<unknown> }) => {
        try {
            return { ok: true, data: await o.onlineFn() }
        } catch (e) {
            return { ok: false, errorMessage: (e as Error).message }
        }
    },
}))
vi.mock("@/lib/supabase", () => ({
    supabase: {
        from: () => ({ update: () => ({ eq: () => ({ eq: () => h.update() }) }) }),
    },
}))

import { chavesDosDominios } from "@/lib/queries/invalidate-workspace-data"
import { creditCardsPageBundleKeys } from "@/lib/queries/keys"
import { escreverAtivoDoCartao, TOAST_DO_ATIVO_DO_CARTAO } from "./ativo-otimista"

const WS = "ws1"
const PACOTE = creditCardsPageBundleKeys.bundle(WS)
const pacote = () => ({ creditCards: [{ id: "c1", is_active: true }, { id: "c2", is_active: true }] })
function cliente() {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    qc.setQueryData(PACOTE, pacote())
    return qc
}
const ativos = (qc: QueryClient) => (qc.getQueryData(PACOTE) as ReturnType<typeof pacote>).creditCards.map((c) => c.is_active)
const tick = () => new Promise((r) => setTimeout(r, 0))

beforeEach(() => {
    h.toastError.mockReset()
    h.update.mockReset()
    h.ponte.mockReset()
})

describe("arquivar cartão otimista", () => {
    it("arquivar aparece antes da resposta, sem a ponte", async () => {
        const qc = cliente()
        let resolver!: (v: unknown) => void
        h.update.mockReturnValue(new Promise((r) => (resolver = r)))
        const local = vi.fn()
        const p = escreverAtivoDoCartao({ queryClient: qc, workspaceId: WS, cardId: "c1", isActive: false, setLocal: local })
        await tick()
        expect(ativos(qc)).toEqual([false, true])
        expect(local).toHaveBeenLastCalledWith(false)
        resolver({ error: null })
        expect(await p).toBe(true)
        expect(h.ponte).not.toHaveBeenCalled()
    })

    it("arquivar volta no erro, com um toast só", async () => {
        const qc = cliente()
        h.update.mockResolvedValue({ error: { message: "negado" } })
        const local = vi.fn()
        const ok = await escreverAtivoDoCartao({ queryClient: qc, workspaceId: WS, cardId: "c1", isActive: false, setLocal: local })
        expect(ok).toBe(false)
        expect(ativos(qc)).toEqual([true, true])
        expect(local).toHaveBeenLastCalledWith(true)
        expect(h.toastError).toHaveBeenCalledTimes(1)
        expect(h.toastError.mock.calls[0][1]).toMatchObject({ id: TOAST_DO_ATIVO_DO_CARTAO })
    })

    it("relê os domínios da ponte de Cartões: cartões, linhas da fatura e parcelas", async () => {
        const qc = cliente()
        h.update.mockResolvedValue({ error: null })
        const inv = vi.spyOn(qc, "invalidateQueries")
        await escreverAtivoDoCartao({ queryClient: qc, workspaceId: WS, cardId: "c1", isActive: false, setLocal: vi.fn() })
        const relidas = inv.mock.calls.map((c) => JSON.stringify(c[0]?.queryKey))
        for (const k of chavesDosDominios(WS, ["credit_cards", "credit_card_expense_rows", "installment_plans"]))
            expect(relidas).toContain(JSON.stringify(k))
    })
})
