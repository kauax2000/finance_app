import { QueryClient } from "@tanstack/react-query"
import { beforeEach, describe, expect, it, vi } from "vitest"

const h = vi.hoisted(() => ({ toastError: vi.fn() }))
vi.mock("@/lib/toast", () => ({ toastError: (...a: unknown[]) => h.toastError(...a) }))

import { subscriptionsKeys, subscriptionsPageBundleKeys } from "@/lib/queries/keys"
import { escreverAtivoDaAssinatura, TOAST_DO_ATIVO_DA_ASSINATURA } from "./otimista"

const WS = "ws1"
const LISTA = subscriptionsKeys.list(WS)
const PACOTE = subscriptionsPageBundleKeys.bundle(WS)
const A = { id: "s1", is_active: true }
const B = { id: "s2", is_active: true }

function adiado() {
    let resolver!: (v: string | null) => void
    const p = new Promise<string | null>((res) => {
        resolver = res
    })
    return { p, resolver }
}

function cliente() {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    qc.setQueryData(LISTA, [A, B])
    qc.setQueryData(PACOTE, { rows: [A, B], categories: [] })
    return qc
}

const ativos = (qc: QueryClient) => ({
    lista: (qc.getQueryData(LISTA) as (typeof A)[]).map((s) => s.is_active),
    pacote: (qc.getQueryData(PACOTE) as { rows: (typeof A)[] }).rows.map((s) => s.is_active),
})

beforeEach(() => h.toastError.mockReset())

describe("escreverAtivoDaAssinatura", () => {
    const base = { workspaceId: WS, subscriptionId: "s1", isActive: false }

    it("pausar aparece antes da resposta", async () => {
        const qc = cliente()
        const d = adiado()
        const escrita = escreverAtivoDaAssinatura({ ...base, queryClient: qc, escrever: () => d.p })
        await new Promise((r) => setTimeout(r, 0))
        expect(ativos(qc)).toEqual({ lista: [false, true], pacote: [false, true] })
        d.resolver(null)
        expect(await escrita).toBe(true)
        expect(h.toastError).not.toHaveBeenCalled()
    })

    it("retomar aparece antes da resposta", async () => {
        const qc = cliente()
        qc.setQueryData(LISTA, [{ ...A, is_active: false }, B])
        const d = adiado()
        const escrita = escreverAtivoDaAssinatura({ ...base, isActive: true, queryClient: qc, escrever: () => d.p })
        await new Promise((r) => setTimeout(r, 0))
        expect(ativos(qc).lista).toEqual([true, true])
        d.resolver(null)
        await escrita
    })

    it("pausar volta no erro, com um toast só", async () => {
        const qc = cliente()
        const ok = await escreverAtivoDaAssinatura({ ...base, queryClient: qc, escrever: async () => "falhou no servidor" })
        expect(ok).toBe(false)
        expect(ativos(qc)).toEqual({ lista: [true, true], pacote: [true, true] })
        expect(h.toastError).toHaveBeenCalledTimes(1)
        const [, opcoes] = h.toastError.mock.calls[0] as [string, { id: string; description?: string }]
        expect(opcoes.id).toBe(TOAST_DO_ATIVO_DA_ASSINATURA)
        expect(opcoes.description).toBe("falhou no servidor")
    })

    it("enfileirada sem rede resolve e o otimista fica", async () => {
        const qc = cliente()
        qc.invalidateQueries = vi.fn(async () => {})
        const ok = await escreverAtivoDaAssinatura({ ...base, queryClient: qc, escrever: async () => null })
        expect(ok).toBe(true)
        expect(ativos(qc).lista).toEqual([false, true])
    })
})
