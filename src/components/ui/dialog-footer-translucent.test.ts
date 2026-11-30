import { describe, expect, it } from "vitest"
import { blocoCss, lerFonte } from "@/test/fonte"

const CSS = lerFonte("src/app/globals.css")
const DIALOG = lerFonte("src/components/ui/dialog.tsx")

describe("DialogFooter translúcido (rodada 382, 17/11/2026)", () => {
  it("vale em todas as folhas: ligado por padrão, `translucent={false}` é a saída", () => {
    const rodape = DIALOG.slice(DIALOG.indexOf("function DialogFooter("))
    expect(rodape).toContain("translucent = true")
    expect(rodape).toContain('translucent && "dialog-footer-translucent"')
    expect(DIALOG).toContain('"--dialog-footer-h"')
  })

  it("placa a 95% sem desfoque, e a borda sobe num degradê de 56px, sem linha", () => {
    const u = blocoCss(CSS, "@utility dialog-footer-translucent")
    expect(u).toContain("--dialog-footer-tint: color-mix(in oklab, var(--background) 95%, transparent)")
    expect(u).toContain("--dialog-footer-fade-h: calc(var(--spacing) * 14)")
    expect(u).not.toContain("backdrop-filter")
    expect(u).toContain("--dialog-footer-fade-over: var(--dialog-footer-fade-h)")
    expect(u.match(/var\(--dialog-footer-tint\) \d+%, transparent\) \d+%/g)).toHaveLength(8)
  })

  it("o corpo desce por trás pela altura medida, e a dissolução de baixo sai", () => {
    const u = blocoCss(CSS, "@utility dialog-footer-translucent")
    expect(u).toContain("margin-bottom: calc(var(--dialog-footer-h, 0px) * -1)")
    expect(u).toContain("--scroll-fade-bottom-max: 0px")
    expect(u).toMatch(/scroll-padding-block-end: calc\(var\(--dialog-footer-h, 0px\)/)
    // O corpo lê o teto: sem ele a variável não faria nada.
    expect(DIALOG).toContain("var(--scroll-fade-bottom-max,var(--scroll-fade-end-h))")
  })

  it("só existe quando o corpo rola, e placa e sombra se apagam juntas no fim (rodadas 386 e 395)", () => {
    const u = blocoCss(CSS, "@utility dialog-footer-translucent")
    // Por script (`data-placa`, o `usePlacaPorRolagem`): no iPhone a linha do tempo da rolagem não ativava.
    expect(u).toMatch(/&:not\(\[data-placa\]\)::before,\s*&:not\(\[data-placa\]\)::after \{\s*opacity: 0;/)
    expect(u).not.toMatch(/animation-timeline:/)
    expect(DIALOG).toContain('const acesa = sobra > 1 && (lado === "topo" || corpo.scrollTop < sobra - 24)')
    expect(u).toContain("padding-bottom: calc(var(--dialog-footer-h, 0px) + var(--spacing) * 2)")
    expect(u).toContain("height: calc(100% - var(--dialog-footer-fade-h) + var(--dialog-footer-fade-over))")
    expect(u).toContain("bottom: calc(100% - var(--dialog-footer-fade-h) + var(--dialog-footer-fade-over))")
  })

  it("na gaveta de baixo, a área segura mora no rodapé, e a placa a cobre até a borda", () => {
    const u = blocoCss(CSS, "@utility dialog-footer-translucent")
    // A placa não desce além do rodapé: o `overflow` do meio a recortava.
    expect(u).not.toContain("var(--drawer-safe, 0px)")
    expect(lerFonte("src/components/ui/drawer.tsx")).toContain(
      "data-[vaul-drawer-direction=bottom]:[&_[data-slot=dialog-footer]]:pb-(--drawer-safe)"
    )
  })

  it("mora logo depois do cabeçalho translúcido", () => {
    const cab = CSS.indexOf("@utility dialog-header-translucent")
    expect(cab).toBeGreaterThan(-1)
    expect(CSS.indexOf("@utility dialog-footer-translucent")).toBeGreaterThan(cab)
  })
})
