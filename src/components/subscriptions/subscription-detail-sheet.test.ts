import { readFileSync } from "node:fs"
import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { TooltipProvider } from "@/components/ui/tooltip"
import { describe, expect, it } from "vitest"

import { SubscriptionDetailBody } from "@/components/subscriptions/subscription-detail-body"
import { Dialog as DialogPrimitive } from "radix-ui"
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
    opts: { activeToggleSaving?: boolean } = {}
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
                })
            )
        )
    )
    // O texto à vista, sem as marcas.
    const texto = html.replace(/<[^>]+>/g, " ").replace(/[ \n\t]+/g, " ")
    return { html, texto }
}

describe("SubscriptionDetailBody — topo", () => {
    it("título sem serifa, legenda com a frequência e o desde, chips de cartão e categoria", () => {
        const { html, texto } = render({ category_id: "k1", category: KAUA })
        expect(html).not.toContain("page-title")
        expect(texto).toContain("Mensal, todo dia 2 · desde março de 2024")
        expect(texto).toContain("Nubank •• 4321")
        expect(texto).toContain("Kauã")
        expect(texto).toContain("/mês")
    })

    // Os chips do topo são os `data-slot="badge"`; os mesmos textos também aparecem nas linhas de Detalhes.
    const chips = (html: string) =>
        [...html.matchAll(/<[^>]*data-slot="badge"[^>]*>([\s\S]*?)<\/(?:span|div)>(?=\s*(?:<[^>]*data-slot="badge"|<\/div>))/g)].map((m) => m[0])
    const textoDe = (m: string) => m.replace(/<[^>]+>/g, "").trim()

    it("os chips: cartão sem ponto, categoria com ponto", () => {
        const todos = chips(render({ category_id: "k1", category: KAUA }).html)
        const cartao = todos.find((m) => textoDe(m) === "Nubank •• 4321")
        const categoria = todos.find((m) => textoDe(m) === "Kauã")
        expect(cartao).toBeDefined()
        expect(cartao).not.toContain('data-slot="badge-dot"')
        expect(categoria).toBeDefined()
        expect(categoria).toContain('data-slot="badge-dot"')
    })

    it('sem categoria, o chip diz "Sem categoria" e não leva ponto', () => {
        const sem = chips(render().html).find((m) => textoDe(m) === "Sem categoria")
        expect(sem).toBeDefined()
        expect(sem).not.toContain('data-slot="badge-dot"')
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

describe("SubscriptionDetailBody — Detalhes (D2)", () => {
    it("categoria, cartão e observação levam a algum lugar", () => {
        const { html, texto } = render({ category_id: "k1", category: KAUA, notes: "Cancelar até março" })
        expect(html).toMatch(/href="\/categories\/k1"[^>]*>[\s\S]*?Categoria/)
        expect(html).toMatch(/href="\/credit-cards\/c1"[^>]*>[\s\S]*?Cartão/)
        expect(texto).toContain("Observação")
        expect(texto).toContain("Cancelar até março")
    })

    it("sem categoria, no pix e sem notas: a seção some", () => {
        expect(render({ payment_method: "pix", payment_credit_card_id: null }).texto).not.toContain("Detalhes")
    })

    it("cartão apagado leva à lista de cartões", () => {
        const { html, texto } = render({}, [], [])
        expect(texto).toContain("Cartão não encontrado")
        expect(html).toMatch(/href="\/credit-cards"[^>]*>[\s\S]*?Cartão não encontrado/)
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
