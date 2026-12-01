import { describe, expect, it, vi } from "vitest"

vi.mock("@/lib/supabase", () => ({ supabase: {} }))

const { fetchCreditCardExpenseRows } = await import("@/lib/credit-cards-workspace-transactions")

/** Um cliente falso: grava a cadeia e responde `range(de, ate)` com a fatia de `tabela`. */
function clienteFalso(tabela: unknown[], erroNaPagina?: number) {
    const chamadas: Array<[string, unknown[]]> = []
    const cadeia = (): unknown =>
        new Proxy(() => {}, {
            get: (_, prop: string) => (...args: unknown[]) => {
                chamadas.push([prop, args])
                if (prop !== "range") return cadeia()
                const [de, ate] = args as [number, number]
                if (erroNaPagina === de) return Promise.resolve({ data: null, error: { message: "boom", code: "XX000" } })
                return Promise.resolve({ data: tabela.slice(de, ate + 1), error: null })
            },
        })
    return { cliente: { from: () => cadeia() } as never, chamadas }
}

const linhas = Array.from({ length: 2300 }, (_, i) => ({ id: `t${i}`, amount: 1, category: null }))

describe("fetchCreditCardExpenseRows", () => {
    it("lê todas as páginas (o PostgREST corta em 1000 sem erro), com ordem estável por id", async () => {
        const { cliente, chamadas } = clienteFalso(linhas)
        const { rows, error } = await fetchCreditCardExpenseRows(cliente, "w")
        expect(error).toBeNull()
        expect(rows).toHaveLength(2300)
        expect(chamadas.filter(([p]) => p === "range").map(([, a]) => a)).toEqual([[0, 999], [1000, 1999], [2000, 2999]])
        expect(chamadas).toContainEqual(["order", ["id"]])
    })

    it("erro numa página devolve o erro da consulta, sem linhas", async () => {
        const { cliente } = clienteFalso(linhas, 1000)
        const { rows, error } = await fetchCreditCardExpenseRows(cliente, "w")
        expect(rows).toEqual([])
        expect(error).toMatchObject({ message: "boom", code: "XX000" })
    })
})
