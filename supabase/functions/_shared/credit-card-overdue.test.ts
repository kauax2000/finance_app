import { assertEquals } from 'jsr:@std/assert@1.0.19'
import { formatYmd, type Ymd } from './credit-card-cycle.ts'
import { overdueInvoiceEvents, semFaturasPagas } from './credit-card-overdue.ts'

function ymd(s: string): Ymd {
  const [y, m, d] = s.split('-').map(Number)
  return { y, m, d }
}

// Fecha 27, vence 4: a fatura de 27/11 vence em 04/12. Corte de 90 dias.
const daFatura = (today: string) =>
  overdueInvoiceEvents('card 1', ymd(today), 27, 4).filter((e) => formatYmd(e.win.end) === '2026-11-27')

Deno.test('overdueInvoiceEvents: o evento da fatura vencida', () => {
  assertEquals(daFatura('2026-12-04'), [])
  const [ev] = daFatura('2026-12-05')
  assertEquals(ev.kind, 'cc_payment_overdue')
  assertEquals(ev.evento, 'overdue')
  assertEquals(ev.checkPaid, true)
  assertEquals(ev.data, '04/12')
  assertEquals(ev.dias, 1)
  assertEquals(ev.dedupeKey, 'cal:overdue:2026-12-04:c:card 1:b:0')
  assertEquals(ev.href, '/credit-cards/card%201?fatura=2026-11-27')
  assertEquals([formatYmd(ev.win.start), formatYmd(ev.win.end)], ['2026-10-28', '2026-11-27'])
})

Deno.test('overdueInvoiceEvents: avisa no 1º dia e a cada 7, até 90', () => {
  const em = (n: number) => {
    const t = new Date(Date.UTC(2026, 11, 4 + n))
    return daFatura(t.toISOString().slice(0, 10))
  }
  assertEquals(em(1).length, 1)
  assertEquals(em(2).map((e) => e.dedupeKey), ['cal:overdue:2026-12-04:c:card 1:b:0'])
  assertEquals(em(3).length, 0)
  assertEquals(em(8).map((e) => e.dedupeKey), ['cal:overdue:2026-12-04:c:card 1:b:1'])
  assertEquals(em(15).map((e) => e.dias), [15])
  assertEquals(em(85).map((e) => e.dias), [85])
  assertEquals(em(92).length, 0)
})

Deno.test('overdueInvoiceEvents: duas faturas com o mesmo vencimento não dividem a chave', () => {
  // Fecha 30, vence 31: as faturas de 30/11 e 30/12 vencem em 31/12.
  const keys = overdueInvoiceEvents('c', ymd('2027-01-01'), 30, 31).map((e) => e.dedupeKey)
  assertEquals(keys, ['cal:overdue:2026-12-31:c:c:b:0', 'cal:overdue:2026-12-31:c:c:b:0:f:2026-11-30'])
})

Deno.test('semFaturasPagas: a fatura paga não avisa', () => {
  const [vencida] = daFatura('2026-12-05')
  assertEquals(semFaturasPagas([vencida], new Set(['2026-11-27'])), [])
  assertEquals(semFaturasPagas([vencida], new Set()), [vencida])
  // O aviso sem `checkPaid` (fechou, fecha em breve) nunca sai por pagamento.
  const fechou = { ...vencida, checkPaid: false }
  assertEquals(semFaturasPagas([fechou], new Set(['2026-11-27'])), [fechou])
})
