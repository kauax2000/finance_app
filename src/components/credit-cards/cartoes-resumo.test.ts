import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { CartoesResumo } from "./cartoes-resumo"

describe("CartoesResumo", () => {
    it('o rótulo é "A pagar", sem janela de dias (as vencidas entram)', () => {
        const html = renderToStaticMarkup(
            h(CartoesResumo, {
                resumo: { aPagar: 100, nFaturas: 1, proximoVencimentoYmd: "2026-11-20", disponivel: null, abertas: 0 },
            }),
        )
        expect(html).toMatch(/>A pagar</)
        expect(html).not.toMatch(/próximos dias/)
    })
})
