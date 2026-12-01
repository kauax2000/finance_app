import { describe, expect, it } from "vitest"

import { MODO_PARAM, modoInicialDasContas } from "./modo-inicial"

describe("modoInicialDasContas", () => {
    it("modo=pendentes abre Pendentes", () => {
        expect(MODO_PARAM).toBe("modo")
        expect(modoInicialDasContas("pendentes")).toBe("pending")
    })

    it("valor desconhecido cai no padrão", () => {
        expect(modoInicialDasContas("qualquer")).toBe("bills")
    })

    it("sem o parâmetro, o padrão", () => {
        expect(modoInicialDasContas(null)).toBe("bills")
    })
})
