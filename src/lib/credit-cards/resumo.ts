import {
    buildCardCycleSnapshot,
    estimatedDueDateForClose,
    firstCloseOnOrAfter,
    localNoonDate,
} from "@/lib/credit-card-billing"
import type { CcTxRow } from "@/lib/credit-cards-workspace-transactions"
import { parcelasFuturasDoCartao } from "@/lib/credit-cards/limite"
import { diaMes, montarCartoesDaLista, type CartaoDaLista } from "@/lib/credit-cards/lista"
import type {
    CreditCard,
    CreditCardInvoicePayment,
    CreditCardStatementTotal,
    WorkspaceInstallmentPlan,
} from "@/lib/supabase"
import { localYmdFromDate } from "@/lib/transaction-date"

/** O dia seguinte ao próximo fechamento (o fechamento 31 num mês de 30 dias cai no 30, e o melhor dia é o 1). */
export function melhorDiaDeCompra(closingDay: number, today: Date): number {
    const close = firstCloseOnOrAfter(today, closingDay)
    return localNoonDate(close.getFullYear(), close.getMonth(), close.getDate() + 1).getDate()
}

/** "D mmm" do vencimento da fatura em que cai uma compra feita hoje. */
export function comprandoHojeVence(card: Pick<CreditCard, "closing_day" | "due_day">, today: Date): string {
    const close = firstCloseOnOrAfter(today, card.closing_day)
    return diaMes(localYmdFromDate(estimatedDueDateForClose(close, card.due_day)))
}

export type ResumoDoCartao = {
    /** O mesmo item da lista: o rótulo, o selo, as fechadas não pagas e o limite saem da mesma conta. */
    item: CartaoDaLista
    parcelasFuturas: number
    melhorDia: number
    comprandoHojeVence: string
}

/** O resumo da segunda tela, sempre no ciclo de hoje (a navegação de ciclos é do painel de baixo). */
export function montarResumoDoCartao(args: {
    card: CreditCard
    ccRows: CcTxRow[]
    installmentPlans: WorkspaceInstallmentPlan[]
    invoicePayments: CreditCardInvoicePayment[]
    statementTotals: CreditCardStatementTotal[]
    today: Date
}): ResumoDoCartao {
    const { card, ccRows, installmentPlans, today } = args
    const [item] = montarCartoesDaLista({ ...args, cards: [card], somenteLeitura: false })
    // Sem limite a lista não conta as parcelas; a linha da fatura mostra mesmo assim.
    const parcelasFuturas =
        item.limite?.segmentos.parcelas ??
        parcelasFuturasDoCartao({
            cardId: card.id,
            nextClose: buildCardCycleSnapshot(card, [], today).nextClose,
            plans: installmentPlans,
            transactions: ccRows.filter((r) => r.payment_credit_card_id === card.id),
        })
    return {
        item,
        parcelasFuturas,
        melhorDia: melhorDiaDeCompra(card.closing_day, today),
        comprandoHojeVence: comprandoHojeVence(card, today),
    }
}

/** O uso do limite que o painel mostra: o mesmo da barra (fechadas, aberta e parcelas), e só no ciclo de hoje. */
export function usoDoLimiteNoPainel(resumo: ResumoDoCartao | null | undefined, cycleOffset: number): number | null {
    return cycleOffset === 0 ? (resumo?.item.limite?.usoPct ?? null) : null
}
