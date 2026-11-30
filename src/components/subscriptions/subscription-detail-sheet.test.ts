import { readFileSync } from "node:fs"
import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { TooltipProvider } from "@/components/ui/tooltip"
import { describe, expect, it } from "vitest"

import { notaParaSalvar, SubscriptionDetailBody } from "@/components/subscriptions/subscription-detail-body"
import { lerFonte } from "@/test/fonte"
import { Dialog as DialogPrimitive } from "radix-ui"
import type { FaturaDoCartao, GastoDaCategoria, Lendo } from "@/components/subscriptions/use-contexto-da-assinatura"
import type { Category, CreditCard, WorkspaceSubscriptionListRow } from "@/lib/supabase"

const HOJE = "2026-11-28"

const NUBANK = { id: "c1", name: "Nubank", last_four: "4321" } as CreditCard
const KAUA = { id: "k1", name: "Kauã", icon: "sparkles", color: "#3b82f6" } as Category

const NETFLIX: WorkspaceSubscriptionListRow = {
    id: "netflix",
    workspace_id: "w",
    user_id: "u",
    name: "Netflix",
    amount: 55.9,
    billing_interval: "monthly",
    currency: "BRL",
    start_date: "2024-03-02",
    next_billing_date: "2026-12-02",
    day_of_month: null,
    category_id: null,
    notes: null,
    payment_method: "credit_card",
    payment_credit_card_id: "c1",
    is_active: true,
    kind: "expense",
    created_at: "",
    updated_at: "",
}

const nada = () => {}

const TRES = [
    { amount: 55.9, date: "2026-09-02" },
    { amount: 55.9, date: "2026-10-02" },
    { amount: 55.9, date: "2026-11-02" },
]

function render(
    over: Partial<WorkspaceSubscriptionListRow> = {},
    cobrancas: { amount: number; date: string }[] = [],
    cards: CreditCard[] = [NUBANK],
    opts: {
        activeToggleSaving?: boolean
        gasto?: Lendo<GastoDaCategoria> | null
        fatura?: Lendo<FaturaDoCartao> | null
        onNotasChange?: (notas: string | null) => Promise<boolean>
    } = {}
) {
    const subscription = { ...NETFLIX, ...over }
    // A raiz do Radix aberta dá o contexto ao título e ao ×; a casca do `Sheet` (portal, roteador) fica de fora.
    const html = renderToStaticMarkup(
        h(
            TooltipProvider,
            null,
            h(
                DialogPrimitive.Root,
                { open: true },
                h(SubscriptionDetailBody, {
                    subscription,
                    cards,
                    hojeYmd: HOJE,
                    cobrancas,
                    ativa: subscription.is_active,
                    onAtivaChange: nada,
                    onEditar: nada,
                    onExcluir: nada,
                    creditCardsHref: "/credit-cards",
                    activeToggleSaving: opts.activeToggleSaving,
                    gastoDaCategoria: opts.gasto,
                    faturaDoCartao: opts.fatura,
                    onNotasChange: opts.onNotasChange,
                })
            )
        )
    )
    // O texto à vista, sem as marcas.
    const texto = html.replace(/<[^>]+>/g, " ").replace(/[ \n\t\u00a0]+/g, " ")
    return { html, texto }
}

describe("SubscriptionDetailBody — topo", () => {
    it("título sem serifa, nome e valor", () => {
        const { html, texto } = render({ category_id: "k1", category: KAUA })
        expect(html).not.toContain("page-title")
        expect(texto).toContain("Netflix")
        expect(texto).toContain("/mês")
        expect(html).not.toContain('data-slot="badge"')
    })
})

describe("SubscriptionDetailBody — próxima cobrança (P3)", () => {
    it("data por extenso, distância em âmbar e sem a frase do cartão", () => {
        const { html, texto } = render()
        expect(texto).toContain("Quarta, 2 dez")
        expect(html).toMatch(/text-warning-muted-foreground[^>]*>em 4 dias</)
        expect(texto).toContain("próxima cobrança")
        expect(texto).not.toContain("cai no cartão")
        expect(html).not.toContain("bg-warning-muted")
    })

    it("vencida: a distância atrasada fica em text-destructive", () => {
        const { html } = render({ next_billing_date: "2026-11-20" })
        expect(html).toMatch(/text-destructive[^>]*>atrasada há 8 dias</)
    })

    it("ativa sem próxima data: avisa", () => {
        const { texto } = render({ next_billing_date: null as unknown as string, start_date: "" })
        expect(texto).toContain("Sem data da próxima cobrança")
    })

    // A tag do botão do cartão, pelo nome acessível.
    const botao = (html: string, nome: string) =>
        html.match(new RegExp(`<button[^>]*aria-label="${nome}"[^>]*>`))?.[0] ?? ""
    // O atributo, e não a classe `disabled:` do Button.
    const desabilitado = /\sdisabled(=""|\s|>)/

    it("ativa: o botão pausa, secundário", () => {
        const tag = botao(render().html, "Pausar assinatura")
        expect(tag).toContain('data-variant="secondary"')
        expect(tag).toContain('type="button"')
        expect(tag).not.toMatch(desabilitado)
    })

    it("pausada: o botão reativa, primário", () => {
        const { html } = render({ is_active: false })
        expect(botao(html, "Reativar assinatura")).toContain('data-variant="primary"')
        expect(html).not.toContain('aria-label="Pausar assinatura"')
    })

    it("ativa sem data: o botão aparece", () => {
        const { html } = render({ next_billing_date: null as unknown as string, start_date: "" })
        expect(botao(html, "Pausar assinatura")).not.toBe("")
    })

    it("salvando: o botão espera sem sair da árvore (o foco do teclado fica nele)", () => {
        const { html } = render({}, [], [NUBANK], { activeToggleSaving: true })
        const tag = botao(html, "Pausar assinatura")
        expect(tag).toContain('aria-disabled="true"')
        expect(tag).toContain('aria-busy="true"')
        // `disabled` faria o Tooltip embrulhar o botão num span e o React o remontaria.
        expect(tag).not.toMatch(desabilitado)
        expect(html).not.toContain("tooltip-disabled-trigger")
    })

    it("pausada: sem data", () => {
        const { texto } = render({ is_active: false })
        expect(texto).toContain("Pausada")
        expect(texto).toContain("Não há próxima cobrança")
        expect(texto).not.toContain("em 4 dias")
    })
})

describe("SubscriptionDetailBody — cobranças", () => {
    it("o pé do cartão diz Já pago, a contagem e o total", () => {
        const { texto } = render({}, TRES)
        expect(texto).toContain("Já pago")
        expect(texto).toContain("· 3 cobranças")
        expect(texto).toMatch(/167,70/)
        expect(texto).not.toContain("Nenhuma cobrança caiu ainda.")
    })

    it("o pé é o link para as cobranças, com o período", () => {
        const { html, texto } = render({}, [TRES[2], TRES[0], TRES[1]])
        expect(html).toMatch(/href="\/transactions\?sub=netflix"[^>]*>[\s\S]*?Já pago[\s\S]*?desde setembro de 2026[\s\S]*?167,70/)
        expect(texto).not.toContain("Ver em Transações")
    })
    it("uma cobrança: singular, com o período", () => {
        const { texto } = render({}, [TRES[0]])
        expect(texto).toContain("· 1 cobrança ")
        expect(texto).toContain("desde setembro de 2026")
    })
    it("sem cobranças, nenhum link para Transações", () => {
        expect(render().html).not.toContain("/transactions?sub=")
    })

    it("receita diz Já recebido", () => {
        expect(render({ kind: "income" }, TRES).texto).toContain("Já recebido")
    })

    it('sem cobranças mostra o vazio e não mostra "Já pago"', () => {
        const { texto } = render()
        expect(texto).toContain("Nenhuma cobrança caiu ainda.")
        expect(texto).not.toContain("Já pago")
    })
})

describe("SubscriptionDetailBody — detalhes", () => {
    it("frequência e início", () => {
        expect(render().texto).toContain("Começou em março de 2024")
    })
    it("cartão com a fatura aberta, levando ao cartão", () => {
        const { html, texto } = render({}, [], [{ ...NUBANK, closing_day: 3 } as CreditCard], { fatura: { total: 1840.22 } })
        expect(texto).toContain("Crédito · Fatura atual · Fecha dia 3 · R$ 1.840,22")
        expect(html).toMatch(/href="\/credit-cards\/c1"/)
    })
    it("fatura com erro: só Crédito", () => {
        expect(render({}, [], [NUBANK], { fatura: "erro" }).texto).not.toContain("Fatura atual")
    })
    it("fatura lendo: Crédito e o esqueleto", () => {
        const { html, texto } = render({}, [], [NUBANK], { fatura: "lendo" })
        expect(texto).toContain("Crédito ·")
        expect(html).toContain('data-slot="skeleton"')
    })
    it("cartão que sumiu", () => {
        const { html, texto } = render({}, [], [])
        expect(texto).toContain("Cartão não encontrado")
        expect(html).toContain('href="/credit-cards"')
    })
    it("fora do cartão: a forma, sem link", () => {
        const { html, texto } = render({ payment_method: "pix", payment_credit_card_id: null })
        expect(texto).toContain("Forma de pagamento")
        expect(html).not.toContain("/credit-cards")
    })
    it("categoria leva ao detalhe dela", () => {
        const { html } = render({ category_id: "k1", category: KAUA }, [], [NUBANK], { gasto: { lancado: 412, limite: 600 } })
        expect(html).toMatch(/href="\/categories\/k1"[^>]*>[\s\S]*?Kauã/)
    })
    it("despesa com limite: de, com barra", () => {
        const { html, texto } = render({ category_id: "k1", category: KAUA }, [], [NUBANK], { gasto: { lancado: 412, limite: 600 } })
        expect(texto).toContain("R$ 412,00 de R$ 600,00")
        expect(html).toContain('role="progressbar"')
    })
    it("despesa sem limite: no mês, sem barra", () => {
        const { html, texto } = render({ category_id: "k1", category: KAUA }, [], [NUBANK], { gasto: { lancado: 412, limite: null } })
        expect(texto).toContain("R$ 412,00 no mês")
        expect(html).not.toContain('role="progressbar"')
    })
    it("receita: recebido no mês, sem barra", () => {
        const { html, texto } = render(
            { kind: "income", category_id: "k1", category: KAUA, payment_method: "pix", payment_credit_card_id: null },
            [],
            [NUBANK],
            { gasto: { lancado: 1800, limite: 600 } }
        )
        expect(texto).toContain("Recebe por")
        expect(texto).toContain("R$ 1.800,00 recebido no mês")
        expect(html).not.toContain('role="progressbar"')
    })
    it("sem categoria e sem nota: dois botões de adicionar", () => {
        const { html } = render()
        expect(html).toMatch(/<button[^>]*type="button"[^>]*>[\s\S]*?Adicionar categoria/)
        expect(html).toMatch(/<button[^>]*type="button"[^>]*>[\s\S]*?Adicionar observação/)
    })
    it("com nota: Observação e o texto", () => {
        const { texto } = render({ notes: "Cancelar até março" })
        expect(texto).toContain("Observação")
        expect(texto).toContain("Cancelar até março")
        expect(texto).not.toContain("Adicionar observação")
    })
    it("com onNotasChange, Adicionar observação é um botão que não chama o Editar", () => {
        // estático: a linha existe como <button type="button"> com o texto
        const { html } = render({}, [], [NUBANK], { onNotasChange: async () => true })
        expect(html).toMatch(/<button[^>]*type="button"[^>]*>[\s\S]*?Adicionar observação/)
    })
    it("a nota existente vira botão quando dá para editar no lugar", () => {
        const { html } = render({ notes: "Plano família" }, [], [NUBANK], { onNotasChange: async () => true })
        expect(html).toMatch(/<button[^>]*type="button"[^>]*>[\s\S]*?Plano família/)
    })
    it("a nota mora dentro do botão, e sem onNotasChange não é botão", () => {
        // Sem `</button>` no meio: o texto é do botão, e não de um botão anterior qualquer.
        const dentro = /<button[^>]*type="button"[^>]*>(?:(?!<\/button>)[\s\S])*Plano família/
        expect(render({ notes: "Plano família" }, [], [NUBANK], { onNotasChange: async () => true }).html).toMatch(dentro)
        expect(render({ notes: "Plano família" }).html).not.toMatch(dentro)
    })
    it("notaParaSalvar: só espaços vira null, o resto fica como foi digitado", () => {
        expect(notaParaSalvar("   \n ")).toBeNull()
        expect(notaParaSalvar("  Plano  família ")).toBe("  Plano  família ")
    })
    it("o rascunho da nota liga o Descartar da folha", () => {
        const src = lerFonte("src/components/subscriptions/subscription-detail-sheet.tsx")
        expect(src).toMatch(/dirty=\{[^}]+\}\s*confirmDiscard/)
    })
    it("lendo: esqueleto no lugar do gasto", () => {
        const { html } = render({ category_id: "k1", category: KAUA }, [], [NUBANK], { gasto: "lendo" })
        expect(html).toContain('data-slot="skeleton"')
    })
    it("o topo sem chips nem legenda", () => {
        expect(render().texto).not.toContain(" · desde ")
        expect(render().texto).not.toContain("Sem categoria")
    })
})

describe("SubscriptionDetailBody — ações", () => {
    it("sem rodapé nem interruptor", () => {
        const { html, texto } = render()
        expect(html).not.toContain('data-slot="dialog-footer"')
        expect(html).not.toContain('role="switch"')
        expect(texto).not.toContain("Ativa")
    })

    it("o ⋯ monta os itens com acoesDaAssinatura", () => {
        const src = readFileSync(new URL("./subscription-detail-body.tsx", import.meta.url), "utf8")
        expect(src).toContain("acoesDaAssinatura(")
    })
})
