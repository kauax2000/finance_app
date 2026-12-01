"use client"

import { useCallback, useEffect, useMemo, useRef, useState, startTransition } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/components/providers"
import { useWorkspace } from "@/components/workspace-provider"
import {
    type Category,
    type Transaction,
    type WorkspaceSubscription,
} from "@/lib/supabase"
import type { CcTxRow } from "@/lib/credit-cards-workspace-transactions"
import { toastError } from "@/lib/toast"
import { filterRangeEndIso, filterRangeStartIso, localYmdFromDate, transactionCalendarParts, transactionLocalYmd } from "@/lib/transaction-date"
import { buildCardMonthlyInvoiceSnapshot } from "@/lib/credit-card-billing"
import { despesaPorCategoria } from "@/lib/category-commitments"
import {
    aggregateIncomeExpenseForMonth,
    buildCreditCardClosingLookup,
    transactionCountsInExpenseMonth,
} from "@/lib/expense-month-attribution"
import { findInstallmentPlansEndingSoon } from "@/lib/credit-card-invoice-analytics"
import { faturasDoPainel } from "@/components/dashboard/faturas-a-pagar"
import {
    periodBoundsFromYearMonth,
    formatYearMonth,
    shiftYearMonth,
} from "@/lib/budget-month"
import {
    getDashboardPresetRange,
    isDashboardPresetKey,
    previousMonthSamePeriodRange,
    type DashboardDatePresetKey,
} from "@/components/dashboard/dashboard-date-presets"
import {
    buildPaymentEventsForMonth,
    buildUpcomingPaymentsForVisibleMonth,
    paymentEventCountsInExpenseMonth,
} from "@/components/dashboard/payment-events"
import { userFacingFetchError } from "@/lib/supabase-errors"
import { isPostgrestTransientNetworkError } from "@/lib/transient-network-retry"
import { invalidateWorkspaceData } from "@/lib/queries/invalidate-workspace-data"
import { janelaDaPrevisao } from "@/lib/previsao/use-previsao"
import { usePendingBillsDashboardQuery } from "@/lib/queries/fetch-bills-dashboard"
import { useCategoriesQuery } from "@/lib/queries/use-categories"
import { useCreditCardExpenseRowsQuery } from "@/lib/queries/use-credit-card-expense-rows"
import { useCreditCardsQuery } from "@/lib/queries/use-credit-cards"
import { useInstallmentPlansQuery } from "@/lib/queries/use-installment-plans"
import { useStatementTotalsQuery } from "@/lib/queries/use-statement-totals"
import { bancoTotalDoCiclo, chavesDeFaturasPagas, statementTotalKey, totalComBanco } from "@/lib/fatura/total-com-banco"
import { useMemberDirectoryQuery } from "@/lib/queries/use-member-directory"
import { useSubscriptionsQuery } from "@/lib/queries/use-subscriptions"
import {
    useTransactionsRangeQuery,
} from "@/lib/queries/use-transactions-range"
import { useTransactionsWorkspaceAuxQuery } from "@/lib/queries/use-transactions-workspace-aux-query"
import { useRecurringBillingCatchup } from "@/lib/queries/use-recurring-billing-catchup"
import type { TransactionsRangeKey } from "@/lib/queries/keys"

function ymFromFullCalendarMonth(from: string, to: string): string | null {
    const ym = from.slice(0, 7)
    if (!/^\d{4}-\d{2}$/.test(ym)) return null
    try {
        const bounds = periodBoundsFromYearMonth(ym)
        if (from === bounds.period_start && to === bounds.period_end) return ym
    } catch {
        return null
    }
    return null
}

/** Dashboard URL: `month=` wins; else full-month `from`/`to`; else legacy `preset`. */
function readInitialYm(sp: URLSearchParams): string {
    const monthParam = sp.get("month")
    if (monthParam && /^\d{4}-\d{2}$/.test(monthParam)) {
        const [ys, ms] = monthParam.split("-")
        const y = Number(ys)
        const m = Number(ms)
        if (Number.isFinite(y) && m >= 1 && m <= 12) {
            return `${y}-${String(m).padStart(2, "0")}`
        }
    }
    const from = sp.get("from")
    const to = sp.get("to")
    if (
        from &&
        to &&
        /^\d{4}-\d{2}-\d{2}$/.test(from) &&
        /^\d{4}-\d{2}-\d{2}$/.test(to)
    ) {
        const ym = ymFromFullCalendarMonth(from, to)
        if (ym) return ym
    }
    const presetRaw = sp.get("preset")
    if (isDashboardPresetKey(presetRaw)) {
        if (presetRaw === "thisMonth") return formatYearMonth(new Date())
        if (presetRaw === "prevMonth") {
            return shiftYearMonth(formatYearMonth(new Date()), -1)
        }
        const r = getDashboardPresetRange(presetRaw)
        const ymGuess = ymFromFullCalendarMonth(r.from, r.to)
        if (ymGuess) return ymGuess
    }
    return formatYearMonth(new Date())
}

function paddedCalendarIsoRange(calendarYm: string): TransactionsRangeKey {
    const { period_start, period_end } = periodBoundsFromYearMonth(calendarYm)
    const prevCalYm = shiftYearMonth(calendarYm, -1)
    const nextCalYm = shiftYearMonth(calendarYm, 1)
    const calPadStart = periodBoundsFromYearMonth(prevCalYm).period_start
    const calPadEnd = periodBoundsFromYearMonth(nextCalYm).period_end
    const txFrom = minYmd(period_start, calPadStart)
    const txTo = maxYmd(period_end, calPadEnd)
    return {
        from: filterRangeStartIso(txFrom),
        to: filterRangeEndIso(txTo),
    }
}

function attachCategoriesToSubscriptions(
    subs: WorkspaceSubscription[],
    categories: Category[],
): WorkspaceSubscription[] {
    const byId = new Map(categories.map((c) => [c.id, c]))
    return subs.map((s) => ({
        ...s,
        category: s.category_id ? byId.get(s.category_id) ?? null : null,
    })) as WorkspaceSubscription[]
}

function minYmd(a: string, b: string) {
    return a.localeCompare(b) <= 0 ? a : b
}

function maxYmd(a: string, b: string) {
    return a.localeCompare(b) >= 0 ? a : b
}

function subscriptionPostedKey(t: Transaction): string | null {
    if (t.type !== "expense") return null
    const sid = t.subscription_id
    if (!sid) return null
    const ymd = transactionLocalYmd(t.date)
    if (!ymd) return null
    return `${sid}:${ymd}`
}

/** Resolved row from `workspace_member_directory` for dashboard attribution. */
export type WorkspaceMemberDirectoryEntry = {
    full_name: string | null
    email: string
    avatar_url: string | null
    avatar_color: string | null
}

function fallbackDirectoryEntryForUser(user: {
    id: string
    email?: string | null
    user_metadata?: Record<string, unknown> | null
}): WorkspaceMemberDirectoryEntry {
    const metaName = user.user_metadata?.full_name
    const fullName =
        typeof metaName === "string" && metaName.trim() !== ""
            ? metaName.trim()
            : null
    return {
        full_name: fullName,
        email: user.email ?? "",
        avatar_url: null,
        avatar_color: null,
    }
}

export function useDashboardData() {
    const queryClient = useQueryClient()
    const { user, loading: authLoading } = useAuth()
    const {
        currentWorkspaceId,
        loading: workspaceLoading,
        error: workspaceError,
    } = useWorkspace()
    const router = useRouter()
    const pathname = usePathname()
    const searchParams = useSearchParams()

    const [calendarYm, setCalendarYmState] = useState(() =>
        formatYearMonth(new Date()),
    )

    useEffect(() => {
        const ym = readInitialYm(searchParams)
        // eslint-disable-next-line react-hooks/set-state-in-effect -- sync month from URL search params
        setCalendarYmState((prev) => (prev === ym ? prev : ym))
    }, [searchParams])

    const replaceUrlForMonth = useCallback(
        (ym: string) => {
            const { period_start, period_end } = periodBoundsFromYearMonth(ym)
            const nowYm = formatYearMonth(new Date())
            const preset: DashboardDatePresetKey =
                ym === nowYm ? "thisMonth" : "custom"
            const p = new URLSearchParams()
            p.set("month", ym)
            p.set("from", period_start)
            p.set("to", period_end)
            p.set("preset", preset)
            // O filtro de "Para onde vai o dinheiro" atravessa a troca de mês.
            const categoria = searchParams.get("categoria")
            if (categoria) p.set("categoria", categoria)
            router.replace(`${pathname}?${p.toString()}`, { scroll: false })
        },
        [pathname, router, searchParams],
    )

    const setCalendarYm = useCallback(
        (ym: string) => {
            setCalendarYmState(ym)
            replaceUrlForMonth(ym)
        },
        [replaceUrlForMonth],
    )

    const range = useMemo(() => {
        const { period_start, period_end } =
            periodBoundsFromYearMonth(calendarYm)
        const nowYm = formatYearMonth(new Date())
        const preset: DashboardDatePresetKey =
            calendarYm === nowYm ? "thisMonth" : "custom"
        return { from: period_start, to: period_end, preset }
    }, [calendarYm])

    const todayYmd = useMemo(() => localYmdFromDate(new Date()), [])

    const paddedTxIsoRange = useMemo(
        (): TransactionsRangeKey => paddedCalendarIsoRange(calendarYm),
        [calendarYm],
    )

    const prevCalendarYm = useMemo(
        () => shiftYearMonth(calendarYm, -1),
        [calendarYm],
    )

    const prevPaddedTxIsoRange = useMemo(
        (): TransactionsRangeKey => paddedCalendarIsoRange(prevCalendarYm),
        [prevCalendarYm],
    )

    const queriesEnabled =
        Boolean(user?.id && currentWorkspaceId) &&
        !authLoading &&
        !workspaceLoading

    // A previsão do Painel já pede uma janela que cobre os dois meses: um pedido só.
    const janelaPrevisao = useMemo(() => janelaDaPrevisao(todayYmd), [todayYmd])

    const txQuery = useTransactionsRangeQuery(
        currentWorkspaceId,
        paddedTxIsoRange,
        { enabled: queriesEnabled, cover: janelaPrevisao },
    )

    const prevTxQuery = useTransactionsRangeQuery(
        currentWorkspaceId,
        prevPaddedTxIsoRange,
        { enabled: queriesEnabled, cover: janelaPrevisao },
    )

    const categoriesQuery = useCategoriesQuery(
        queriesEnabled ? currentWorkspaceId : null,
    )
    const creditCardsQuery = useCreditCardsQuery(
        queriesEnabled ? currentWorkspaceId : null,
    )
    const subscriptionsRawQuery = useSubscriptionsQuery(
        queriesEnabled ? currentWorkspaceId : null,
    )
    const installmentPlansQuery = useInstallmentPlansQuery(
        queriesEnabled ? currentWorkspaceId : null,
    )
    const ccRowsQuery = useCreditCardExpenseRowsQuery(
        queriesEnabled ? currentWorkspaceId : null,
    )
    const memberDirQuery = useMemberDirectoryQuery(
        queriesEnabled ? currentWorkspaceId : null,
    )
    const statementTotalsQuery = useStatementTotalsQuery(
        currentWorkspaceId,
        queriesEnabled,
    )
    const workspaceAuxQuery = useTransactionsWorkspaceAuxQuery(
        queriesEnabled ? currentWorkspaceId : null,
        queriesEnabled,
    )

    useRecurringBillingCatchup(currentWorkspaceId, queriesEnabled)

    const pendingBillsDashboardQuery = usePendingBillsDashboardQuery(
        currentWorkspaceId,
        queriesEnabled,
    )

    const categories = categoriesQuery.data ?? []
    const txRowsRaw = txQuery.data ?? []
    const transactionsWide = useMemo(() => {
        const byId = new Map(categories.map((c) => [c.id, c]))
        return txRowsRaw.map((t) => ({
            ...t,
            category: t.category_id ? byId.get(t.category_id) : undefined,
        })) as Transaction[]
    }, [txRowsRaw, categories])
    const prevTransactions = useMemo(() => prevTxQuery.data ?? [], [prevTxQuery.data])
    const creditCards = creditCardsQuery.data ?? []
    const creditCardClosingLookup = useMemo(
        () => buildCreditCardClosingLookup(creditCards),
        [creditCards],
    )
    const subscriptions = useMemo(
        () =>
            attachCategoriesToSubscriptions(
                subscriptionsRawQuery.data ?? [],
                categories,
            ),
        [subscriptionsRawQuery.data, categories],
    )
    const installmentPlans = installmentPlansQuery.data ?? []
    const ccRows: CcTxRow[] = ccRowsQuery.data ?? []

    const invoicePaymentsFromQuery =
        workspaceAuxQuery.data?.invoicePayments ?? []
    const invoicePaidByCardClose = useMemo(
        () => chavesDeFaturasPagas(invoicePaymentsFromQuery),
        [invoicePaymentsFromQuery],
    )

    const memberDirectoryByUserId = useMemo(() => {
        if (!user?.id) return {}
        if (memberDirQuery.isPending && !memberDirQuery.data) {
            return { [user.id]: fallbackDirectoryEntryForUser(user) }
        }
        const rows = memberDirQuery.data
        if (!rows || memberDirQuery.isError) {
            return { [user.id]: fallbackDirectoryEntryForUser(user) }
        }
        const nextDir: Record<string, WorkspaceMemberDirectoryEntry> = {}
        for (const row of rows) {
            nextDir[row.user_id] = {
                full_name: row.full_name,
                email: row.email ?? "",
                avatar_url: row.avatar_url ?? null,
                avatar_color: row.avatar_color ?? null,
            }
        }
        if (!nextDir[user.id]) {
            nextDir[user.id] = fallbackDirectoryEntryForUser(user)
        }
        return nextDir
    }, [memberDirQuery.data, memberDirQuery.isError, user])

    const coreQueriesPending =
        queriesEnabled &&
        (txQuery.isPending ||
            categoriesQuery.isPending ||
            creditCardsQuery.isPending ||
            prevTxQuery.isPending)

    const [loadingTimedOut, setLoadingTimedOut] = useState(false)
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    useEffect(() => {
        if (!queriesEnabled || !coreQueriesPending) {
            if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null }
            // O estouro vale para uma carga só: sem isto, depois do primeiro,
            // trocar de carteira nunca mais mostrava o carregando.
            startTransition(() => setLoadingTimedOut(false))
            return
        }
        if (timerRef.current) return
        timerRef.current = setTimeout(() => {
            startTransition(() => setLoadingTimedOut(true))
        }, 8_000)
        return () => {
            if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null }
        }
    }, [queriesEnabled, coreQueriesPending])

    const loading =
        authLoading ||
        workspaceLoading ||
        (coreQueriesPending && !loadingTimedOut)

    const hadTxDataRef = useRef(false)
    useEffect(() => {
        if (transactionsWide.length > 0) hadTxDataRef.current = true
    }, [transactionsWide])

    useEffect(() => {
        if (!queriesEnabled) return
        if (!txQuery.isError) return
        if (!hadTxDataRef.current) return
        if (isPostgrestTransientNetworkError(txQuery.error)) return
        toastError(
            userFacingFetchError(txQuery.error, "Não foi possível atualizar o painel"),
            { description: "Mostrando a última versão carregada." },
        )
    }, [queriesEnabled, txQuery.isError, txQuery.error])

    const refetchDashboard = useCallback(async () => {
        if (!currentWorkspaceId) return
        await invalidateWorkspaceData(queryClient, currentWorkspaceId, {
            domains: ["all"],
        })
    }, [currentWorkspaceId, queryClient])

    const transactionsInRange = useMemo(() => {
        return transactionsWide.filter((t) =>
            transactionCountsInExpenseMonth(t, calendarYm, creditCardClosingLookup),
        )
    }, [transactionsWide, calendarYm, creditCardClosingLookup])

    const snapshots = useMemo(() => {
        const today = new Date()
        const map = new Map<
            string,
            ReturnType<typeof buildCardMonthlyInvoiceSnapshot>
        >()
        for (const c of creditCards) {
            map.set(
                c.id,
                buildCardMonthlyInvoiceSnapshot(c, ccRows, calendarYm, today, {
                    installmentPlans,
                }),
            )
        }
        return map
    }, [creditCards, ccRows, installmentPlans, calendarYm])

    const totalOpenInvoices = useMemo(() => {
        let t = 0
        for (const c of creditCards) {
            if (!c.is_active) continue
            const snap = snapshots.get(c.id)
            if (!snap) continue
            const closeYmd = localYmdFromDate(snap.close)
            // Fatura já paga não é valor em aberto.
            if (invoicePaidByCardClose.has(statementTotalKey(c.id, closeYmd))) continue
            // Fechada, vale o total do banco quando a pessoa o informou.
            const banco =
                snap.status === "closed"
                    ? bancoTotalDoCiclo(statementTotalsQuery.data, c.id, closeYmd)
                    : null
            t += totalComBanco(Number(snap.committedTotal), banco).total
        }
        return t
    }, [creditCards, snapshots, invoicePaidByCardClose, statementTotalsQuery.data])

    const kpiCurrent = useMemo(
        () =>
            aggregateIncomeExpenseForMonth(
                transactionsWide,
                calendarYm,
                creditCardClosingLookup,
            ),
        [transactionsWide, calendarYm, creditCardClosingLookup],
    )
    const kpiPrev = useMemo(() => {
        // Mês em curso: compara com o mesmo pedaço do mês anterior (dia 1 até
        // hoje), e não com o mês inteiro, que sempre parecia maior.
        const range = todayYmd.startsWith(calendarYm)
            ? previousMonthSamePeriodRange(calendarYm, todayYmd)
            : null
        const rows = range
            ? prevTransactions.filter((t) => t.date.slice(0, 10) <= range.to)
            : prevTransactions
        return aggregateIncomeExpenseForMonth(rows, prevCalendarYm, creditCardClosingLookup)
    }, [prevTransactions, prevCalendarYm, creditCardClosingLookup, calendarYm, todayYmd])

    const expenseByCategory = useMemo(
        () => despesaPorCategoria(transactionsInRange, categories),
        [transactionsInRange, categories],
    )

    const pendingBillRows = pendingBillsDashboardQuery.data ?? []

    const paymentArgs = useMemo(
        () => ({
            todayYmd,
            subscriptions,
            installmentPlans,
            creditCards,
            transactions: transactionsWide,
            pendingBillInstances: pendingBillRows,
        }),
        [
            todayYmd,
            subscriptions,
            installmentPlans,
            creditCards,
            transactionsWide,
            pendingBillRows,
        ],
    )

    const calendarEvents = useMemo(
        () => buildPaymentEventsForMonth(calendarYm, paymentArgs),
        [calendarYm, paymentArgs],
    )

    const plannedExpenseDelta = useMemo(() => {
        const postedBySubscriptionDay = new Set<string>()
        for (const t of transactionsWide) {
            const key = subscriptionPostedKey(t)
            if (key) postedBySubscriptionDay.add(key)
        }

        const expenseMonthArgs = {
            subscriptions,
            installmentPlans,
            closingLookup: creditCardClosingLookup,
        }

        let delta = 0
        for (const e of calendarEvents) {
            if (e.amount == null) continue
            if (e.kind === "installment") {
                if (
                    !paymentEventCountsInExpenseMonth(
                        e,
                        calendarYm,
                        expenseMonthArgs,
                    )
                ) {
                    continue
                }
                delta += Number(e.amount)
                continue
            }
            if (e.kind === "bill_due") {
                delta += Number(e.amount)
                continue
            }
            if (e.kind === "subscription") {
                const sid = e.metaId
                if (sid && postedBySubscriptionDay.has(`${sid}:${e.dateYmd}`)) {
                    continue
                }
                if (
                    !paymentEventCountsInExpenseMonth(
                        e,
                        calendarYm,
                        expenseMonthArgs,
                    )
                ) {
                    continue
                }
                delta += Number(e.amount)
            }
        }
        return delta
    }, [
        calendarEvents,
        transactionsWide,
        calendarYm,
        subscriptions,
        installmentPlans,
        creditCardClosingLookup,
    ])

    const kpiPlanned = useMemo(() => {
        const expense = kpiCurrent.expense + plannedExpenseDelta
        return {
            ...kpiCurrent,
            expense,
            net: kpiCurrent.income - expense,
        }
    }, [kpiCurrent, plannedExpenseDelta])

    const upcomingPayments = useMemo(
        () => buildUpcomingPaymentsForVisibleMonth(calendarEvents, todayYmd),
        [calendarEvents, todayYmd],
    )

    const calendarSummary = useMemo(() => {
        let closings = 0
        for (const e of calendarEvents) {
            if (e.kind === "card_close") closings += 1
        }
        return {
            /** Mesma base que KPI Despesas (planejado) − despesas lançadas. */
            projected: plannedExpenseDelta,
            /** Mesma base que `aggregateIncomeExpenseForMonth` (mês de despesa). */
            paid: kpiCurrent.expense,
            closings,
        }
    }, [calendarEvents, plannedExpenseDelta, kpiCurrent.expense])

    const installmentsEndingSoon = useMemo(
        () => findInstallmentPlansEndingSoon(installmentPlans),
        [installmentPlans],
    )

    // As faturas fechadas não pagas: sempre "hoje", fora do mês escolhido no Painel.
    // O total do banco chega filtrado pela RLS de `statementTotals`, como na lista e no detalhe.
    // Nada aparece antes de os pagamentos chegarem, nem se a consulta deles falhar (o aux
    // devolve `invoicePayments: null`, e o bloco fica escondido); o total do banco que
    // falhou cai no calculado.
    const pagamentosProntos = workspaceAuxQuery.isSuccess ? workspaceAuxQuery.data.invoicePayments : undefined
    const totaisProntos = statementTotalsQuery.isPending ? undefined : (statementTotalsQuery.data ?? [])
    const faturasAPagar = useMemo(
        () =>
            faturasDoPainel({
                workspaceId: currentWorkspaceId,
                creditCards: creditCardsQuery.data,
                ccRows: ccRowsQuery.data,
                installmentPlans: installmentPlansQuery.data,
                invoicePayments: pagamentosProntos,
                statementTotals: totaisProntos,
                today: new Date(),
            }),
        [
            currentWorkspaceId,
            creditCardsQuery.data,
            ccRowsQuery.data,
            installmentPlansQuery.data,
            pagamentosProntos,
            totaisProntos,
        ],
    )

    // O mesmo que Contas a pagar invalida depois de pagar uma fatura.
    const refetchFaturasPagas = useCallback(async () => {
        if (!currentWorkspaceId) return
        await invalidateWorkspaceData(queryClient, currentWorkspaceId, {
            domains: ["bills", "transactions", "credit_cards", "credit_card_expense_rows"],
        })
    }, [currentWorkspaceId, queryClient])

    return {
        todayYmd,
        user,
        authLoading,
        currentWorkspaceId,
        workspaceLoading,
        workspaceError,
        loading,
        range,
        calendarYm,
        setCalendarYm,
        transactionsInRange,
        transactionsWide,
        prevTransactions,
        creditCardClosingLookup,
        subscriptions,
        installmentPlans,
        creditCards,
        categories,
        snapshots,
        totalOpenInvoices,
        kpiCurrent,
        kpiPrev,
        kpiPlanned,
        expenseByCategory,
        calendarEvents,
        calendarSummary,
        upcomingPayments,
        installmentsEndingSoon,
        memberDirectoryByUserId,
        invoicePaidByCardClose,
        faturasAPagar,
        refetchFaturasPagas,
        refetch: refetchDashboard,
    }
}
