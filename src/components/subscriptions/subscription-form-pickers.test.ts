import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { lerFonte, semComentarios } from "@/test/fonte"
import { SubscriptionCategoryPicker } from "./subscription-form-pickers"

describe("SubscriptionCategoryPicker", () => {
  it("mostra a categoria escolhida num ladrilho, não num ponto", () => {
    const html = renderToStaticMarkup(
      h(SubscriptionCategoryPicker, {
        value: "c1",
        onChange: () => {},
        categories: [{ id: "c1", name: "Streaming", color: null, icon: null }],
        categoriesHref: "/categories",
      })
    )
    expect(html).toContain('data-slot="color-tile"')
    expect(html).toContain("Streaming")
  })

  it("não pinta cor da pessoa na mão", () => {
    expect(semComentarios(lerFonte("src/components/subscriptions/subscription-form-pickers.tsx"))).not.toContain("backgroundColor")
  })
})

describe("CreditCardRows", () => {
  it("é compartilhado pelo formulário de lançamento", () => {
    expect(lerFonte("src/components/transactions/transaction-form-fields.tsx")).toContain("export function CreditCardRows")
  })
})
