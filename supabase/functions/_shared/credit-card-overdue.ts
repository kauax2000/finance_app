/** O aviso da fatura vencida e não paga (`cc_payment_overdue`), fora da Edge para ser testado. */
import { formatYmd, invoiceWindowEndingAt, overdueCyclesBefore, type OpenWindow, type Ymd } from './credit-card-cycle.ts'
import { ddmm } from './notification-copy.ts'
import { overdueDedupeBucket, shouldSendOverdue } from './notification-schedule.ts'

export type OverdueEvent = {
  cardId: string
  href: string
  dedupeKey: string
  kind: 'cc_payment_overdue'
  evento: 'overdue'
  win: OpenWindow
  data: string
  dias: number
  checkPaid: true
}

/** No 1º dia de atraso e a cada 7 (com um dia de tolerância), até 90 dias; a fatura paga é filtrada depois. */
export function overdueInvoiceEvents(cardId: string, today: Ymd, closingDay: number, dueDay: number): OverdueEvent[] {
  const vistos = new Set<string>()
  return overdueCyclesBefore(today, closingDay, dueDay)
    .filter((c) => shouldSendOverdue(c.diasDeAtraso))
    .map((c) => {
      const due = formatYmd(c.due)
      const close = formatYmd(c.close)
      // Duas faturas podem vencer no mesmo dia (#94): a mais recente fica com a chave simples.
      const sufixo = vistos.has(due) ? `:f:${close}` : ''
      vistos.add(due)
      return {
        cardId,
        href: `/credit-cards/${encodeURIComponent(cardId)}?fatura=${close}`,
        dedupeKey: `cal:overdue:${due}:c:${cardId}:b:${overdueDedupeBucket(c.diasDeAtraso)}${sufixo}`,
        kind: 'cc_payment_overdue',
        evento: 'overdue',
        win: invoiceWindowEndingAt(c.close, closingDay),
        data: ddmm(due),
        dias: c.diasDeAtraso,
        checkPaid: true,
      }
    })
}

/** Tira os avisos de vencimento (`checkPaid`) da fatura já paga; `paidCloses` é o fechamento em AAAA-MM-DD. */
export function semFaturasPagas<T extends { checkPaid: boolean; win: { end: Ymd } }>(
  events: T[],
  paidCloses: ReadonlySet<string>
): T[] {
  return events.filter((ev) => !(ev.checkPaid && paidCloses.has(formatYmd(ev.win.end))))
}
