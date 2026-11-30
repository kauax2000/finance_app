import { describe, expect, it } from "vitest"
import { tx } from "@/lib/previsao/dados-de-teste"
import { totalDaCategoriaNoMes } from "./category-month-total"

const base = {
    categoryId: "mer",
    yearMonth: "2026-11",
    hojeYmd: "2026-11-18",
    installmentPlans: [],
    subscriptions: [],
    creditCards: [],
}

describe("totalDaCategoriaNoMes", () => {
    it("despesa soma só a categoria pedida", () => {
        const transactions = [
            tx("expense", 40, "2026-11-05", { category_id: "mer" }),
            tx("expense", 10, "2026-11-06", { category_id: "out" }),
        ]
        expect(totalDaCategoriaNoMes({ ...base, tipo: "expense", transactions })).toEqual({ lancado: 40, previsto: 0 })
    })

    it("receita soma o recebido", () => {
        const transactions = [tx("income", 1800, "2026-11-05", { category_id: "mer" })]
        expect(totalDaCategoriaNoMes({ ...base, tipo: "income", transactions }).lancado).toBe(1800)
    })

    it("mês sem lançamento dá zero", () => {
        expect(totalDaCategoriaNoMes({ ...base, tipo: "expense", transactions: [] })).toEqual({ lancado: 0, previsto: 0 })
    })
})
