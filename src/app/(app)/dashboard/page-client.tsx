"use client"

import { useCallback, useState } from "react"
import dynamic from "next/dynamic"
import { useAuth } from "@/components/providers"
import { useWorkspace } from "@/components/workspace-provider"
import { useGarantirOrcamentosDoMes } from "@/hooks/use-garantir-orcamentos-do-mes"
import {
    Alert,
    AlertAction,
    AlertActions,
    AlertDescription,
    AlertTitle,
} from "@/components/ui/alert"
import { Card, CardContent, CardMessage } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { DashboardPageSkeleton } from "@/components/dashboard/dashboard-page-skeleton"
import { useDashboardData } from "@/components/dashboard/use-dashboard-data"
import { DashboardToolbar } from "@/components/dashboard/dashboard-toolbar"
import { useMonthInHeader } from "@/components/categories/categories-toolbar"
import { DashboardKpiCards } from "@/components/dashboard/dashboard-kpi-cards"
import { DashboardFaturasAPagar } from "@/components/dashboard/dashboard-faturas-a-pagar"
import { JornadaCartaoWireframe } from "@/components/wireframe/jornada-cartao-wireframe"
import { AConferirContagemWireframe } from "@/components/wireframe/a-conferir-contagem-wireframe"
import { SeguroDoPainelWireframe } from "@/components/wireframe/seguro-para-gastar-wireframe"
import { ResumoDaCarteiraProjetoWireframe } from "@/components/wireframe/projetos-wireframe"
import { SaldoEAcertoWireframe } from "@/components/wireframe/divisao-wireframe"
import { InsightsDoPainel } from "@/components/wireframe/insights-wireframe"
import { DashboardParaOndeVai } from "@/components/dashboard/dashboard-para-onde-vai"
import { DashboardPaymentsCalendar } from "@/components/dashboard/dashboard-payments-calendar"
import { DashboardOpenInvoices } from "@/components/dashboard/dashboard-open-invoices"
import { DashboardInstallmentsEndingSoon } from "@/components/dashboard/dashboard-installments-ending-soon"
import {
    DashboardPaymentEventPreviewSheet,
    type DashboardPaymentPreviewModel,
} from "@/components/dashboard/dashboard-payment-event-preview-sheet"
import type { PaymentEvent, UpcomingPaymentRow } from "@/components/dashboard/payment-events"
import { ExcluirLancamentosDialog } from "@/components/transactions/excluir-lancamentos-dialog"
import { TransactionDetailSheet } from "@/components/transactions/transaction-detail-sheet"
import type {
    InstallmentPlanUpdatePayload,
    TransactionFormSavePayload,
    TransactionSaveResult,
} from "@/components/transactions/transaction-form-types"
import { ROUTES } from "@/config/navigation"
import { supabase } from "@/lib/supabase"
import type { Transaction } from "@/lib/supabase"
import {
    fetchOriginTransactionIdForInstallmentPlan,
    fetchTransactionForDetailSheet,
} from "@/lib/transactions-detail-sheet-query"
import {
    deleteTransactionsByIds,
    persistInstallmentPlanUpdate,
    persistTransactionSave,
} from "@/lib/transaction-detail-sheet-mutations"
import { toastError } from "@/lib/toast"
import { dispatchFinanceTransactionsMutated } from "@/lib/workspace-data-events"
import { useQueryClient } from "@tanstack/react-query"

const DashboardExpenseCategories = dynamic(
    () =>
        import("@/components/dashboard/dashboard-expense-categories").then(
            (m) => ({ default: m.DashboardExpenseCategories }),
        ),
    {
        ssr: false,
        loading: () => (
            <Card>
                <CardContent className="min-h-70 pt-6">
                    <Skeleton className="h-55 w-full rounded-lg" />
                </CardContent>
            </Card>
        ),
    },
)

function previewFrom(e: PaymentEvent | UpcomingPaymentRow): DashboardPaymentPreviewModel {
    return {
        kind: e.kind,
        dateYmd: e.dateYmd,
        title: e.title,
        amount: e.amount,
        sourceHref: e.sourceHref,
        metaId: e.metaId,
        installmentPlanId: e.installmentPlanId,
    }
}

export default function DashboardPageClient() {
    const queryClient = useQueryClient()
    const { loading: authLoading } = useAuth()
    const {
        currentWorkspace,
        currentWorkspaceId,
        isAdulto,
        loading: workspaceLoading,
        error: workspaceError,
        refreshWorkspaces,
    } = useWorkspace()

    const d = useDashboardData()
    useGarantirOrcamentosDoMes(currentWorkspaceId)
    // No telefone o mês mora no cabeçalho, colado à lupa; no desktop, na barra da tela.
    useMonthInHeader({ budgetMonthYm: d.calendarYm, onBudgetMonthYmChange: d.setCalendarYm })

    const [detailTransaction, setDetailTransaction] = useState<Transaction | null>(
        null,
    )
    const [detailOpen, setDetailOpen] = useState(false)
    const [detailLaunchEdit, setDetailLaunchEdit] = useState(false)
    const [saving, setSaving] = useState(false)
    const [pendingDelete, setPendingDelete] = useState<Transaction | null>(null)
    const [deleting, setDeleting] = useState(false)
    const [preview, setPreview] = useState<DashboardPaymentPreviewModel | null>(
        null,
    )
    const [previewOpen, setPreviewOpen] = useState(false)


    const openEventPreview = useCallback((model: DashboardPaymentPreviewModel) => {
        setDetailOpen(false)
        setDetailTransaction(null)
        setDetailLaunchEdit(false)
        setPreview(model)
        setPreviewOpen(true)
    }, [])

    const openTransactionDetailById = useCallback(
        async (transactionId: string) => {
            if (!d.currentWorkspaceId) return
            setPreviewOpen(false)
            setPreview(null)
            setDetailLaunchEdit(false)
            const { transaction, errorMessage } =
                await fetchTransactionForDetailSheet(supabase, {
                    transactionId,
                    workspaceId: d.currentWorkspaceId,
                    creditCards: d.creditCards,
                })
            if (!transaction) {
                toastError(errorMessage ?? "Transação não encontrada")
                return
            }
            setDetailTransaction(transaction)
            setDetailOpen(true)
        },
        [d.currentWorkspaceId, d.creditCards],
    )

    const openInstallmentPlanTransactionDetail = useCallback(
        async (planId: string) => {
            if (!d.currentWorkspaceId) return
            const { transactionId, errorMessage } =
                await fetchOriginTransactionIdForInstallmentPlan(supabase, {
                    planId,
                    workspaceId: d.currentWorkspaceId,
                })
            if (!transactionId) {
                toastError(
                    errorMessage ??
                        "Nenhuma transação lançada para esta compra parcelada ainda",
                )
                return
            }
            await openTransactionDetailById(transactionId)
        },
        [d.currentWorkspaceId, openTransactionDetailById],
    )

    const handleDetailLaunchEditConsumed = useCallback(() => {
        setDetailLaunchEdit(false)
    }, [])

    const handleSave = useCallback(
        async (payload: TransactionFormSavePayload): Promise<TransactionSaveResult> => {
            if (!d.user || !d.currentWorkspaceId) return false
            setSaving(true)
            const ok = await persistTransactionSave({
                supabase,
                user: d.user,
                workspaceId: d.currentWorkspaceId,
                payload,
                resolveEditingTransaction: (editingId) =>
                    detailTransaction?.id === editingId ? detailTransaction : null,
                // Otimista: a releitura das listas é a do fim da escrita (no lugar da ponte).
                queryClient,
                onAfterSuccess: async () => {
                    await d.refetch()
                },
            })
            setSaving(false)
            if (ok && payload.editingId && d.currentWorkspaceId) {
                const { transaction } = await fetchTransactionForDetailSheet(
                    supabase,
                    {
                        transactionId: payload.editingId,
                        workspaceId: d.currentWorkspaceId,
                        creditCards: d.creditCards,
                    },
                )
                if (transaction) setDetailTransaction(transaction)
            }
            return ok
        },
        [
            d.user,
            d.currentWorkspaceId,
            d.creditCards,
            detailTransaction,
            d.refetch,
        ],
    )

    const handleUpdateInstallmentPlan = useCallback(
        async (
            planId: string,
            payload: InstallmentPlanUpdatePayload,
        ): Promise<boolean> => {
            if (!d.currentWorkspaceId) return false
            setSaving(true)
            const ok = await persistInstallmentPlanUpdate({
                supabase,
                planId,
                payload,
                onAfterSuccess: async () => {
                    await d.refetch()
                    dispatchFinanceTransactionsMutated()
                },
            })
            setSaving(false)
            if (ok && detailTransaction?.id && d.currentWorkspaceId) {
                const { transaction } = await fetchTransactionForDetailSheet(
                    supabase,
                    {
                        transactionId: detailTransaction.id,
                        workspaceId: d.currentWorkspaceId,
                        creditCards: d.creditCards,
                    },
                )
                if (transaction) setDetailTransaction(transaction)
            }
            return ok
        },
        [
            d.currentWorkspaceId,
            d.creditCards,
            detailTransaction?.id,
            d.refetch,
        ],
    )

    const confirmDelete = useCallback(async () => {
        if (!pendingDelete) return
        setDeleting(true)
        if (!d.currentWorkspaceId) return
        const ok = await deleteTransactionsByIds(
            supabase,
            [pendingDelete.id],
            d.currentWorkspaceId,
            { queryClient },
        )
        setDeleting(false)
        if (!ok) return
        setPendingDelete(null)
        await d.refetch()
    }, [pendingDelete, d.refetch, queryClient])

    if (workspaceError) {
        return (
            <Alert tone="destructive">
                <AlertTitle>Não foi possível carregar as carteiras</AlertTitle>
                <AlertDescription>{workspaceError}</AlertDescription>
                <AlertActions placement="inline">
                    <AlertAction onClick={() => void refreshWorkspaces()}>
                        Tentar novamente
                    </AlertAction>
                </AlertActions>
            </Alert>
        )
    }

    if (!authLoading && !workspaceLoading && !currentWorkspaceId) {
        return (
            <Card>
                <CardMessage>
                    Nenhum espaço de trabalho selecionado. Escolha um espaço no menu
                    lateral para continuar.
                </CardMessage>
            </Card>
        )
    }

    if (d.loading) {
        return <DashboardPageSkeleton />
    }

    return (
        <div className="min-w-0 max-w-full space-y-5">
            {/* A fatura fechada não paga, no topo e sempre "hoje"; o próprio bloco esconde do convidado. */}
            <DashboardFaturasAPagar
                linhas={d.faturasAPagar.linhas}
                resumo={d.faturasAPagar.resumo}
                onPaid={d.refetchFaturasPagas}
            />

            <JornadaCartaoWireframe />

            <DashboardToolbar
                calendarYm={d.calendarYm}
                onCalendarYmChange={d.setCalendarYm}
            />

            {/* A carteira de projeto (Bloco 7C) não tem previsão: o resumo dela no lugar do seguro.
                O convidado não o vê: o orçamento é da casa, e a RLS só lhe devolve as dele. */}
            {currentWorkspace?.purpose === "project" ? (
                isAdulto ? (
                    <ResumoDaCarteiraProjetoWireframe workspace={currentWorkspace} />
                ) : null
            ) : (
                <SeguroDoPainelWireframe workspaceId={d.currentWorkspaceId} calendarYm={d.calendarYm} />
            )}

            {/* O saldo da carteira dividida (Bloco 7C): só para os adultos; o próprio quadro confere. */}
            <SaldoEAcertoWireframe />

            <InsightsDoPainel workspaceId={d.currentWorkspaceId} calendarYm={d.calendarYm} categorias={d.categories} />

            <div className="relative">
                <DashboardKpiCards
                    kpiCurrent={d.kpiCurrent}
                    kpiPrev={d.kpiPrev}
                    kpiPlanned={d.kpiPlanned}
                    totalOpenInvoices={d.totalOpenInvoices}
                />
            </div>

            {d.currentWorkspaceId ? <AConferirContagemWireframe workspaceId={d.currentWorkspaceId} /> : null}

            {/* O convidado tem o Painel dele (`PainelPorPapel`); a guarda fica aqui também. */}
            {isAdulto ? (
                <DashboardParaOndeVai
                    calendarYm={d.calendarYm}
                    todayYmd={d.todayYmd}
                    categories={d.categories}
                    transactionsWide={d.transactionsWide}
                    prevTransactions={d.prevTransactions}
                    lookup={d.creditCardClosingLookup}
                    creditCards={d.creditCards}
                    installmentPlans={d.installmentPlans}
                    subscriptions={d.subscriptions}
                    previstoDaCarteira={d.calendarSummary.projected}
                />
            ) : null}

            <div className="min-h-0 min-w-0">
                <DashboardPaymentsCalendar
                    calendarYm={d.calendarYm}
                    onCalendarYmChange={d.setCalendarYm}
                    events={d.calendarEvents}
                    todayYmd={d.todayYmd}
                    summary={d.calendarSummary}
                    upcomingRows={d.upcomingPayments}
                    onTransactionPostedClick={(id) => {
                        void openTransactionDetailById(id)
                    }}
                    onPaymentEventPreview={(e) => {
                        openEventPreview(previewFrom(e))
                    }}
                    onUpcomingPaymentClick={(r) => {
                        openEventPreview(previewFrom(r))
                    }}
                />
            </div>

            <div className="relative min-w-0">
                <div
                    className={[
                        "grid grid-cols-1 gap-5",
                        "lg:grid-cols-2 lg:items-start lg:gap-x-4 xl:gap-x-6",
                    ].join(" ")}
                >
                    <DashboardExpenseCategories
                        data={d.expenseByCategory}
                        calendarYm={d.calendarYm}
                    />
                    <div className="min-w-0 space-y-5">
                        <DashboardOpenInvoices
                            cards={d.creditCards}
                            snapshots={d.snapshots}
                            calendarYm={d.calendarYm}
                            paidCardCloseKeys={d.invoicePaidByCardClose}
                        />
                        <DashboardInstallmentsEndingSoon
                            endingSoon={d.installmentsEndingSoon}
                            creditCards={d.creditCards}
                            onPlanClick={(plan) => {
                                void openInstallmentPlanTransactionDetail(
                                    plan.planId,
                                )
                            }}
                        />
                    </div>
                </div>
            </div>

            {detailTransaction ? (
                <TransactionDetailSheet
                    transaction={detailTransaction}
                    open={detailOpen}
                    onOpenChange={(next) => {
                        setDetailOpen(next)
                        if (!next) {
                            setDetailTransaction(null)
                            setDetailLaunchEdit(false)
                        }
                    }}
                    creditCards={d.creditCards}
                    categories={d.categories}
                    categoriesHref={ROUTES.DASHBOARD_CATEGORIES}
                    creditCardsHref={ROUTES.CREDIT_CARDS}
                    subscriptionsHref={ROUTES.SUBSCRIPTIONS}
                    saving={saving}
                    onSave={handleSave}
                    onUpdateInstallmentPlan={handleUpdateInstallmentPlan}
                    launchInEditMode={detailLaunchEdit}
                    onLaunchEditConsumed={handleDetailLaunchEditConsumed}
                    onDelete={(tx) => {
                        setDetailOpen(false)
                        setDetailTransaction(null)
                        setDetailLaunchEdit(false)
                        setPendingDelete(tx)
                    }}
                />
            ) : null}

            <DashboardPaymentEventPreviewSheet
                open={previewOpen}
                onOpenChange={(open) => {
                    setPreviewOpen(open)
                    if (!open) setPreview(null)
                }}
                preview={preview}
                installmentPlans={d.installmentPlans}
                categories={d.categories}
            />

            <ExcluirLancamentosDialog
                linhas={pendingDelete ? [pendingDelete] : []}
                pending={deleting}
                open={pendingDelete !== null}
                onOpenChange={(open) => {
                    if (!open && !deleting) setPendingDelete(null)
                }}
                onConfirm={() => void confirmDelete()}
            />
        </div>
    )
}
