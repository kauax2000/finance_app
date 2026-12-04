import { describe, expect, it } from "vitest"
import { lerFonte, semComentarios } from "@/test/fonte"

describe("lançar com o cartão já escolhido", () => {
    it("o provider aceita cartaoId, passa ao diálogo e solta ao fechar", () => {
        const src = semComentarios(lerFonte("src/components/layout/global-shell-dialogs-provider.tsx"))
        expect(src).toMatch(/cartaoId\?: string/)
        expect(src).toContain("cartaoInicial={createCartao}")
        expect(src).toMatch(/setCreateCartao\(undefined\)/)
    })

    it("o formulário nasce no crédito com o cartão dado, dentro da fotografia", () => {
        const src = semComentarios(lerFonte("src/components/transactions/transaction-form-use.tsx"))
        expect(src).toMatch(/cartaoInicial\s*\?\s*"credit_card"/)
        expect(src).toMatch(/\[active, editingTransaction, kindInicial, initialInstallmentEditScope, cartaoInicial\]/)
    })

    it("com o cartão escolhido, a paleta não abre", () => {
        const src = semComentarios(lerFonte("src/components/transactions/transaction-form-dialog.tsx"))
        expect(src).toMatch(/usarPaleta =[\s\S]*!cartaoInicial/)
    })
})
