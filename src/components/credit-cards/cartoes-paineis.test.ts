import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { VirtualCreditCardBill } from "@/lib/bills/credit-card-bill-projector"
import type { CartaoDaLista } from "@/lib/credit-cards/lista"
import { resumoDosCartoes } from "@/lib/credit-cards/lista"
import type { GastoDosCartoes } from "@/lib/credit-cards/painel"
import type { CreditCard } from "@/lib/supabase"
import { localYmdFromDate } from "@/lib/transaction-date"
import { lerFonte, semComentarios } from "@/test/fonte"

const pay = vi.hoisted(() => ({ executePayBillFlow: vi.fn() }))
const toast = vi.hoisted(() => ({ toastError: vi.fn(), toastSuccess: vi.fn(), toastInfo: vi.fn() }))

vi.mock("@/components/workspace-provider", () => ({ useWorkspace: () => ({ currentWorkspaceId: "ws-1" }) }))
vi.mock("@/components/providers", () => ({ useAuth: () => ({ user: { id: "u-1" } }) }))
vi.mock("@/lib/supabase", () => ({ supabase: {} }))
vi.mock("@/lib/bills/pay-bill-flow", () => pay)
vi.mock("@/lib/toast", () => toast)

import {
    CadastrarLimite,
    CartoesPaineis,
    corDoGasto,
    estadoDoPagar,
    limiteDosCartoes,
    PainelGasto,
    PainelLimite,
    PainelPagar,
    pagarMaisAntiga,
} from "./cartoes-paineis"
import { estagioDaFatura, rotuloDoPrazo } from "@/lib/credit-cards/fatura-estagio"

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
    limite: { limite: 8000, disponivel: 3000, segmentos: { fechada: 1000, aberta: 2000, parcelas: 2000 }, usoPct: 62 },
    aberta: 0,
    inativo: false,
    semCompras: false,
}
const semLimite = (id: string, name: string): CartaoDaLista => ({ ...base, card: cartao(id, name, null), limite: null })

const limpa = (html: string) => html.replace(/[  ]/g, " ")
const pagar = (lista: CartaoDaLista[], onPago = async () => {}) =>
    limpa(renderToStaticMarkup(h(PainelPagar, { lista, resumo: resumoDosCartoes(lista), onPago })))
const limite = (lista: CartaoDaLista[]) =>
    limpa(renderToStaticMarkup(h(PainelLimite, { lista, resumo: resumoDosCartoes(lista) })))
const header = (html: string) => html.match(/data-slot="card-header"[\s\S]*?(?=data-slot="card-content")/)?.[0] ?? ""
const gasto = (g: Partial<GastoDosCartoes>, serie = []) =>
    limpa(
        renderToStaticMarkup(
            h(PainelGasto, {
                gasto: { atual: 900, anterior: 1000, variacao: -0.12, ymAnterior: "2026-11", fechaAteYmd: "2026-12-20", ...g },
                serie,
            }),
        ),
    )

beforeEach(() => vi.clearAllMocks())

describe("PainelPagar", () => {
    const duas = () => [{ ...base, faturas: [fatura("2026-11-01"), { ...fatura("2026-12-10"), id: "x" }] }]

    it("vencida com outra fatura: valor da mais antiga, cartão e prazo, +1 fatura", () => {
        const html = pagar(duas())
        expect(html).toContain("1.234,50")
        expect(html).not.toContain("2.469,00")
        expect(html).toMatch(/Nubank · venceu há \d+ dias/)
        expect(html).toContain('aria-label="Já paguei a fatura do Nubank de outubro, R$ 1.234,50"')
        expect(html).toContain("<span>+1 fatura</span>")
        expect(html).toContain('href="/bills?modo=pendentes"')
    })

    it("o +N fica na linha do valor, fora do cabeçalho e antes do contexto", () => {
        const html = pagar(duas())
        expect(header(html)).not.toContain("+1 fatura")
        const conteudo = html.indexOf('data-slot="card-content"')
        const mais = html.indexOf("+1 fatura")
        expect(conteudo).toBeGreaterThan(-1)
        expect(mais).toBeGreaterThan(conteudo)
        expect(html.indexOf("Nubank ·")).toBeGreaterThan(mais)
    })

    it("uma fatura só: sem +N", () => {
        expect(pagar([{ ...base, faturas: [fatura("2026-11-01")] }])).not.toContain("fatura</span>")
    })

    it("longe do vencimento: calendário neutro e data depois do prazo", () => {
        const html = pagar([{ ...base, faturas: [fatura("2999-01-01")] }])
        expect(html).toContain('data-icon="calendario"')
        expect(html).toContain("Nubank · vence em")
        expect(html).toContain(", 01/01")
        expect(html).toContain("tile-vivid")
        expect(html).toMatch(/--tile-color:\s*#F5CB70/)
    })

    it("vence em até 4 dias: relógio e tom de aviso", () => {
        const d = new Date()
        d.setDate(d.getDate() + 2)
        const due = localYmdFromDate(d)
        const html = pagar([{ ...base, faturas: [fatura(due)] }])
        expect(html).toContain('data-icon="relogio"')
        expect(html).toContain(`vence em 2 dias, ${due.slice(8, 10)}/${due.slice(5, 7)}`)
        expect(html).toContain("tile-vivid")
        expect(html).toMatch(/--tile-color:\s*#FFB49B/)
        expect(html).toContain("text-warning-muted-foreground")
    })

    it("vencida: triângulo e número de perigo, ladrilho vermelho", () => {
        const html = pagar([{ ...base, faturas: [fatura("2020-01-01")] }])
        expect(html).toContain('data-icon="alerta"')
        expect(html).toContain('data-slot="stat-card-icon"')
        expect(html).toMatch(/money-display[^>]*text-destructive/)
        expect(html).toContain("tile-vivid")
        expect(html).toMatch(/--tile-color:\s*var\(--destructive\)/)
        expect(html).toContain("pointer-coarse:after:h-11")
    })

    it("sem fatura: Em dia, ladrilho verde e nenhum botão", () => {
        const html = pagar([base])
        expect(html).toContain("Em dia")
        expect(html).toContain("Nenhuma fatura fechada para pagar")
        expect(html).toContain('data-icon="ok"')
        expect(html).toContain("tile-vivid")
        expect(html).toMatch(/--tile-color:\s*var\(--success\)/)
        expect(html).not.toContain("<button")
        expect(html).not.toContain("R$ 0,00")
        expect(html).not.toContain("Nada para pagar")
    })
})

describe("pagarMaisAntiga", () => {
    const args = { item: { bill: fatura("2026-11-01"), card: base.card }, user: { id: "u" } as never, workspaceId: "ws-1" }

    it("erro do fluxo não chama onPago", async () => {
        pay.executePayBillFlow.mockResolvedValue({ ok: false, error: "offline" })
        const onPago = vi.fn()
        await pagarMaisAntiga({ ...args, onPago })
        expect(onPago).not.toHaveBeenCalled()
    })

    it("sucesso chama onPago", async () => {
        pay.executePayBillFlow.mockResolvedValue({ ok: true })
        const onPago = vi.fn()
        await pagarMaisAntiga({ ...args, onPago })
        expect(onPago).toHaveBeenCalledTimes(1)
    })
})

describe("PainelLimite", () => {
    it("sem limite com um cartão: o botão abre o diálogo, sem link", () => {
        const html = limite([semLimite("itau", "Itaú")])
        expect(html).toContain("Nenhum cartão com limite cadastrado")
        expect(header(html)).toContain("Cadastrar limite")
        expect(html).not.toContain("?editar=1")
        expect(header(html)).not.toContain("<a ")
    })

    it("sem limite com dois cartões: gatilho do menu", () => {
        const html = limite([semLimite("itau", "Itaú"), semLimite("c6", "C6")])
        expect(html).toContain("Cadastrar limite")
        expect(html).toContain('aria-haspopup="menu"')
        expect(html).not.toContain("?editar=1")
        expect(header(html)).toContain("Cadastrar limite")
    })

    it("com limite em um cartão e outro sem: o botão fica no topo (05/12/2026)", () => {
        const html = limite([base, semLimite("itau", "Itaú")])
        expect(html).toContain("1 cartão sem limite")
        expect(header(html)).toContain("Cadastrar limite")
    })

    it("todos com limite: sem botão", () => {
        expect(header(limite([base]))).not.toContain("Cadastrar limite")
    })

    it("o menu de cadastrar limite nomeia a escolha e mostra ladrilho e final", () => {
        const src = semComentarios(lerFonte("src/components/credit-cards/cartoes-paineis.tsx"))
        expect(src).toContain('<DropdownMenuHeader title="Qual cartão?"')
        expect(src).toMatch(/<CartaoLadrilho[^>]*size="xs"/)
        expect(src).toMatch(/final \{c\.card\.last_four\}/)
        expect(src).not.toMatch(/description=\{`final/)
        expect(src).toMatch(/<DropdownMenuContent align="end" size="lg"/)
    })

    it("o menu continua, e cada linha abre o diálogo do cartão", () => {
        const src = semComentarios(lerFonte("src/components/credit-cards/cartoes-paineis.tsx"))
        expect(src).toContain("<LimiteDialog")
        expect(src).not.toContain("editar=1")
        expect(src).not.toMatch(/<Tabs|<ToggleGroup/)
    })

    it("sem limite: o traço sai pelo MoneyDisplay e há ladrilho", () => {
        const html = limite([semLimite("itau", "Itaú")])
        expect(html).toContain('data-slot="money-display"')
        expect(html).toContain('data-slot="stat-card-icon"')
        expect(html).toContain("tile-vivid")
        expect(html).toMatch(/--tile-color:\s*#6EE2FF/)
    })

    it("com limite: disponível, livres de e cartões sem limite", () => {
        const html = limite([base, semLimite("itau", "Itaú")])
        expect(html).toContain("3.000,00")
        expect(html).toContain("livres de R$ 8.000,00")
        expect(html).toContain("1 cartão sem limite")
        // 62% de uso: abaixo do corte de 70, o azul da casa.
        expect(html).toMatch(/--tile-color:\s*#6EE2FF/)
    })

    it("acima de 70% de uso: ladrilho âmbar", () => {
        const html = limite([{ ...base, limite: { ...base.limite!, disponivel: 1600 } }])
        expect(html).toMatch(/--tile-color:\s*#F5CB70/)
    })

    it("acima do limite: ladrilho vermelho", () => {
        const html = limite([{ ...base, limite: { ...base.limite!, disponivel: -300 } }])
        expect(html).toMatch(/--tile-color:\s*var\(--destructive\)/)
    })
})

describe("PainelGasto", () => {
    it("sem botão e sem vão; miniatura sem rótulos do eixo X", () => {
        const html = gasto({ variacao: 0.02 }, [
            { ym: "2026-10", rotulo: "out", valor: 800, aberta: false },
            { ym: "2026-11", rotulo: "nov", valor: 900, aberta: true },
        ] as never)
        expect(html).not.toContain("<button")
        expect(html).not.toContain("mt-auto")
        expect(html).toContain("tile-vivid")
        expect(html).toMatch(/--tile-color:\s*#D0C4FF/)
        expect(html).toContain("h-8")
        expect(html).toContain("out R$ 800,00, nov R$ 900,00")
        // A miniatura mora no cabeçalho, no lugar da ação dos outros painéis: os três têm as mesmas três linhas.
        expect(header(html)).toContain('data-slot="card-action"')
        expect(header(html)).toContain("h-8")
        // As barras leem a tinta do tile-tonal: violeta forte no claro, acesa no escuro.
        expect(header(html)).toMatch(/card-action[^>]*tile-tonal/)
    })

    it("sem meses: o ladrilho violeta continua e não há gráfico", () => {
        const html = gasto({ variacao: 0.02 }, [])
        expect(html).toContain("tile-vivid")
        expect(html).toMatch(/--tile-color:\s*#D0C4FF/)
        expect(html).not.toContain("h-8")
        expect(html).not.toContain('data-slot="card-action"')
    })

    it("caiu mais de 5%: ladrilho verde; subiu: coral", () => {
        expect(gasto({ variacao: -0.12 })).toMatch(/--tile-color:\s*var\(--success\)/)
        expect(gasto({ variacao: 0.31 })).toMatch(/--tile-color:\s*#FFB49B/)
    })

    it("fechamento e comparação numa linha só", () => {
        const html = gasto({})
        expect(html).toContain("fecham até 20/12 · ")
        expect(html).toContain("12% abaixo de nov.")
        expect(html).not.toContain("faturas abertas")
        expect(html).not.toContain("no mesmo ponto")
    })

    it("sem anterior: primeira fatura", () => {
        expect(gasto({ anterior: null, variacao: null })).toContain("Primeira fatura destes cartões")
    })

    it("anterior <= 0 sem percentual: diferença em reais e nunca 'Primeira fatura'", () => {
        const html = gasto({ atual: 900, anterior: -50, variacao: null })
        expect(html).toContain("R$ 950 a mais que nov.")
        expect(html).not.toContain("Primeira fatura")
        expect(html).not.toContain("%")
    })

    it("anterior <= 0 e atual não maior: sem linha de comparação", () => {
        const html = gasto({ atual: 0, anterior: 0, variacao: null })
        expect(html).not.toContain("Primeira fatura")
        expect(html).not.toContain("a mais que")
    })
})

describe("CartoesPaineis", () => {
    const props = {
        lista: [base],
        gasto: { atual: 1, anterior: null, variacao: null, ymAnterior: "2026-11", fechaAteYmd: null },
        serie: [],
        onPago: async () => {},
    }
    it("grade traz os três painéis; telefone traz a pilha", () => {
        const grade = renderToStaticMarkup(h(CartoesPaineis, { ...props, layout: "grade" }))
        for (const t of ["Pagar", "Limite", "Gasto"]) expect(grade).toContain(`>${t}<`)
        const telefone = renderToStaticMarkup(h(CartoesPaineis, { ...props, layout: "telefone" }))
        expect(telefone).toContain("Fatura a pagar")
        expect(telefone).not.toContain('data-slot="carousel"')
    })

    it("os três painéis têm a mesma altura: a linha estica e cada painel ocupa a célula", () => {
        const html = renderToStaticMarkup(h(CartoesPaineis, { ...props, layout: "grade" }))
        expect(html.match(/^<div class="([^"]*)"/)?.[1]).toBe("grid gap-(--space-block) md:grid-cols-3")
        expect(html.match(/data-slot="card"[^>]*class="[^"]*\bh-full\b/g)).toHaveLength(3)
    })
})

describe("regras dos painéis", () => {
    const hoje = "2026-12-06"
    const gastoCom = (variacao: number | null): GastoDosCartoes => ({
        atual: 900,
        anterior: 1000,
        variacao,
        ymAnterior: "2026-11",
        fechaAteYmd: null,
    })

    it("estadoDoPagar: fatura vencida pede ação", () => {
        const e = estadoDoPagar([{ ...base, faturas: [fatura("2026-11-01")] }], hoje)
        const { estagio, dias } = estagioDaFatura("2026-11-01", hoje)
        expect(e).toMatchObject({ vencida: true, cor: "vermelho", icone: "alerta", prazo: rotuloDoPrazo(estagio, dias) })
    })

    it("estadoDoPagar: sem fatura, em dia", () => {
        expect(estadoDoPagar([], hoje)).toMatchObject({
            maisAntiga: null,
            cor: "verde",
            icone: "ok",
            prazo: null,
            outras: 0,
            contexto: "Nenhuma fatura fechada para pagar",
        })
    })

    it("limiteDosCartoes: soma, cartões sem limite e cor", () => {
        const l = limiteDosCartoes([base, semLimite("b", "Bradesco")], resumoDosCartoes([base, semLimite("b", "Bradesco")]))
        expect(l).toMatchObject({ soma: 8000, cor: "azul" })
        expect(l.semLimite).toHaveLength(1)
    })

    it("corDoGasto: acima coral, abaixo verde, sem base violeta", () => {
        expect(corDoGasto(gastoCom(0.31))).toBe("coral")
        expect(corDoGasto(gastoCom(-0.12))).toBe("verde")
        expect(corDoGasto(gastoCom(null))).toBe("violeta")
    })

    it("CadastrarLimite: sem cartão sem limite não desenha gatilho nem pede o lugar dele", () => {
        const gatilhoEm = vi.fn((g) => g)
        const html = renderToStaticMarkup(
            h(CadastrarLimite, { semLimite: [], gatilhoEm, children: h("button", { type: "button" }, "Cadastrar limite") }),
        )
        expect(html).toBe("")
        expect(gatilhoEm).not.toHaveBeenCalled()
    })

    it("o PainelLimite não prende o diálogo à CardAction: ela é só o lugar do gatilho", () => {
        const fonte = semComentarios(lerFonte("src/components/credit-cards/cartoes-paineis.tsx"))
        expect(fonte).toMatch(/<CadastrarLimite[^>]*gatilhoEm=/)
        expect(fonte).not.toMatch(/<CardAction[^>]*>\s*<CadastrarLimite/)
    })
})
