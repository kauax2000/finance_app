import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { blocoCss, lerFonte, semComentarios } from "@/test/fonte"

import { BrandLiquid, brandLiquidSeed } from "./brand-liquid"

/** O `BrandLiquid`: as duas variantes, a semente, só as paradas da marca e o fundo nos dois temas. */

const CODIGO = semComentarios(lerFonte("src/components/ui/brand-liquid.tsx"))
const CSS = lerFonte("src/app/globals.css")
const html = (props: Record<string, unknown> = {}) => renderToStaticMarkup(h(BrandLiquid, props as never))

describe("BrandLiquid", () => {
  it("é decorativo, com o slot e a correnteza por padrão", () => {
    const out = html()
    expect(out).toMatch(/data-slot="brand-liquid"[^>]*data-variant="current"|data-variant="current"[^>]*data-slot="brand-liquid"/)
    expect(out).toContain('aria-hidden="true"')
    expect(out).toContain("linearGradient")
  })

  it("edge é a faixa da borda: o radial na borda direita, duas paradas por cor", () => {
    const out = html({ variant: "edge" })
    expect(out).toContain('data-variant="edge"')
    expect(out).toMatch(/<radialGradient[^>]*cx="320"[^>]*cy="80"/)
    expect(out.match(/<stop /g)).toHaveLength(13)
  })

  it("a semente muda com o nome e repete com o mesmo nome", () => {
    expect(brandLiquidSeed("Cartão da viagem")).toBe(brandLiquidSeed("Cartão da viagem"))
    expect(brandLiquidSeed("Cartão da viagem")).not.toBe(brandLiquidSeed("Reserva da casa"))
    expect(html({ seed: "Reserva da casa" })).toContain(`seed="${brandLiquidSeed("Reserva da casa")}"`)
  })

  it("as cores são só as paradas da marca e o fundo do líquido", () => {
    expect(CODIGO).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|oklch\(/i)
    const vars = [...CODIGO.matchAll(/--[a-z-]+/g)].map((m) => m[0])
    expect(vars.every((v) => v.startsWith("--brand-"))).toBe(true)
  })

  it("o fundo existe nos dois temas, e a utility mora com as da marca", () => {
    expect(CSS.match(/--brand-liquid-base:/g)).toHaveLength(2)
    expect(blocoCss(CSS, "@utility brand-liquid")).toContain("var(--brand-liquid-base)")
    expect(CSS.indexOf("@utility brand-liquid")).toBeGreaterThan(CSS.indexOf("@utility no-scrollbar"))
  })
})
