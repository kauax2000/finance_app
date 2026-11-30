"use client"

import * as React from "react"
import { useAuth } from "@/components/providers"
import { useWorkspace } from "@/components/workspace-provider"
import { totalDaCategoriaNoMes } from "@/lib/category-month-total"
import { buildCardCycleSnapshot } from "@/lib/credit-card-billing"
import { useCategoryDetailBundleQuery } from "@/lib/queries/use-category-detail-bundle"
import { useCreditCardsPageBundle } from "@/lib/queries/use-credit-cards-page-bundle"
import type { WorkspaceSubscriptionListRow } from "@/lib/supabase"

export type Lendo<T> = T | "lendo" | "erro"
export type GastoDaCategoria = { lancado: number; limite: number | null }
export type FaturaDoCartao = { total: number }

/**
 * O que a folha da assinatura mostra em volta dela: quanto a categoria já levou no mês (com o
 * limite, em despesa) e a fatura aberta do cartão que a paga. As contas são as do detalhe da
 * categoria e da tela Cartões; as consultas só correm com a folha aberta.
 */
export function useContextoDaAssinatura(
    s: WorkspaceSubscriptionListRow | null,
    open: boolean,
    hojeYmd: string,
): { gasto: Lendo<GastoDaCategoria> | null; fatura: Lendo<FaturaDoCartao> | null } {
    const { user } = useAuth()
    const { currentWorkspaceId } = useWorkspace()
    const yearMonth = hojeYmd.slice(0, 7)
    const temCategoria = Boolean(s?.category && s.category_id)
    const cartaoId = s?.payment_method === "credit_card" ? s.payment_credit_card_id : null

    const categoria = useCategoryDetailBundleQuery({
        workspaceId: currentWorkspaceId,
        userId: user?.id ?? null,
        categoryId: s?.category_id ?? "",
        yearMonth,
        enabled: open && temCategoria,
    })
    const cartoes = useCreditCardsPageBundle(currentWorkspaceId, open && Boolean(cartaoId))

    const gasto = React.useMemo((): Lendo<GastoDaCategoria> | null => {
        if (!s || !temCategoria) return null
        if (categoria.isError) return "erro"
        const b = categoria.data
        if (!b) return "lendo"
        const { lancado } = totalDaCategoriaNoMes({
            tipo: s.kind,
            categoryId: s.category_id!,
            yearMonth,
            hojeYmd,
            transactions: b.txs,
            installmentPlans: b.installmentPlans,
            subscriptions: b.subscriptions,
            creditCards: b.creditCards,
        })
        const limite = s.kind === "expense" && b.budget ? Number(b.budget.amount) : null
        return { lancado, limite }
    }, [s, temCategoria, categoria.isError, categoria.data, yearMonth, hojeYmd])

    const fatura = React.useMemo((): Lendo<FaturaDoCartao> | null => {
        if (!cartaoId) return null
        if (cartoes.isError) return "erro"
        const b = cartoes.data
        if (!b) return "lendo"
        const card = b.cards.find((c) => c.id === cartaoId)
        if (!card) return null
        const total = buildCardCycleSnapshot(card, b.ccTransactions, new Date(), {
            installmentPlans: b.installmentPlans,
        }).committedOpenTotal
        return { total }
    }, [cartaoId, cartoes.isError, cartoes.data])

    return { gasto, fatura }
}
