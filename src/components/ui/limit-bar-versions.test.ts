import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { lerFonte, semComentarios } from "@/test/fonte"

import { LimitBar, LimitBarSkeleton, larguraDosTrechos } from "./limit-bar"

/** A barra do limite: do que o limite é feito (fechada a pagar, aberta, parcelas) e quanto sobra. */

const FONTE = semComentarios(lerFonte("src/components/ui/limit-bar.tsx"))

/** O Nubank do mockup (`docs/design/cartoes/layout-opcoes-6.html`). */
const NUBANK = {
  segments: { fechada: 2184.3, aberta: 1150, parcelas: 760 },
  limite: 8000,
  disponivel: 3905.7,
}

/** O `Intl` separa "R$" do número por um espaço rígido; o teste compara com o espaço comum. */
const espacos = (s: string) => s.replace(/\u00a0/g, " ")

const html = (extra: Record<string, unknown> = {}) =>
  espacos(renderToStaticMarkup(h(LimitBar, { ...NUBANK, "aria-label": "Limite do Nubank", ...extra })))

describe("as versões do LimitBar", () => {
  it("as larguras do Nubank do mockup: 27,3% / 14,4% / 9,5% do trilho", () => {
    expect(larguraDosTrechos(NUBANK.segments, NUBANK.limite)).toEqual({ fechada: 27.3, aberta: 14.4, parcelas: 9.5 })
    const out = html()
    expect(out).toMatch(/data-slot="limit-bar-fechada"[^>]*style="width:27.3%"/)
    expect(out).toMatch(/data-slot="limit-bar-aberta"[^>]*style="width:14.4%"/)
    expect(out).toMatch(/data-slot="limit-bar-parcelas"[^>]*style="width:9.5%"/)
  })

  it("acima do limite, os trechos param no fim do trilho", () => {
    const l = larguraDosTrechos({ fechada: 6000, aberta: 3000, parcelas: 1000 }, 8000)
    expect(l).toEqual({ fechada: 75, aberta: 25, parcelas: 0 })
    expect(larguraDosTrechos({ fechada: 0, aberta: 0, parcelas: 0 }, 8000)).toEqual({ fechada: 0, aberta: 0, parcelas: 0 })
  })

  it("trecho zero não se desenha", () => {
    const out = html({ segments: { fechada: 0, aberta: 1240, parcelas: 480 } })
    expect(out).not.toContain('data-slot="limit-bar-fechada"')
    expect(out).toContain('data-slot="limit-bar-aberta"')
  })

  it("diz quanto sobra: R$ X disponível de R$ Y", () => {
    const out = html()
    expect(out).toContain("R$ 3.905,70 disponível")
    expect(out).toContain("de R$ 8.000,00")
  })

  it("passou do limite: diz quanto passou, em perigo", () => {
    const out = html({ disponivel: -312.4 })
    expect(out).toContain("R$ 312,40 acima do limite")
    expect(out).toContain("text-destructive")
  })

  it("a barra é uma imagem com nome que lê os três valores e o disponível", () => {
    const out = html()
    expect(out).toContain('role="img"')
    expect(out).toContain(
      'aria-label="Limite do Nubank: R$ 3.905,70 disponível de R$ 8.000,00. Fechada a pagar R$ 2.184,30, aberta R$ 1.150,00, parcelas R$ 760,00"'
    )
    // Sem aria-label, o nome é "Limite".
    const semNome = espacos(renderToStaticMarkup(h(LimitBar, NUBANK)))
    expect(semNome).toContain('aria-label="Limite: R$ 3.905,70')
  })

  it("a legenda tem três itens e sai com legend={false}", () => {
    expect(html().match(/data-slot="limit-bar-legend-item"/g)).toHaveLength(3)
    expect(html()).toContain("fechada a pagar")
    expect(html()).toContain("parcelas")
    expect(html({ legend: false })).not.toContain('data-slot="limit-bar-legend"')
  })

  it("size: sm é a barra fina da legenda da grade (6px), md a do detalhe (8px)", () => {
    expect(html({ size: "sm" })).toContain('data-size="sm"')
    expect(FONTE).toContain("h-1.5")
    expect(FONTE).toContain("h-2")
  })

  it("só tokens: âmbar do aviso, a tinta do texto, parcelas tracejadas", () => {
    expect(FONTE).toContain("bg-warning")
    expect(FONTE).toContain("bg-foreground")
    expect(FONTE).toMatch(/repeating-linear-gradient\(135deg,var\(--/)
    expect(FONTE).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(FONTE).not.toMatch(/\b(rgb|rgba|hsl|oklch)\(/)
  })

  it("o esqueleto anuncia e respeita o grupo de fora", () => {
    expect(renderToStaticMarkup(h(LimitBarSkeleton))).toContain('role="status"')
    expect(renderToStaticMarkup(h(LimitBarSkeleton, { group: false }))).not.toContain('role="status"')
  })

  it("sem limite: o trilho é a soma, o texto diz em aberto e sem limite cadastrado", () => {
    const out = html({ limite: null, segments: { fechada: 10816.28, aberta: 6646.27, parcelas: 0 } })
    expect(out).toContain("R$ 17.462,55 em aberto")
    expect(out).toContain("sem limite cadastrado")
    expect(out).not.toContain("disponível")
    expect(out).toMatch(/limit-bar-fechada"[^>]*width:\s*61\.9%/)
  })

  it("sem limite e sem nada em aberto: trilho vazio e Nada em aberto", () => {
    const out = html({ limite: null, segments: { fechada: 0, aberta: 0, parcelas: 0 }, legend: "values" })
    expect(out).toContain("Nada em aberto")
    expect(out).not.toContain("NaN")
    expect(out).not.toContain("limit-bar-legend-row")
    expect(out).not.toContain('data-slot="limit-bar-legend"')
  })

  it("legend=values: uma linha por trecho não zerado, com o valor; labels troca o rótulo", () => {
    const out = html({ legend: "values", labels: { fechada: "A pagar · vence em 7 dias" }, segments: { fechada: 1200, aberta: 640, parcelas: 0 } })
    expect(out.match(/limit-bar-legend-row/g)).toHaveLength(2)
    expect(out).toContain("A pagar · vence em 7 dias")
    expect(out).toContain("R$ 1.200,00")
    expect(out).toContain("R$ 640,00")
    // O aria-label da barra segue citando "parcelas R$ 0,00"; a linha (rótulo capitalizado) é que não sai.
    expect(out).not.toContain(">Parcelas<")
  })

  it("o esqueleto com legend=values desenha três linhas de texto", () => {
    const out = renderToStaticMarkup(h(LimitBarSkeleton, { legend: "values", group: false }))
    expect(out.match(/limit-bar-skeleton-row/g)).toHaveLength(3)
  })

  it("a página de docs e o registry o citam", () => {
    expect(lerFonte("src/app/designsystem/docs/limit-bar.tsx")).toContain("<LimitBar")
    expect(lerFonte("src/app/designsystem/registry.ts")).toMatch(/entry\("limit-bar", "Limit Bar"/)
  })
})
