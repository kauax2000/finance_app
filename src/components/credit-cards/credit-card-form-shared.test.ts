import { describe, expect, it } from "vitest"

import { acaoDoEnvio } from "@/components/credit-cards/credit-card-form-shared"

describe("acaoDoEnvio", () => {
    const ok = { name: "Nubank Roxinho", lastFour: "4821", brand: "mastercard", expiryMonth: "08", expiryYear: "2031" }
    it("etapa 1 válida avança, nunca salva", () => {
        expect(acaoDoEnvio(0, ok)).toEqual({ acao: "avancar" })
    })
    it("etapa 1 sem bandeira: o erro de hoje", () => {
        expect(acaoDoEnvio(0, { ...ok, brand: null })).toEqual({ acao: "erro", message: "Escolha a bandeira do cartão." })
    })
    it("etapa 1 com validade inválida para antes da fatura", () => {
        expect(acaoDoEnvio(0, { ...ok, expiryMonth: "13", expiryYear: "2030" })).toEqual({ acao: "erro", message: "Mês de validade deve ser entre 1 e 12." })
    })
    it("etapa 1 com final incompleto", () => {
        expect(acaoDoEnvio(0, { ...ok, lastFour: "48" })).toEqual({ acao: "erro", message: "Informe os 4 últimos dígitos do cartão." })
    })
    it("etapa 1 com nome só de espaços", () => {
        expect(acaoDoEnvio(0, { ...ok, name: "   " })).toEqual({ acao: "erro", message: "Dê um nome ao cartão." })
    })
    it("etapa 2 salva", () => {
        expect(acaoDoEnvio(1, ok)).toEqual({ acao: "salvar" })
    })
})
