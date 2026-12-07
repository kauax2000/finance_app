import { describe, expect, it, vi } from "vitest"

const h = vi.hoisted(() => ({ chamadas: [] as unknown[][], erro: null as { message: string } | null }))

vi.mock("@/lib/supabase", () => ({
    supabase: {
        from: (t: string) => ({
            update: (v: unknown) => ({
                in: (c: string, ids: string[]) => ({
                    eq: (c2: string, v2: unknown) => {
                        h.chamadas.push([t, v, c, ids, c2, v2])
                        return Promise.resolve({ error: h.erro })
                    },
                }),
                eq: (c1: string, v1: unknown) => ({
                    eq: (c2: string, v2: unknown) => {
                        h.chamadas.push([t, v, c1, v1, c2, v2])
                        return Promise.resolve({ error: h.erro })
                    },
                }),
            }),
        }),
    },
}))

import { categorizarEmLote, marcarConferidos, marcarTodosConferidos } from "./mutations"

describe("marcarConferidos", () => {
    it("atualiza needs_review em lote", async () => {
        await marcarConferidos(["a", "b"], "ws")
        expect(h.chamadas[0]).toEqual(["transactions", { needs_review: false }, "id", ["a", "b"], "workspace_id", "ws"])
    })
    it("propaga o erro", async () => {
        h.erro = { message: "falhou" }
        await expect(marcarConferidos(["a"], "ws")).rejects.toThrow()
    })
})

describe("categorizarEmLote", () => {
    it("grava a categoria e tira o a conferir nas ids", async () => {
        h.erro = null
        h.chamadas.length = 0
        await categorizarEmLote(["a"], "c", "ws")
        expect(h.chamadas[0]).toEqual(["transactions", { category_id: "c", needs_review: false }, "id", ["a"], "workspace_id", "ws"])
    })
    it("lista vazia não grava", async () => {
        h.chamadas.length = 0
        await categorizarEmLote([], "c", "ws")
        expect(h.chamadas).toEqual([])
    })
    it("propaga o erro", async () => {
        h.erro = { message: "falhou" }
        await expect(categorizarEmLote(["a"], null, "ws")).rejects.toThrow()
        h.erro = null
    })
})

describe("marcarTodosConferidos", () => {
    it("tira a marca de todos os a conferir da carteira, sem lista de ids", async () => {
        h.erro = null
        h.chamadas.length = 0
        await marcarTodosConferidos("ws")
        expect(h.chamadas[0]).toEqual(["transactions", { needs_review: false }, "workspace_id", "ws", "needs_review", true])
    })
    it("propaga o erro", async () => {
        h.erro = { message: "falhou" }
        await expect(marcarTodosConferidos("ws")).rejects.toThrow()
        h.erro = null
    })
})

describe("a ponte de transações", () => {
    it("só não dispara com avisar: false (a escrita otimista)", async () => {
        h.erro = null
        const ouvir = vi.fn()
        const alvo = new EventTarget()
        vi.stubGlobal("window", Object.assign(alvo, { dispatchEvent: alvo.dispatchEvent.bind(alvo) }))
        try {
            window.addEventListener("finance:transactions-mutated", ouvir)
            await marcarConferidos(["a"], "ws", { avisar: false })
            await categorizarEmLote(["a"], null, "ws", { avisar: false })
            expect(ouvir).not.toHaveBeenCalled()
            await marcarConferidos(["a"], "ws")
            expect(ouvir).toHaveBeenCalledTimes(1)
        } finally {
            vi.unstubAllGlobals()
        }
    })
})
