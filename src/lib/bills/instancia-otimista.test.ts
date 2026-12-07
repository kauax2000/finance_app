import { QueryClient } from "@tanstack/react-query"
import { beforeEach, describe, expect, it, vi } from "vitest"

const h = vi.hoisted(() => ({ toastError: vi.fn() }))
vi.mock("@/lib/toast", () => ({ toastError: (...a: unknown[]) => h.toastError(...a) }))

import { billsPageBundleKeys } from "@/lib/queries/keys"
import { tirarInstanciaPendente } from "./instancia-otimista"

const WS = "ws1"
const PACOTE = billsPageBundleKeys.bundle(WS)
const pacote = () => ({ bills: [], pendingInstances: [{ id: "i1" }, { id: "i2" }], recentPaidInstances: [] })
function cliente() {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    qc.setQueryData(PACOTE, pacote())
    return qc
}
const pendentes = (qc: QueryClient) => (qc.getQueryData(PACOTE) as ReturnType<typeof pacote>).pendingInstances.map((i) => i.id)
function adiado() {
    let resolver!: (v: string | null) => void
    const p = new Promise<string | null>((res) => (resolver = res))
    return { p, resolver }
}
const tick = () => new Promise((r) => setTimeout(r, 0))

beforeEach(() => h.toastError.mockReset())

describe("instância de conta otimista", () => {
    it("pular o mês aparece antes da resposta", async () => {
        const qc = cliente()
        const d = adiado()
        const p = tirarInstanciaPendente({ queryClient: qc, workspaceId: WS, instanceId: "i1", toastId: "ignorar-parcela", mensagemDeErro: "x", escrever: () => d.p })
        await tick()
        expect(pendentes(qc)).toEqual(["i2"])
        d.resolver(null)
        expect(await p).toBe(true)
    })

    it("ligar pagamento volta no erro, com um toast só", async () => {
        const qc = cliente()
        const ok = await tirarInstanciaPendente({
            queryClient: qc,
            workspaceId: WS,
            instanceId: "i1",
            toastId: "casamento-conta",
            mensagemDeErro: "Não foi possível ligar o pagamento.",
            escrever: async () => "já paga",
        })
        expect(ok).toBe(false)
        expect(pendentes(qc)).toEqual(["i1", "i2"])
        expect(h.toastError).toHaveBeenCalledTimes(1)
        expect(h.toastError.mock.calls[0][1]).toMatchObject({ id: "casamento-conta", description: "já paga" })
    })
})
