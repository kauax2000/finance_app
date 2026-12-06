import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

import type { VirtualCreditCardBill } from "@/lib/bills/credit-card-bill-projector"
import type { CartaoDaLista } from "@/lib/credit-cards/lista"
import type { GastoDosCartoes, MesDaSerie } from "@/lib/credit-cards/painel"
import type { CreditCard } from "@/lib/supabase"
import { localYmdFromDate } from "@/lib/transaction-date"
import { lerFonte, semComentarios } from "@/test/fonte"

vi.mock("@/components/workspace-provider", () => ({ useWorkspace: () => ({ currentWorkspaceId: "ws-1" }) }))
vi.mock("@/components/providers", () => ({ useAuth: () => ({ user: { id: "u-1" } }) }))
vi.mock("@/lib/supabase", () => ({ supabase: {} }))
vi.mock("@/lib/bills/pay-bill-flow", () => ({ executePayBillFlow: vi.fn() }))
vi.mock("@/lib/toast", () => ({ toastError: vi.fn(), toastSuccess: vi.fn(), toastInfo: vi.fn() }))

import { CartoesResumoTelefone } from "./cartoes-resumo-telefone"

function cartao(id: string, name: string, credit_limit: number | null) {
    return { id, name, last_four: "0000", credit_limit, is_active: true } as CreditCard
}

function fatura(due: string): VirtualCreditCardBill {
    return {
        kind: "credit_card_invoice",
        id: "virtual-cc:nu:2026-10-20",
        workspace_id: "ws-1",
        credit_card_id: "nu",
        cardName: "Nubank",
        last_four: "0000",
        due_date_ymd: due,
        statement_close_date_ymd: "2026-10-20",
        amount_estimated: 1234.5,
        alreadyPaid: false,
    }
}

const base: CartaoDaLista = {
    card: cartao("nu", "Nubank", 8000),
    faturas: [],
    estagio: null,
    principal: { rotulo: "", valor: 0, selo: null },
    limite: { limite: 8000, disponivel: 5000, segmentos: { fechada: 1000, aberta: 1000, parcelas: 1000 }, usoPct: 37 },
    aberta: 0,
    inativo: false,
    semCompras: false,
}
const semLimite = (id: string, name: string): CartaoDaLista => ({ ...base, card: cartao(id, name, null), limite: null })

const GASTO: GastoDosCartoes = { atual: 7443.37, anterior: 4500, variacao: 0.65, ymAnterior: "2026-11", fechaAteYmd: "2026-12-20" }
const SERIE = [
    { ym: "2026-10", rotulo: "out", valor: 800, aberta: false },
    { ym: "2026-11", rotulo: "nov", valor: 900, aberta: true },
] as MesDaSerie[]

const limpa = (html: string) => html.replace(/[\u00a0\u202f]/g, " ")
const tela = (p: { lista?: CartaoDaLista[]; gasto?: GastoDosCartoes; serie?: MesDaSerie[] } = {}) =>
    limpa(
        renderToStaticMarkup(
            h(CartoesResumoTelefone, {
                lista: p.lista ?? [base],
                gasto: p.gasto ?? GASTO,
                serie: p.serie ?? SERIE,
                onPago: async () => {},
            }),
        ),
    )
const emBreve = () => {
    const d = new Date()
    d.setDate(d.getDate() + 2)
    return localYmdFromDate(d)
}
/** O HTML sem `aria-label`, `title`, o `sr-only` e a linha da `LimitBar` que o par esconde: o que se vê na tela. */
const visivel = (html: string) =>
    html
        .replace(/(aria-label|title)="[^"]*"/g, "")
        .replace(/<span class="sr-only">[^<]*<\/span>/g, "")
        .replace(/<p[^>]*data-slot="limit-bar-text"[\s\S]*?<\/p>/g, "")

describe("CartoesResumoTelefone", () => {
    it("sem carrossel", () => {
        const html = tela()
        expect(html).not.toContain('data-slot="carousel"')
        for (const t of ["Fatura a pagar", "Limite livre", "Em aberto"]) expect(html).toContain(t)
    })

    it("fatura vence em breve: badge com o prazo, Já paguei e Ver fatura", () => {
        const html = tela({ lista: [{ ...base, faturas: [fatura(emBreve())] }] })
        expect(html).toMatch(/data-slot="badge"[^>]*>vence em/)
        expect(html).toContain("bg-warning-muted")
        expect(html).toContain(">Já paguei<")
        expect(html).toContain(">Ver fatura<")
        expect(html).toContain('href="/credit-cards/nu?fatura=2026-10-20"')
        expect(html).toContain("Nubank")
    })

    it("vencida: badge e valor de perigo", () => {
        const html = tela({ lista: [{ ...base, faturas: [fatura("2020-01-01")] }] })
        expect(html).toMatch(/data-slot="badge"[^>]*>venceu/)
        expect(html).toContain("bg-destructive-muted")
        expect(html).toMatch(/money-display[^>]*text-destructive/)
    })

    it("sem fatura: Em dia, sem botões e sem badge", () => {
        const html = tela()
        expect(html).toContain("Em dia")
        expect(html).not.toContain("Já paguei")
        expect(html).not.toContain("Ver fatura")
        expect(html).not.toContain('data-slot="badge"')
    })

    it("+N faturas continua como link", () => {
        const html = tela({ lista: [{ ...base, faturas: [fatura("2026-11-01"), { ...fatura("2026-12-10"), id: "x" }] }] })
        expect(html).toContain("<span>+1 fatura</span>")
        expect(html).toContain('href="/bills?modo=pendentes"')
    })

    it("par sem centavos", () => {
        const html = tela()
        expect(html).toContain("R$ 5.000")
        expect(html).toContain("R$ 7.443")
        expect(visivel(html)).not.toContain("7.443,37")
        expect(visivel(html)).not.toContain("5.000,00")
        // O leitor de tela ouve o valor cheio; o arredondado é só visual.
        expect(html).toContain('<span class="sr-only">R$ 7.443,37</span>')
        expect(html).toContain('<span class="sr-only">R$ 5.000,00</span>')
        expect(html).toMatch(/data-slot="money-display"[^>]*aria-hidden="true"[^>]*>R\$ 7\.443</)
        // A linha "R$ X disponível de R$ Y" da barra repetiria o valor com centavos: o par a esconde.
        expect(html).toContain("[&amp;&gt;[data-slot=limit-bar-text]]:hidden")
    })

    it("a linha que o par esconde ainda é filha direta da LimitBar com o mesmo data-slot", () => {
        // O par cala a linha por `[&>[data-slot=limit-bar-text]]:hidden`: renomear ou aninhar a linha quebra isso.
        const fonte = semComentarios(lerFonte("src/components/ui/limit-bar.tsx"))
        expect(fonte).toMatch(/<div data-slot="limit-bar"[\s\S]*?<\/div>\s*<p[^>]*data-slot="limit-bar-text"/)
        const html = tela()
        expect(html).toMatch(/<div data-slot="limit-bar"[^>]*>(?:<div[\s\S]*?<\/div>)<p[^>]*data-slot="limit-bar-text"/)
    })

    it("um cartão sem limite: cadastrar abre o diálogo", () => {
        const html = tela({ lista: [base, semLimite("itau", "Itaú")] })
        expect(html).toContain("1 cartão sem limite · ")
        expect(html).toContain(">cadastrar<")
        expect(html).not.toContain('aria-haspopup="menu"')
    })

    it("dois sem limite: cadastrar é gatilho de menu", () => {
        const html = tela({ lista: [base, semLimite("itau", "Itaú"), semLimite("c6", "C6")] })
        expect(html).toContain("2 cartões sem limite · ")
        expect(html).toContain(">cadastrar<")
        expect(html).toContain('aria-haspopup="menu"')
    })

    it("nenhum com limite: traço, sem barra", () => {
        const html = tela({ lista: [semLimite("itau", "Itaú")] })
        expect(html).toContain("Nenhum com limite")
        expect(html).toContain(">cadastrar<")
        expect(html).not.toContain('data-slot="limit-bar"')
    })

    it("com limite: a barra aparece", () => {
        expect(tela()).toContain('data-slot="limit-bar"')
    })

    it("gasto com meses: barrinhas e frase da comparação no tom dela", () => {
        const html = tela()
        expect(html).toContain('data-slot="chart"')
        expect(html).toContain("65% acima de nov.")
        expect(html).toContain("text-warning-muted-foreground")
    })

    it("gasto sem meses: sem barrinhas", () => {
        expect(tela({ serie: [] })).not.toContain('data-slot="chart"')
    })

    it("sem frase de comparação: fecham até DD/MM", () => {
        const html = tela({ gasto: { ...GASTO, atual: 0, anterior: 0, variacao: null } })
        expect(html).toContain("fecham até 20/12")
    })

    it("valores do par não vazam", () => {
        const html = tela()
        const par = html.match(/class="grid grid-cols-2[^"]*">([\s\S]*)$/)?.[1] ?? ""
        expect(par.match(/data-slot="card"[^>]*class="[^"]*\bmin-w-0\b/g)).toHaveLength(2)
        expect(par.match(/data-slot="money-display"[^>]*class="[^"]*\btruncate\b/g)).toHaveLength(2)
    })
})
