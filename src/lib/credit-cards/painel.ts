import type { VirtualCreditCardBill } from "@/lib/bills/credit-card-bill-projector"
import {
    buildCardMonthlyInvoiceSnapshot,
    nextCloseAfter,
    previousStatementCloseBefore,
    statementCloseOnOrBefore,
    sumCreditCardExpensesInWindow,
    sumCreditCardRefundsInWindow,
} from "@/lib/credit-card-billing"
import { sumProjectedCreditCardInstallmentsInWindow } from "@/lib/credit-card-installment-projection"
import type { CcTxRow } from "@/lib/credit-cards-workspace-transactions"
import type { ParteDaFrase } from "@/lib/composicao-do-mes"
import { currencyBRL } from "@/lib/formatters"
import type { CartaoDaLista } from "@/lib/credit-cards/lista"
import { roundCents } from "@/lib/money-brl"
import type { CreditCard, WorkspaceInstallmentPlan } from "@/lib/supabase"
import { formatYearMonthShortPtBr, localYmdFromDate } from "@/lib/transaction-date"

const MS_DIA = 86_400_000

type CartaoDeCiclo = Pick<CreditCard, "id" | "closing_day" | "due_day">
type CartaoDoGasto = CartaoDeCiclo & Pick<CreditCard, "created_at" | "is_active">

const ymDoFechamento = (close: Date) => localYmdFromDate(close).slice(0, 7)

/** Dias de calendário de `a` até `b` (meio-dia local, como o resto da fatura). */
function diasEntre(a: Date, b: Date): number {
    const meioDia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).getTime()
    return Math.round((meioDia(b) - meioDia(a)) / MS_DIA)
}

function diasEntreYmd(deYmd: string, ateYmd: string): number {
    const [y, m, d] = deYmd.split("-").map(Number)
    const [y2, m2, d2] = ateYmd.split("-").map(Number)
    return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y, m - 1, d)) / MS_DIA)
}

const umDia = (n: number) => (n === 1 ? "1 dia" : `${n} dias`)

// ───────────────────────── série das faturas ─────────────────────────

export type MesDaSerie = { ym: string; rotulo: string; valor: number; aberta: boolean }

/** A soma dos cartões por mês de fechamento, do mais antigo à fatura aberta. */
export function serieDasFaturas(args: {
    cards: CartaoDeCiclo[]
    transactions: CcTxRow[]
    installmentPlans: WorkspaceInstallmentPlan[]
    today: Date
    meses: number
}): MesDaSerie[] {
    const { cards, transactions, installmentPlans, today, meses } = args
    const porMes = new Map<string, { valor: number; aberta: boolean }>()
    for (const card of cards) {
        const cd = card.closing_day
        let close = nextCloseAfter(statementCloseOnOrBefore(today, cd), cd)
        for (let i = 0; i < meses; i++) {
            const ym = ymDoFechamento(close)
            const snap = buildCardMonthlyInvoiceSnapshot(card, transactions, ym, today, { installmentPlans })
            const cur = porMes.get(ym) ?? { valor: 0, aberta: false }
            porMes.set(ym, { valor: cur.valor + snap.committedTotal, aberta: cur.aberta || snap.status === "open" })
            close = previousStatementCloseBefore(close, cd)
        }
    }
    const todos = [...porMes.keys()].sort().map((ym) => ({
        ym,
        rotulo: formatYearMonthShortPtBr(ym),
        valor: roundCents(porMes.get(ym)!.valor),
        aberta: porMes.get(ym)!.aberta,
    }))
    // Os meses antes da primeira fatura (cartão novo) não são histórico: saem do começo.
    const primeiro = todos.findIndex((m) => m.valor > 0)
    return primeiro > 0 ? todos.slice(primeiro) : todos
}

// ───────────────────────── o mesmo ponto da fatura anterior ─────────────────────────

export type MesmoPonto = { atual: number; anterior: number | null; ymAnterior: string }

function janelas(card: CartaoDeCiclo, today: Date) {
    const lastClose = statementCloseOnOrBefore(today, card.closing_day)
    const nextClose = nextCloseAfter(lastClose, card.closing_day)
    const a = new Date(lastClose.getTime() + MS_DIA)
    const pb = lastClose
    const pa = new Date(previousStatementCloseBefore(lastClose, card.closing_day).getTime() + MS_DIA)
    return { a, nextClose, pa, pb }
}

/**
 * A fatura aberta contra a anterior no mesmo dia do ciclo: o que ela tinha lançado até lá, mais todas as
 * parcelas que caíram nela (elas entram inteiras dos dois lados).
 */
export function mesmoPontoDaFaturaAnterior(args: {
    card: Pick<CreditCard, "id" | "closing_day" | "due_day" | "created_at">
    transactions: CcTxRow[]
    installmentPlans: WorkspaceInstallmentPlan[]
    today: Date
}): MesmoPonto {
    const { card, transactions, installmentPlans, today } = args
    const { a, nextClose, pa, pb } = janelas(card, today)
    const ymAnterior = ymDoFechamento(pb)

    const atual = roundCents(
        buildCardMonthlyInvoiceSnapshot(card, transactions, ymDoFechamento(nextClose), today, { installmentPlans })
            .committedTotal,
    )

    const criado = new Date(card.created_at)
    // `created_at` vazio ou inválido: cartão antigo, a comparação segue.
    if (!Number.isNaN(criado.getTime()) && localYmdFromDate(criado) > localYmdFromDate(pb)) {
        return { atual, anterior: null, ymAnterior }
    }

    const dia = Math.max(0, diasEntre(a, today))
    const dePa = new Date(pa.getTime() + dia * MS_DIA)
    const corte = dePa.getTime() < pb.getTime() ? dePa : pb

    const avulsas = transactions.filter((t) => !t.installment_plan_id)
    const parceladas = transactions.filter((t) => t.installment_plan_id)
    const ateOCorte =
        sumCreditCardExpensesInWindow(avulsas, card.id, pa, corte) -
        sumCreditCardRefundsInWindow(transactions, card.id, pa, corte)
    const parcelas = sumCreditCardExpensesInWindow(parceladas, card.id, pa, pb)
    const projetadas = sumProjectedCreditCardInstallmentsInWindow(card.id, pa, pb, installmentPlans, transactions)

    const lancado =
        sumCreditCardExpensesInWindow(transactions, card.id, pa, pb) // tudo que a fatura anterior teve
    if (lancado + projetadas === 0) return { atual, anterior: null, ymAnterior }

    return { atual, anterior: roundCents(ateOCorte + parcelas + projetadas), ymAnterior }
}

export type GastoDosCartoes = {
    atual: number
    anterior: number | null
    variacao: number | null
    ymAnterior: string
    fechaAteYmd: string | null
}

export function gastoDosCartoes(args: {
    cards: CartaoDoGasto[]
    transactions: CcTxRow[]
    installmentPlans: WorkspaceInstallmentPlan[]
    today: Date
}): GastoDosCartoes {
    const { cards, transactions, installmentPlans, today } = args
    const ativos = cards.filter((c) => c.is_active)
    const pontos = ativos.map((card) => mesmoPontoDaFaturaAnterior({ card, transactions, installmentPlans, today }))
    const comAnterior = pontos.filter((p) => p.anterior != null)
    const anterior = comAnterior.length ? roundCents(comAnterior.reduce((s, p) => s + p.anterior!, 0)) : null
    const atualComAnterior = comAnterior.reduce((s, p) => s + p.atual, 0)
    return {
        atual: roundCents(pontos.reduce((s, p) => s + p.atual, 0)),
        anterior,
        // Anterior <= 0 (estornos no começo do ciclo): a razão inverteria o sinal; fica só o `anterior`.
        variacao: anterior != null && anterior > 0 ? (atualComAnterior - anterior) / anterior : null,
        ymAnterior: pontos.map((p) => p.ymAnterior).sort().at(-1) ?? "",
        fechaAteYmd:
            ativos.map((c) => localYmdFromDate(janelas(c, today).nextClose)).sort().at(-1) ?? null,
    }
}

// ───────────────────────── a frase de situação ─────────────────────────

export function faturaMaisAntiga(lista: CartaoDaLista[]): { bill: VirtualCreditCardBill; card: CreditCard } | null {
    let melhor: { bill: VirtualCreditCardBill; card: CreditCard } | null = null
    for (const c of lista) {
        if (c.inativo) continue
        for (const bill of c.faturas) {
            if (!melhor || bill.due_date_ymd < melhor.bill.due_date_ymd) melhor = { bill, card: c.card }
        }
    }
    return melhor
}

export function fraseDaSituacao(lista: CartaoDaLista[], today: Date): ParteDaFrase[] | null {
    const ativos = lista.filter((c) => !c.inativo)
    if (ativos.length === 0) return null
    const hojeYmd = localYmdFromDate(today)
    const faturas = ativos.flatMap((c) => c.faturas)
    const maisAntiga = faturaMaisAntiga(lista)

    if (maisAntiga && maisAntiga.bill.due_date_ymd < hojeYmd) {
        const d = diasEntreYmd(maisAntiga.bill.due_date_ymd, hojeYmd)
        const n = faturas.length
        return n === 1
            ? [
                  { texto: "Você tem " },
                  { texto: "1 fatura para pagar", forte: true },
                  { texto: `; ela venceu há ${umDia(d)}.` },
              ]
            : [
                  { texto: "Você tem " },
                  { texto: `${n} faturas para pagar`, forte: true },
                  { texto: `; a mais antiga venceu há ${umDia(d)}.` },
              ]
    }

    if (maisAntiga) {
        const venc = maisAntiga.bill.due_date_ymd
        const d = diasEntreYmd(hojeYmd, venc)
        const valor = faturas.filter((f) => f.due_date_ymd === venc).reduce((s, f) => s + f.amount_estimated, 0)
        const quando = d === 0 ? "hoje" : d === 1 ? "amanhã" : `em ${d} dias`
        const reais = currencyBRL(valor, { minimumFractionDigits: 0, maximumFractionDigits: 0 })
        return [{ texto: `A próxima fatura vence ${quando} (${reais}).` }]
    }

    const d = Math.min(...ativos.map((c) => diasEntreYmd(hojeYmd, localYmdFromDate(janelas(c.card, today).nextClose))))
    return [{ texto: `Nenhuma fatura para pagar. A próxima fecha em ${umDia(d)}.` }]
}
