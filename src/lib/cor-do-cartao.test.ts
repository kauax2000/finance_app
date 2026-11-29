import { describe, expect, it } from "vitest"

import { corDoCartao } from "@/lib/cor-do-cartao"
import { TILE_PALETTE } from "@/lib/tile-palette"

const c = (id: string, created_at: string, extra: object = {}) => ({ id, created_at, ...extra })

describe("corDoCartao", () => {
  it("usa a posição por created_at, não a da lista", () => {
    const l = [c("b", "2026-02-01"), c("c", "2026-03-01"), c("a", "2026-01-01")]
    expect(corDoCartao("a", l)).toBe(TILE_PALETTE[0].hex)
    expect(corDoCartao("b", l)).toBe(TILE_PALETTE[1].hex)
    expect(corDoCartao("c", l)).toBe(TILE_PALETTE[2].hex)
  })
  it("id ausente cai na primeira cor", () => {
    expect(corDoCartao("x", [c("a", "2026-01-01")])).toBe(TILE_PALETTE[0].hex)
  })
  it("o nono repete a cor do primeiro", () => {
    const l = Array.from({ length: 9 }, (_, i) => c(`id${i}`, `2026-01-0${i + 1}`))
    expect(corDoCartao("id8", l)).toBe(corDoCartao("id0", l))
  })
  it("empate de created_at: menor id primeiro", () => {
    const l = [c("z", "2026-01-01"), c("a", "2026-01-01")]
    expect(corDoCartao("a", l)).toBe(TILE_PALETTE[0].hex)
    expect(corDoCartao("z", l)).toBe(TILE_PALETTE[1].hex)
  })
  it("o inativo ocupa a posição dele", () => {
    const l = [c("a", "2026-01-01"), c("i", "2026-02-01", { is_active: false }), c("b", "2026-03-01")]
    expect(corDoCartao("b", l)).toBe(TILE_PALETTE[2].hex)
  })
})
