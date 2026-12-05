import { describe, expect, it } from "vitest"
import { lerFonte, semComentarios } from "@/test/fonte"

describe("o atraso da dica", () => {
  it("o provider espera 300ms e abre a vizinha na hora por 300ms", () => {
    const src = semComentarios(lerFonte("src/components/ui/tooltip.tsx"))
    expect(src).toMatch(/delayDuration = 300/)
    expect(src).toMatch(/skipDelayDuration = 300/)
    expect(src).not.toMatch(/delayDuration = 0\b/)
  })

  it("nenhuma tela fixa outro atraso", () => {
    const src = semComentarios(lerFonte("src/app/layout.tsx"))
    expect(src).not.toMatch(/delayDuration/)
  })
})
