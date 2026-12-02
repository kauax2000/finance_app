import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import type { CartaoDaLista } from "@/lib/credit-cards/lista"
import { resumoDosCartoes } from "@/lib/credit-cards/lista"
import type { CreditCard } from "@/lib/supabase"
import { lerFonte, semComentarios } from "@/test/fonte"

import { CartaoDaGrade, CartoesGrade, CartoesTotais } from "./cartao-da-grade"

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
    faturas: [{ amount_estimated: 2184.3, due_date_ymd: "2026-12-04", statement_close_date_ymd: "2026-11-27" }] as CartaoDaLista["faturas"],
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
const tela = (somenteLeitura = false) => limpa(renderToStaticMarkup(h(CartoesGrade, { lista, somenteLeitura })))
const totais = () => limpa(renderToStaticMarkup(h(CartoesTotais, { lista, resumo: resumoDosCartoes(lista) })))

describe("CartaoDaGrade", () => {
    it("a ficha tem as três linhas: a pagar com selo, fatura aberta e limite", () => {
        const html = grade(nubank)
        expect(html).toContain('data-slot="description-list"')
        expect(html).toContain('data-divided="true"')
        expect(html).toContain("A pagar")
        expect(html).toContain("R$ 2.184,30")
        expect(html).toContain("vence em 3 dias")
        expect(html).toContain("Fatura aberta")
        expect(html).toMatch(/fecha 27\/\d{2}/)
        expect(html).toContain("R$ 1.150,00")
        expect(html).toContain("R$ 3.905,70 livres de R$ 8.000,00")
        expect(html).toContain('data-slot="limit-bar"')
    })

    it("sem fatura fechada: nada a pagar, sem selo", () => {
        const ficha = grade({ ...nubank, faturas: [] }).split('data-slot="description-list"')[1]
        expect(ficha).toContain("nada a pagar")
        expect(ficha).not.toContain("vence em 3 dias")
    })

    it("sem limite: não cadastrado, sem barra", () => {
        const html = grade({ ...nubank, limite: null })
        expect(html).toContain("não cadastrado")
        expect(html).not.toContain('data-slot="limit-bar"')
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
        expect(html).not.toMatch(/dispon[ií]vel|livres/)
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

    it("é o cartão da grade de Assinaturas: casco com borda que realça no cursor, sem sombra", () => {
        const fonte = semComentarios(lerFonte("src/components/credit-cards/cartao-da-grade.tsx"))
        expect(fonte).toContain('className="grid gap-3 md:grid-cols-2 lg:grid-cols-3"')
        const link = grade(nubank).match(/<a [^>]*>/)![0]
        expect(link).toContain('data-slot="card"')
        expect(link).toContain("hover:border-foreground/20")
        expect(link).toContain("hover:shadow-none")
        expect(link).toContain("focus-visible:ring-3")
        expect(grade(nubank)).toContain('data-slot="card-content"')
    })

    it("só o inativo tem selo de estado", () => {
        expect(grade(nubank)).not.toContain("Ativo")
        expect(grade(inativo)).toContain("Inativo")
    })
})

describe("CartoesGrade", () => {
    it("o tracejado Adicionar cartão só existe com onAdicionar", () => {
        expect(tela()).not.toContain("Adicionar cartão")
        const html = limpa(renderToStaticMarkup(h(CartoesGrade, { lista, somenteLeitura: false, onAdicionar: () => {} })))
        expect(html).toContain("Adicionar cartão")
        expect(html).toContain('data-variant="dashed"')
        expect(html).toMatch(/<button[^>]*type="button"/)
    })

    it("os totais moram na faixa do cabeçalho: a pagar, abertas, disponível de limite", () => {
        const html = totais()
        expect(html).toContain('data-slot="page-header-meta"')
        expect(html).toContain("A pagar")
        expect(html).toContain("Faturas abertas")
        expect(html).toContain("Limite disponível de R$ 8.000,00")
        expect(html).toContain("R$ 3.905,70")
    })

    it("a grade não repete os totais", () => {
        expect(tela()).not.toMatch(/Faturas abertas|Limite disponível/)
        expect(tela(true)).not.toContain("<a ")
    })

    it("os inativos ficam no grupo recolhido, com a contagem", () => {
        const [ativos, grupo] = tela().split('data-slot="collapsible"')
        expect(ativos).not.toContain("Velho C6")
        expect(grupo).toContain("Cartões inativos · 1")
        expect(grupo).toContain('data-state="closed"')
        expect(grupo).toContain("Velho C6")
    })
})
