import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import type { CartaoDaLista } from "@/lib/credit-cards/lista"
import { resumoDosCartoes } from "@/lib/credit-cards/lista"
import type { CreditCard } from "@/lib/supabase"
import { lerFonte, semComentarios } from "@/test/fonte"

import { CartaoDaGrade, CartoesGrade } from "./cartao-da-grade"

/** Os cartões do protótipo (`docs/design/cartoes/layout-opcoes-6.html`), montados à mão. */
function cartao(id: string, name: string, last_four: string, is_active = true) {
    return {
        id,
        workspace_id: "ws-1",
        user_id: "u-1",
        name,
        last_four,
        brand: "visa",
        closing_day: 27,
        due_day: 4,
        credit_limit: 8000,
        is_active,
        created_at: "",
        updated_at: "",
    } as CreditCard
}

const nubank: CartaoDaLista = {
    card: cartao("nu", "Nubank Roxinho", "4821"),
    faturas: [],
    estagio: "vence_em_breve",
    principal: { rotulo: "A pagar · vence 4 dez", valor: 2184.3, selo: { texto: "vence em 3 dias", tom: "ambar" } },
    limite: { limite: 8000, disponivel: 3905.7, segmentos: { fechada: 2184.3, aberta: 1150, parcelas: 760 }, usoPct: 51.2 },
    aberta: 1150,
    inativo: false,
}

const semLimite: CartaoDaLista = {
    ...nubank,
    card: cartao("itau", "Itaú Azul", "0912"),
    principal: { rotulo: "Aberta · fecha 20 dez", valor: 1240, selo: { texto: "anterior paga", tom: "verde" } },
    limite: null,
}

const inativo: CartaoDaLista = {
    ...semLimite,
    card: cartao("velho", "Velho C6", "1111", false),
    principal: { rotulo: "Aberta · fecha 5 dez", valor: 0, selo: null },
    inativo: true,
}

// O `Intl` separa "R$" do número com espaço rígido.
const limpa = (html: string) => html.replace(/[\u00a0\u202f]/g, " ")
const grade = (item: CartaoDaLista, somenteLeitura = false) =>
    limpa(renderToStaticMarkup(h(CartaoDaGrade, { item, somenteLeitura })))
const lista = [nubank, semLimite, inativo]
const tela = (somenteLeitura = false) =>
    limpa(renderToStaticMarkup(h(CartoesGrade, { lista, resumo: resumoDosCartoes(lista), somenteLeitura })))

describe("CartaoDaGrade", () => {
    it("a legenda do Nubank mostra rótulo, valor, selo e o disponível", () => {
        const html = grade(nubank)
        expect(html).toContain("A pagar · vence 4 dez")
        expect(html).toContain("R$ 2.184,30")
        expect(html).toContain("vence em 3 dias")
        expect(html).toContain("R$ 3.905,70 disponível")
        expect(html).toContain('data-slot="limit-bar"')
    })

    it("o cartão e a legenda são um link só, com nome acessível próprio", () => {
        const html = grade(nubank)
        expect(html.match(/<a /g)).toHaveLength(1)
        expect(html).toContain('href="/credit-cards/nu"')
        expect(html).toContain(
            'aria-label="Abrir cartão Nubank Roxinho, final 4821. A pagar · vence 4 dez, vence em 3 dias, R$ 2.184,30. R$ 3.905,70 disponível de R$ 8.000,00."',
        )
    })

    it("cartão sem limite não tem a barra", () => {
        const html = grade(semLimite)
        expect(html).not.toContain('data-slot="limit-bar"')
        expect(html).not.toMatch(/dispon[ií]vel/)
        expect(html).toContain("anterior paga")
    })

    it("o convidado lê o cartão sem link e sem barra", () => {
        const html = grade(nubank, true)
        expect(html).not.toContain("<a ")
        expect(html).not.toContain("href=")
        expect(html).not.toContain('data-slot="limit-bar"')
        expect(html).toContain("R$ 2.184,30")
    })

    it("o convidado sem valor (lista neutra) não mostra dinheiro nem selo", () => {
        const neutro: CartaoDaLista = {
            ...nubank,
            faturas: [],
            estagio: null,
            principal: { rotulo: "Aberta · fecha 27 dez", valor: null, selo: null },
            limite: null,
            aberta: 0,
        }
        const html = grade(neutro, true)
        expect(html).toContain("Aberta · fecha 27 dez")
        expect(html).not.toContain("R$")
        expect(html).not.toContain('data-slot="badge"')
    })

    it("no hover sobe só o rosto: o cartão invisível não ganha sombra", () => {
        const fonte = semComentarios(lerFonte("src/components/credit-cards/cartao-da-grade.tsx"))
        expect(fonte).toMatch(/interactive asChild[^>]*className="group [^"]*hover:shadow-none/)
        expect(fonte).toMatch(/<div className="[^"]*group-hover:-translate-y-1[^"]*">\s*<CreditCardFaceTilt/)
        expect(fonte).not.toContain("group-active:")
        // O `cn` do Card tira a sombra do `interactive`; o anel de foco fica.
        const link = grade(nubank).match(/<a [^>]*>/)![0]
        expect(link).not.toContain("hover:shadow-md")
        expect(link).toContain("hover:shadow-none")
        expect(link).toContain("focus-visible:ring-3")
    })

    it("só o inativo tem selo de estado", () => {
        expect(grade(nubank)).not.toContain("Ativo")
        expect(grade(inativo)).toContain("Inativo")
    })
})

describe("CartoesGrade", () => {
    it("a linha de totais: a pagar, disponível de limite, abertas", () => {
        const html = tela().split('data-slot="collapsible"')[0]
        expect(html).toContain("A pagar")
        expect(html).toContain("Disponível")
        expect(html).toContain("R$ 3.905,70")
        expect(html).toContain("de R$ 8.000,00")
        expect(html).toContain("Abertas")
    })

    it("o convidado não vê a linha de totais", () => {
        const html = tela(true)
        expect(html).not.toMatch(/Disponível|Abertas/)
        expect(html).not.toContain("<a ")
    })

    it("os inativos ficam no grupo recolhido, com a contagem", () => {
        const [ativos, grupo] = tela().split('data-slot="collapsible"')
        expect(ativos).not.toContain("Velho C6")
        expect(grupo).toContain("Cartões inativos · 1")
        expect(grupo).toContain('data-state="closed"')
        expect(grupo).toContain("Velho C6")
    })
})
