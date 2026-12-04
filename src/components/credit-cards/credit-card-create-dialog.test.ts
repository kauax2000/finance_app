import { describe, expect, it } from "vitest"
import { lerFonte } from "@/test/fonte"

describe("Novo cartão compartilhado", () => {
  it("a página de Cartões usa o diálogo compartilhado, não uma cópia", () => {
    const src = lerFonte("src/app/(app)/credit-cards/page-client.tsx")
    expect(src).toContain("<CreditCardCreateDialog")
    expect(src).not.toContain("CreditCardFormFields")
    expect(src).not.toContain("handleCreate")
  })
})
