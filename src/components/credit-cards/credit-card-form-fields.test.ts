import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { readFileSync } from "node:fs"
import { describe, expect, it, vi } from "vitest"
import {
    CreditCardBillingFields,
    CreditCardCardFields,
    CreditCardFormFields,
    formatarValidade,
    POR_QUE_O_FINAL,
    type CreditCardFormFieldsProps,
} from "@/components/credit-cards/credit-card-form-fields"

vi.mock("@/lib/supabase", () => ({ supabase: {} }))

const noop = () => {}

function render(over: Partial<CreditCardFormFieldsProps> = {}): string {
    return renderToStaticMarkup(
        createElement(CreditCardFormFields, {
            formKey: "t",
            idPrefix: "t",
            name: "",
            onNameChange: noop,
            lastFour: "",
            onLastFourChange: noop,
            brand: null,
            onBrandChange: noop,
            closingDay: "",
            onClosingDayChange: noop,
            dueDay: "",
            onDueDayChange: noop,
            creditLimit: "",
            onCreditLimitChange: noop,
            expiryMonth: "",
            onExpiryMonthChange: noop,
            expiryYear: "",
            onExpiryYearChange: noop,
            ...over,
        })
    )
}

function checkedLabels(html: string): string[] {
    return [...html.matchAll(/<button[^>]*role="radio"[^>]*>/g)]
        .filter((m) => m[0].includes('aria-checked="true"'))
        .map((m) => m[0])
}

describe("CreditCardFormFields", () => {
    it("a frase do final existe antes do foco, só para o leitor de tela", () => {
        const html = render()
        expect(html).toContain(POR_QUE_O_FINAL)
        expect(html).toMatch(/id="t-last-four-why"[^>]*class="[^"]*sr-only|class="[^"]*sr-only[^"]*"[^>]*id="t-last-four-why"/)
    })

    it("o cadeado da frase tem corpo próprio (size-4)", () => {
        const html = render()
        expect(html).toMatch(/<svg[^>]*class="[^"]*size-4[^"]*"[^>]*aria-hidden="true"|<svg[^>]*aria-hidden="true"[^>]*class="[^"]*size-4/)
    })

    it("o campo Final cita a frase no aria-describedby, junto da própria ajuda", () => {
        const html = render()
        expect(html).toMatch(
            /id="t-last-four"[^>]*aria-describedby="[^"]*t-last-four-why|aria-describedby="[^"]*t-last-four-why[^"]*"[^>]*id="t-last-four"/
        )
    })

    it("a frase aparece no primeiro foco e não some no blur", () => {
        const fonte = readFileSync("src/components/credit-cards/credit-card-form-fields.tsx", "utf8")
        expect(fonte).toMatch(/onFocus=\{\(\) => setFinalExplicado\(true\)\}/)
        expect(fonte).not.toMatch(/setFinalExplicado\(false\)/)
        expect(fonte).toContain("disclosure-reveal")
    })

    it("tem o cartão ao vivo em cima, os grupos O cartão e A fatura, e não pede o número", () => {
        const html = render({
            name: "Nubank Roxinho",
            lastFour: "4821",
            brand: "Mastercard",
            expiryMonth: "08",
            expiryYear: "2032",
        })
        expect(html.toLowerCase()).toContain("nubank roxinho")
        expect(html).toContain("4821")
        expect(html.indexOf('data-slot="field-set"')).toBeGreaterThan(html.indexOf("4821"))
        expect(html).toMatch(/<legend[^>]*class="[^"]*sr-only[^"]*"[^>]*>O cartão</)
        expect(html).toContain(">A fatura<")
        expect(html).toContain("Últimos 4 dígitos")
        expect(html).toContain('placeholder="MM/AA"')
        expect(html).toContain('value="08/32"')
        expect(html).not.toContain("Número do cartão")
        expect(html).not.toContain("Entenda o ciclo")
    })

    it("as bandeiras são chips de escolha única, com a escolhida marcada", () => {
        const html = render({ brand: "Mastercard" })
        for (const r of ["Visa", "Mastercard", "Elo", "Amex", "Hipercard", "Outra"]) {
            expect(html).toContain(`>${r}<`)
        }
        const marcados = checkedLabels(html)
        expect(marcados).toHaveLength(1)
        expect(marcados[0]).toContain('value="Mastercard"')
    })

    it("bandeira salva fora da lista marca Outra", () => {
        const marcados = checkedLabels(render({ brand: "Cabal" }))
        expect(marcados).toHaveLength(1)
        expect(marcados[0]).toContain('value="Bandeira não identificada"')
    })

    it("vazio não quebra: Nome do cartão, 0000 e nenhuma bandeira marcada", () => {
        const html = render()
        expect(html).toContain("Nome do cartão")
        expect(html).toContain("0000")
        expect(checkedLabels(html)).toHaveLength(0)
    })
})

describe("CreditCardFormFields: nome livre", () => {
    it("o Nome é um campo de digitar com rótulo, id, valor e placeholder", () => {
        const html = render({ name: "Nubank" })
        expect(html).toContain(">Nome do cartão<")
        expect(html).toContain('id="t-name"')
        expect(html).toContain('value="Nubank"')
        expect(html).not.toContain('data-slot="combobox')
        expect(html).toContain('placeholder="Ex.: Nubank Roxinho"')
    })

    it("o nome não abre lista e só preenche a bandeira quando ela está vazia", () => {
        const src = readFileSync(
            "src/components/credit-cards/credit-card-form-fields.tsx",
            "utf8"
        )
        expect(src).not.toContain("sugerir(")
        expect(src).not.toContain("Combobox")
        expect(src).toMatch(/!brand[\s\S]{0,120}bandeiraDoNome\(|bandeiraDoNome\([\s\S]{0,120}!brand/)
        expect(src).toMatch(/onBrandChange\(/)
    })
})

describe("formatarValidade", () => {
    it.each([
        ["0832", "08/32", "08", "2032"],
        ["08/32", "08/32", "08", "2032"],
        ["1", "1", "1", ""],
        ["abc", "", "", ""],
        ["123456", "12/34", "12", "2034"],
        ["083", "08/3", "08", "3"],
    ])("%s", (raw, texto, mes, ano) => {
        expect(formatarValidade(raw)).toEqual({ texto, mes, ano })
    })
})

describe("as duas metades", () => {
    it("CreditCardCardFields: o cartão e os campos dele, sem a fatura", () => {
        const html = renderToStaticMarkup(createElement(CreditCardCardFields, {
            idPrefix: "t", name: "Nubank Roxinho", onNameChange: noop, lastFour: "4821", onLastFourChange: noop,
            brand: null, onBrandChange: noop, expiryMonth: "", onExpiryMonthChange: noop, expiryYear: "", onExpiryYearChange: noop,
        }))
        expect(html).toContain("Nubank Roxinho")
        expect(html).toContain('id="t-last-four"')
        expect(html).toContain("Bandeira")
        expect(html).not.toContain("Fecha no dia")
        expect(html).not.toContain("Limite")
    })

    it("CreditCardBillingFields: a fatura e o limite, sem o cartão", () => {
        const html = renderToStaticMarkup(createElement(CreditCardBillingFields, {
            idPrefix: "t", closingDay: "", onClosingDayChange: noop, dueDay: "", onDueDayChange: noop,
            creditLimit: "", onCreditLimitChange: noop,
        }))
        expect(html).toContain("Fecha no dia")
        expect(html).toContain("Vence no dia")
        expect(html).toContain("Limite")
        expect(html).not.toContain("Bandeira")
        expect(html).not.toContain('id="t-name"')
    })

    it("CreditCardFormFields continua sendo as duas metades, na mesma ordem", () => {
        const html = render()
        expect(html.indexOf("Bandeira")).toBeLessThan(html.indexOf("Fecha no dia"))
    })
})
