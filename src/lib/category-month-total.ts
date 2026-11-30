/**
 * O lançado e o previsto de uma categoria num mês, em reais. Despesa: `buildCategoryCommitmentsForMonth`
 * (o mesmo do aviso de orçamento). Receita: a conta da lista de Categorias. O detalhe da categoria
 * e a folha da assinatura leem esta conta.
 */
import { receitasDoMesPorCategoria } from "@/lib/categoria-receitas-do-mes"
import { buildCategoryCommitmentsForMonth } from "@/lib/category-commitments"

type Args = Parameters<typeof buildCategoryCommitmentsForMonth>[0] & {
    tipo: "income" | "expense"
    categoryId: string
    hojeYmd: string
}

export function totalDaCategoriaNoMes(args: Args): { lancado: number; previsto: number } {
    const { tipo, categoryId, yearMonth, hojeYmd, transactions, installmentPlans, subscriptions, creditCards } = args
    if (tipo === "income") {
        const r = receitasDoMesPorCategoria({ yearMonth, hojeYmd, transactions, subscriptions })[categoryId]
        return { lancado: r?.recebido ?? 0, previsto: r?.previsto ?? 0 }
    }
    const m = buildCategoryCommitmentsForMonth({ yearMonth, transactions, installmentPlans, subscriptions, creditCards })[categoryId]
    return {
        lancado: m?.postedTotal ?? 0,
        previsto: (m?.projectedInstallmentsTotal ?? 0) + (m?.projectedSubscriptionsTotal ?? 0),
    }
}
