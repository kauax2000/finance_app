import { QueryClient } from "@tanstack/react-query"
import { beforeEach, describe, expect, it, vi } from "vitest"

const h = vi.hoisted(() => ({ toastError: vi.fn() }))
vi.mock("@/lib/toast", () => ({ toastError: (...a: unknown[]) => h.toastError(...a) }))

import { marcarInsightOtimista, silenciarInsightOtimista, TOAST_DO_INSIGHT } from "./otimista"

const WS = "ws1"
const A = { id: "i1", kind: "sazonal", status: "new" }
const B = { id: "i2", kind: "duplicidade", status: "new" }
const C = { id: "i3", kind: "sazonal", status: "seen" }

function cliente() {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    qc.setQueryData(["insights", WS], [A, B, C])
    qc.setQueryData(["insights-da-categoria", WS], { linhas: [A, B, C] })
    return qc
}
const ids = (qc: QueryClient) => ({
    caixa: (qc.getQueryData(["insights", WS]) as (typeof A)[]).map((i) => `${i.id}:${i.status}`),
    categoria: (qc.getQueryData(["insights-da-categoria", WS]) as { linhas: (typeof A)[] }).linhas.map((i) => `${i.id}:${i.status}`),
})
function adiado() {
    let resolver!: (v: string | null) => void
    const p = new Promise<string | null>((res) => (resolver = res))
    return { p, resolver }
}
const tick = () => new Promise((r) => setTimeout(r, 0))
const antes = { caixa: ["i1:new", "i2:new", "i3:seen"], categoria: ["i1:new", "i2:new", "i3:seen"] }

beforeEach(() => h.toastError.mockReset())

describe("insights otimistas", () => {
    it("descartar aparece antes da resposta", async () => {
        const qc = cliente()
        const d = adiado()
        const p = marcarInsightOtimista({ queryClient: qc, workspaceId: WS, id: "i1", status: "dismissed", escrever: () => d.p })
        await tick()
        expect(ids(qc)).toEqual({ caixa: ["i2:new", "i3:seen"], categoria: ["i2:new", "i3:seen"] })
        d.resolver(null)
        expect(await p).toBeNull()
    })

    it("marcar feito volta no erro, com um toast só", async () => {
        const qc = cliente()
        qc.setQueryDefaults(["insights"], { queryFn: () => new Promise(() => {}) })
        const r = await marcarInsightOtimista({ queryClient: qc, workspaceId: WS, id: "i1", status: "acted", escrever: async () => "sem permissão" })
        expect(r).toBe("sem permissão")
        expect(ids(qc)).toEqual(antes)
        expect(h.toastError).toHaveBeenCalledTimes(1)
        expect(h.toastError.mock.calls[0][1]).toMatchObject({ id: TOAST_DO_INSIGHT, description: "sem permissão" })
    })

    it("visto muda o status e fica na caixa", async () => {
        const qc = cliente()
        const d = adiado()
        void marcarInsightOtimista({ queryClient: qc, workspaceId: WS, id: "i1", status: "seen", escrever: () => d.p })
        await tick()
        expect(ids(qc).caixa).toEqual(["i1:seen", "i2:new", "i3:seen"])
        d.resolver(null)
    })

    it("silenciar tira o tipo antes da resposta e volta no erro", async () => {
        const qc = cliente()
        const d = adiado()
        const p = silenciarInsightOtimista({ queryClient: qc, workspaceId: WS, kind: "sazonal", escrever: () => d.p })
        await tick()
        expect(ids(qc).caixa).toEqual(["i2:new"])
        d.resolver("falhou")
        expect(await p).toBe("falhou")
        expect(ids(qc)).toEqual(antes)
        expect(h.toastError).toHaveBeenCalledTimes(1)
    })
})
