import { describe, expect, it } from "vitest"

import { lerFonte, semComentarios } from "@/test/fonte"
import { emRepouso, MOLA, passoDaMola, type AlvoDaMola, type EstadoDaMola } from "./credit-card-face-tilt"

const repouso: EstadoDaMola = { rx: 0, ry: 0, vrx: 0, vry: 0, px: 0.5, py: 0.3, lift: 0 }
const alvo: AlvoDaMola = { rx: 10, ry: -10, px: 1, py: 0, lift: 1 }

describe("mola da inclinação", () => {
    it("converge ao alvo em 400 passos e fica em repouso", () => {
        let s = repouso
        for (let i = 0; i < 400; i++) s = passoDaMola(s, alvo)
        expect(Math.abs(s.rx - 10)).toBeLessThan(0.01)
        expect(Math.abs(s.ry + 10)).toBeLessThan(0.01)
        expect(emRepouso(s, alvo)).toBe(true)
        expect(emRepouso(repouso, alvo)).toBe(false)
    })

    it("o overshoot fica limitado", () => {
        let s = repouso
        for (let i = 0; i < 400; i++) {
            s = passoDaMola(s, alvo)
            expect(Math.abs(s.rx)).toBeLessThanOrEqual(MOLA.maxDeg * 1.25)
            expect(Math.abs(s.ry)).toBeLessThanOrEqual(MOLA.maxDeg * 1.25)
        }
    })
})

describe("CreditCardFaceTilt (fonte)", () => {
    const fonte = semComentarios(lerFonte("src/components/credit-cards/credit-card-face-tilt.tsx"))

    it("publica variáveis por ref, sem estado por quadro", () => {
        expect(fonte).not.toContain("setTilt")
        expect(fonte).toContain('setProperty("--lift"')
        expect(fonte).toContain("prefers-reduced-motion")
        expect(fonte).toContain("ehCursor")
    })
})
