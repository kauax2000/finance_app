import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

import type { CreditCard } from "@/lib/supabase"
import { lerFonte, semComentarios } from "@/test/fonte"
import { corDoCartao } from "@/lib/cor-do-cartao"
import { TILE_PALETTE } from "@/lib/tile-palette"
import { CreditCardRows } from "./transaction-form-fields"

vi.mock("@/lib/supabase", () => ({ supabase: {} }))

const cartao = (over: Partial<CreditCard>): CreditCard =>
  ({
    id: "a",
    name: "Nubank",
    last_four: "3063",
    brand: "Visa",
    is_active: true,
    created_at: "2026-01-01T00:00:00Z",
    closing_day: 10,
    due_day: 17,
    ...over,
  }) as CreditCard

describe("CreditCardRows", () => {
  const html = renderToStaticMarkup(
    h(CreditCardRows, {
      cards: [
        cartao({}),
        cartao({ id: "b", name: "Inter", last_four: "4410", brand: null, created_at: "2026-02-01T00:00:00Z" }),
      ],
      value: "",
      onPick: () => {},
      purchaseIso: null,
    })
  )

  it("um ladrilho por cartão, de cores diferentes", () => {
    const tiles = html.match(/data-slot="color-tile"/g) ?? []
    expect(tiles).toHaveLength(2)
    const cores = html.match(/--tile-color:[^;"]+|background-color:[^;"]+/g) ?? []
    expect(new Set(cores).size).toBeGreaterThan(1)
  })

  it("bandeira por escrito só quando existe", () => {
    expect(html).toContain("Visa · •••• 3063")
    expect(html).toContain("•••• 4410")
    expect(html).not.toContain("> · ")
  })
})

describe("cor com cartão inativo", () => {
  it("o ativo mantém a posição na lista completa", () => {
    const todos = [
      cartao({ id: "x", is_active: false }),
      cartao({ id: "y", name: "Inter", created_at: "2026-02-01T00:00:00Z" }),
    ]
    const html = renderToStaticMarkup(
      h(CreditCardRows, { cards: todos, value: "", onPick: () => {}, purchaseIso: null })
    )
    expect(html.match(/data-slot="color-tile"/g)).toHaveLength(1)
    expect(corDoCartao("y", todos)).toBe(TILE_PALETTE[1].hex)
    expect(html.toLowerCase()).toContain(TILE_PALETTE[1].hex.toLowerCase().slice(1))
  })
})

describe("como-foi-pago", () => {
  it("só desenha o ladrilho com o cartão conhecido", () => {
    const fonte = semComentarios(lerFonte("src/components/analise-do-mes/como-foi-pago.tsx"))
    expect(fonte).toContain("cartoes.some((c) => c.id === formaUnica.cardId)")
    expect(fonte).not.toContain('?? ""')
  })
})

describe("os cinco lugares", () => {
  it.each([
    "src/components/transactions/transaction-form-fields.tsx",
    "src/components/subscriptions/subscription-form-fields.tsx",
    "src/components/analise-do-mes/como-foi-pago.tsx",
  ])("%s não usa CreditCardBrandChip", (f) => {
    expect(semComentarios(lerFonte(f))).not.toContain("CreditCardBrandChip")
  })
})
