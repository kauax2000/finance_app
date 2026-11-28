import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { SubscriptionDetailBody } from "@/components/subscriptions/subscription-detail-body"
import { Dialog as DialogPrimitive } from "radix-ui"
import { currencyBRL } from "@/lib/formatters"
import type { CreditCard, WorkspaceSubscriptionListRow } from "@/lib/supabase"

const HOJE = "2026-11-28"

const NUBANK = { id: "c1", name: "Nubank", last_four: "4321" } as CreditCard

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

function render(
    over: Partial<WorkspaceSubscriptionListRow> = {},
    cobrancas: { amount: number; date: string }[] = []
) {
    const subscription = { ...NETFLIX, ...over }
    // A raiz do Radix aberta dá o contexto ao título e ao ×; a casca do `Sheet` (portal, roteador) fica de fora.
    const html = renderToStaticMarkup(
        h(
            DialogPrimitive.Root,
            { open: true },
            h(SubscriptionDetailBody, {
                subscription,
                cards: [NUBANK],
                hojeYmd: HOJE,
                cobrancas,
                ativa: subscription.is_active,
                onAtivaChange: nada,
                onEditar: nada,
                onExcluir: nada,
                creditCardsHref: "/credit-cards",
            })
        )
    )
    // O texto à vista, sem as marcas.
    return html.replace(/<[^>]+>/g, " ").replace(/[ \n\t]+/g, " ")
}

describe("SubscriptionDetailBody", () => {
    it("mostra próxima cobrança e distância", () => {
        const texto = render()
        expect(texto).toContain("Próxima cobrança: quarta, 2 dez")
        expect(texto).toContain("em 4 dias")
        expect(texto).toContain("cai no cartão Nubank •• 4321")
        expect(texto).toContain("/mês")
    })

    it('sem cobranças mostra o vazio e não mostra "Já pago"', () => {
        const texto = render()
        expect(texto).toContain("Nenhuma cobrança caiu ainda.")
        expect(texto).not.toContain("Já pago")
    })

    it("com aumento mostra a frase", () => {
        const texto = render({}, [
            { amount: 49.9, date: "2026-08-02" },
            { amount: 55.9, date: "2026-09-02" },
            { amount: 55.9, date: "2026-10-02" },
        ])
        expect(texto).toContain(`Subiu de ${currencyBRL(49.9)} para ${currencyBRL(55.9)} em setembro.`)
        expect(texto).toContain("Já pago")
        expect(texto).toContain(`${currencyBRL(161.7)} em 3 cobranças`)
        expect(texto).not.toContain("Nenhuma cobrança caiu ainda.")
    })

    it("pausada não mostra data e o rodapé diz Reativar", () => {
        const texto = render({ is_active: false })
        expect(texto).toContain("Pausada — não há próxima cobrança")
        expect(texto).not.toContain("Próxima cobrança:")
        expect(texto).not.toContain("em 4 dias")
        expect(texto).toContain("Reativar")
        expect(texto).not.toContain("Pausar")
    })
})
