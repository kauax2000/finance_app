import { describe, expect, it } from "vitest"

import { eixoDoPuxar, LIMITE_DO_PUXAR, resistencia, TETO_DO_PUXAR } from "./puxar-para-atualizar"

describe("puxar para atualizar", () => {
  it("o eixo só vale para baixo e bem vertical", () => {
    expect(eixoDoPuxar(2, 3)).toBeNull()
    expect(eixoDoPuxar(0, 30)).toBe("puxar")
    expect(eixoDoPuxar(0, -30)).toBe("outro")
    expect(eixoDoPuxar(30, 30)).toBe("outro")
  })

  it("a resistência anda metade e para no teto", () => {
    expect(resistencia(-10)).toBe(0)
    expect(resistencia(2 * LIMITE_DO_PUXAR)).toBe(LIMITE_DO_PUXAR)
    expect(resistencia(1000)).toBe(TETO_DO_PUXAR)
  })
})
