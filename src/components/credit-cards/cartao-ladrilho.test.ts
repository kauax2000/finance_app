import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { CartaoLadrilho } from "@/components/credit-cards/cartao-ladrilho"
import { corDoCartao } from "@/lib/cor-do-cartao"
import { lerFonte, semComentarios } from "@/test/fonte"

describe("CartaoLadrilho", () => {
  it("desenha o ladrilho com o ícone", () => {
    const html = renderToStaticMarkup(
      createElement(CartaoLadrilho, { nome: "Nubank Ultravioleta" })
    )
    expect(html).toContain('data-slot="color-tile"')
    expect(html).toContain("<svg")
  })
  it("pinta a parada da paleta mais perto do rosto", () => {
    const html = renderToStaticMarkup(createElement(CartaoLadrilho, { nome: "Nubank Ultravioleta" }))
    expect(html).toContain(`--tile-color:${corDoCartao("Nubank Ultravioleta")}`)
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
