import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { CartaoLadrilho } from "@/components/credit-cards/cartao-ladrilho"
import { lerFonte, semComentarios } from "@/test/fonte"

describe("CartaoLadrilho", () => {
  it("desenha o ladrilho com o ícone", () => {
    const html = renderToStaticMarkup(
      createElement(CartaoLadrilho, { cartaoId: "a", cartoes: [{ id: "a", created_at: "2026-01-01" }] })
    )
    expect(html).toContain('data-slot="color-tile"')
    expect(html).toContain("<svg")
  })
  it("não pinta cor à mão", () => {
    const fonte = semComentarios(lerFonte("src/components/credit-cards/cartao-ladrilho.tsx"))
    expect(fonte).not.toContain("backgroundColor")
  })
  it("usa só o ícone micro (16/solid), o corpo do ColorTile", () => {
    const fonte = semComentarios(lerFonte("src/components/credit-cards/cartao-ladrilho.tsx"))
    expect(fonte.match(/@heroicons\/react\/[^"]+/g)).toEqual(["@heroicons/react/16/solid"])
  })
})
