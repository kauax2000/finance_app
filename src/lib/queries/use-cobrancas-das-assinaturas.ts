"use client"

import { useQuery } from "@tanstack/react-query"
import { subscriptionsPageBundleKeys } from "@/lib/queries/keys"
import { supabase } from "@/lib/supabase"

export type Cobranca = { amount: number; date: string }

/** As linhas de `transactions` por assinatura, das mais novas às mais velhas (a ordem da consulta). */
export function agruparCobrancas(
    rows: { subscription_id: string | null; amount: number | string; date: string }[],
): Record<string, Cobranca[]> {
    const porAssinatura: Record<string, Cobranca[]> = {}
    for (const r of rows) {
        if (!r.subscription_id) continue
        ;(porAssinatura[r.subscription_id] ??= []).push({ amount: Number(r.amount), date: r.date.slice(0, 10) })
    }
    return porAssinatura
}

async function fetchCobrancasDasAssinaturas(workspaceId: string): Promise<Record<string, Cobranca[]>> {
    const { data, error } = await supabase
        .from("transactions")
        .select("subscription_id, amount, date")
        .eq("workspace_id", workspaceId)
        .not("subscription_id", "is", null)
        .order("date", { ascending: false })
    if (error) throw error
    return agruparCobrancas(data ?? [])
}

/**
 * As cobranças de todas as assinaturas da carteira, numa consulta só. A tela de Assinaturas a
 * dispara ao montar, e a folha lê o mesmo cache: o gráfico de "Últimas cobranças" abre pronto.
 * Mora sob a chave do bundle, e um lançamento novo a invalida junto com ele.
 */
export function useCobrancasDasAssinaturas(workspaceId: string | null, enabled = true) {
    return useQuery({
        queryKey: subscriptionsPageBundleKeys.cobrancas(workspaceId ?? "__none__"),
        queryFn: () => fetchCobrancasDasAssinaturas(workspaceId!),
        enabled: enabled && Boolean(workspaceId),
        staleTime: 60_000,
    })
}
