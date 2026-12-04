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

    it("bandeira não identificada conta como vazia: o nome deduz", () => {
        expect(rosto({ name: "Nubank", brand: "Bandeira não identificada" })).toContain('data-rede="mc"')
    })

    it("Mastercard de tipo premium fica cinza", () => {
        expect(rosto({ name: "Itaú Personnalité Mastercard", brand: null })).toContain("data-cinza")
    })

    it("as outras bandeiras levam o logo oficial", () => {
        const amex = rosto({ name: "Meu cartão", brand: "American Express" })
        expect(amex).toContain("data-logo")
        expect(amex).toContain('viewBox="0 103 780 294"')
        expect(rosto({ name: "Meu cartão", brand: "Elo" })).toContain('viewBox="62 123 657 253"')
        expect(rosto({ name: "Meu cartão", brand: "JCB" })).toContain('viewBox="138 53 504 393"')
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
        expect(bloco).toContain("rgba(255,255,255,.07)")
        expect(bloco).toContain("calc(140deg + var(--tx, 0) * 50deg - var(--ty, 0) * 35deg)")
    })

    it("o rosto é o mesmo nos dois temas: nenhum backdrop-filter dentro de .dark", () => {
        expect(css).not.toMatch(/\.dark[^{}]*\.rosto[^{}]*\{[^}]*backdrop-filter/)
        expect(bloco).not.toContain(".dark")
    })

    it("o rosto pequeno (172px) segue legível: o final e as marcas têm piso que o md não alcança", () => {
        expect(bloco).toContain("--rosto-u: max(1cqw, 3.125px)")
        // 3.2 × 3,125px = 10px de final no mínimo; a 320px (o md) o 1cqw vence.
        expect(bloco).toMatch(/\.rosto-final\s*\{[^}]*font-size:\s*calc\(3\.2 \* var\(--rosto-u\)\)/)
        expect(bloco).toMatch(/\.rosto-iniciais\s*\{[^}]*font-size:\s*calc\([\d.]+ \* var\(--rosto-u\)\)/)
        expect(bloco).toMatch(/\.rosto-rede\[data-logo\] svg\s*\{[^}]*height:\s*calc\([\d.]+ \* var\(--rosto-u\)\)/)
        expect(bloco).toMatch(/@container \(max-width: 220px\)\s*\{\s*\.rosto-tipo, \.rosto-versao, \.rosto-regra \{ display: none; \}/)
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
