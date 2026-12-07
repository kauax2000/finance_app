import { QueryClient } from "@tanstack/react-query"
import { beforeEach, describe, expect, it, vi } from "vitest"

const h = vi.hoisted(() => ({ toastError: vi.fn() }))
vi.mock("@/lib/toast", () => ({ toastError: (...a: unknown[]) => h.toastError(...a) }))

import { membersPageBundleKeys } from "@/lib/queries/keys"
import { revogarConviteOtimista, trocarPapelOtimista } from "./otimista"

const WS = "ws1"
const PACOTE = membersPageBundleKeys.bundle(WS)
const pacote = () => ({
    members: [
        { user_id: "u1", role: "owner" },
        { user_id: "u2", role: "member" },
    ],
    invites: [{ id: "c1" }, { id: "c2" }],
})
function cliente() {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    qc.setQueryData(PACOTE, pacote())
    return qc
}
const ler = (qc: QueryClient) => qc.getQueryData(PACOTE) as ReturnType<typeof pacote>
function adiado() {
    let resolver!: (v: string | null) => void
    const p = new Promise<string | null>((res) => (resolver = res))
    return { p, resolver }
}
const tick = () => new Promise((r) => setTimeout(r, 0))

beforeEach(() => h.toastError.mockReset())

describe("membros otimistas", () => {
    it("trocar papel aparece antes da resposta", async () => {
        const qc = cliente()
        const d = adiado()
        const p = trocarPapelOtimista({ queryClient: qc, workspaceId: WS, userId: "u2", papel: "guest", escrever: () => d.p })
        await tick()
        expect(ler(qc).members.map((m) => m.role)).toEqual(["owner", "guest"])
        d.resolver(null)
        expect(await p).toBe(true)
    })

    it("trocar papel volta no erro, com um toast só", async () => {
        const qc = cliente()
        const ok = await trocarPapelOtimista({ queryClient: qc, workspaceId: WS, userId: "u2", papel: "guest", escrever: async () => "negado" })
        expect(ok).toBe(false)
        expect(ler(qc)).toEqual(pacote())
        expect(h.toastError).toHaveBeenCalledTimes(1)
        expect(h.toastError.mock.calls[0][1]).toMatchObject({ id: "trocar-papel:u2", description: "negado" })
    })

    it("revogar convite aparece antes da resposta e volta no erro", async () => {
        const qc = cliente()
        const d = adiado()
        const p = revogarConviteOtimista({ queryClient: qc, workspaceId: WS, inviteId: "c1", escrever: () => d.p })
        await tick()
        expect(ler(qc).invites).toEqual([{ id: "c2" }])
        d.resolver("falhou")
        expect(await p).toBe(false)
        expect(ler(qc)).toEqual(pacote())
        expect(h.toastError).toHaveBeenCalledTimes(1)
    })
})
