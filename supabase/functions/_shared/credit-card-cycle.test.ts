/**
 * Paridade de calendário (edge) contra os vetores dourados compartilhados
 * (src/lib/fixtures/billing-calendar-vectors.json). Ver também o teste Vitest
 * do cliente e o pgTAP de next_subscription_billing_date.
 */
import { assertEquals, assertMatch } from 'jsr:@std/assert@1.0.19'
import {
  appTodayYmd,
  cardInvoiceNetInWindow,
  ehEstornoNoCartao,
  sinalNaDespesa,
  escolherTotal,
  estimatedDueYmdForClose,
  estimatedDueYmdInMonth,
  formatYmd,
  isoPrefixYmd,
  dueCyclesOnOrAfter,
  nextPaymentDueCycleOnOrAfter,
  overdueCyclesBefore,
  sumCardExpensesInWindow,
  statementCloseYmdForPurchaseYmd,
  statementTotalKey,
  sumCardRefundsInWindow,
  tipoDaCategoria,
  type Ymd,
} from './credit-card-cycle.ts'

const vectors = JSON.parse(
  await Deno.readTextFile(
    new URL('../../../src/lib/fixtures/billing-calendar-vectors.json', import.meta.url)
  )
)

function ymd(s: string): Ymd {
  const v = isoPrefixYmd(`${s}T12:00:00.000Z`)
  if (!v) throw new Error(`bad ymd: ${s}`)
  return v
}

Deno.test('statement close for purchase matches golden vectors', () => {
  for (const v of vectors.statement_close_for_purchase) {
    const close = statementCloseYmdForPurchaseYmd(ymd(v.purchase), v.closing_day)
    assertEquals(
      formatYmd(close),
      v.expected_close,
      `purchase=${v.purchase} closing=${v.closing_day}`
    )
  }
})

Deno.test('estimated due for close matches golden vectors', () => {
  for (const v of vectors.estimated_due_for_close) {
    const due = estimatedDueYmdForClose(ymd(v.close), v.due_day)
    assertEquals(formatYmd(due), v.expected_due, `close=${v.close} due_day=${v.due_day}`)
  }
})

Deno.test('appTodayYmd uses the America/Sao_Paulo calendar day', () => {
  // 2026-08-25T01:00Z = 2026-08-24 22:00 BRT — ainda dia 24 no Brasil.
  const lateNightUtc = new Date('2026-08-25T01:00:00Z')
  assertEquals(formatYmd(appTodayYmd(lateNightUtc)), '2026-08-24')

  // 2026-08-25T12:00Z = 09:00 BRT — dia 25 nas duas zonas.
  const midday = new Date('2026-08-25T12:00:00Z')
  assertEquals(formatYmd(appTodayYmd(midday)), '2026-08-25')

  assertMatch(formatYmd(appTodayYmd()), /^\d{4}-\d{2}-\d{2}$/)
})

Deno.test('nextPaymentDueCycleOnOrAfter devolve o vencimento e a fatura que ele paga', () => {
  // Fecha dia 3, vence dia 10: o vencimento cai no mês do fechamento. Em
  // 05/11 o próximo vencimento é 10/11, da fatura de 03/11.
  const r = nextPaymentDueCycleOnOrAfter(ymd('2026-11-05'), 3, 10)
  assertEquals([formatYmd(r.close), formatYmd(r.due)], ['2026-11-03', '2026-11-10'])
  // Passado o vencimento, a próxima é a fatura de 03/12.
  const s = nextPaymentDueCycleOnOrAfter(ymd('2026-11-11'), 3, 10)
  assertEquals([formatYmd(s.close), formatYmd(s.due)], ['2026-12-03', '2026-12-10'])
  // Fecha 25, vence 5: em 26/10 vence 05/11, da fatura de 25/10.
  const t = nextPaymentDueCycleOnOrAfter(ymd('2026-10-26'), 25, 5)
  assertEquals([formatYmd(t.close), formatYmd(t.due)], ['2026-10-25', '2026-11-05'])
  // Fecha 28, vence 10 (o cartão do dono): em 01/11 vence 10/11, da fatura de 28/10.
  const u = nextPaymentDueCycleOnOrAfter(ymd('2026-11-01'), 28, 10)
  assertEquals([formatYmd(u.close), formatYmd(u.due)], ['2026-10-28', '2026-11-10'])
  // Fecha 30, vence 29: em 28/02 vence hoje a fatura de 30/01, mesmo com o
  // fechamento de fevereiro (grampeado em 28) no mesmo dia.
  const v = nextPaymentDueCycleOnOrAfter(ymd('2026-02-28'), 30, 29)
  assertEquals([formatYmd(v.close), formatYmd(v.due)], ['2026-01-30', '2026-02-28'])
})

Deno.test('estimatedDueYmdInMonth: o vencimento da fatura, só quando ele cai no mês', () => {
  const out = { y: 2026, m: 10, d: 1 }
  const f = (close: string, dueDay: number) => {
    const due = estimatedDueYmdInMonth(ymd(close), dueDay, out)
    return due ? formatYmd(due) : null
  }
  // Fechou e venceu em outubro.
  assertEquals(f('2026-10-05', 25), '2026-10-25')
  // Fechou em setembro e venceu em outubro.
  assertEquals(f('2026-09-28', 10), '2026-10-10')
  // Fechou e venceu em setembro; fechou em outubro e vence em novembro.
  assertEquals(f('2026-09-05', 25), null)
  assertEquals(f('2026-10-28', 10), null)
})

Deno.test('sumCardExpensesInWindow soma em centavos só as despesas do cartão na janela', () => {
  const row = (date: string, amount: number, extra: Record<string, unknown> = {}) => ({
    amount, type: 'expense', date: `${date}T12:00:00.000Z`, payment_method: 'credit_card',
    payment_credit_card_id: 'c1', category_id: null, ...extra,
  })
  const rows = [
    row('2026-10-04', 0.1),
    row('2026-10-20', 0.2),
    row('2026-11-03', 10),
    row('2026-11-04', 99), // fora: já é a fatura seguinte
    row('2026-10-10', 50, { payment_credit_card_id: 'c2' }),
    row('2026-10-10', 50, { type: 'income' }),
    row('2026-10-10', 7, { category_id: 'cat' }),
  ]
  const win = { start: ymd('2026-10-04'), end: ymd('2026-11-03') }
  assertEquals(sumCardExpensesInWindow(rows, 'c1', win), 17.3)
  assertEquals(sumCardExpensesInWindow(rows, 'c1', win, 'cat'), 7)
  assertEquals(sumCardExpensesInWindow(rows, 'c1', win, null), 10.3)
})

Deno.test('sumCardRefundsInWindow soma só os estornos do cartão na janela', () => {
  const row = (type: string, date: string, amount: number, extra: Record<string, unknown> = {}) => ({
    amount, type, date: `${date}T12:00:00.000Z`, payment_method: 'credit_card',
    payment_credit_card_id: 'c1', category_id: null, ...extra,
  })
  const rows = [
    row('expense', '2026-10-05', 300),
    row('expense', '2026-10-25', 50),
    row('income', '2026-10-08', 80),
    row('income', '2026-10-09', 40, { payment_credit_card_id: 'c2' }), // outro cartão
    row('income', '2026-11-04', 60), // fora da janela
    row('income', '2026-10-10', 90, { payment_method: 'pix' }),
  ]
  const win = { start: ymd('2026-10-04'), end: ymd('2026-11-03') }
  assertEquals(sumCardRefundsInWindow(rows, 'c1', win), 80)
  // A soma de despesas não muda.
  assertEquals(sumCardExpensesInWindow(rows, 'c1', win), 350)
  assertEquals(cardInvoiceNetInWindow(rows, 'c1', win), 270)
  // Estorno maior que as compras: negativo, nunca zerado.
  const big = [row('expense', '2026-10-05', 200), row('income', '2026-10-06', 500)]
  assertEquals(cardInvoiceNetInWindow(big, 'c1', win), -300)
  // Centavos: 0,30 − 0,10 dá 0,2 exato, sem resto de ponto flutuante.
  assertEquals(cardInvoiceNetInWindow([row('expense', '2026-10-05', 0.3), row('income', '2026-10-06', 0.1)], 'c1', win), 0.2)
})

Deno.test('ehEstornoNoCartao: a receita no crédito com o cartão', () => {
  const t = { type: 'income', payment_method: 'credit_card', payment_credit_card_id: 'c1' }
  assertEquals(ehEstornoNoCartao(t), true)
  assertEquals(ehEstornoNoCartao({ ...t, type: 'expense' }), false)
  assertEquals(ehEstornoNoCartao({ ...t, payment_method: 'pix' }), false)
  assertEquals(ehEstornoNoCartao({ ...t, payment_credit_card_id: null }), false)
})

Deno.test('sinalNaDespesa: a despesa soma, o estorno no cartão abate, o resto fica fora', () => {
  const t = { type: 'income', payment_method: 'credit_card', payment_credit_card_id: 'c1' }
  assertEquals(sinalNaDespesa({ ...t, type: 'expense' }), 1)
  assertEquals(sinalNaDespesa(t), -1)
  assertEquals(sinalNaDespesa({ ...t, payment_method: 'pix' }), 0)
})

Deno.test('tipoDaCategoria: o estorno no cartão escolhe categoria de despesa', () => {
  assertEquals(tipoDaCategoria('income', 'c1'), 'expense')
  assertEquals(tipoDaCategoria('income', null), 'income')
  assertEquals(tipoDaCategoria('expense', null), 'expense')
})

Deno.test('sumCardExpensesInWindow com a categoria abate o estorno dela (o alerta do ciclo)', () => {
  const row = (type: string, amount: number, category_id: string | null) => ({
    amount, type, date: '2026-10-06T12:00:00.000Z', payment_method: 'credit_card',
    payment_credit_card_id: 'c1', category_id,
  })
  const rows = [row('expense', 100, 'mercado'), row('income', 30, 'mercado'), row('income', 9, null), row('expense', 4, null)]
  const win = { start: ymd('2026-10-04'), end: ymd('2026-11-03') }
  assertEquals(sumCardExpensesInWindow(rows, 'c1', win, 'mercado'), 70)
  // Sem categoria o estorno não tem de onde abater; sem o filtro, a soma é só da despesa.
  assertEquals(sumCardExpensesInWindow(rows, 'c1', win, null), 4)
  assertEquals(sumCardExpensesInWindow(rows, 'c1', win), 104)
})

Deno.test('a fatura abate o estorno com categoria de despesa como antes', () => {
  const row = (type: string, amount: number, category_id: string | null) => ({
    amount, type, date: '2026-10-06T12:00:00.000Z', payment_method: 'credit_card',
    payment_credit_card_id: 'c1', category_id,
  })
  const win = { start: ymd('2026-10-04'), end: ymd('2026-11-03') }
  assertEquals(cardInvoiceNetInWindow([row('expense', 100, 'mercado'), row('income', 30, 'mercado')], 'c1', win), 70)
})

Deno.test('escolherTotal: sem total do banco, vale o calculado', () => {
  assertEquals(escolherTotal(312.4, null), 312.4)
  assertEquals(escolherTotal(312.4, undefined), 312.4)
})

Deno.test('escolherTotal: com total do banco, vale o do banco (até zero)', () => {
  assertEquals(escolherTotal(312.4, 330), 330)
  assertEquals(escolherTotal(312.4, 0), 0)
  // numeric chega como texto do PostgREST
  assertEquals(escolherTotal(312.4, '330.10'), 330.1)
})

Deno.test('statementTotalKey: cartão:fechamento, como o front', () => {
  assertEquals(statementTotalKey('card-1', '2026-10-03'), 'card-1:2026-10-03')
})

Deno.test('dueCyclesOnOrAfter devolve as duas faturas que vencem no mesmo dia (#94)', () => {
  // Fecha 30, vence 31: em maio (30 dias em abril) as faturas de 30/04 e 30/05 vencem em 31/05.
  const dois = dueCyclesOnOrAfter(ymd('2026-05-29'), 30, 31)
  assertEquals(
    dois.map((c) => [formatYmd(c.close), formatYmd(c.due)]),
    [['2026-04-30', '2026-05-31'], ['2026-05-30', '2026-05-31']],
  )
  // O caso comum (fecha 28, vence 10) tem um vencimento só, igual ao de antes.
  const um = dueCyclesOnOrAfter(ymd('2026-11-01'), 28, 10)
  const antes = nextPaymentDueCycleOnOrAfter(ymd('2026-11-01'), 28, 10)
  assertEquals(um.map((c) => [formatYmd(c.close), formatYmd(c.due)]), [[formatYmd(antes.close), formatYmd(antes.due)]])
})

const atrasos = (today: string, closingDay: number, dueDay: number, max?: number) =>
  overdueCyclesBefore(ymd(today), closingDay, dueDay, max).map((c) => [formatYmd(c.close), formatYmd(c.due), c.diasDeAtraso])

Deno.test('overdueCyclesBefore: atrasada só depois do dia do vencimento', () => {
  // Fecha 27, vence 4: a fatura de 27/11 vence em 04/12.
  assertEquals(atrasos('2026-12-04', 27, 4), [['2026-10-27', '2026-11-04', 30], ['2026-09-27', '2026-10-04', 61]])
  assertEquals(atrasos('2026-12-05', 27, 4)[0], ['2026-11-27', '2026-12-04', 1])
})

Deno.test('overdueCyclesBefore: para depois de 90 dias de atraso', () => {
  // 04/12 + 90 = 04/03/2027; + 91 = 05/03/2027.
  assertEquals(atrasos('2027-03-04', 27, 4).at(-1), ['2026-11-27', '2026-12-04', 90])
  assertEquals(atrasos('2027-03-05', 27, 4).some((c) => c[0] === '2026-11-27'), false)
})

Deno.test('overdueCyclesBefore: fechamento 31 atravessa fevereiro', () => {
  assertEquals(atrasos('2027-04-20', 31, 10), [
    ['2027-03-31', '2027-04-10', 10],
    ['2027-02-28', '2027-03-10', 41],
    ['2027-01-31', '2027-02-10', 69],
  ])
  // Ano bissexto: fecha 29/02.
  assertEquals(atrasos('2028-03-15', 31, 10)[0], ['2028-02-29', '2028-03-10', 5])
})

Deno.test('overdueCyclesBefore: duas vencidas seguidas dentro do corte', () => {
  assertEquals(atrasos('2027-01-10', 27, 4), [
    ['2026-12-27', '2027-01-04', 6],
    ['2026-11-27', '2026-12-04', 37],
    ['2026-10-27', '2026-11-04', 67],
  ])
  assertEquals(atrasos('2027-01-10', 27, 4, 40).length, 2)
})
