import { projectVirtualCreditCardBills, type VirtualCreditCardBill } from "@/lib/bills/credit-card-bill-projector"
import { buildCardCycleSnapshot } from "@/lib/credit-card-billing"
import type { CcTxRow } from "@/lib/credit-cards-workspace-transactions"
import { estagioDaFatura, rotuloDoPrazo, type EstagioDaFatura } from "@/lib/credit-cards/fatura-estagio"
import { limiteDisponivel, parcelasFuturasDoCartao, type LimiteDoCartao } from "@/lib/credit-cards/limite"
import {
    bancoTotalDoCiclo,
    chavesDeFaturasPagas,
    statementTotalKey,
    totalComBanco,
} from "@/lib/fatura/total-com-banco"
import { roundCents } from "@/lib/money-brl"
import type {
    CreditCard,
    CreditCardInvoicePayment,
    CreditCardStatementTotal,
    WorkspaceInstallmentPlan,
} from "@/lib/supabase"
import { localYmdFromDate } from "@/lib/transaction-date"

export type TomDoSelo = "ambar" | "vermelho" | "verde" | "neutro"

export type CartaoDaLista = {
    card: CreditCard
    /** Fechadas não pagas, por vencimento. */
    faturas: VirtualCreditCardBill[]
    estagio: EstagioDaFatura | null
    /** `valor` é null para o convidado: ele não lê os pagamentos, então não há valor a afirmar. */
    principal: { rotulo: string; valor: number | null; selo: { texto: string; tom: TomDoSelo } | null }
    limite: LimiteDoCartao | null
    /** O comprometido da fatura aberta (`committedOpenTotal`). */
    aberta: number
    inativo: boolean
}

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]
const TOM: Record<EstagioDaFatura, TomDoSelo> = { vencida: "vermelho", vence_em_breve: "ambar", fechada: "neutro" }

export function diaMes(ymd: string): string {
    const [, m, d] = ymd.split("-").map(Number)
    return `${d} ${MESES[m - 1]}`
}

function plansDoCartao(plans: WorkspaceInstallmentPlan[], cardId: string) {
    return plans.filter(
        (p) =>
            p.is_active &&
            p.payment_method === "credit_card" &&
            (p.payment_credit_card_id === cardId || p.payment_credit_card_id == null),
    )
}

/** O fechamento aberto do cartão: depende só do dia de fechamento. */
function proximoFechamentoYmd(card: CreditCard, today: Date): string {
    return localYmdFromDate(buildCardCycleSnapshot(card, [], today).nextClose)
}

export function montarCartoesDaLista(args: {
    cards: CreditCard[]
    ccRows: CcTxRow[]
    installmentPlans: WorkspaceInstallmentPlan[]
    invoicePayments: CreditCardInvoicePayment[]
    statementTotals: CreditCardStatementTotal[]
    today: Date
    somenteLeitura: boolean
}): CartaoDaLista[] {
    const { cards, ccRows, installmentPlans, invoicePayments, statementTotals, today, somenteLeitura } = args
    const todayYmd = localYmdFromDate(today)
    const pagas = chavesDeFaturasPagas(invoicePayments)
    const faturas = projectVirtualCreditCardBills({
        workspaceId: cards[0]?.workspace_id ?? "",
        creditCards: cards,
        ccRows,
        installmentPlans,
        invoicePayments,
        statementTotals,
        today,
    })

    const itens = cards.map((card) => {
        const cardTx = ccRows.filter((r) => r.payment_credit_card_id === card.id)
        const snap = buildCardCycleSnapshot(card, cardTx, today, {
            installmentPlans: plansDoCartao(installmentPlans, card.id),
        })
        const nextCloseYmd = localYmdFromDate(snap.nextClose)
        // O convidado não lê `credit_card_invoice_payments` (RLS só de adulto): sem eles,
        // toda fechada pareceria não paga. Ele vê só o ciclo, sem valor, selo nem faturas.
        if (somenteLeitura) {
            const item: CartaoDaLista = {
                card,
                faturas: [],
                estagio: null,
                principal: { rotulo: `Aberta · fecha ${diaMes(nextCloseYmd)}`, valor: null, selo: null },
                limite: null,
                aberta: 0,
                inativo: !card.is_active,
            }
            return { item, nextCloseYmd }
        }
        const doCartao = faturas.filter((f) => f.credit_card_id === card.id)
        const aberta = roundCents(snap.committedOpenTotal)

        let estagio: EstagioDaFatura | null = null
        let principal: CartaoDaLista["principal"]
        const primeira = doCartao[0]
        if (primeira) {
            const e = estagioDaFatura(primeira.due_date_ymd, todayYmd)
            estagio = e.estagio
            principal = {
                rotulo: `A pagar · vence ${diaMes(primeira.due_date_ymd)}`,
                valor: primeira.amount_estimated,
                selo: { texto: rotuloDoPrazo(e.estagio, e.dias), tom: TOM[e.estagio] },
            }
        } else {
            const lastCloseYmd = localYmdFromDate(snap.lastClose)
            const { total } = totalComBanco(
                snap.committedLastClosedTotal,
                bancoTotalDoCiclo(statementTotals, card.id, lastCloseYmd),
            )
            const anteriorPaga = pagas.has(statementTotalKey(card.id, lastCloseYmd)) && total > 0
            principal = {
                rotulo: `Aberta · fecha ${diaMes(nextCloseYmd)}`,
                valor: aberta,
                selo: anteriorPaga ? { texto: "anterior paga", tom: "verde" } : null,
            }
        }

        const limite = limiteDisponivel({
            limite: card.credit_limit,
            fechadasNaoPagas: doCartao.map((f) => f.amount_estimated),
            abertaComprometida: aberta,
            parcelasFuturas: parcelasFuturasDoCartao({
                cardId: card.id,
                nextClose: snap.nextClose,
                plans: installmentPlans,
                transactions: cardTx,
            }),
        })

        const item: CartaoDaLista = { card, faturas: doCartao, estagio, principal, limite, aberta, inativo: !card.is_active }
        return { item, nextCloseYmd }
    })

    // Grupo: 0 com fechada não paga (por vencimento), 1 aberta (por fechamento), 2 inativo; empate pelo nome.
    const chave = ({ item, nextCloseYmd }: (typeof itens)[number]): [number, string] =>
        item.inativo ? [2, ""] : item.faturas.length ? [0, item.faturas[0].due_date_ymd] : [1, nextCloseYmd]
    return itens
        .sort((a, b) => {
            const [ga, da] = chave(a)
            const [gb, db] = chave(b)
            return ga - gb || da.localeCompare(db) || a.item.card.name.localeCompare(b.item.card.name, "pt-BR")
        })
        .map((x) => x.item)
}

export function resumoDosCartoes(lista: CartaoDaLista[]): {
    aPagar: number
    nFaturas: number
    proximoVencimentoYmd: string | null
    disponivel: number | null
    abertas: number
} {
    const ativos = lista.filter((c) => !c.inativo)
    const faturas = ativos.flatMap((c) => c.faturas)
    const comLimite = ativos.filter((c) => c.limite != null)
    const vencimentos = faturas.map((f) => f.due_date_ymd).sort()
    return {
        aPagar: roundCents(faturas.reduce((s, f) => s + f.amount_estimated, 0)),
        nFaturas: faturas.length,
        proximoVencimentoYmd: vencimentos[0] ?? null,
        disponivel: comLimite.length
            ? roundCents(comLimite.reduce((s, c) => s + c.limite!.disponivel, 0))
            : null,
        abertas: roundCents(ativos.reduce((s, c) => s + c.aberta, 0)),
    }
}

const JANELA_DIAS = 30
const MAX_LINHAS = 5

export function proximosVencimentos(
    lista: CartaoDaLista[],
    today: Date,
): Array<{ tipo: "vence" | "fecha"; cardId: string; ymd: string; valor: number }> {
    const limiteYmd = localYmdFromDate(
        new Date(today.getFullYear(), today.getMonth(), today.getDate() + JANELA_DIAS, 12),
    )
    const eventos = lista
        .filter((c) => !c.inativo)
        .flatMap((c) => [
            // As vencidas entram: ficam no topo pela data.
            ...c.faturas.map((f) => ({
                tipo: "vence" as const,
                cardId: c.card.id,
                ymd: f.due_date_ymd,
                valor: f.amount_estimated,
            })),
            { tipo: "fecha" as const, cardId: c.card.id, ymd: proximoFechamentoYmd(c.card, today), valor: c.aberta },
        ])
        .filter((e) => e.ymd <= limiteYmd)
    return eventos.sort((a, b) => a.ymd.localeCompare(b.ymd)).slice(0, MAX_LINHAS)
}
