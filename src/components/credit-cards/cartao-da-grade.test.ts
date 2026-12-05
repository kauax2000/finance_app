import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

import { LUZ_FRIA } from "@/lib/cartoes-catalogo"
import type { CartaoDaLista } from "@/lib/credit-cards/lista"
import type { CreditCard } from "@/lib/supabase"
import { lerFonte, semComentarios } from "@/test/fonte"

vi.mock("@/lib/supabase", () => ({ supabase: {} }))
const dialogs = vi.hoisted(() => ({ ctx: { openTransactionCreate: () => {} } as unknown }))
vi.mock("@/components/layout/global-shell-dialogs-provider", () => ({ useGlobalShellDialogsOptional: () => dialogs.ctx }))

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
    faturas: [{ amount_estimated: 2184.3, due_date_ymd: "2026-12-04", statement_close_date_ymd: "2026-11-27" }] as CartaoDaLista["faturas"],
    estagio: "vence_em_breve",
    principal: { rotulo: "A pagar · vence 4 dez", valor: 2184.3, selo: { texto: "vence em 3 dias", tom: "ambar" } },
    limite: { limite: 8000, disponivel: 3905.7, segmentos: { fechada: 2184.3, aberta: 1150, parcelas: 760 }, usoPct: 51.2 },
    aberta: 1150,
    inativo: false,
    semCompras: false,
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

describe("CartaoDaGrade", () => {
    it("a luz atrás do rosto leva a cor do cartão; o preto, uma luz fria; a prata, a do banco", () => {
        const roxo = grade(nubank)
        expect(roxo).toMatch(/data-slot="luz-do-cartao"[^>]*--luz:\s*(?!color-mix)/)
        expect(roxo.indexOf("luz-do-cartao")).toBeLessThan(roxo.indexOf("rosto"))
        const preto = grade({ ...nubank, card: cartao("bra", "Bradesco Visa Infinite", "8231") })
        expect(preto).toContain(`--luz:${LUZ_FRIA}`)
        const prata = grade({ ...nubank, card: cartao("ita", "Itaú Click Platinum", "0912") })
        expect(prata).toMatch(/--luz:\s*#ec7000/i)
        expect(grade(nubank, true)).toContain("luz-do-cartao")
    })

    it("o título é o nome inteiro e o final, acima do rosto; o rosto não repete o nome", () => {
        const html = grade(nubank)
        const titulo = html.indexOf(">Nubank Roxinho<")
        expect(titulo).toBeGreaterThan(-1)
        expect(html).toContain("final 4821")
        expect(html.match(/Nubank Roxinho</g)).toHaveLength(1)
    })

    it("no cursor e no foco, o final dá lugar a \"Ver fatura ›\"; o convidado não tem", () => {
        const html = grade(nubank)
        expect(html).toMatch(/<div[^>]*class="(?:[^"]*\s)?group(?:\s|")/)
        expect(html).toMatch(/aria-hidden="true"[^>]*>Ver fatura/)
        expect(html).toContain("group-hover:opacity-100")
        expect(html).toContain("group-has-[[data-slot=card-link]:focus-visible]:opacity-100")
        expect(html).toContain("final 4821")
        expect(grade(nubank, true)).not.toContain("Ver fatura")
    })

    it("a ficha é uma barra só: disponível e uma linha por trecho com valor", () => {
        const out = grade(nubank)
        expect(out.match(/data-slot="limit-bar"/g)).toHaveLength(1)
        expect(out).toContain("R$ 3.905,70 disponível")
        expect(out.match(/limit-bar-legend-row/g)).toHaveLength(3)
        expect(out).toMatch(/A pagar ·[\s\S]*vence em 3 dias/)
        expect(out).toMatch(/text-warning-muted-foreground[^>]*>vence em 3 dias/)
        expect(out).toMatch(/Aberta · fecha \d{2}\/\d{2}/)
        expect(out).toContain("Parcelas futuras")
        expect(out).not.toContain('data-slot="badge"')
    })

    it("sem limite: a barra é o em aberto, sem parcelas", () => {
        const out = grade({ ...nubank, limite: null })
        expect(out).toContain("sem limite cadastrado")
        expect(out).toContain("em aberto")
        expect(out).not.toContain("Parcelas futuras")
    })

    it("sem limite e sem nada em aberto: Nada em aberto, sem linhas", () => {
        const out = grade({ ...nubank, limite: null, faturas: [], aberta: 0 })
        expect(out).toContain("Nada em aberto")
        expect(out).not.toContain("limit-bar-legend-row")
        expect(out).not.toContain("NaN")
    })

    it("fatura vencida: o selo do rótulo vai ao vermelho", () => {
        const out = grade({ ...nubank, principal: { ...nubank.principal, selo: { texto: "vencida", tom: "vermelho" } } })
        expect(out).toMatch(/text-destructive[^>]*>vencida/)
    })

    it("o cartão e a legenda são um link só, com nome acessível próprio", () => {
        const html = grade(nubank)
        expect(html.match(/<a /g)).toHaveLength(1)
        expect(html).toContain('href="/credit-cards/nu"')
        expect(html).toContain(
            'aria-label="Abrir cartão Nubank Roxinho, final 4821. A pagar · vence 4 dez, vence em 3 dias, R$ 2.184,30. R$ 3.905,70 disponível de R$ 8.000,00."',
        )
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
        const link = grade(nubank).match(/<div [^>]*>/)![0]
        expect(link).toContain('data-slot="card"')
        expect(link).toContain("hover:border-foreground/20")
        expect(link).toContain("hover:shadow-none")
        expect(link).toContain("[data-slot=card-link]:focus-visible]:ring-3")
        expect(grade(nubank)).toContain('data-slot="card-content"')
    })

    it("só o inativo tem selo de estado", () => {
        expect(grade(nubank)).not.toContain("Ativo")
        expect(grade(inativo)).toContain("Inativo")
    })
})

describe("CartoesGrade", () => {
    it("não tem o tracejado Adicionar cartão, com ou sem somenteLeitura", () => {
        for (const html of [tela(false), tela(true)]) {
            expect(html).not.toContain("Adicionar cartão")
            expect(html).not.toContain('data-variant="dashed"')
        }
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

    describe("cartão sem compras", () => {
        const vazio: CartaoDaLista = { ...nubank, faturas: [], limite: null, aberta: 0, semCompras: true }

        it("sem limite: dois passos clicáveis no lugar da barra", () => {
            const html = grade(vazio)
            expect(html).toContain("Lançar a primeira compra")
            expect(html).toContain("Para a fatura começar a contar")
            expect(html).toContain("Cadastrar o limite")
            expect(html).toContain("Para ver quanto ainda dá para gastar")
            expect(html).not.toContain("?editar=1")
            expect(html).toMatch(/<button[^>]*type="button"[^>]*>[\s\S]*Cadastrar o limite/)
            expect(html).not.toContain('data-slot="limit-bar"')
        })

        it("com limite: o passo do limite fica feito, riscado e sem link", () => {
            const html = grade({ ...vazio, limite: nubank.limite })
            expect(html).toContain("Cadastrar o limite")
            expect(html).not.toContain("Para ver quanto ainda dá para gastar")
            expect(html).not.toContain("?editar=1")
            expect(html).toContain("line-through")
        })

        it("com compras: a barra de sempre", () => {
            const html = grade(nubank)
            expect(html).toContain('data-slot="limit-bar"')
            expect(html).not.toContain("Lançar a primeira compra")
        })

        it("sem o contexto dos diálogos, o passo de lançar some e o do limite fica", () => {
            dialogs.ctx = null
            try {
                const html = grade(vazio)
                expect(html).not.toContain("Lançar a primeira compra")
                expect(html).toContain("Cadastrar o limite")
            } finally {
                dialogs.ctx = { openTransactionCreate: () => {} }
            }
        })

        it("o convidado não vê os passos", () => {
            expect(grade(vazio, true)).not.toContain("Lançar a primeira compra")
        })

        it("o cartão usa o CardLink", () => {
            expect(semComentarios(lerFonte("src/components/credit-cards/cartao-da-grade.tsx"))).toContain("CardLink")
        })
    })
})
