import { readFileSync } from "node:fs"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { SubscriptionChargesChart } from "./subscription-charges-chart"

const comMudancaEmJulho = [
    { amount: 20, date: "2026-06-02" },
    { amount: 23, date: "2026-07-02" },
    { amount: 23, date: "2026-09-02" },
    { amount: 23, date: "2026-10-02" },
    { amount: 23, date: "2026-11-02" },
]
const render = (c: typeof comMudancaEmJulho, faltas: string[]) =>
    renderToStaticMarkup(
        createElement(SubscriptionChargesChart, { cobrancas: c, faltas, valorEsperado: 23, cor: "#3b82f6" })
    )

describe("SubscriptionChargesChart", () => {
    it("falta e mudança: frase de aviso, ' · ' e a mudança em minúscula", () => {
        const html = render(comMudancaEmJulho, ["2026-08-02"])
        expect(html).toMatch(/text-warning-muted-foreground[^>]*>2 ago sem cobrança</)
        expect(html).toMatch(/ · <span[^>]*text-muted-foreground[^>]*>subiu R\$\s3,00 em julho</)
        expect(html).toContain("px-4")
    })
    it("só mudança de preço: começa em maiúscula", () => {
        expect(render(comMudancaEmJulho, [])).toMatch(/>Subiu R\$\s3,00 em julho</)
    })
    it("sem falta e sem mudança: nenhuma frase", () => {
        const html = render(comMudancaEmJulho.map((c) => ({ ...c, amount: 20 })), [])
        expect(html).not.toContain("px-4")
    })
    it("o nome acessível cita a falta sem valor", () => {
        const html = render(comMudancaEmJulho, ["2026-08-02"])
        expect(html).toContain("ago sem cobrança")
        expect(html).not.toMatch(/ago R\$/)
    })
    it("a frase só cita a falta que tem barra (as últimas 6)", () => {
        // A falta de maio sai da janela: as 5 cobranças e a falta de agosto ocupam as 6 barras.
        const html = render(comMudancaEmJulho, ["2026-05-02", "2026-08-02"])
        expect(html).toMatch(/>2 ago sem cobrança</)
        expect(html).not.toContain("2 mai")
    })
    it("fonte", () => {
        const src = readFileSync(new URL("./subscription-charges-chart.tsx", import.meta.url), "utf8")
        expect(src).toContain("tooltip={false}")
        expect(src).toContain('valueLabels="selected"')
        expect(src).toContain("partial=")
        expect(src).not.toContain("proxima")
    })
})
