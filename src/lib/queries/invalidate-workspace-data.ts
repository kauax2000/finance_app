import type { QueryClient, QueryKey } from "@tanstack/react-query"
import {
    billsListKeys,
    billsPageBundleKeys,
    categoriesKeys,
    creditCardExpenseRowsKeys,
    creditCardsKeys,
    installmentPlansKeys,
    memberDirectoryKeys,
    membersPageBundleKeys,
    queryRoot,
    statementTotalsKeys,
    subscriptionsKeys,
    walletsKeys,
} from "@/lib/queries/keys"

export type WorkspaceDataDomain =
    | "transactions"
    | "categories"
    | "credit_cards"
    | "credit_card_expense_rows"
    | "subscriptions"
    | "installment_plans"
    | "member_directory"
    | "bills"
    | "wallets"
    | "all"

/**
 * Invalidates TanStack Query caches for a workspace after mutations or custom events.
 */
export async function invalidateWorkspaceData(
    queryClient: QueryClient,
    workspaceId: string,
    options?: { domains?: WorkspaceDataDomain[] },
): Promise<void> {
    await Promise.all(
        chavesDosDominios(workspaceId, options?.domains ?? ["all"]).map((queryKey) =>
            queryClient.invalidateQueries({ queryKey }),
        ),
    )
}

/**
 * As chaves (prefixos) que `invalidateWorkspaceData` invalida para os domínios:
 * a escrita otimista as usa para guardar, mostrar e reler as mesmas listas.
 */
export function chavesDosDominios(workspaceId: string, domains: WorkspaceDataDomain[]): QueryKey[] {
    const all = domains.includes("all")

    const keys: QueryKey[] = []

    if (all || domains.includes("transactions")) {
        // a busca da paleta (⌘K) lê transações
        keys.push([queryRoot.transactionsSearch, workspaceId])
        keys.push([queryRoot.transactionsSummary, workspaceId])
        // o histórico da frase rápida (categoria e forma do último lançamento)
        keys.push([queryRoot.fraseHistorico, workspaceId])
        // a lista "A conferir" e a contagem do Painel
        keys.push([queryRoot.aConferir, workspaceId])
        keys.push(["transactionsSummaryOnly", workspaceId])
        keys.push([queryRoot.transactions, "list", workspaceId])
        keys.push([queryRoot.transactionsWorkspaceAux, workspaceId])
        // a página de Transações (lista e contagem a conferir); a carteira
        // não é o 2º elemento da chave, então vai o prefixo inteiro
        keys.push([queryRoot.transacoes])
        // billingStats do bundle de assinaturas deriva de transactions
        keys.push([queryRoot.subscriptionsPageBundle, workspaceId])
        // Estes também somam lançamentos: um lançamento novo deixava o detalhe da
        // categoria, as faturas e as contas a pagar com o total velho.
        for (const queryKey of [
            [queryRoot.categoryDetailBundle, workspaceId],
            creditCardExpenseRowsKeys.pack(workspaceId),
            [queryRoot.creditCardsPageBundle, workspaceId],
            billsPageBundleKeys.bundle(workspaceId),
            ["dashboardPendingBills", workspaceId],
            // o gasto do mês na seção Limites de Membros
            membersPageBundleKeys.bundle(workspaceId),
        ]) {
            keys.push(queryKey)
        }
    }

    if (all || domains.includes("categories")) {
        keys.push(categoriesKeys.list(workspaceId))
        keys.push([queryRoot.categoryDetailBundle, workspaceId])
    }
    if (all || domains.includes("credit_cards")) {
        keys.push(creditCardsKeys.list(workspaceId))
        keys.push([queryRoot.creditCardsPageBundle, workspaceId])
        keys.push(statementTotalsKeys.list(workspaceId))
        // Estes bundles embutem a lista de cartões (rename/delete ficava stale)
        keys.push(billsPageBundleKeys.bundle(workspaceId))
        keys.push([queryRoot.subscriptionsPageBundle, workspaceId])
    }
    if (all || domains.includes("credit_card_expense_rows")) {
        keys.push(creditCardExpenseRowsKeys.pack(workspaceId))
    }
    if (all || domains.includes("subscriptions")) {
        keys.push(subscriptionsKeys.list(workspaceId))
        keys.push([queryRoot.subscriptionsPageBundle, workspaceId])
    }
    if (all || domains.includes("installment_plans")) {
        keys.push(installmentPlansKeys.list(workspaceId))
        // creditCardsPageBundle carrega installmentPlans
        keys.push([queryRoot.creditCardsPageBundle, workspaceId])
    }
    if (all || domains.includes("member_directory")) {
        keys.push(memberDirectoryKeys.list(workspaceId))
        keys.push(membersPageBundleKeys.bundle(workspaceId))
    }
    if (all || domains.includes("wallets")) {
        keys.push(walletsKeys.list(workspaceId))
    }
    if (all || domains.includes("bills")) {
        keys.push(billsListKeys.list(workspaceId))
        keys.push(billsPageBundleKeys.bundle(workspaceId))
        keys.push(["dashboardPendingBills", workspaceId])
        keys.push(["billDetail", workspaceId])
        keys.push(["previsaoContas", workspaceId])
    }

    return keys
}
