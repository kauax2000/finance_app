"use client"

import {
    Button,
} from "@/components/ui/button"
import {
    PageSection,
    PageSectionHeader,
    PageSectionTitle,
} from "@/components/ui/page-section"
import { currencyBRL } from "@/lib/formatters"
import { useCallback, useMemo, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import {
    formatDatePtBr,
    isEstimatedDuePastForClose,
    type CardCycleSnapshot,
} from "@/lib/credit-card-billing"
import {
    buildCategoryComparisonRows,
    type CreditCardInvoiceAnalytics,
    type InstallmentPlanRowAnalytics,
} from "@/lib/credit-card-invoice-analytics"
import { MonthNav } from "@/components/categories/categories-toolbar"
import {
    formatYearMonth,
    parseYearMonth,
    shiftYearMonth,
} from "@/lib/budget-month"
import { localYmdFromDate } from "@/lib/transaction-date"
import { bancoTotalDoCiclo, totalComBanco } from "@/lib/fatura/total-com-banco"
import { useStatementTotalsQuery } from "@/lib/queries/use-statement-totals"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { MoneyDisplay } from "@/components/ui/money-display"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import { ChevronRightIcon, ChevronUpDownIcon } from "@heroicons/react/16/solid"
import { Item } from "@/components/ui/item"
import { ChartSplit, ChartSplitCompare, type ChartConfig, type ChartSplitCompareRow } from "@/components/ui/chart"
import { CartaoDoGrafico } from "@/components/analise-do-mes/compartilhado"
import { mesEAno } from "@/components/analise-do-mes/rotulos"
import { LeituraDoMes } from "@/components/categories/detail/leitura-do-mes"
import { reaisInteiros } from "@/components/categories/detail/regua-do-mes-contas"
import { leituraDaFatura, mesDaFatura } from "@/lib/credit-cards/leitura-da-fatura"
import { corDaCategoria, tileVividColor } from "@/lib/tile-palette"
import type { CreditCardInvoicePayment } from "@/lib/supabase"
import { supabase } from "@/lib/supabase"
import {
    formatSupabasePostgrestError,
    isPostgrestRelationMissingError,
} from "@/lib/supabase-errors"
import { toastSuccess } from "@/lib/toast"
import { escreverPagamentoDaFatura, marcarFaturaNosPagamentos } from "@/lib/bills/fatura-otimista"
import { CreditCardInvoiceCategorySpendSection } from "@/components/credit-cards/credit-card-invoice-category-spend-section"



/** Marcar e desmarcar a fatura são o mesmo assunto: o resultado substitui o anterior. */
const INVOICE_PAYMENT_TOAST_ID = "pagamento-fatura"

type InvoiceHeroStatus = "open" | "future" | "paid" | "unpaid"

function findPaymentForClose(
    payments: CreditCardInvoicePayment[],
    closeYmd: string
): CreditCardInvoicePayment | undefined {
    return payments.find((p) => p.statement_close_date === closeYmd)
}

function deriveInvoiceHeroStatus(
    cycleOffset: number,
    closeYmd: string,
    payments: CreditCardInvoicePayment[]
): { status: InvoiceHeroStatus; payment: CreditCardInvoicePayment | undefined } {
    if (cycleOffset > 0) return { status: "future", payment: undefined }
    if (cycleOffset === 0) return { status: "open", payment: undefined }
    const payment = findPaymentForClose(payments, closeYmd)
    return { status: payment ? "paid" : "unpaid", payment }
}

function InvoiceFaturaHeaderStatus({
    status,
    unpaidPastDue,
    showPaymentMenu,
    paymentSaving,
    onMarkPaid,
    onUnmarkPaid,
}: {
    status: InvoiceHeroStatus
    unpaidPastDue: boolean
    showPaymentMenu: boolean
    paymentSaving: boolean
    onMarkPaid: () => void | Promise<void>
    onUnmarkPaid: () => void | Promise<void>
}) {
    const [confirmUnmarkOpen, setConfirmUnmarkOpen] = useState(false)

    if (status === "future") {
        return (
            <Badge
                size="sm"
                variant="outline" tone="neutral"
                className="shrink-0 tabular-nums"
                title="Fatura futura em relação à atual"
                aria-label="Status da fatura: futura"
            >
                Futura
            </Badge>
        )
    }
    if (status === "open") {
        return (
            <Badge
                size="sm"
                tone="success"
                className="shrink-0 tabular-nums"
                title="Fatura atual ainda em aberto"
                aria-label="Status da fatura: aberta"
            >
                Aberta
            </Badge>
        )
    }

    const unpaidBadge = (
        <Badge
            size="sm"
            tone={unpaidPastDue ? "destructive" : "warning"}
            className="shrink-0 tabular-nums"
            title={
                unpaidPastDue
                    ? "Fatura fechada sem registro de pagamento; vencimento estimado já passou"
                    : "Fatura fechada sem registro de pagamento até o vencimento estimado"
            }
            aria-label={
                unpaidPastDue
                    ? "Status da fatura: não paga, após vencimento estimado"
                    : "Status da fatura: não paga"
            }
        >
            Não paga
        </Badge>
    )

    const paidBadge = (
        <Badge
            size="sm"
            tone="success"
            className="shrink-0 tabular-nums"
            title="Você marcou esta fatura como paga"
            aria-label="Status da fatura: paga"
        >
            Paga
        </Badge>
    )

    // A pílula que abre o menu da fatura: um `Button outline xs` redondo, com o
    // selo de status dentro. Era um `<button>` cru com as mesmas intenções.
    //
    // O `xs` mede 24px, e a pílula crua media ~30: a troca encolheu o alvo e
    // ninguém registrou. No toque, um `::after` estende a área clicável 12px
    // para cima e para baixo sem mudar o desenho — o mesmo recurso do
    // `Breadcrumb` —, e o `relative` é o que o ancora na pílula.
    const invoiceMenuTriggerButtonClass = cn(
        "relative shrink-0 rounded-full px-2 data-[state=open]:bg-muted/60",
        "pointer-coarse:after:absolute pointer-coarse:after:-inset-x-1 pointer-coarse:after:-inset-y-3 pointer-coarse:after:content-['']"
    )

    if (status === "paid") {
        if (!showPaymentMenu) return paidBadge
        return (
            <>
            {/* No telefone as ações da fatura são a folha de ações. */}
            <DropdownMenu mobile="sheet">
                <DropdownMenuTrigger asChild>
                    <Button
                        type="button"
                        variant="outline"
                        disabled={paymentSaving}
                        className={invoiceMenuTriggerButtonClass}
                        title="Abrir ações da fatura. Fatura marcada como paga."
                        aria-label="Abrir ações da fatura. Status da fatura: paga."
                    >
                        <Badge
                            size="sm"
                            tone="success"
                            className="shrink-0 tabular-nums"
                            aria-hidden
                        >
                            Paga
                        </Badge>
                        <ChevronUpDownIcon className="size-3 shrink-0 text-muted-foreground" aria-hidden />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuItem
                        disabled={paymentSaving}
                        onSelect={() => setConfirmUnmarkOpen(true)}
                    >
                        {paymentSaving ? "Salvando…" : "Desmarcar pagamento"}
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
            <AlertDialog open={confirmUnmarkOpen} onOpenChange={setConfirmUnmarkOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Desmarcar pagamento da fatura?</AlertDialogTitle>
                        <AlertDialogDescription>
                            A fatura volta a constar como não paga e reaparece em Contas a pagar.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={() => void onUnmarkPaid()}>
                            Desmarcar
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            </>
        )
    }

    if (!showPaymentMenu) return unpaidBadge
    const unpaidTitle = unpaidPastDue
        ? "Fatura fechada sem registro de pagamento; vencimento estimado já passou"
        : "Fatura fechada sem registro de pagamento até o vencimento estimado"
    const unpaidAriaStatus = unpaidPastDue
        ? "Status da fatura: não paga, após vencimento estimado."
        : "Status da fatura: não paga."
    return (
        <DropdownMenu mobile="sheet">
            <DropdownMenuTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    disabled={paymentSaving}
                    className={invoiceMenuTriggerButtonClass}
                    title={`Abrir ações da fatura. ${unpaidTitle}`}
                    aria-label={`Abrir ações da fatura. ${unpaidAriaStatus}`}
                >
                    <Badge
                        size="sm"
                        tone={unpaidPastDue ? "destructive" : "warning"}
                        className="shrink-0 tabular-nums"
                        aria-hidden
                    >
                        Não paga
                    </Badge>
                    <ChevronUpDownIcon className="size-3 shrink-0 text-muted-foreground" aria-hidden />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuItem
                    disabled={paymentSaving}
                    onSelect={() => {
                        void onMarkPaid()
                    }}
                >
                    {paymentSaving ? "Salvando…" : "Marcar como paga"}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}


export function InvoiceCycleSwitcher({
    snapshot,
    cycleOffset,
    bounds,
    onChange,
    iconOnly,
    mobileTriggerFullWidth,
}: {
    snapshot: CardCycleSnapshot
    cycleOffset: number
    bounds: { min: number; max: number }
    onChange?: (next: number) => void
    iconOnly?: boolean
    mobileTriggerFullWidth?: boolean
}) {
    const active = Boolean(onChange) && !(bounds.min === 0 && bounds.max === 0)

    const selectedYm = formatYearMonth(snapshot.nextClose)
    const anchorYm = shiftYearMonth(selectedYm, -cycleOffset)

    const handleChange = useCallback(
        (nextYm: string) => {
            if (!onChange) return
            const a = parseYearMonth(anchorYm)
            const n = parseYearMonth(nextYm)
            const delta = (n.y - a.y) * 12 + (n.m - a.m)
            const clamped = Math.min(bounds.max, Math.max(bounds.min, delta))
            onChange(clamped)
        },
        [anchorYm, bounds, onChange],
    )

    const handleJump = useCallback(() => onChange?.(0), [onChange])

    if (!active) return null

    return (
        <MonthNav
            budgetMonthYm={selectedYm}
            onBudgetMonthYmChange={handleChange}
            onJumpToCurrentMonth={handleJump}
            dense
            iconOnly={iconOnly}
            mobileTriggerFullWidth={mobileTriggerFullWidth}
        />
    )
}





/**
 * O aviso de leitura da fatura. É o `Alert` (`sm`), e não um bloco tingido
 * próprio (rodada 204): ele mora **dentro** de um cartão, e um cartão com tom
 * ali seria cartão dentro de cartão. O mapa local de quatro tons, que já
 * copiava a forma do `Alert`, saiu.
 */

/** As maiores categorias e parcelas que os cartões mostram antes do "Ver". */
const CATEGORIAS_A_MOSTRAR = 5
const PARCELAS_A_MOSTRAR = 5
/** Até 12 parcelas o progresso vai em ladrilhos; acima, só o "k/n" (o `MAX_PONTINHOS` da categoria). */
const MAX_LADRILHOS = 12

/**
 * Uma compra parcelada, na linha do cartão "Parcelas" do detalhe da categoria: o nome e o valor da
 * parcela com a seta; embaixo, um ladrilho por parcela (as lançadas acesas) e "k/n · até mês/ano".
 * Com `onPress`, a linha abre a compra.
 */
function LinhaDaParcela({ row, onPress }: { row: InstallmentPlanRowAnalytics; onPress?: (planId: string) => void }) {
    const nome = row.plan.description?.trim() || "Compra parcelada"
    const fim = row.endDate ? mesEAno(formatYearMonth(row.endDate)) : null
    const legenda = row.remaining > 0 && fim ? `${row.paid}/${row.total} · até ${fim}` : `${row.paid}/${row.total} · última`
    const ladrilhos = row.total <= MAX_LADRILHOS
    const corpo = (
        <>
            <span className="flex items-center gap-2.5">
                <span className="min-w-0 flex-1 truncate">{nome}</span>
                <span className="nums shrink-0 text-right font-mono font-semibold">{reaisInteiros(row.monthlyCharge)}</span>
                {onPress ? <ChevronRightIcon aria-hidden className="-me-1 size-4 shrink-0 text-muted-foreground" /> : null}
            </span>
            <span className="flex min-w-0 items-center gap-3 text-xs text-muted-foreground">
                {ladrilhos ? (
                    <Progress
                        className="min-w-0 flex-1"
                        size="lg"
                        segmentShape="tile"
                        value={row.paid}
                        max={row.total}
                        segments={row.total}
                        aria-label={`Parcela ${row.paid} de ${row.total}`}
                    />
                ) : null}
                <span className={cn("nums shrink-0", !ladrilhos && "flex-1")}>{legenda}</span>
            </span>
        </>
    )
    return (
        <li className="py-1 text-sm first:pt-0">
            {onPress ? (
                // A linha inteira abre a compra (o `Item` interativo): o realce cobre a linha em `rounded-row`, como na categoria.
                <Item asChild interactive variant="flush" className="-mx-2 grid w-[calc(100%+1rem)] gap-1.5 rounded-row px-2 py-1.5">
                    <button type="button" aria-label={`Abrir a compra parcelada ${nome}, ${legenda}`} onClick={() => onPress(row.plan.id)}>
                        {corpo}
                    </button>
                </Item>
            ) : (
                <div className="grid gap-1.5 py-1.5">{corpo}</div>
            )}
        </li>
    )
}

export type CreditCardInvoiceAnalyticsPanelProps = {
    analytics: CreditCardInvoiceAnalytics
    snapshot: CardCycleSnapshot
    workspaceId?: string
    cardId?: string
    userId?: string
    invoicePayments?: CreditCardInvoicePayment[]
    onInvoicePaymentChanged?: () => void | Promise<void>
    /** Card due day (1–31) for styling “Não paga” after estimated due. */
    invoiceDueDay?: number
    /** Selected billing cycle vs today (0 = current). */
    cycleOffset?: number
    cycleOffsetBounds?: { min: number; max: number }
    onCycleOffsetChange?: (next: number) => void
    /** Opens transaction detail for this installment plan (e.g. credit card detail screen). */
    onInstallmentPlanPress?: (planId: string) => void
}

export function CreditCardInvoiceAnalyticsPanel({
    analytics,
    snapshot,
    workspaceId,
    cardId,
    userId,
    invoicePayments = [],
    onInvoicePaymentChanged,
    invoiceDueDay,
    cycleOffset = 0,
    cycleOffsetBounds = { min: 0, max: 0 },
    onCycleOffsetChange,
    onInstallmentPlanPress,
}: CreditCardInvoiceAnalyticsPanelProps) {
    const queryClient = useQueryClient()
    const [paymentSaving, setPaymentSaving] = useState(false)
    const [pagoOtimista, setPagoOtimista] = useState<boolean | null>(null)

    const closeYmd = useMemo(
        () => localYmdFromDate(snapshot.nextClose),
        [snapshot]
    )

    // Só a fatura que já fechou tem total do banco.
    const statementTotalsQuery = useStatementTotalsQuery(workspaceId, cycleOffset < 0)
    const bancoCiclo = cardId
        ? bancoTotalDoCiclo(statementTotalsQuery.data, cardId, closeYmd)
        : null
    const { diferenca: diferencaDoBanco } = totalComBanco(
        snapshot.committedOpenTotal,
        bancoCiclo,
    )

    const hero = useMemo(
        () =>
            deriveInvoiceHeroStatus(
                cycleOffset,
                closeYmd,
                pagoOtimista === null || !cardId
                    ? invoicePayments
                    : marcarFaturaNosPagamentos(invoicePayments, {
                          cardId,
                          closeYmd,
                          pago: pagoOtimista,
                          userId: userId ?? "",
                      })
            ),
        [cycleOffset, closeYmd, invoicePayments, pagoOtimista, cardId, userId]
    )

    const unpaidPastDue =
        hero.status === "unpaid" &&
        invoiceDueDay != null &&
        invoiceDueDay >= 1 &&
        invoiceDueDay <= 31 &&
        isEstimatedDuePastForClose(snapshot.nextClose, invoiceDueDay)

    const showInvoicePaymentMenu =
        cycleOffset < 0 && Boolean(workspaceId && cardId && userId)

    // Marcar e desmarcar, otimistas: a fatura muda já (aqui e no cache) e volta no erro, com um toast só.
    // O `pagoOtimista` vale até o pai trazer os pagamentos relidos.
    const escreverPagamento = useCallback(
        async (pago: boolean) => {
            if (!workspaceId || !cardId || !userId) return
            setPaymentSaving(true)
            setPagoOtimista(pago)
            const ok = await escreverPagamentoDaFatura({
                queryClient,
                workspaceId,
                cardId,
                closeYmd,
                pago,
                userId,
                escrever: async () => {
                    const { error } = pago
                        ? await supabase.from("credit_card_invoice_payments").upsert(
                              {
                                  workspace_id: workspaceId,
                                  credit_card_id: cardId,
                                  statement_close_date: closeYmd,
                                  status: "paid",
                                  created_by: userId,
                                  paid_at: new Date().toISOString(),
                              },
                              { onConflict: "workspace_id,credit_card_id,statement_close_date" }
                          )
                        : await supabase
                              .from("credit_card_invoice_payments")
                              .delete()
                              .eq("workspace_id", workspaceId)
                              .eq("credit_card_id", cardId)
                              .eq("statement_close_date", closeYmd)
                    if (!error) return null
                    return isPostgrestRelationMissingError(error)
                        ? "Tabela de pagamentos indisponível. Aplique a migração do banco de dados"
                        : (formatSupabasePostgrestError(error) ??
                              (pago
                                  ? "Não foi possível marcar a fatura como paga"
                                  : "Não foi possível desmarcar o pagamento"))
                },
                mensagemDeErro: pago
                    ? "Não foi possível marcar a fatura como paga"
                    : "Não foi possível desmarcar o pagamento",
            })
            setPaymentSaving(false)
            if (!ok) {
                setPagoOtimista(null)
                return
            }
            toastSuccess(pago ? "Fatura marcada como paga" : "Pagamento desmarcado", {
                id: INVOICE_PAYMENT_TOAST_ID,
            })
            await onInvoicePaymentChanged?.()
            setPagoOtimista(null)
        },
        [workspaceId, cardId, userId, closeYmd, onInvoicePaymentChanged, queryClient]
    )

    const handleMarkInvoicePaid = useCallback(() => escreverPagamento(true), [escreverPagamento])
    const handleUnmarkInvoicePaid = useCallback(() => escreverPagamento(false), [escreverPagamento])

    const comparison = useMemo(
        () =>
            buildCategoryComparisonRows(
                analytics.categoryOpen,
                analytics.categoryLastClosed,
                analytics.openExpenseTotal,
                analytics.lastClosedExpenseTotal
            ),
        [analytics]
    )

    const invoiceYearMonth = useMemo(
        () => formatYearMonth(snapshot.nextClose),
        [snapshot.nextClose]
    )

    // A fatura anterior e a leitura (C2, 2/dez/2026): a forma da Leitura do mês da categoria.
    const ymAnterior = shiftYearMonth(invoiceYearMonth, -1)
    const totalAnterior = Number(snapshot.committedLastClosedTotal ?? snapshot.lastClosedTotal)
    const leitura = useMemo(
        () =>
            leituraDaFatura({
                atual: Number(snapshot.committedOpenTotal),
                anterior: totalAnterior,
                ym: invoiceYearMonth,
                ymAnterior,
                categorias: analytics.categoryOpen,
                categoriasAnteriores: analytics.categoryLastClosed,
            }),
        [snapshot.committedOpenTotal, totalAnterior, invoiceYearMonth, ymAnterior, analytics.categoryOpen, analytics.categoryLastClosed]
    )
    // A cor de cada categoria é a que o ladrilho dela desenha (a viva), na barra e nos pontos da leitura.
    const corPorChave = useMemo(() => {
        const mapa = new Map<string, string>()
        for (const c of [...analytics.categoryLastClosed, ...analytics.categoryOpen]) {
            mapa.set(c.categoryId ?? `sem:${c.name}`, tileVividColor(corDaCategoria(c, "expense") ?? "var(--muted-foreground)"))
        }
        return mapa
    }, [analytics.categoryOpen, analytics.categoryLastClosed])

    // "Para onde foi": as 5 maiores na barra e na lista, o resto somado; "Ver as N" abre a lista inteira.
    const [todasAsCategorias, setTodasAsCategorias] = useState(false)
    const fatias = useMemo(() => {
        const maiores = comparison.slice(0, CATEGORIAS_A_MOSTRAR)
        const resto = comparison.slice(CATEGORIAS_A_MOSTRAR).reduce((s, c) => s + c.total, 0)
        const data = maiores.map((c) => ({ key: c.categoryId ?? `sem:${c.name}`, value: c.total }))
        if (resto > 0) data.push({ key: "outras", value: resto })
        const config: ChartConfig = Object.fromEntries(
            maiores.map((c) => [c.categoryId ?? `sem:${c.name}`, { label: c.name, color: corPorChave.get(c.categoryId ?? `sem:${c.name}`) }])
        )
        config.outras = { label: "Outras", color: "var(--color-muted-foreground)" }
        return { data, config, resto, nResto: Math.max(0, comparison.length - CATEGORIAS_A_MOSTRAR) }
    }, [comparison, corPorChave])

    // "Parcelas": as que mais pesam nesta fatura; "Ver todas" abre a lista inteira.
    const [todasAsParcelas, setTodasAsParcelas] = useState(false)
    const parcelas = useMemo(
        () => [...analytics.installmentRows].sort((x, y) => y.monthlyCharge - x.monthlyCharge),
        [analytics.installmentRows]
    )

    const mesDaFaturaAberta = mesDaFatura(invoiceYearMonth)
    const comparacao: ChartSplitCompareRow[] = [
        ...(totalAnterior > 0
            ? [
                  {
                      label: mesDaFatura(ymAnterior),
                      variant: "ghost" as const,
                      segments: [{ key: "fatura", value: totalAnterior, text: reaisInteiros(totalAnterior) }],
                  },
              ]
            : []),
        {
            label: mesDaFaturaAberta,
            segments: [
                {
                    key: "fatura",
                    value: Math.max(0, Number(snapshot.committedOpenTotal)),
                    text: reaisInteiros(Number(snapshot.committedOpenTotal)),
                    ink: "var(--color-background)",
                },
            ],
        },
    ]

    return (
        <PageSection className="max-w-full">
            <PageSectionHeader
                actions={
                    <InvoiceCycleSwitcher
                        snapshot={snapshot}
                        cycleOffset={cycleOffset}
                        bounds={cycleOffsetBounds}
                        onChange={onCycleOffsetChange}
                    />
                }
            >
                <PageSectionTitle>Fatura</PageSectionTitle>
            </PageSectionHeader>

            <div className="@container">
                <div className="grid gap-(--space-block)">
                    {/* Em cima: a leitura (mais larga) e o valor; o cartão do valor acompanha a altura da leitura,
                        e a comparação ocupa a sobra dele. Abaixo de 36rem da área, empilham. */}
                    <div className="grid gap-(--space-block) @xl:grid-cols-[5fr_4fr]">
                        <LeituraDoMes
                            leitura={leitura}
                            despesa
                            corDaSerie="var(--color-muted-foreground)"
                            titulo="Leitura da fatura"
                            corDoMotivo={(m) => corPorChave.get(m.chave ?? "") ?? "var(--color-muted-foreground)"}
                        />
                        <Card className="min-w-0">
                            <CardContent aria-live="polite" className="flex flex-1 flex-col gap-3">
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <p className="text-sm text-muted-foreground">
                                            Fatura de {mesDaFaturaAberta} · fecha {formatDatePtBr(snapshot.nextClose).slice(0, 5)}
                                        </p>
                                        <MoneyDisplay
                                            value={snapshot.committedOpenTotal}
                                            size="3xl"
                                            className="font-semibold"
                                        />
                                    </div>
                                    <InvoiceFaturaHeaderStatus
                                        status={hero.status}
                                        unpaidPastDue={unpaidPastDue}
                                        showPaymentMenu={showInvoicePaymentMenu}
                                        paymentSaving={paymentSaving}
                                        onMarkPaid={handleMarkInvoicePaid}
                                        onUnmarkPaid={handleUnmarkInvoicePaid}
                                    />
                                </div>
                                {cycleOffset < 0 && bancoCiclo != null ? (
                                    <p className="nums text-xs text-muted-foreground">
                                        Total do banco {currencyBRL(bancoCiclo)} · diferença{" "}
                                        {currencyBRL(diferencaDoBanco ?? 0)}
                                    </p>
                                ) : null}
                                {/* A comparação assenta no pé e cresce com a sobra (o `ChartSplitCompare` do detalhe da categoria). */}
                                <div className="mt-auto">
                                    <ChartSplitCompare
                                        label={`Fatura de ${mesDaFaturaAberta}${totalAnterior > 0 ? ` comparada com ${mesDaFatura(ymAnterior)}` : ""}`}
                                        config={{ fatura: { label: "Fatura", color: "var(--color-foreground)" } }}
                                        rows={comparacao}
                                        size="md"
                                    />
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Embaixo: para onde foi e as parcelas, lado a lado na divisão de cima. */}
                    <div className="grid gap-(--space-block) @xl:grid-cols-2">
                        <CartaoDoGrafico
                            titulo="Para onde foi"
                            acao={
                                fatias.nResto > 0 ? (
                                    <Button
                                        variant="tertiary"
                                        size="sm"
                                        className="-me-2"
                                        aria-expanded={todasAsCategorias}
                                        onClick={() => setTodasAsCategorias((v) => !v)}
                                    >
                                        {todasAsCategorias ? "Ver menos" : `Ver as ${comparison.length}`}
                                    </Button>
                                ) : undefined
                            }
                        >
                            {comparison.length > 0 ? (
                                <ChartSplit
                                    config={fatias.config}
                                    data={fatias.data}
                                    nameKey="key"
                                    dataKey="value"
                                    labels="none"
                                    label="Gastos por categoria nesta fatura"
                                />
                            ) : null}
                            <CreditCardInvoiceCategorySpendSection
                                rows={comparison}
                                invoiceYearMonth={invoiceYearMonth}
                                rosca={false}
                                max={todasAsCategorias ? undefined : CATEGORIAS_A_MOSTRAR}
                            />
                            {!todasAsCategorias && fatias.nResto > 0 ? (
                                <p className="mt-auto pt-2 text-xs text-muted-foreground">
                                    Mais {fatias.nResto} {fatias.nResto === 1 ? "categoria soma" : "categorias somam"}{" "}
                                    {currencyBRL(fatias.resto)}.
                                </p>
                            ) : null}
                        </CartaoDoGrafico>

                        <CartaoDoGrafico
                            titulo={`Parcelas · ${parcelas.length} ${parcelas.length === 1 ? "ativa" : "ativas"}`}
                            acao={
                                parcelas.length > PARCELAS_A_MOSTRAR ? (
                                    <Button
                                        variant="tertiary"
                                        size="sm"
                                        className="-me-2"
                                        aria-expanded={todasAsParcelas}
                                        onClick={() => setTodasAsParcelas((v) => !v)}
                                    >
                                        {todasAsParcelas ? "Ver menos" : "Ver todas"}
                                    </Button>
                                ) : undefined
                            }
                        >
                            {parcelas.length > 0 ? (
                                <ul className="grid grid-cols-1 divide-y divide-border">
                                    {(todasAsParcelas ? parcelas : parcelas.slice(0, PARCELAS_A_MOSTRAR)).map((row) => (
                                        <LinhaDaParcela key={row.plan.id} row={row} onPress={onInstallmentPlanPress} />
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-sm text-muted-foreground">
                                    Nenhum parcelamento ativo neste cartão.
                                </p>
                            )}
                        </CartaoDoGrafico>
                    </div>
                </div>
            </div>
        </PageSection>
    )
}
