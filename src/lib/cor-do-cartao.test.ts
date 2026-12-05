import { describe, expect, it } from "vitest"

import { corDoCartao } from "@/lib/cor-do-cartao"
import { TILE_PALETTE } from "@/lib/tile-palette"

const parada = (nome: string) => TILE_PALETTE.find((p) => p.nome === nome)!.hex

describe("corDoCartao", () => {
  it("o roxo do Nubank vira o violeta da paleta", () => {
    expect(corDoCartao("Nubank Ultravioleta")).toBe(parada("violeta"))
  })
  it("o cartão preto vira o cinza neutro (null)", () => {
    expect(corDoCartao("Bradesco Visa Infinity")).toBeNull()
  })
  it("sempre devolve uma parada da paleta ou null", () => {
    const hexes = TILE_PALETTE.map((p) => p.hex) as string[]
    for (const nome of ["Inter Gold", "Itaú Click", "C6 Carbon", "Santander SX", "Banco do Brasil Ourocard", "Meu cartão"]) {
      const cor = corDoCartao(nome)
      expect(cor === null || hexes.includes(cor)).toBe(true)
    }
  })
  it("o Well Finance fica no violeta da marca", () => {
    expect(corDoCartao("Meu cartão")).toBe(parada("violeta"))
  })
})
