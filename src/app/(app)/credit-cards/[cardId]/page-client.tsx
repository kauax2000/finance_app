"use client"

import { formatMoneyBrlInput, parseMoneyBrl } from "@/lib/money-brl"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"

import { useAuth } from "@/components/providers"
import { useWorkspace } from "@/components/workspace-provider"
import {
    supabase,
    type Category,
    type CreditCard,
    type CreditCardInvoicePayment,
    type Transaction,
    type WorkspaceInstallmentPlan,
} from "@/lib/supabase"
import {
    deleteCreditCard,
    setCreditCardActive,
    updateCreditCard,
} from "@/lib/credit-cards/mutations"
import {
    formatSupabasePostgrestError,
    isPostgrestRelationMissingError,
} from "@/lib/supabase-errors"
import { toastError, toastSuccess } from "@/lib/toast"
import { CustomForm, FormCancel, FormSubmit } from "@/components/ui/form"
import {
    Card,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
    EmptyState,
    EmptyStateActions,
    EmptyStateCode,
    EmptyStateDescription,
    EmptyStateTitle,
} from "@/components/ui/empty-state"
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
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ExcluirLancamentosDialog } from "@/components/transactions/excluir-lancamentos-dialog"
import { TransactionDetailSheet } from "@/components/transactions/transaction-detail-sheet"
import type {
    InstallmentPlanUpdatePayload,
    TransactionFormSavePayload,
} from "@/components/transactions/transaction-form-types"
import { CreditCardDetailSkeleton } from "@/components/credit-cards/credit-card-detail-skeleton"
import { CreditCardDetailView } from "@/components/credit-cards/credit-card-detail-view"
import { CreditCardFormFields } from "@/components/credit-cards/credit-card-form-fields"
import { parseExpiryFields } from "@/components/credit-cards/credit-card-form-shared"
import { resolveCreditCardForSave } from "@/lib/credit-card-number"
import {
    buildCardCycleSnapshot,
    cycleOffsetBoundsForCard,
    shiftRefDateByCycles,
} from "@/lib/credit-card-billing"
import { cycleOffsetForCloseYmd } from "@/lib/credit-card-invoice-preview"
import {
    buildCreditCardInvoiceAnalytics,
    filterCardExpensesInWindow,
} from "@/lib/credit-card-invoice-analytics"
import {
    ccAnalyticsRowsToListTransactions,
    fetchCreditCardExpenseRowsForCard,
    fetchCreditCardInvoicePaymentsForCard,
    fetchWorkspaceInstallmentPlansForCard,
    INVOICE_POSTED_TX_DISPLAY_CAP,
    transactionIdForInstallmentPlan,
    type CcTxAnalyticsRow,
} from "@/lib/credit-cards-workspace-transactions"
import type { WorkspaceMemberDirectoryEntry } from "@/components/dashboard/use-dashboard-data"
import { formatYearMonth } from "@/lib/budget-month"
import { useMemberDirectoryQuery } from "@/lib/queries/use-member-directory"
import {
    deleteTransactionsByIds,
    persistInstallmentPlanUpdate,
    persistTransactionSave,
} from "@/lib/transaction-detail-sheet-mutations"
import { fetchTransactionForDetailSheet } from "@/lib/transactions-detail-sheet-query"
import { ROUTES, transactionsHrefForCreditCard } from "@/config/navigation"
import { usePageChromeSlot } from "@/components/layout/page-chrome-provider"
import { useQueryClient } from "@tanstack/react-query"
import {
    escreverPagamentoDaFatura,
    marcarFaturaNosPagamentos,
    TOAST_DO_PAGAMENTO_DA_FATURA,
} from "@/lib/bills/fatura-otimista"
import { executePayBillFlow } from "@/lib/bills/pay-bill-flow"
import type { VirtualCreditCardBill } from "@/lib/bills/credit-card-bill-projector"
import { montarResumoDoCartao } from "@/lib/credit-cards/resumo"
import { useStatementTotalsQuery } from "@/lib/queries/use-statement-totals"
import { localYmdFromDate } from "@/lib/transaction-date"

export default function CreditCardDetailPageClient() {
    const queryClient = useQueryClient()
    const router = useRouter()
    const rawParams = useParams()
    const pathname = usePathname()
    const searchParams = useSearchParams()
    const faturaParam = searchParams.get("fatura")
    const cardIdParam = rawParams.cardId
    const cardId =
        typeof cardIdParam === "string"
            ? cardIdParam
            : Array.isArray(cardIdParam)
              ? cardIdParam[0] ?? ""
              : ""

    const { user, loading: authLoading } = useAuth()
    const { currentWorkspaceId, loading: workspaceLoading, isAdulto } = useWorkspace()

    const [card, setCard] = useState<CreditCard | null>(null)
    const [ccAnalyticsRows, setCcAnalyticsRows] = useState<CcTxAnalyticsRow[]>([])
    const [installmentPlans, setInstallmentPlans] = useState<WorkspaceInstallmentPlan[]>([])
    const [invoicePayments, setInvoicePayments] = useState<CreditCardInvoicePayment[]>([])
    const [loading, setLoading] = useState(true)
    const [notFound, setNotFound] = useState(false)
    const [creditCardsTableMissing, setCreditCardsTableMissing] = useState(false)

    const [pendingCardDelete, setPendingCardDelete] = useState(false)
    const [deleting, setDeleting] = useState(false)

    const [sheetCategories, setSheetCategories] = useState<Category[]>([])
    const [sheetCreditCards, setSheetCreditCards] = useState<CreditCard[]>([])
    const [detailTransaction, setDetailTransaction] = useState<Transaction | null>(
        null
    )
    const [detailOpen, setDetailOpen] = useState(false)
    const [detailSaving, setDetailSaving] = useState(false)
    const [pendingTransactionDelete, setPendingTransactionDelete] =
        useState<Transaction | null>(null)
    const [deletingTransaction, setDeletingTransaction] = useState(false)
    const [editingOpen, setEditingOpen] = useState(false)
    const [editSaving, setEditSaving] = useState(false)
    const [editFormKey, setEditFormKey] = useState(0)

    const [cycleOffset, setCycleOffset] = useState(0)

    const [editName, setEditName] = useState("")
    const [editLastFour, setEditLastFour] = useState("")
    const [editBrand, setEditBrand] = useState<string | null>(null)
    const [editClosingDay, setEditClosingDay] = useState("")
    const [editDueDay, setEditDueDay] = useState("")
    const [editCreditLimit, setEditCreditLimit] = useState("")
    const [editExpiryMonth, setEditExpiryMonth] = useState("")
    const [editExpiryYear, setEditExpiryYear] = useState("")
    const [editHolderUserId, setEditHolderUserId] = useState<string | null>(null)

    const openEdit = useCallback((c: CreditCard) => {
        setEditFormKey((k) => k + 1)
        setEditName(c.name)
        setEditLastFour(c.last_four)
        setEditBrand(c.brand)
        setEditClosingDay(String(c.closing_day))
        setEditDueDay(String(c.due_day))
        setEditCreditLimit(
            c.credit_limit != null ? formatMoneyBrlInput(c.credit_limit) : ""
        )
        setEditExpiryMonth(
            c.expiry_month != null && c.expiry_month >= 1 && c.expiry_month <= 12
                ? String(c.expiry_month).padStart(2, "0")
                : ""
        )
        setEditExpiryYear(c.expiry_year != null ? String(c.expiry_year) : "")
        setEditHolderUserId(c.holder_user_id ?? null)
        setEditingOpen(true)
    }, [])

    const closeEdit = useCallback(() => {
        setEditingOpen(false)
        setEditName("")
        setEditLastFour("")
        setEditBrand(null)
        setEditClosingDay("")
        setEditDueDay("")
        setEditCreditLimit("")
        setEditExpiryMonth("")
        setEditExpiryYear("")
        setEditHolderUserId(null)
    }, [])

    const load = useCallback(async () => {
        if (!user || !currentWorkspaceId || !cardId) return
        setLoading(true)
        setNotFound(false)
        setCreditCardsTableMissing(false)

        const [cardRes, txPack, plansPack, paymentsPack] = await Promise.all([
            supabase
                .from("credit_cards")
                .select("*")
                .eq("id", cardId)
                .eq("workspace_id", currentWorkspaceId)
                .maybeSingle(),
            fetchCreditCardExpenseRowsForCard(supabase, currentWorkspaceId, cardId),
            fetchWorkspaceInstallmentPlansForCard(supabase, currentWorkspaceId, cardId),
            fetchCreditCardInvoicePaymentsForCard(supabase, currentWorkspaceId, cardId),
        ])

        if (cardRes.error) {
            if (isPostgrestRelationMissingError(cardRes.error)) {
                setCreditCardsTableMissing(true)
                setCard(null)
            } else {
                toastError(
                    formatSupabasePostgrestError(cardRes.error) ??
                        "Não foi possível carregar o cartão",
                    { id: "carregar-cartao" }
                )
                setCard(null)
            }
        } else if (!cardRes.data) {
            setNotFound(true)
            setCard(null)
        } else {
            setCard(cardRes.data)
        }

        if (txPack.error) {
            if (!isPostgrestRelationMissingError(txPack.error)) {
                toastError(
                    formatSupabasePostgrestError(txPack.error) ??
                        "Não foi possível carregar as transações do cartão",
                    { id: "carregar-cartao-transacoes" }
                )
            }
            setCcAnalyticsRows([])
        } else {
            setCcAnalyticsRows(txPack.rows)
        }

        if (plansPack.error) {
            if (!isPostgrestRelationMissingError(plansPack.error)) {
                toastError(
                    formatSupabasePostgrestError(plansPack.error) ??
                        "Não foi possível carregar os parcelamentos",
                    { id: "carregar-cartao-parcelamentos" }
                )
            }
            setInstallmentPlans([])
        } else {
            setInstallmentPlans(plansPack.plans)
        }

        if (paymentsPack.error) {
            if (!isPostgrestRelationMissingError(paymentsPack.error)) {
                toastError(
                    formatSupabasePostgrestError(paymentsPack.error) ??
                        "Não foi possível carregar os pagamentos de fatura",
                    { id: "carregar-cartao-pagamentos" }
                )
            }
            setInvoicePayments([])
        } else {
            setInvoicePayments(paymentsPack.payments)
        }

        setLoading(false)
    }, [user, currentWorkspaceId, cardId])

    const refreshInvoicePayments = useCallback(async () => {
        if (!user || !currentWorkspaceId || !cardId) return
        const pack = await fetchCreditCardInvoicePaymentsForCard(
            supabase,
            currentWorkspaceId,
            cardId
        )
        if (pack.error) {
            if (!isPostgrestRelationMissingError(pack.error)) {
                toastError(
                    formatSupabasePostgrestError(pack.error) ??
                        "Não foi possível atualizar os pagamentos de fatura",
                    { id: "carregar-cartao-pagamentos" }
                )
            }
            setInvoicePayments([])
            return
        }
        setInvoicePayments(pack.payments)
    }, [user, currentWorkspaceId, cardId])

    /**
     * Recarrega só os lançamentos do cartão, sem o esqueleto da página: o `load`
     * desmontaria a conferência de fatura no meio dela (a leitura, o PDF aberto).
     */
    const refreshCardTransactions = useCallback(async () => {
        if (!user || !currentWorkspaceId || !cardId) return
        const pack = await fetchCreditCardExpenseRowsForCard(supabase, currentWorkspaceId, cardId)
        if (pack.error) {
            toastError(
                formatSupabasePostgrestError(pack.error) ??
                    "Não foi possível atualizar as transações do cartão",
                { id: "carregar-cartao-transacoes" }
            )
            return
        }
        setCcAnalyticsRows(pack.rows)
    }, [user, currentWorkspaceId, cardId])

    useEffect(() => {
        if (!user || !currentWorkspaceId) return
        let cancelled = false
        void (async () => {
            const [categoriesRes, cardsRes] = await Promise.all([
                supabase
                    .from("categories")
                    .select("color, created_at, icon, id, name, type, updated_at, user_id, workspace_id")
                    .eq("workspace_id", currentWorkspaceId),
                supabase
                    .from("credit_cards")
                    .select("*")
                    .eq("workspace_id", currentWorkspaceId)
                    .order("name"),
            ])
            if (cancelled) return
            if (!categoriesRes.error && categoriesRes.data) {
                setSheetCategories(categoriesRes.data)
            }
            if (!cardsRes.error && cardsRes.data) {
                setSheetCreditCards(cardsRes.data)
            }
        })()
        return () => {
            cancelled = true
        }
    }, [user, currentWorkspaceId])

    const refreshDetailTransaction = useCallback(
        async (transactionId: string) => {
            if (!user || !currentWorkspaceId) return
            const { transaction } = await fetchTransactionForDetailSheet(supabase, {
                transactionId,
                workspaceId: currentWorkspaceId,
                creditCards: sheetCreditCards,
            })
            if (transaction) setDetailTransaction(transaction)
        },
        [user, currentWorkspaceId, sheetCreditCards]
    )

    const openInstallmentPlanSheet = useCallback(
        async (planId: string) => {
            if (!user || !currentWorkspaceId) return
            const txId = transactionIdForInstallmentPlan(ccAnalyticsRows, planId)
            if (!txId) {
                toastError("Nenhuma parcela encontrada para este plano")
                return
            }
            const { transaction, errorMessage } = await fetchTransactionForDetailSheet(
                supabase,
                {
                    transactionId: txId,
                    workspaceId: currentWorkspaceId,
                    creditCards: sheetCreditCards,
                }
            )
            if (errorMessage) {
                toastError(errorMessage)
                return
            }
            if (!transaction) {
                toastError("Transação não encontrada")
                return
            }
            setDetailTransaction(transaction)
            setDetailOpen(true)
        },
        [user, currentWorkspaceId, ccAnalyticsRows, sheetCreditCards]
    )

    const handleDetailSave = useCallback(
        async (payload: TransactionFormSavePayload) => {
            if (!user || !currentWorkspaceId) return false
            setDetailSaving(true)
            const editingId = payload.editingId
            const ok = await persistTransactionSave({
                supabase,
                user,
                workspaceId: currentWorkspaceId,
                payload,
                resolveEditingTransaction: (id) =>
                    detailTransaction?.id === id ? detailTransaction : null,
                queryClient,
                onAfterSuccess: async () => {
                    await load()
                },
            })
            setDetailSaving(false)
            if (ok && editingId) await refreshDetailTransaction(editingId)
            return ok
        },
        [
            user,
            currentWorkspaceId,
            detailTransaction,
            load,
            refreshDetailTransaction,
            queryClient,
        ]
    )

    const handleUpdateInstallmentPlanForSheet = useCallback(
        async (planId: string, payload: InstallmentPlanUpdatePayload) => {
            if (!user || !currentWorkspaceId) return false
            setDetailSaving(true)
            const txId = detailTransaction?.id
            const ok = await persistInstallmentPlanUpdate({
                supabase,
                planId,
                payload,
                onAfterSuccess: async () => {
                    await load()
                },
            })
            setDetailSaving(false)
            if (ok && txId) await refreshDetailTransaction(txId)
            return ok
        },
        [user, currentWorkspaceId, detailTransaction, load, refreshDetailTransaction]
    )

    const confirmDeleteTransaction = useCallback(async () => {
        if (!pendingTransactionDelete) return
        setDeletingTransaction(true)
        if (!currentWorkspaceId) return
        const ok = await deleteTransactionsByIds(
            supabase,
            [pendingTransactionDelete.id],
            currentWorkspaceId,
            {
                rows: [
                    {
                        id: pendingTransactionDelete.id,
                        installment_plan_id:
                            pendingTransactionDelete.installment_plan_id,
                    },
                ],
                queryClient,
            }
        )
        setDeletingTransaction(false)
        if (!ok) return
        setPendingTransactionDelete(null)
        await load()
    }, [pendingTransactionDelete, load, queryClient])

    useEffect(() => {
        if (authLoading || workspaceLoading) return
        if (!user || !currentWorkspaceId || !cardId) {
            // eslint-disable-next-line react-hooks/set-state-in-effect -- sync loading off when auth/workspace/id missing
            setLoading(false)
            if (!cardId) setNotFound(true)
            return
        }
        void load()
    }, [authLoading, workspaceLoading, user, currentWorkspaceId, cardId, load])

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- reset billing cycle pager when card changes
        setCycleOffset(0)
    }, [cardId])

    const todayAnchor = useMemo(() => new Date(), [cardId])

    const cycleOffsetBounds = useMemo(
        () =>
            card
                ? cycleOffsetBoundsForCard(
                      card,
                      ccAnalyticsRows,
                      installmentPlans,
                      todayAnchor
                  )
                : { min: 0, max: 0 },
        [card, ccAnalyticsRows, installmentPlans, todayAnchor]
    )

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- clamp offset when computed bounds change
        setCycleOffset((o) =>
            Math.min(cycleOffsetBounds.max, Math.max(cycleOffsetBounds.min, o))
        )
    }, [cycleOffsetBounds.min, cycleOffsetBounds.max])

    // ?fatura= (data de fechamento) abre o ciclo uma vez por cartão, com os limites já completos.
    const faturaAplicadaPara = useRef<string | null>(null)
    useEffect(() => {
        // card.id: na troca A→B o card de A ainda está no estado
        if (loading || !card || card.id !== cardId || faturaAplicadaPara.current === cardId) return
        faturaAplicadaPara.current = cardId
        if (!faturaParam) return
        const o = cycleOffsetForCloseYmd(card, todayAnchor, faturaParam, cycleOffsetBounds)
        // eslint-disable-next-line react-hooks/set-state-in-effect -- open the cycle named by ?fatura= once
        if (o != null) setCycleOffset(o)
    }, [loading, card, cardId, faturaParam, todayAnchor, cycleOffsetBounds])

    // ?editar=1 (vindo do menu da lista) abre o Editar uma vez, com o cartão já carregado, e some da URL.
    const didConsumeEditarQuery = useRef(false)
    useEffect(() => {
        didConsumeEditarQuery.current = false
    }, [cardId])
    useEffect(() => {
        if (loading || !card || card.id !== cardId) return
        if (!isAdulto) return
        if (didConsumeEditarQuery.current) return
        if (searchParams.get("editar") !== "1") return
        didConsumeEditarQuery.current = true
        const nextParams = new URLSearchParams(searchParams.toString())
        nextParams.delete("editar")
        const qs = nextParams.toString()
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
        // eslint-disable-next-line react-hooks/set-state-in-effect -- open the edit dialog named by ?editar=1 once
        openEdit(card)
    }, [loading, card, cardId, isAdulto, searchParams, pathname, router, openEdit])

    const refDate = useMemo(
        () =>
            card ? shiftRefDateByCycles(card, todayAnchor, cycleOffset) : todayAnchor,
        [card, todayAnchor, cycleOffset]
    )

    const snapshot = useMemo(() => {
        if (!card) return null
        return buildCardCycleSnapshot(card, ccAnalyticsRows, refDate, {
            installmentPlans,
        })
    }, [card, ccAnalyticsRows, installmentPlans, refDate])

    usePageChromeSlot({
        backHref: card ? ROUTES.CREDIT_CARDS : undefined,
    })

    const invoiceAnalytics = useMemo(() => {
        if (!card || !snapshot) return null
        return buildCreditCardInvoiceAnalytics(
            snapshot,
            card.id,
            ccAnalyticsRows,
            installmentPlans
        )
    }, [card, snapshot, ccAnalyticsRows, installmentPlans])

    const { invoicePostedTransactions, invoicePostedTotalInPeriod } = useMemo(() => {
        if (!card || !snapshot) {
            return {
                invoicePostedTransactions: [] as Transaction[],
                invoicePostedTotalInPeriod: 0,
            }
        }
        const posted = filterCardExpensesInWindow(
            ccAnalyticsRows,
            card.id,
            snapshot.openWindow.start,
            snapshot.openWindow.end
        )
        const sorted = [...posted].sort((a, b) => b.date.localeCompare(a.date))
        const invoicePostedTotalInPeriod = sorted.length
        const capped = sorted.slice(0, INVOICE_POSTED_TX_DISPLAY_CAP)
        const invoicePostedTransactions = ccAnalyticsRowsToListTransactions(
            capped,
            card
        )
        return {
            invoicePostedTransactions,
            invoicePostedTotalInPeriod,
        }
    }, [card, snapshot, ccAnalyticsRows])

    const invoicePeriodYm = useMemo(
        () => (snapshot ? formatYearMonth(snapshot.nextClose) : ""),
        [snapshot]
    )

    // O resumo de hoje sai da mesma conta da lista; o total do banco é a consulta que o painel e a conferência já usam.
    const statementTotalsQuery = useStatementTotalsQuery(currentWorkspaceId)
    const resumo = useMemo(
        () =>
            card
                ? montarResumoDoCartao({
                      card,
                      ccRows: ccAnalyticsRows,
                      installmentPlans,
                      invoicePayments,
                      statementTotals: statementTotalsQuery.data ?? [],
                      today: todayAnchor,
                  })
                : null,
        [card, ccAnalyticsRows, installmentPlans, invoicePayments, statementTotalsQuery.data, todayAnchor]
    )

    // O "Marcar como paga" de Contas a pagar, otimista: a fatura fica paga já (na tela e no cache) e volta
    // no erro, com um toast só; offline o fluxo devolve o erro, que vira o aviso, e nada muda.
    const marcarFaturaPaga = useCallback(
        async (virtual: VirtualCreditCardBill) => {
            if (!user || !currentWorkspaceId) return
            const alvo = {
                cardId: virtual.credit_card_id,
                closeYmd: virtual.statement_close_date_ymd,
                pago: true,
                userId: user.id,
            }
            const antes = invoicePayments
            setInvoicePayments((lista) => marcarFaturaNosPagamentos(lista, alvo))
            const ok = await escreverPagamentoDaFatura({
                queryClient,
                workspaceId: currentWorkspaceId,
                ...alvo,
                escrever: async () => {
                    const res = await executePayBillFlow({
                        supabase,
                        user,
                        workspaceId: currentWorkspaceId,
                        input: { kind: "virtual_cc", virtual },
                        payload: {
                            amount: virtual.amount_estimated,
                            paidDateYmd: localYmdFromDate(new Date()),
                            categoryId: null,
                            paymentMethod: null,
                            paymentCreditCardId: null,
                            description: null,
                        },
                    })
                    return res.ok ? null : res.error
                },
                mensagemDeErro: "Não foi possível marcar a fatura como paga",
            })
            if (!ok) {
                setInvoicePayments(antes)
                return
            }
            toastSuccess("Fatura marcada como paga", { id: TOAST_DO_PAGAMENTO_DA_FATURA })
            await refreshInvoicePayments()
        },
        [user, currentWorkspaceId, queryClient, refreshInvoicePayments, invoicePayments]
    )

    const memberDirQuery = useMemberDirectoryQuery(currentWorkspaceId)

    const memberDirectoryByUserId = useMemo(() => {
        if (!user?.id) return {}
        const fallback: WorkspaceMemberDirectoryEntry = {
            full_name:
                typeof user.user_metadata?.full_name === "string" &&
                user.user_metadata.full_name.trim() !== ""
                    ? user.user_metadata.full_name.trim()
                    : null,
            email: user.email ?? "",
            avatar_url: null,
            avatar_color: null,
        }
        if (memberDirQuery.isPending && !memberDirQuery.data) {
            return { [user.id]: fallback }
        }
        const rows = memberDirQuery.data
        if (!rows || memberDirQuery.isError) {
            return { [user.id]: fallback }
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
            nextDir[user.id] = fallback
        }
        return nextDir
    }, [memberDirQuery.data, memberDirQuery.isError, memberDirQuery.isPending, user])

    const invoicePaidByCardClose = useMemo(() => {
        const next = new Set<string>()
        for (const p of invoicePayments) {
            if (p.status === "paid") {
                next.add(`${p.credit_card_id}:${p.statement_close_date}`)
            }
        }
        return next
    }, [invoicePayments])

    const openTransactionDetailById = useCallback(
        async (transactionId: string) => {
            if (!user || !currentWorkspaceId) return
            const { transaction, errorMessage } =
                await fetchTransactionForDetailSheet(supabase, {
                    transactionId,
                    workspaceId: currentWorkspaceId,
                    creditCards: sheetCreditCards,
                })
            if (!transaction) {
                toastError(errorMessage ?? "Transação não encontrada")
                return
            }
            setDetailTransaction(transaction)
            setDetailOpen(true)
        },
        [user, currentWorkspaceId, sheetCreditCards]
    )

    const handleSaveEdit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!card || !user || !currentWorkspaceId) return

        const resolved = resolveCreditCardForSave({ lastFour: editLastFour, brand: editBrand })
        if (!resolved.ok) {
            toastError(resolved.message, { id: "salvar-cartao" })
            return
        }
        const closeN = parseInt(editClosingDay, 10)
        const dueN = parseInt(editDueDay, 10)
        if (
            Number.isNaN(closeN) ||
            closeN < 1 ||
            closeN > 31 ||
            Number.isNaN(dueN) ||
            dueN < 1 ||
            dueN > 31
        ) {
            toastError("Dia de fechamento e vencimento devem ser entre 1 e 31", { id: "salvar-cartao" })
            return
        }

        const exp = parseExpiryFields(editExpiryMonth, editExpiryYear)
        if (!exp.ok) {
            toastError(exp.message, { id: "salvar-cartao" })
            return
        }

        setEditSaving(true)
        const limitVal = editCreditLimit.trim()
            ? (parseMoneyBrl(editCreditLimit) ?? NaN)
            : null
        const result = await updateCreditCard({
            workspaceId: currentWorkspaceId,
            cardId: card.id,
            patch: {
                name: editName.trim(),
                last_four: resolved.lastFour,
                brand: resolved.brand,
                closing_day: closeN,
                due_day: dueN,
                credit_limit:
                    limitVal !== null && !Number.isNaN(limitVal) ? limitVal : null,
                is_active: card.is_active,
                // Só quando mudou: o gatilho do titular é do dono (Ruling 4).
                ...(editHolderUserId !== (card.holder_user_id ?? null) ? { holder_user_id: editHolderUserId } : {}),
                ...(exp.month != null && exp.year != null
                    ? { expiry_month: exp.month, expiry_year: exp.year }
                    : {}),
            },
        })
        setEditSaving(false)

        if (!result.ok) {
            toastError(result.errorMessage, { id: "salvar-cartao" })
            return
        }

        toastSuccess("Cartão atualizado", { id: "salvar-cartao" })
        closeEdit()
        void load()
    }

    const confirmDelete = async () => {
        if (!card) return
        setDeleting(true)
        const result = currentWorkspaceId
            ? await deleteCreditCard({ workspaceId: currentWorkspaceId, cardId: card.id })
            : ({ ok: false, errorMessage: "Carteira indisponível" } as const)
        setDeleting(false)
        if (!result.ok) {
            toastError(result.errorMessage, { id: "excluir-cartao" })
            return
        }
        toastSuccess("Cartão removido", { id: "excluir-cartao" })
        setPendingCardDelete(false)
        router.push(ROUTES.CREDIT_CARDS)
    }

    const handleSetActive = async (active: boolean) => {
        if (!card || !currentWorkspaceId) return
        const result = await setCreditCardActive({
            workspaceId: currentWorkspaceId,
            cardId: card.id,
            isActive: active,
        })
        if (!result.ok) {
            toastError(result.errorMessage, { id: "ativar-cartao" })
            return
        }
        toastSuccess(active ? "Cartão ativado" : "Cartão desativado", { id: "ativar-cartao" })
        setCard((prev) => (prev ? { ...prev, is_active: active } : prev))
    }

    if (authLoading || workspaceLoading || loading) {
        return <CreditCardDetailSkeleton />
    }

    if (!user || !currentWorkspaceId) {
        return (
            <p className="text-sm text-muted-foreground">
                Escolha uma carteira para ver este cartão.
            </p>
        )
    }

    if (creditCardsTableMissing) {
        return (
            <div className="space-y-4">
                <Card>
                    <CardHeader>
                        <CardTitle>
                            Tabela ainda não criada no banco
                        </CardTitle>
                        <CardDescription>
                            A tabela de cartões não está disponível. Aplique a migração em{" "}
                            <code className="rounded bg-muted px-1 py-0.5 text-xs">
                                supabase/migrations/20260403140000_credit_cards_payment.sql
                            </code>
                            .
                        </CardDescription>
                    </CardHeader>
                </Card>
                <Button type="button" variant="outline" asChild>
                    <Link href={ROUTES.CREDIT_CARDS}>Voltar aos cartões</Link>
                </Button>
            </div>
        )
    }

    if (notFound || !card) {
        return (
            <EmptyState variant="plain" size="lg" className="mx-auto max-w-md">
                <EmptyStateCode>404</EmptyStateCode>
                <EmptyStateTitle asChild>
                    <h1>Cartão não encontrado</h1>
                </EmptyStateTitle>
                <EmptyStateDescription>
                    Não há cartão com este identificador nesta carteira ou o link
                    está incorreto.
                </EmptyStateDescription>
                <EmptyStateActions>
                    <Button type="button" variant="secondary" asChild>
                        <Link href={ROUTES.CREDIT_CARDS}>Ver todos os cartões</Link>
                    </Button>
                </EmptyStateActions>
            </EmptyState>
        )
    }

    // Diálogo no desktop, gaveta alta no telefone (`surface="auto"`). Enquanto
    // salva, o `pending` segura todo pedido de fechar.
    const editDialog = (
        <Dialog
            surface="auto"
            pending={editSaving}
            open={editingOpen}
            onOpenChange={(open) => {
                if (!open) closeEdit()
            }}
        >
            <DialogContent layout="fixed">
                <CustomForm
                    pending={editSaving}
                    onSubmit={handleSaveEdit}
                    className="flex min-h-0 flex-1 flex-col"
                >
                    <DialogHeader>
                        <DialogTitle>Editar cartão</DialogTitle>
                    </DialogHeader>
                    <DialogBody>
                        <div className="space-y-3 pb-2">
                            <CreditCardFormFields
                                formKey={`edit-detail-${card.id}-${editFormKey}`}
                                idPrefix="cc-detail-edit"
                                name={editName}
                                onNameChange={setEditName}
                                lastFour={editLastFour}
                                onLastFourChange={setEditLastFour}
                                brand={editBrand}
                                onBrandChange={setEditBrand}
                                closingDay={editClosingDay}
                                onClosingDayChange={setEditClosingDay}
                                dueDay={editDueDay}
                                onDueDayChange={setEditDueDay}
                                creditLimit={editCreditLimit}
                                onCreditLimitChange={setEditCreditLimit}
                                expiryMonth={editExpiryMonth}
                                onExpiryMonthChange={setEditExpiryMonth}
                                expiryYear={editExpiryYear}
                                onExpiryYearChange={setEditExpiryYear}
                                holderUserId={editHolderUserId}
                                onHolderUserIdChange={setEditHolderUserId}
                            />
                        </div>
                    </DialogBody>
                    <DialogFooter className="sm:gap-3">
                        <DialogClose asChild>
                            <FormCancel>Cancelar</FormCancel>
                        </DialogClose>
                        <FormSubmit>Salvar</FormSubmit>
                    </DialogFooter>
                </CustomForm>
            </DialogContent>
        </Dialog>
    )

    return (
        <>
            <CreditCardDetailView
                card={card}
                workspaceId={currentWorkspaceId}
                userId={user.id}
                snapshot={snapshot}
                invoiceAnalytics={invoiceAnalytics}
                invoicePayments={invoicePayments}
                onInvoicePaymentChanged={refreshInvoicePayments}
                transactionsHref={transactionsHrefForCreditCard(card.id)}
                invoiceTransactions={invoicePostedTransactions}
                cardTransactions={ccAnalyticsRows}
                onCardTransactionsChanged={refreshCardTransactions}
                invoicePostedTotalInPeriod={invoicePostedTotalInPeriod}
                invoicePostedDisplayCap={INVOICE_POSTED_TX_DISPLAY_CAP}
                invoicePeriodYm={invoicePeriodYm}
                memberDirectoryByUserId={memberDirectoryByUserId}
                currentUserId={user.id}
                invoicePaidByCardClose={invoicePaidByCardClose}
                onTransactionClick={(tx) => {
                    void openTransactionDetailById(tx.id)
                }}
                cycleOffset={cycleOffset}
                cycleOffsetBounds={cycleOffsetBounds}
                onCycleOffsetChange={setCycleOffset}
                onEdit={() => openEdit(card)}
                onDelete={() => setPendingCardDelete(true)}
                onSetActive={handleSetActive}
                onInstallmentPlanPress={(planId) => {
                    void openInstallmentPlanSheet(planId)
                }}
                resumo={resumo}
                onMarcarPaga={marcarFaturaPaga}
                cartoes={sheetCreditCards}
            />
            {detailTransaction ? (
                <TransactionDetailSheet
                    transaction={detailTransaction}
                    open={detailOpen}
                    onOpenChange={(next) => {
                        setDetailOpen(next)
                        if (!next) {
                            setDetailTransaction(null)
                        }
                    }}
                    creditCards={sheetCreditCards}
                    categories={sheetCategories}
                    categoriesHref={ROUTES.DASHBOARD_CATEGORIES}
                    creditCardsHref={ROUTES.CREDIT_CARDS}
                    subscriptionsHref={ROUTES.SUBSCRIPTIONS}
                    saving={detailSaving}
                    onSave={handleDetailSave}
                    onUpdateInstallmentPlan={handleUpdateInstallmentPlanForSheet}
                    onDelete={(tx) => {
                        setDetailOpen(false)
                        setDetailTransaction(null)
                        setPendingTransactionDelete(tx)
                    }}
                />
            ) : null}
            {editDialog}
            <AlertDialog
                pending={deleting}
                open={pendingCardDelete}
                onOpenChange={(open) => {
                    if (!open && !deleting) setPendingCardDelete(false)
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Excluir cartão?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Lançamentos já salvos podem ficar sem vínculo com este cartão. Esta
                            ação não pode ser desfeita.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                            pendingLabel="Excluindo…"
                            onClick={(e) => {
                                e.preventDefault()
                                void confirmDelete()
                            }}
                        >
                            Excluir
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <ExcluirLancamentosDialog
                linhas={pendingTransactionDelete ? [pendingTransactionDelete] : []}
                pending={deletingTransaction}
                open={pendingTransactionDelete !== null}
                onOpenChange={(open) => {
                    if (!open && !deletingTransaction) {
                        setPendingTransactionDelete(null)
                    }
                }}
                onConfirm={() => void confirmDeleteTransaction()}
            />
        </>
    )
}
