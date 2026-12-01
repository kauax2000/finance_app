import { describe, expect, it } from "vitest"
import { ATRASO_MAXIMO_DIAS, estagioDaFatura, rotuloDoPrazo } from "./fatura-estagio"

describe("estagioDaFatura", () => {
    it("vence em 5 dias é fechada", () => {
        expect(estagioDaFatura("2026-12-06", "2026-12-01")).toEqual({ estagio: "fechada", dias: 5 })
    })

    it("vence em 4 dias já é vence_em_breve", () => {
        expect(estagioDaFatura("2026-12-05", "2026-12-01")).toEqual({ estagio: "vence_em_breve", dias: 4 })
    })

    it("vence hoje é vence_em_breve com 0 dias", () => {
        expect(estagioDaFatura("2026-12-01", "2026-12-01")).toEqual({ estagio: "vence_em_breve", dias: 0 })
    })

    it("venceu ontem é vencida com -1 dia", () => {
        expect(estagioDaFatura("2026-11-30", "2026-12-01")).toEqual({ estagio: "vencida", dias: -1 })
    })

    it("conta a virada de mês e de ano", () => {
        expect(estagioDaFatura("2027-01-02", "2026-12-30")).toEqual({ estagio: "vence_em_breve", dias: 3 })
        expect(estagioDaFatura("2026-12-30", "2027-01-02")).toEqual({ estagio: "vencida", dias: -3 })
    })

    it("fevereiro bissexto tem 29 dias", () => {
        expect(estagioDaFatura("2028-03-01", "2028-02-28").dias).toBe(2)
    })
})

describe("rotuloDoPrazo", () => {
    it("fala do prazo que corre", () => {
        expect(rotuloDoPrazo("fechada", 5)).toBe("vence em 5 dias")
        expect(rotuloDoPrazo("vence_em_breve", 3)).toBe("vence em 3 dias")
        expect(rotuloDoPrazo("vence_em_breve", 1)).toBe("vence amanhã")
        expect(rotuloDoPrazo("vence_em_breve", 0)).toBe("vence hoje")
    })

    it("fala do atraso", () => {
        expect(rotuloDoPrazo("vencida", -1)).toBe("venceu ontem")
        expect(rotuloDoPrazo("vencida", -2)).toBe("venceu há 2 dias")
    })
})

describe("ATRASO_MAXIMO_DIAS", () => {
    it("é 90", () => {
        expect(ATRASO_MAXIMO_DIAS).toBe(90)
    })
})
