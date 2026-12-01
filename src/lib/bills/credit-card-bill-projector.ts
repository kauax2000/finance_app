import { buildCardCycleSnapshot } from "@/lib/credit-card-billing"
import { bancoTotalDoCiclo, totalComBanco } from "@/lib/fatura/total-com-banco"
import type {
    CreditCard,
    CreditCardInvoicePayment,
    CreditCardStatementTotal,
    Transaction,
    WorkspaceInstallmentPlan,
} from "@/lib/supabase"
import type { CcTxRow } from "@/lib/credit-cards-workspace-transactions"
import { localYmdFromDate } from "@/lib/transaction-date"

export type VirtualCreditCardBill = {
    kind: "credit_card_invoice"
    id: string
    workspace_id: string
    credit_card_id: string
    cardName: string
    last_four: string
    due_date_ymd: string
    statement_close_date_ymd: string
    amount_estimated: number
    alreadyPaid: boolean
}

function pickTxForSnapshot(row: CcTxRow): Pick<
    Transaction,
    | "type"
    | "amount"
    | "date"
    | "payment_method"
    | "payment_credit_card_id"
    | "installment_plan_id"
    | "installment_sequence"
> {
    return {
        type: row.type,
        amount: row.amount,
        date: row.date,
        payment_method: row.payment_method ?? null,
        payment_credit_card_id: row.payment_credit_card_id ?? null,
        installment_plan_id: row.installment_plan_id ?? null,
        installment_sequence: row.installment_sequence ?? null,
    }
}

export function projectVirtualCreditCardBills(args: {
    workspaceId: string
    creditCards: CreditCard[]
    ccRows: CcTxRow[]
    installmentPlans: WorkspaceInstallmentPlan[]
    /** Só o cartão e o fechamento importam: o Painel tem as linhas enxutas do aux de transações. */
    invoicePayments: Pick<CreditCardInvoicePayment, "credit_card_id" | "statement_close_date">[]
    /** Total do banco por fatura: numa fatura fechada, vale sobre o calculado. */
    statementTotals?: CreditCardStatementTotal[]
    today?: Date
    /** Quantos fechamentos olhar para trás, contando o último. Padrão 3. */
    lookbackCycles?: number
}): VirtualCreditCardBill[] {
    const today = args.today ?? new Date()
    const lookbackCycles = args.lookbackCycles ?? 3
    const byCard = new Map<string, typeof args.invoicePayments>()
    for (const p of args.invoicePayments) {
        const list = byCard.get(p.credit_card_id) ?? []
        list.push(p)
        byCard.set(p.credit_card_id, list)
    }

    const out: VirtualCreditCardBill[] = []

    for (const card of args.creditCards) {
        if (!card.is_active) continue
        const cardTx = args.ccRows
            .filter((r) => r.payment_credit_card_id === card.id)
            .map(pickTxForSnapshot)

        const plansForCard = args.installmentPlans.filter(
            (p) =>
                p.is_active &&
                p.payment_method === "credit_card" &&
                (p.payment_credit_card_id === card.id ||
                    p.payment_credit_card_id == null),
        )

        const cardPayments = byCard.get(card.id) ?? []
        let snap = buildCardCycleSnapshot(
            card,
            cardTx,
            today,
            { installmentPlans: plansForCard },
        )

        // A conta a pagar é a fatura que já fechou: é ela que vence. A aberta
        // ainda recebe compras e não tem valor final. Saldo credor (estorno
        // maior que as compras) não é conta a pagar. Uma fatura que ninguém
        // pagou continua sendo conta depois que o ciclo seguinte fecha, então
        // olhamos `lookbackCycles` fechamentos, do mais novo para o mais velho.
        for (let i = 0; i < lookbackCycles; i++) {
            const closeYmd = localYmdFromDate(snap.lastClose)
            const { total } = totalComBanco(
                snap.committedLastClosedTotal,
                bancoTotalDoCiclo(args.statementTotals, card.id, closeYmd),
            )
            const alreadyPaid = cardPayments.some(
                (p) => p.statement_close_date === closeYmd,
            )
            if (total > 0 && !alreadyPaid) {
                out.push({
                    kind: "credit_card_invoice",
                    id: `virtual-cc:${card.id}:${closeYmd}`,
                    workspace_id: args.workspaceId,
                    credit_card_id: card.id,
                    cardName: card.name,
                    last_four: card.last_four,
                    due_date_ymd: localYmdFromDate(snap.estimatedDueLastClose),
                    statement_close_date_ymd: closeYmd,
                    amount_estimated: total,
                    alreadyPaid: false,
                })
            }
            if (i === lookbackCycles - 1) break
            // Meio-dia do dia seguinte ao fechamento: o ciclo anterior vira o
            // "último fechado", e o meio-dia evita virada de data por horário de verão.
            const diaSeguinte = new Date(
                snap.prevClose.getFullYear(),
                snap.prevClose.getMonth(),
                snap.prevClose.getDate() + 1,
                12,
            )
            snap = buildCardCycleSnapshot(card, cardTx, diaSeguinte, {
                installmentPlans: plansForCard,
            })
        }
    }

    return out.sort((a, b) => a.due_date_ymd.localeCompare(b.due_date_ymd))
}
