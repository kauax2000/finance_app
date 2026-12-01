import { localNoonDate } from "@/lib/credit-card-billing"
import {
    forecastCreditCardInstallmentsForWindow,
    type InstallmentDedupeTx,
} from "@/lib/credit-card-installment-projection"
import { roundCents } from "@/lib/money-brl"
import type { WorkspaceInstallmentPlan } from "@/lib/supabase"

const ANOS_A_FRENTE = 5

/** Parcelas ainda não lançadas depois do fechamento aberto, até 5 anos à frente (as de antes já estão na fatura aberta). */
export function parcelasFuturasDoCartao(args: {
    cardId: string
    nextClose: Date
    plans: WorkspaceInstallmentPlan[]
    transactions: InstallmentDedupeTx[]
}): number {
    const { cardId, nextClose, plans, transactions } = args
    const y = nextClose.getFullYear()
    const m = nextClose.getMonth()
    const windowStart = localNoonDate(y, m, nextClose.getDate() + 1)
    const windowEnd = localNoonDate(y + ANOS_A_FRENTE, m, nextClose.getDate() + 1)
    return forecastCreditCardInstallmentsForWindow(cardId, windowStart, windowEnd, plans, transactions)
        .projectedTotal
}

export type LimiteDoCartao = {
    limite: number
    disponivel: number
    segmentos: { fechada: number; aberta: number; parcelas: number }
    usoPct: number
}

export function limiteDisponivel(args: {
    limite: number | null
    fechadasNaoPagas: number[]
    abertaComprometida: number
    parcelasFuturas: number
}): LimiteDoCartao | null {
    const { limite } = args
    if (limite == null || limite <= 0) return null

    const fechada = roundCents(args.fechadasNaoPagas.reduce((s, v) => roundCents(s + Math.max(0, v)), 0))
    const aberta = roundCents(args.abertaComprometida)
    const parcelas = roundCents(args.parcelasFuturas)
    const disponivel = roundCents(limite - fechada - aberta - parcelas)
    const usoPct = Math.min(100, Math.max(0, ((limite - disponivel) / limite) * 100))

    return { limite, disponivel, segmentos: { fechada, aberta, parcelas }, usoPct }
}
