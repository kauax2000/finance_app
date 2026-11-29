import { subscriptionBillingIntervalLabel } from "@/components/subscriptions/subscription-form-shared"
import {
  advanceBilling,
  rewindBilling,
  subscriptionAnchor,
  subscriptionAnchorDay,
} from "@/lib/subscription-billing-projection"
import { currencyBRL } from "@/lib/formatters"
import { paymentMethodLabel } from "@/lib/payment-methods"
import type {
  CreditCard,
  SubscriptionBillingInterval,
  SubscriptionKind,
  WorkspaceSubscriptionListRow,
} from "@/lib/supabase"
import {
  addDaysYmd,
  compareYmd,
  daysBetweenYmd,
  formatMonthLongPtBr,
  formatMonthShortPtBr,
  localYmdFromDate,
  parseYmdLocal,
} from "@/lib/transaction-date"

export type GrupoId = "7dias" | "30dias" | "depois" | "pausadas"
export type Ordem = "criacao" | "proxima" | "nome" | "valor"
export type TipoFiltro = "todas" | "despesa" | "receita"

type Row = WorkspaceSubscriptionListRow
type Cobranca = { amount: number; date: string }

const porNome = (a: Row, b: Row) => a.name.localeCompare(b.name, "pt-BR")
const centavos = (n: number) => Math.round(n * 100) / 100

export function dataDaCobranca(s: Row): string | null {
  const ymd = (s.next_billing_date ?? s.start_date ?? "").slice(0, 10)
  return parseYmdLocal(ymd) ? ymd : null
}

export function distanciaDaCobranca(
  ymd: string | null,
  hojeYmd: string
): { texto: string; tom: "neutro" | "perto" | "atrasada" } {
  const d = ymd ? daysBetweenYmd(hojeYmd, ymd) : null
  if (d === null) return { texto: "", tom: "neutro" }
  if (d < 0) return { texto: `atrasada há ${-d} ${d === -1 ? "dia" : "dias"}`, tom: "atrasada" }
  if (d === 0) return { texto: "hoje", tom: "perto" }
  if (d === 1) return { texto: "amanhã", tom: "perto" }
  if (d <= 30) return { texto: `em ${d} dias`, tom: d <= 4 ? "perto" : "neutro" }
  if (d <= 45) return { texto: "em 1 mês", tom: "neutro" }
  return { texto: `em ${Math.max(2, Math.round(d / 30.44))} meses`, tom: "neutro" }
}

export function textoDaPeriodicidade(s: Row): string {
  const rotulo = subscriptionBillingIntervalLabel(s.billing_interval)
  const date = parseYmdLocal(dataDaCobranca(s) ?? "")
  if (!date) return rotulo
  if (s.billing_interval === "weekly") {
    const dia = date
      .toLocaleDateString("pt-BR", { weekday: "long" })
      .replace("-feira", "")
    return `${rotulo}, ${date.getDay() % 6 === 0 ? "todo" : "toda"} ${dia}`
  }
  if (s.billing_interval === "biweekly") return `${rotulo}, a cada 2 semanas`
  if (s.billing_interval === "yearly") {
    return `${rotulo}, todo ${date.getDate()} de ${formatMonthLongPtBr(date)}`
  }
  return `${rotulo}, todo dia ${date.getDate()}`
}

function cartaoDa(s: Row, cards: CreditCard[]): CreditCard | undefined {
  return s.payment_credit_card_id
    ? cards.find((c) => c.id === s.payment_credit_card_id)
    : undefined
}

/** "2 dez": a data da próxima cobrança na linha. */
export function dataCurta(ymd: string | null): string {
  const d = parseYmdLocal(ymd ?? "")
  return d ? `${d.getDate()} ${formatMonthShortPtBr(d)}` : ""
}

/** "qua, 2 dez": a data com o dia da semana, na linha do telefone. */
export function dataComDia(ymd: string | null): string {
  const d = parseYmdLocal(ymd ?? "")
  if (!d) return ""
  const dia = d.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "")
  return `${dia}, ${dataCurta(ymd)}`
}

/** "Mensal · ••3063": a legenda da linha sem o nome do cartão. */
export function legendaCurta(s: Row, cards: CreditCard[]): string {
  const rotulo = subscriptionBillingIntervalLabel(s.billing_interval)
  const card = s.payment_method === "credit_card" ? cartaoDa(s, cards) : undefined
  const forma = card ? `••${card.last_four}` : paymentMethodLabel(s.payment_method)
  return forma ? `${rotulo} · ${forma}` : rotulo
}

const MESES_DO_CICLO: Partial<Record<SubscriptionBillingInterval, number>> = {
  bimonthly: 2,
  quarterly: 3,
  semiannual: 6,
}

/**
 * A frase e as três primeiras cobranças, sob a data do formulário:
 * "Cobra todo dia 2, a cada 3 meses" e ["2 dez", "2 mar", "2 jun"]. A anual
 * leva o ano nas datas, que senão se repetiriam.
 */
export function resumoDaRecorrencia(
  intervalo: SubscriptionBillingInterval,
  ymd: string,
  tipo: SubscriptionKind
): { frase: string; datas: string[] } | null {
  const inicio = parseYmdLocal(ymd)
  if (!inicio) return null
  const verbo = tipo === "income" ? "Entra" : "Cobra"
  const ancora = inicio.getDate()
  const diaDaSemana = inicio.toLocaleDateString("pt-BR", { weekday: "long" }).replace("-feira", "")
  const fimDeSemana = inicio.getDay() % 6 === 0

  let quando: string
  if (intervalo === "weekly") quando = `${fimDeSemana ? "todo" : "toda"} ${diaDaSemana}`
  else if (intervalo === "biweekly") quando = `a cada 2 semanas, ${fimDeSemana ? "aos" : "às"} ${diaDaSemana}s`
  else if (intervalo === "yearly") quando = `todo ${ancora} de ${formatMonthLongPtBr(inicio)}`
  else {
    const meses = MESES_DO_CICLO[intervalo]
    quando = `todo dia ${ancora}${meses ? `, a cada ${meses} meses` : ""}`
  }

  const datas: Date[] = [inicio]
  while (datas.length < 3) datas.push(advanceBilling(datas[datas.length - 1], intervalo, ancora))
  const rotulo = (d: Date) => {
    const curta = dataCurta(localYmdFromDate(d))
    return intervalo === "yearly" ? `${curta} ${d.getFullYear()}` : curta
  }
  return { frase: `${verbo} ${quando}`, datas: datas.map(rotulo) }
}

export function filtrarAssinaturas(rows: Row[], { tipo }: { tipo: TipoFiltro }): Row[] {
  if (tipo === "todas") return rows
  return rows.filter((s) => s.kind === (tipo === "despesa" ? "expense" : "income"))
}

const TITULOS: Record<GrupoId | "todas", string> = {
  "7dias": "Próximos 7 dias",
  "30dias": "Próximos 30 dias",
  depois: "Mais tarde",
  pausadas: "Pausadas",
  todas: "Assinaturas",
}

const somaDespesas = (itens: Row[]) =>
  centavos(itens.filter((s) => s.kind === "expense").reduce((t, s) => t + s.amount, 0))

export function agruparAssinaturas(
  rows: Row[],
  hojeYmd: string,
  ordem: Ordem,
  /** O sentido contrário: mais novas, mais longe, Z–A, menor primeiro. Pausadas e sem data seguem no fim. */
  invertida = false
): { id: GrupoId | "todas"; titulo: string; soma: number | null; itens: Row[] }[] {
  const sinal = invertida ? -1 : 1
  const ativas = rows.filter((s) => s.is_active)
  const pausadas = rows.filter((s) => !s.is_active).sort(porNome)

  if (ordem !== "proxima") {
    const ordenadas =
      ordem === "criacao"
        ? [...ativas].sort((a, b) => sinal * a.created_at.localeCompare(b.created_at) || porNome(a, b))
        : ordem === "nome"
          ? [...ativas].sort((a, b) => sinal * porNome(a, b))
          : [...ativas].sort((a, b) => sinal * (b.amount - a.amount) || porNome(a, b))
    const itens = [...ordenadas, ...pausadas]
    return itens.length
      ? [{ id: "todas", titulo: TITULOS.todas, soma: null, itens }]
      : []
  }

  const proximas = [...ativas].sort((a, b) => {
    const da = dataDaCobranca(a)
    const db = dataDaCobranca(b)
    if (da !== db) return da === null ? 1 : db === null ? -1 : sinal * compareYmd(da, db)
    return porNome(a, b)
  })
  const limite7 = addDaysYmd(hojeYmd, 7)
  const limite30 = addDaysYmd(hojeYmd, 30)
  const grupo = (s: Row): GrupoId => {
    const d = dataDaCobranca(s)
    if (!d) return "depois"
    if (compareYmd(d, limite7) <= 0) return "7dias"
    return compareYmd(d, limite30) <= 0 ? "30dias" : "depois"
  }

  const ids: GrupoId[] = invertida ? ["depois", "30dias", "7dias"] : ["7dias", "30dias", "depois"]
  const grupos = ids.map((id) => {
    const itens = proximas.filter((s) => grupo(s) === id)
    return { id, titulo: TITULOS[id], soma: somaDespesas(itens) as number | null, itens }
  })
  grupos.push({ id: "pausadas", titulo: TITULOS.pausadas, soma: null, itens: pausadas })
  return grupos.filter((g) => g.itens.length > 0)
}

const porData = (cobrancas: Cobranca[]) =>
  [...cobrancas].sort((a, b) => compareYmd(a.date, b.date))

export function mudancaDePreco(cobrancas: Cobranca[]): string | null {
  const c = porData(cobrancas)
  for (let i = c.length - 1; i > 0; i--) {
    if (c[i].amount === c[i - 1].amount) continue
    const subiu = c[i].amount > c[i - 1].amount
    const mes = formatMonthLongPtBr(parseYmdLocal(c[i].date) ?? new Date(NaN))
    const diferenca = currencyBRL(Math.abs(centavos(c[i].amount - c[i - 1].amount)))
    return `${subiu ? "Subiu" : "Caiu"} ${diferenca} em ${mes}`
  }
  return null
}

/** Meio período em dias: a cobrança a no máximo isso da data esperada a cobre. */
const MEIO_PERIODO: Record<SubscriptionBillingInterval, number> = {
  weekly: 3,
  biweekly: 7,
  monthly: 15,
  bimonthly: 30,
  quarterly: 45,
  semiannual: 90,
  yearly: 180,
}

/** Dias de tolerância depois da data esperada, antes de contar como falta. */
const TOLERANCIA_DA_FALTA = 5

/**
 * As datas em que a assinatura devia ter cobrado e não cobrou: as esperadas
 * (a âncora andando para trás) depois da primeira cobrança e até hoje − 5 dias,
 * sem nenhuma cobrança a até meio período.
 */
export function faltasDaAssinatura(s: Row, cobrancas: Cobranca[], hojeYmd: string): string[] {
  const datas = porData(cobrancas).map((c) => c.date)
  if (!s.is_active || !datas.length) return []
  const ancora = subscriptionAnchor(s)
  if (!ancora) return []
  const dia = subscriptionAnchorDay(s)
  const limite = addDaysYmd(hojeYmd, -TOLERANCIA_DA_FALTA)
  // A âncora é a próxima data AINDA não cobrada (contrato do cron): ela mesma não é falta,
  // o passeio começa na data anterior a ela.
  const esperadas: string[] = []
  let atual = rewindBilling(ancora, s.billing_interval, dia)
  for (let guard = 0; guard < 500; guard++) {
    const ymd = localYmdFromDate(atual)
    if (compareYmd(ymd, datas[0]) <= 0) break
    if (compareYmd(ymd, limite) <= 0) esperadas.unshift(ymd)
    atual = rewindBilling(atual, s.billing_interval, dia)
  }
  const meio = MEIO_PERIODO[s.billing_interval] ?? 15
  return esperadas.filter((e) => !datas.some((d) => Math.abs(daysBetweenYmd(e, d) ?? Infinity) <= meio))
}

/** "2 ago sem cobrança" · "2 ago e 2 set sem cobrança" · "3 cobranças não caíram". */
export function fraseDaFalta(faltas: string[]): string | null {
  if (!faltas.length) return null
  if (faltas.length > 2) return `${faltas.length} cobranças não caíram`
  return `${faltas.map(dataCurta).join(" e ")} sem cobrança`
}

export function resumoDoPago(
  cobrancas: Cobranca[]
): { total: number; quantidade: number } | null {
  if (!cobrancas.length) return null
  return {
    total: centavos(cobrancas.reduce((t, c) => t + c.amount, 0)),
    quantidade: cobrancas.length,
  }
}

/** "quarta, 2 dez": a próxima cobrança no detalhe. */
export function textoDaData(ymd: string): string {
  const d = parseYmdLocal(ymd)
  if (!d) return ymd
  const dia = d.toLocaleDateString("pt-BR", { weekday: "long" }).replace("-feira", "")
  return `${dia}, ${d.getDate()} ${formatMonthShortPtBr(d)}`
}

const SUFIXO: Record<Row["billing_interval"], string> = {
  weekly: "/semana",
  biweekly: "/quinzena",
  monthly: "/mês",
  bimonthly: "/bimestre",
  quarterly: "/trimestre",
  semiannual: "/semestre",
  yearly: "/ano",
}

/** O "/mês" ao lado do valor grande do detalhe. */
export function sufixoDaPeriodicidade(i: Row["billing_interval"]): string {
  return SUFIXO[i] ?? ""
}

/**
 * O rótulo de cada barra das cobranças: o mês ("nov"); se um mês se repete (a
 * anual), mês e ano ("dez/24"); se ainda repete (a semanal), dia e mês ("18/11").
 * Duas cobranças no mesmo dia ficam com o mesmo texto, mas a chave tem de ser
 * única (`selected` e `partial` casam pelo `x`): a repetida leva espaços de
 * largura zero no fim, invisíveis na barra e no leitor de tela.
 */
export function rotulosDasBarras(datas: string[]): string[] {
  const mes = (ymd: string) => formatMonthShortPtBr(parseYmdLocal(ymd) ?? new Date(NaN))
  const tentativas = [
    mes,
    (ymd: string) => `${mes(ymd)}/${ymd.slice(2, 4)}`,
    (ymd: string) => `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}`,
  ]
  for (const rotulo of tentativas) {
    const r = datas.map(rotulo)
    if (new Set(r).size === r.length) return r
  }
  const vistos = new Map<string, number>()
  return datas.map(tentativas[2]).map((r) => {
    const n = vistos.get(r) ?? 0
    vistos.set(r, n + 1)
    return r + "\u200b".repeat(n)
  })
}

export type EstadoDaTela = { tipo: TipoFiltro; ordem: Ordem; sub: string | null }

export function lerEstadoDaTela(params: URLSearchParams): EstadoDaTela {
  const tipo = params.get("tipo")
  const ordem = params.get("ordem")
  return {
    tipo: tipo === "despesa" || tipo === "receita" ? tipo : "todas",
    ordem: ordem === "proxima" || ordem === "nome" || ordem === "valor" ? ordem : "criacao",
    sub: params.get("sub") || null,
  }
}

export function escreverEstadoDaTela(base: URLSearchParams, estado: Partial<EstadoDaTela>): URLSearchParams {
  const out = new URLSearchParams(base)
  const padrao: EstadoDaTela = { tipo: "todas", ordem: "criacao", sub: null }
  for (const k of Object.keys(estado) as (keyof EstadoDaTela)[]) {
    const v = estado[k]
    if (v == null || v === padrao[k]) out.delete(k)
    else out.set(k, v)
  }
  return out
}

export function subValido(sub: string | null, rows: WorkspaceSubscriptionListRow[]): string | null {
  return sub && rows.some((r) => r.id === sub) ? sub : null
}
