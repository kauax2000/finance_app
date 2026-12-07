import { beforeEach, describe, expect, it, vi } from "vitest"

const h = vi.hoisted(() => ({ toastError: vi.fn() }))
vi.mock("@/lib/toast", () => ({ toastError: (...a: unknown[]) => h.toastError(...a) }))

import { escreverLeitura, TOAST_DA_LEITURA } from "./notifications-otimista"

type N = { id: string; read_at: string | null }

function lista() {
    let estado: N[] | null = [
        { id: "a", read_at: null },
        { id: "b", read_at: "2026-12-01T00:00:00Z" },
        { id: "c", read_at: null },
    ]
    const setLista = (f: (cur: N[] | null) => N[] | null) => {
        estado = f(estado)
    }
    return { get: () => estado, setLista }
}

function adiada() {
    let resolver!: () => void
    let rejeitar!: (e: unknown) => void
    const p = new Promise<void>((res, rej) => {
        resolver = res
        rejeitar = rej
    })
    return { p, resolver, rejeitar }
}

beforeEach(() => h.toastError.mockReset())

describe("leitura de notificação otimista", () => {
    it("marcar como lida aparece antes da resposta", async () => {
        const l = lista()
        const d = adiada()
        const feito = escreverLeitura({
            setLista: l.setLista,
            ids: ["a"],
            readAt: "2026-12-07T10:00:00Z",
            gravar: () => d.p,
            falha: "Não foi possível marcar como lida.",
        })
        expect(l.get()?.find((n) => n.id === "a")?.read_at).toBe("2026-12-07T10:00:00Z")
        d.resolver()
        expect(await feito).toBe(true)
        expect(h.toastError).not.toHaveBeenCalled()
    })

    it("marcar como lida volta no erro, com um toast só", async () => {
        const l = lista()
        const ok = await escreverLeitura({
            setLista: l.setLista,
            ids: ["a"],
            readAt: "2026-12-07T10:00:00Z",
            gravar: () => Promise.reject(new Error("sem permissão")),
            falha: "Não foi possível marcar como lida.",
        })
        expect(ok).toBe(false)
        expect(l.get()?.find((n) => n.id === "a")?.read_at).toBeNull()
        expect(h.toastError).toHaveBeenCalledTimes(1)
        expect(h.toastError).toHaveBeenCalledWith(
            "Não foi possível marcar como lida.",
            expect.objectContaining({ id: TOAST_DA_LEITURA, description: "sem permissão" })
        )
    })

    it("marcar todas aparece antes da resposta e volta no erro só nas que mudaram", async () => {
        const l = lista()
        const d = adiada()
        const feito = escreverLeitura({
            setLista: l.setLista,
            ids: "nao-lidas",
            readAt: "2026-12-07T10:00:00Z",
            gravar: () => d.p,
            falha: "Não foi possível marcar todas como lidas.",
        })
        expect(l.get()?.every((n) => n.read_at)).toBe(true)
        d.rejeitar(new Error("x"))
        expect(await feito).toBe(false)
        expect(l.get()).toEqual([
            { id: "a", read_at: null },
            { id: "b", read_at: "2026-12-01T00:00:00Z" },
            { id: "c", read_at: null },
        ])
    })

    it("desmarcar volta à data que tinha", async () => {
        const l = lista()
        await escreverLeitura({
            setLista: l.setLista,
            ids: ["b"],
            readAt: null,
            gravar: () => Promise.reject(new Error("x")),
            falha: "Não foi possível marcar como não lida.",
        })
        expect(l.get()?.find((n) => n.id === "b")?.read_at).toBe("2026-12-01T00:00:00Z")
    })
})
