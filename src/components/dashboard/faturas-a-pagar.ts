import type { VirtualCreditCardBill } from "@/lib/bills/credit-card-bill-projector"
import {
    estagioDaFatura,
    rotuloDoPrazo,
    type EstagioDaFatura,
} from "@/lib/credit-cards/fatura-estagio"
import { localYmdFromDate } from "@/lib/transaction-date"

export type FaturaAPagar = {
    bill: VirtualCreditCardBill
    estagio: EstagioDaFatura
    dias: number
    rotulo: string
    tom: "info" | "warning" | "destructive"
}

const TOM: Record<EstagioDaFatura, FaturaAPagar["tom"]> = {
    fechada: "info",
    vence_em_breve: "warning",
    vencida: "destructive",
}

/** Linhas que o Painel mostra antes de resumir o resto. */
const MAX_LINHAS = 2

/** As faturas fechadas não pagas do Painel: a vencida primeiro, depois pelo vencimento. */
export function listarFaturasAPagar(args: {
    bills: VirtualCreditCardBill[]
    today: Date
}): { linhas: FaturaAPagar[]; resumo: { total: number; n: number } | null } {
    const todayYmd = localYmdFromDate(args.today)
    const todas = args.bills
        .map((bill): FaturaAPagar => {
            const { estagio, dias } = estagioDaFatura(bill.due_date_ymd, todayYmd)
            return { bill, estagio, dias, rotulo: rotuloDoPrazo(estagio, dias), tom: TOM[estagio] }
        })
        .sort(
            (a, b) =>
                Number(b.estagio === "vencida") - Number(a.estagio === "vencida") ||
                a.bill.due_date_ymd.localeCompare(b.bill.due_date_ymd),
        )
    const resumo =
        todas.length > MAX_LINHAS
            ? { total: todas.reduce((s, f) => s + f.bill.amount_estimated, 0), n: todas.length }
            : null
    return { linhas: todas.slice(0, MAX_LINHAS), resumo }
}
