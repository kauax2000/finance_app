import { describe, expect, it } from "vitest"
import {
    BANDEIRAS_DO_FORMULARIO,
    CREDIT_CARD_BRAND_UNIDENTIFIED,
    brandForDigits,
    detectCreditCardBrand,
    extractLastFour,
    formatCardNumberGroups,
    isValidCardLength,
    normalizeCardDigits,
    passesLuhn,
    resolveCreditCardForSave,
} from "./credit-card-number"

describe("normalizeCardDigits", () => {
    it("strips non-digits and caps at 19", () => {
        expect(normalizeCardDigits("4111 1111 1111 1111")).toBe("4111111111111111")
        expect(normalizeCardDigits("1".repeat(25))).toHaveLength(19)
    })
})

describe("formatCardNumberGroups", () => {
    it("groups digits in fours", () => {
        expect(formatCardNumberGroups("4111111111111111")).toBe("4111 1111 1111 1111")
    })
})

describe("detectCreditCardBrand", () => {
    it("detects Visa", () => {
        expect(detectCreditCardBrand("4111111111111111")).toBe("Visa")
    })

    it("detects Mastercard (51-55)", () => {
        expect(detectCreditCardBrand("5105105105105100")).toBe("Mastercard")
    })

    it("detects Mastercard (2221-2720)", () => {
        expect(detectCreditCardBrand("2221000000000009")).toBe("Mastercard")
    })

    it("detects American Express", () => {
        expect(detectCreditCardBrand("378282246310005")).toBe("American Express")
    })

    it("detects Elo", () => {
        expect(detectCreditCardBrand("6363680000000006")).toBe("Elo")
    })

    it("detects Hipercard", () => {
        expect(detectCreditCardBrand("6062825624254001")).toBe("Hipercard")
    })

    it("detects Discover", () => {
        expect(detectCreditCardBrand("6011111111111117")).toBe("Discover")
    })

    it("detects Diners Club", () => {
        expect(detectCreditCardBrand("3056930009020004")).toBe("Diners Club")
    })

    it("returns null for unknown BIN", () => {
        expect(detectCreditCardBrand("9999999999999999")).toBeNull()
    })
})

describe("brandForDigits", () => {
    it("falls back to unidentified", () => {
        expect(brandForDigits("9999999999999999")).toBe(
            CREDIT_CARD_BRAND_UNIDENTIFIED
        )
    })
})

describe("resolveCreditCardForSave", () => {
    it("aceita 4 dígitos e a bandeira", () => {
        expect(resolveCreditCardForSave({ lastFour: "4821", brand: "Visa" })).toEqual({ ok: true, lastFour: "4821", brand: "Visa" })
    })
    it("final com menos de 4 dígitos é recusado", () => {
        expect(resolveCreditCardForSave({ lastFour: "48", brand: "Visa" })).toEqual({ ok: false, message: "Informe os 4 últimos dígitos do cartão." })
    })
    it("sem bandeira é recusado", () => {
        expect(resolveCreditCardForSave({ lastFour: "4821", brand: null })).toEqual({ ok: false, message: "Escolha a bandeira do cartão." })
    })
    it("bandeira fora da lista é mantida (cartão antigo)", () => {
        expect(resolveCreditCardForSave({ lastFour: "4821", brand: "Diners Club" })).toMatchObject({ ok: true, brand: "Diners Club" })
    })
    it("as bandeiras do formulário, na ordem, com Outra = não identificada", () => {
        expect(BANDEIRAS_DO_FORMULARIO.map((b) => b.rotulo)).toEqual(["Visa", "Mastercard", "Elo", "Amex", "Hipercard", "Diners", "Discover", "JCB", "UnionPay", "Outra"])
        expect(BANDEIRAS_DO_FORMULARIO.find((b) => b.rotulo === "Amex")!.valor).toBe("American Express")
        expect(BANDEIRAS_DO_FORMULARIO.at(-1)!.valor).toBe(CREDIT_CARD_BRAND_UNIDENTIFIED)
    })
})

describe("passesLuhn", () => {
    it("validates known test PAN", () => {
        expect(passesLuhn("4111111111111111")).toBe(true)
    })

    it("rejects invalid checksum", () => {
        expect(passesLuhn("4111111111111112")).toBe(false)
    })
})

describe("extractLastFour", () => {
    it("returns last four digits", () => {
        expect(extractLastFour("4111111111111111")).toBe("1111")
    })
})

describe("isValidCardLength", () => {
    it("accepts 13-19 digits", () => {
        expect(isValidCardLength("4".repeat(13))).toBe(true)
        expect(isValidCardLength("4".repeat(19))).toBe(true)
        expect(isValidCardLength("4".repeat(12))).toBe(false)
    })
})
