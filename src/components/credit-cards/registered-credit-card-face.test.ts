import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { blocoCss, lerFonte, semComentarios } from "@/test/fonte"

import { RegisteredCreditCardFace, type RegisteredCreditCardFaceCard } from "./registered-credit-card-face"

const base = { id: "1", last_four: "3063", is_active: true }

function rosto(card: Partial<RegisteredCreditCardFaceCard> & { name: string; brand: string | null }, showInactiveBadge?: boolean) {
    return renderToStaticMarkup(h(RegisteredCreditCardFace, { card: { ...base, ...card }, showInactiveBadge }))
}

describe("RegisteredCreditCardFace", () => {
    it("Nubank Ultravioleta: banco, tipo, final e a cor do cartão, sem o rosto antigo", () => {
        const html = rosto({ name: "Nubank Ultravioleta", brand: null })
        expect(html).toContain("Nubank")
        expect(html).toContain("Ultravioleta")
        expect(html).toContain("3063")
        expect(html).toContain("--c1:#2a0f45")
        expect(html).not.toContain("Validade")
        expect(html).not.toContain("font-mono")
        expect(html).not.toContain("•••• ••••")
    })

    it("Bradesco Visa Infinite: preto neutro, e a versão só no lockup do Visa", () => {
        const html = rosto({ name: "Bradesco Visa Infinite", brand: null })
        expect(html).toContain("--c1:#111214")
        expect(html).toContain('data-rede="visa"')
        expect(html.match(/Infinite/g)).toHaveLength(1)
    })

    it("a bandeira salva manda", () => {
        const html = rosto({ name: "Nubank", brand: "Visa" })
        expect(html).toContain('data-rede="visa"')
        expect(html).not.toContain('data-rede="mc"')
    })

    it("nome livre aparece e fica sem bandeira", () => {
        const html = rosto({ name: "Meu cartão", brand: null })
        expect(html).toContain("Meu cartão")
        expect(html).not.toContain("data-rede")
    })

    it("o selo Inativo continua", () => {
        expect(rosto({ name: "Nubank", brand: null, is_active: false }, true)).toContain("Inativo")
    })
})

describe("o CSS do rosto (fonte)", () => {
    const css = semComentarios(lerFonte("src/app/globals.css"), "bloco")
    const bloco = blocoCss(lerFonte("src/app/globals.css"), "/* Rosto do cartão */", "/* Fim do rosto do cartão */")

    it("gravado E2+ e o vidro fosco", () => {
        expect(bloco).toContain("rgba(255,255,255,.86)")
        expect(bloco).toContain("0 -.6px 0")
        expect(bloco).toContain("blur(48px)")
    })

    it("o rosto é o mesmo nos dois temas: nenhum backdrop-filter dentro de .dark", () => {
        expect(css).not.toMatch(/\.dark[^{}]*\.rosto[^{}]*\{[^}]*backdrop-filter/)
        expect(bloco).not.toContain(".dark")
    })

    it("o banco trunca", () => {
        expect(bloco).toMatch(/\.rosto-banco\s*\{[^}]*text-overflow:\s*ellipsis/)
    })
})

describe("as fontes do rosto (fonte)", () => {
    it("layout carrega Sora e Inter Tight", () => {
        const layout = lerFonte("src/app/layout.tsx")
        expect(layout).toContain("Sora")
        expect(layout).toContain("Inter_Tight")
    })
})
