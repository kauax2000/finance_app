import { describe, expect, it } from "vitest"
import { lerFonte, semComentarios } from "@/test/fonte"

describe("o atraso da dica", () => {
  it("o provider usa os tempos do Linear: 450ms, e a vizinha na hora por 100ms", () => {
    const src = semComentarios(lerFonte("src/components/ui/tooltip.tsx"))
    expect(src).toMatch(/delayDuration = 450/)
    expect(src).toMatch(/skipDelayDuration = 100/)
    expect(src).not.toMatch(/delayDuration = 0\b/)
  })

  it("nenhuma tela fixa outro atraso", () => {
    const src = semComentarios(lerFonte("src/app/layout.tsx"))
    expect(src).not.toMatch(/delayDuration/)
  })
})
