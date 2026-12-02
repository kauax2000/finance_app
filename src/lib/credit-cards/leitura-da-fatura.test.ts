import { describe, expect, it } from "vitest"

import type { CategoryAggregate } from "@/lib/credit-card-invoice-analytics"

import { leituraDaFatura } from "./leitura-da-fatura"

const cat = (categoryId: string | null, name: string, total: number): CategoryAggregate => ({ categoryId, name, total, color: null, icon: null })
const texto = (partes: { texto: string }[]) => partes.map((p) => p.texto).join("").replace(/[  ]/g, " ")

// Os números do Bradesco de dezembro/2026 (fatura 6.632,87 contra 10.716,28 em novembro).
const base = {
    atual: 6632.87,
    anterior: 10716.28,
    ym: "2026-12",
    ymAnterior: "2026-11",
    categorias: [cat("m", "Mercado", 932.98), cat("l", "Lazer", 848.69), cat("s", "Saúde", 768.4), cat(null, "Sem categoria", 200)],
    categoriasAnteriores: [cat("m", "Mercado", 2006.4), cat("l", "Lazer", 1620), cat("s", "Saúde", 576.5), cat("r", "Renata", 50)],
}

describe("leituraDaFatura", () => {
    it("a fatura menor: a porcentagem, a diferença em reais e quem puxou na direção da manchete", () => {
        const l = leituraDaFatura(base)
        expect(l.tom).toBe("success")
        expect(texto(l.manchete)).toBe("Sua fatura de dezembro está 38% menor")
        expect(texto(l.apoio)).toBe("R$ 4.083 abaixo de novembro, mais por Mercado e Lazer.")
    })

    it("os motivos são as maiores diferenças exatas, em qualquer direção, com a chave da categoria", () => {
        const l = leituraDaFatura(base)
        expect(l.motivos.map((m) => [m.chave, m.delta])).toEqual([
            ["m", -1073.42],
            ["l", -771.31],
            ["sem:Sem categoria", 200],
        ])
    })

    it("a fatura maior leva o tom de aviso", () => {
        const l = leituraDaFatura({ ...base, atual: 12000 })
        expect(l.tom).toBe("warning")
        expect(texto(l.manchete)).toBe("Sua fatura de dezembro está 12% maior")
    })

    it("perto da anterior (menos de 5%), sem manchete de subida ou queda", () => {
        const l = leituraDaFatura({ ...base, atual: 10500 })
        expect(l.tom).toBe("info")
        expect(texto(l.manchete)).toBe("A fatura de dezembro está perto da de novembro")
    })

    it("sem fatura anterior, não compara", () => {
        const l = leituraDaFatura({ ...base, anterior: 0 })
        expect(texto(l.manchete)).toBe("Ainda não dá para comparar a fatura de dezembro")
        expect(l.motivos).toEqual([])
    })
})
