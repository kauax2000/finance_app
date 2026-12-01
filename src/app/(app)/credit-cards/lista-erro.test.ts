import { describe, expect, it } from "vitest"

import { lerFonte, semComentarios } from "@/test/fonte"

const fonte = semComentarios(lerFonte("src/app/(app)/credit-cards/page-client.tsx"))

describe("lista de cartões: falha da carga", () => {
    it("a consulta que falha sem dado mostra o erro com 'Tentar novamente', antes do vazio", () => {
        const erro = fonte.indexOf("bundleQuery.isError && !bundle")
        expect(erro).toBeGreaterThan(-1)
        // O vazio ("cadastrar") só vem depois: sem dado, a lista não finge que não há cartão.
        expect(erro).toBeLessThan(fonte.indexOf("<CreditCardsEmptyState"))
        const bloco = fonte.slice(erro, erro + 800)
        expect(bloco).toContain('<Alert tone="destructive">')
        expect(bloco).toContain("bundleQuery.refetch()")
        expect(bloco).toContain("Tentar novamente")
    })
})
