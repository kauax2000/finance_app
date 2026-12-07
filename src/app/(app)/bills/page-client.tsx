"use client"

import {
    EmptyState,
    EmptyStateActions,
    EmptyStateDescription,
    EmptyStateGhost,
    EmptyStateIcon,
    EmptyStateTitle,
} from "@/components/ui/empty-state"
import { addDaysYmd, compareYmd } from "@/lib/transaction-date"
import { PlusIcon } from "@heroicons/react/16/solid"
import { FunnelIcon, MagnifyingGlassIcon, ReceiptPercentIcon } from "@heroicons/react/24/outline"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query"
import { tirarInstanciaPendente } from "@/lib/bills/instancia-otimista"
import type { User } from "@supabase/supabase-js"
import { useAuth } from "@/components/providers"
import { useWorkspace } from "@/components/workspace-provider"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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
    BillsToolbar,
    type BillsModelFilter,
    type BillsPageMode,
    type BillsPendingFilter,
    type BillsSortDir,
    type BillsSortKey,
} from "@/components/bills/bills-toolbar"
import { MODO_PARAM, modoInicialDasContas } from "@/components/bills/modo-inicial"
import { BillsPageSkeleton } from "@/components/bills/bills-page-skeleton"
import { BillFormDialog } from "@/components/bills/bill-form-dialog"
import { PayBillDialog, PAY_BILL_TOAST_ID } from "@/components/bills/pay-bill-dialog"
import { BillPendingCard } from "@/components/bills/bill-pending-card"
import { BillSummaryCard } from "@/components/bills/bill-summary-card"
import { BillDetailSheet } from "@/components/bills/bill-detail-sheet"
import type { BillFormPayloadForSave } from "@/components/bills/bill-form-shared"
import type { BillPendingRow } from "@/components/bills/bill-list-types"
import { useBillsPageBundleQuery } from "@/lib/queries/use-bills-page-bundle"
import { useStatementTotalsQuery } from "@/lib/queries/use-statement-totals"
import { invalidateWorkspaceData } from "@/lib/queries/invalidate-workspace-data"
import { creditCardDetailPath, ROUTES } from "@/config/navigation"
import { projectVirtualCreditCardBills } from "@/lib/bills/credit-card-bill-projector"
import type { VirtualCreditCardBill } from "@/lib/bills/credit-card-bill-projector"
import {
    deleteBillCascade,
    insertBillWithFirstInstance,
    skipBillInstance,
    updateBillRow,
} from "@/lib/bills/mutations"
import type { BillInstance } from "@/lib/supabase"
import { useHojeYmd } from "@/hooks/use-hoje-ymd"
import { billsPageBundleKeys } from "@/lib/queries/keys"
import { useTransactionsRangeQuery } from "@/lib/queries/use-transactions-range"
import { casamentoIgnorado, casarPagamentos, faixaDoCasamento, ligarPagamento, transacoesLigadas, type Casamento } from "@/lib/bills/casamento"
import { computeNextBillInstanceDueYmd } from "@/lib/bills/recurrence"
import { CasamentoContaWireframe } from "@/components/wireframe/casamento-conta-wireframe"
import { statusDaConta, type StatusDaConta } from "@/components/bills/bill-status"
import { supabase } from "@/lib/supabase"
import { toastError, toastSuccess } from "@/lib/toast"
import { BILL_SAVE_TOAST_ID } from "@/components/bills/use-bill-form"
import type { PayBillInput } from "@/lib/bills/pay-bill-flow"
import type {
    BillInstanceWithBill,
    BillRowWithCategory,
} from "@/lib/queries/fetch-bills-page-bundle"
import type { Bill } from "@/lib/supabase"
import { numberBR } from "@/lib/formatters"

const DETAIL_QUERY = "detail"

// Otimista: a instância sai já das pendentes e, no erro, volta com um toast só; a releitura
// é a da escrita (as chaves de Contas a pagar).
async function handleSkipBillInstance(opts: {
    workspaceId: string | null
    user: User
    instanceId: string
    bill: BillRowWithCategory
    dueYmd: string
    queryClient: QueryClient
}) {
    const { workspaceId, user, instanceId, bill, dueYmd, queryClient } = opts
    if (!workspaceId) return
    await tirarInstanciaPendente({
        queryClient,
        workspaceId,
        instanceId,
        toastId: "ignorar-parcela",
        mensagemDeErro: "Não foi possível ignorar a parcela",
        escrever: async () => {
            const sk = await skipBillInstance({
                supabase,
                user,
                workspaceId,
                instanceId,
                bill,
                currentDueYmd: dueYmd,
            })
            return sk.ok ? null : sk.error
        },
    })
}

function comparePendingRows(
    a: BillPendingRow,
    b: BillPendingRow,
    key: BillsSortKey,
    dir: BillsSortDir
): number {
    const inv = dir === "asc" ? 1 : -1
    if (key === "due_date") {
        const c = compareYmd(a.dueYmd, b.dueYmd)
        if (c !== 0) return c * inv
    } else if (key === "amount") {
        const na = a.amountHint ?? -Infinity
        const nb = b.amountHint ?? -Infinity
        if (na !== nb) return na < nb ? -inv : inv
    } else if (key === "name") {
        const c = a.title.localeCompare(b.title, "pt-BR")
        if (c !== 0) return c * inv
    }
    return a.title.localeCompare(b.title, "pt-BR")
}

type BillModelSummary = {
    bill: BillRowWithCategory
    paid90Total: number
    paid90Count: number
    avgCharge: number | null
    latePay90Count: number
    nextDueYmd: string | null
    nextAmountHint: number | null
    status: StatusDaConta
}

function compareModelSummaries(
    a: BillModelSummary,
    b: BillModelSummary,
    key: BillsSortKey,
    dir: BillsSortDir
): number {
    const inv = dir === "asc" ? 1 : -1
    if (key === "name") {
        const c = a.bill.name.localeCompare(b.bill.name, "pt-BR")
        if (c !== 0) return c * inv
    } else if (key === "due_date") {
        const da = a.nextDueYmd ?? "9999-12-31"
        const db = b.nextDueYmd ?? "9999-12-31"
        const c = compareYmd(da, db)
        if (c !== 0) return c * inv
    } else if (key === "amount") {
        const na =
            a.nextAmountHint ??
            (a.bill.amount_estimated != null
                ? Number(a.bill.amount_estimated)
                : -Infinity)
        const nb =
            b.nextAmountHint ??
            (b.bill.amount_estimated != null
                ? Number(b.bill.amount_estimated)
                : -Infinity)
        if (na !== nb) return na < nb ? -inv : inv
    }
    return a.bill.name.localeCompare(b.bill.name, "pt-BR")
}

export default function BillsPageClient() {
    const router = useRouter()
    const pathname = usePathname()
    const searchParams = useSearchParams()
    const qc = useQueryClient()
    const { user } = useAuth()
    const { currentWorkspaceId } = useWorkspace()
    const bundleQ = useBillsPageBundleQuery(currentWorkspaceId)
    const statementTotalsQ = useStatementTotalsQuery(currentWorkspaceId)

    // `?modo=pendentes` (o "Ver todas" do Painel) abre em Pendentes; lido uma vez, na montagem.
    const [mode, setMode] = useState<BillsPageMode>(() =>
        modoInicialDasContas(searchParams.get(MODO_PARAM))
    )
    const [pendingFilter, setPendingFilter] =
        useState<BillsPendingFilter>("all")
    const [modelFilter, setModelFilter] = useState<BillsModelFilter>("all")
    // A mesma ordem que `handleModeChange` dá a Pendentes.
    const [sortKey, setSortKey] = useState<BillsSortKey>(() =>
        mode === "pending" ? "due_date" : "name"
    )
    const [sortDir, setSortDir] = useState<BillsSortDir>("asc")

    const [formOpen, setFormOpen] = useState(false)
    const [editingBill, setEditingBill] = useState<Bill | null>(null)
    const [savingBill, setSavingBill] = useState(false)
    const [payOpen, setPayOpen] = useState(false)
    const [payInput, setPayInput] = useState<PayBillInput | null>(null)
    const [paySaving, setPaySaving] = useState(false)
    const [confirmDeleteBill, setConfirmDeleteBill] = useState<Bill | null>(null)
    const [deletingBill, setDeletingBill] = useState(false)

    const detailBillId = searchParams.get(DETAIL_QUERY)

    const setDetailBillId = useCallback(
        (id: string | null) => {
            const next = new URLSearchParams(searchParams.toString())
            if (id) next.set(DETAIL_QUERY, id)
            else next.delete(DETAIL_QUERY)
            const qs = next.toString()
            router.replace(qs ? `${pathname}?${qs}` : pathname, {
                scroll: false,
            })
        },
        [pathname, router, searchParams]
    )

    const handleModeChange = useCallback((m: BillsPageMode) => {
        setMode(m)
        if (m === "pending") {
            setSortKey("due_date")
            setSortDir("asc")
        } else {
            setSortKey("name")
            setSortDir("asc")
        }
    }, [])

    const todayYmd = useHojeYmd()
    const limit30Ymd = useMemo(() => addDaysYmd(todayYmd, 30), [todayYmd])

    const virtualRows = useMemo(() => {
        if (!bundleQ.data?.creditCards?.length || bundleQ.data.tableMissing) {
            return [] as VirtualCreditCardBill[]
        }
        return projectVirtualCreditCardBills({
            workspaceId: currentWorkspaceId ?? "",
            creditCards: bundleQ.data.creditCards.filter((c) => c.is_active),
            ccRows: bundleQ.data.ccRows ?? [],
            installmentPlans: bundleQ.data.installmentPlans ?? [],
            invoicePayments: bundleQ.data.invoicePayments ?? [],
            statementTotals: statementTotalsQ.data,
        })
    }, [bundleQ.data, statementTotalsQ.data, currentWorkspaceId])

    const pendingRegular = useMemo(
        () => bundleQ.data?.pendingInstances ?? [],
        [bundleQ.data?.pendingInstances]
    )

    const regularRows = useMemo((): BillPendingRow[] => {
        const rows: BillPendingRow[] = []
        for (const inst of pendingRegular) {
            const bill =
                inst.bill ??
                bundleQ.data?.bills.find((b) => b.id === inst.bill_id) ??
                null
            if (!bill || !bill.is_active) continue
            const dueYmd = inst.due_date.slice(0, 10)
            const amt =
                inst.amount != null
                    ? Number(inst.amount)
                    : bill.amount_estimated != null
                      ? Number(bill.amount_estimated)
                      : null
            rows.push({
                kind: "regular",
                id: inst.id,
                title: bill.name,
                dueYmd,
                amountHint: amt,
                instance: inst as BillInstance,
                bill,
            })
        }
        for (const v of virtualRows) {
            rows.push({
                kind: "virtual_cc",
                id: v.id,
                title: `Fatura · ${v.cardName}`,
                dueYmd: v.due_date_ymd,
                amountHint: v.amount_estimated,
                virtual: v,
            })
        }
        rows.sort((a, b) => compareYmd(a.dueYmd, b.dueYmd))
        return rows
    }, [bundleQ.data?.bills, pendingRegular, virtualRows])

    // Casamento automático (Bloco 6A): despesas dos últimos 40 dias que parecem o pagamento de uma pendente.
    const recentTxRange = useMemo(
        () => faixaDoCasamento(todayYmd),
        [todayYmd]
    )
    const recentTxQ = useTransactionsRangeQuery(currentWorkspaceId, recentTxRange, {
        enabled: mode === "pending",
    })
    const [ignoradosTick, setIgnoradosTick] = useState(0)
    // Quem já está ligado a QUALQUER conta, por consulta própria sobre esses lançamentos.
    const despesaIds = useMemo(
        () => (recentTxQ.data ?? []).filter((t) => t.type === "expense").map((t) => t.id).sort(),
        [recentTxQ.data]
    )
    const ligadasQ = useQuery({
        queryKey: [...billsPageBundleKeys.bundle(currentWorkspaceId ?? "__none__"), "ligadas", despesaIds.join(",")],
        queryFn: () => transacoesLigadas(supabase, currentWorkspaceId ?? "", despesaIds),
        enabled: mode === "pending" && Boolean(currentWorkspaceId) && despesaIds.length > 0,
    })
    const casamentos = useMemo(() => {
        if (mode !== "pending" || !recentTxQ.data || (despesaIds.length > 0 && !ligadasQ.data)) {
            return [] as Casamento[]
        }
        const jaLigadas = ligadasQ.data ?? new Set<string>()
        const pendentes = regularRows.flatMap((r) =>
            r.kind === "regular"
                ? [{
                      id: r.instance.id,
                      due_date: r.dueYmd,
                      amount: r.instance.amount != null ? Number(r.instance.amount) : null,
                      bill: {
                          name: r.bill.name,
                          amount_estimated: r.bill.amount_estimated != null ? Number(r.bill.amount_estimated) : null,
                      },
                  }]
                : []
        )
        return casarPagamentos(
            pendentes,
            recentTxQ.data.map((t) => ({
                id: t.id,
                type: t.type,
                amount: Number(t.amount),
                date: t.date,
                description: t.description,
            })),
            jaLigadas
        ).filter((c) => !casamentoIgnorado(c))
        // eslint-disable-next-line react-hooks/exhaustive-deps -- `ignoradosTick` relê o localStorage
    }, [mode, recentTxQ.data, despesaIds, ligadasQ.data, regularRows, ignoradosTick])

    const paidSnippets = useMemo(
        () => bundleQ.data?.recentPaidInstances ?? [],
        [bundleQ.data?.recentPaidInstances]
    )

    const overdueRows = useMemo(
        () => regularRows.filter((r) => compareYmd(r.dueYmd, todayYmd) < 0),
        [regularRows, todayYmd]
    )
    const soonFilterRows = useMemo(
        () =>
            [...regularRows]
                .filter(
                    (r) =>
                        compareYmd(r.dueYmd, todayYmd) >= 0 &&
                        compareYmd(r.dueYmd, limit30Ymd) <= 0
                )
                .sort((a, b) => compareYmd(a.dueYmd, b.dueYmd)),
        [regularRows, todayYmd, limit30Ymd]
    )

    const filteredPendingRows = useMemo(() => {
        if (pendingFilter === "all") return regularRows
        if (pendingFilter === "overdue") return overdueRows
        if (pendingFilter === "soon") return soonFilterRows
        return [] as BillPendingRow[]
    }, [pendingFilter, regularRows, overdueRows, soonFilterRows])

    const sortedPendingCards = useMemo(() => {
        const copy = [...filteredPendingRows]
        copy.sort((a, b) => comparePendingRows(a, b, sortKey, sortDir))
        return copy
    }, [filteredPendingRows, sortKey, sortDir])

    const modelSummaries = useMemo((): BillModelSummary[] => {
        const data = bundleQ.data
        if (!data) return []
        const bills = data.bills.filter((b) => {
            if (modelFilter === "active") return b.is_active
            if (modelFilter === "inactive") return !b.is_active
            return true
        })

        const byBillPaid = new Map<string, BillInstanceWithBill[]>()
        for (const inst of data.recentPaidInstances) {
            const list = byBillPaid.get(inst.bill_id) ?? []
            list.push(inst)
            byBillPaid.set(inst.bill_id, list)
        }

        const nextPendingByBill = new Map<string, BillInstanceWithBill>()
        for (const inst of data.pendingInstances) {
            const cur = nextPendingByBill.get(inst.bill_id)
            const due = inst.due_date.slice(0, 10)
            if (!cur) {
                nextPendingByBill.set(inst.bill_id, inst)
                continue
            }
            const curDue = cur.due_date.slice(0, 10)
            if (compareYmd(due, curDue) < 0) nextPendingByBill.set(inst.bill_id, inst)
        }

        return bills.map((bill) => {
            const paidList = byBillPaid.get(bill.id) ?? []
            let paid90Total = 0
            let paid90Count = 0
            let latePay90Count = 0
            for (const inst of paidList) {
                if (inst.paid_amount == null || !inst.paid_at) continue
                paid90Total += Number(inst.paid_amount)
                paid90Count += 1
                const paidDay = inst.paid_at.slice(0, 10)
                const due = inst.due_date.slice(0, 10)
                if (compareYmd(paidDay, due) > 0) latePay90Count += 1
            }
            const avgCharge =
                paid90Count > 0
                    ? paid90Total / paid90Count
                    : bill.amount_estimated != null
                      ? Number(bill.amount_estimated)
                      : null

            const nextInst = nextPendingByBill.get(bill.id)
            const nextDueYmd = nextInst?.due_date.slice(0, 10) ?? null
            let nextAmountHint: number | null = null
            if (nextInst) {
                nextAmountHint =
                    nextInst.amount != null
                        ? Number(nextInst.amount)
                        : bill.amount_estimated != null
                          ? Number(bill.amount_estimated)
                          : null
            }

            return {
                bill,
                paid90Total,
                paid90Count,
                avgCharge,
                latePay90Count,
                nextDueYmd,
                nextAmountHint,
                status: statusDaConta(bill, !nextInst, todayYmd),
            }
        })
    }, [bundleQ.data, modelFilter, todayYmd])

    const sortedModelCards = useMemo(() => {
        const copy = [...modelSummaries]
        copy.sort((a, b) => compareModelSummaries(a, b, sortKey, sortDir))
        return copy
    }, [modelSummaries, sortKey, sortDir])

    const onInvalidate = useCallback(async () => {
        if (!currentWorkspaceId) return
        await invalidateWorkspaceData(qc, currentWorkspaceId, {
            domains: [
                "bills",
                "transactions",
                "credit_cards",
                "credit_card_expense_rows",
            ],
        })
    }, [qc, currentWorkspaceId])

    const handleLigarPagamento = useCallback(
        async (c: Casamento) => {
            const row = regularRows.find((r) => r.kind === "regular" && r.instance.id === c.instanciaId)
            if (!row || row.kind !== "regular" || !currentWorkspaceId) return
            // Otimista: a conta sai já das pendentes e, no erro, volta com um toast só. A
            // pergunta velha (conflito) sai pela releitura do fim, que é a da escrita.
            await tirarInstanciaPendente({
                queryClient: qc,
                workspaceId: currentWorkspaceId,
                instanceId: c.instanciaId,
                toastId: "casamento-conta",
                mensagemDeErro: "Não foi possível ligar o pagamento.",
                escrever: async () => {
                    const r = await ligarPagamento(supabase, c, computeNextBillInstanceDueYmd(row.bill, row.dueYmd))
                    return r.ok ? null : (r.erro ?? "Não foi possível ligar o pagamento.")
                },
            })
        },
        [regularRows, qc, currentWorkspaceId]
    )

    const handleSaveBill = useCallback(
        async (
            payload: BillFormPayloadForSave,
            billIdForUpdate?: string | null
        ): Promise<boolean> => {
            if (!user?.id || !currentWorkspaceId) return false
            setSavingBill(true)
            try {
                if (billIdForUpdate) {
                    const up = await updateBillRow({
                        supabase,
                        workspaceId: currentWorkspaceId,
                        billId: billIdForUpdate,
                        userId: user.id,
                        payload,
                    })
                    if (!up.ok) {
                        toastError(up.error, { id: BILL_SAVE_TOAST_ID })
                        return false
                    }
                    toastSuccess("Conta atualizada", { id: BILL_SAVE_TOAST_ID })
                } else {
                    const ins = await insertBillWithFirstInstance({
                        supabase,
                        user,
                        workspaceId: currentWorkspaceId,
                        payload,
                    })
                    if (!ins.ok) {
                        toastError(ins.error, { id: BILL_SAVE_TOAST_ID })
                        return false
                    }
                    // Na fila offline o id ainda é o provisório: sem "Ver".
                    toastSuccess("Conta criada", {
                        id: BILL_SAVE_TOAST_ID,
                        action: ins.queued
                            ? undefined
                            : {
                                  label: "Ver",
                                  href: `${ROUTES.BILLS}?${DETAIL_QUERY}=${encodeURIComponent(ins.bill.id)}`,
                              },
                    })
                }
                await onInvalidate()
                return true
            } finally {
                setSavingBill(false)
            }
        },
        [user, currentWorkspaceId, onInvalidate]
    )

    const handleDeleteBill = useCallback(async () => {
        if (!confirmDeleteBill || !currentWorkspaceId) return
        const deletedId = confirmDeleteBill.id
        setDeletingBill(true)
        const r = await deleteBillCascade({
            supabase,
            workspaceId: currentWorkspaceId,
            billId: deletedId,
        })
        setDeletingBill(false)
        if (!r.ok) toastError(r.error, { id: "excluir-conta" })
        else {
            toastSuccess("Conta removida", { id: "excluir-conta" })
            await onInvalidate()
            if (detailBillId === deletedId) setDetailBillId(null)
        }
        setConfirmDeleteBill(null)
    }, [
        confirmDeleteBill,
        currentWorkspaceId,
        onInvalidate,
        detailBillId,
        setDetailBillId,
    ])

    // `?new=1` abre o cadastro, como em Assinaturas: é o link da explicação
    // "conta ou assinatura" do formulário de assinatura.
    const didConsumeNewQuery = useRef(false)
    useEffect(() => {
        if (!bundleQ.data || formOpen || didConsumeNewQuery.current) return
        if (searchParams.get("new") !== "1") return
        didConsumeNewQuery.current = true
        setEditingBill(null)
        setFormOpen(true)
        const next = new URLSearchParams(searchParams.toString())
        next.delete("new")
        const qs = next.toString()
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    }, [bundleQ.data, formOpen, pathname, router, searchParams])

    const openPay = useCallback((input: PayBillInput) => {
        setPayInput(input)
        setPayOpen(true)
    }, [])

    const expenseCats =
        bundleQ.data?.categories.filter((c) => c.type === "expense") ?? []

    const resetFilters = useCallback(() => {
        setPendingFilter("all")
        setModelFilter("all")
        if (mode === "pending") {
            setSortKey("due_date")
            setSortDir("asc")
        } else {
            setSortKey("name")
            setSortDir("asc")
        }
    }, [mode])

    if (bundleQ.isPending && !bundleQ.data) {
        return (
            <div className="flex flex-col gap-3">
                <BillsPageSkeleton />
            </div>
        )
    }

    if (bundleQ.data?.tableMissing) {
        return (
            <div className="space-y-3">
                <Card>
                    <CardContent className="py-6 text-sm">
                        <p className="font-medium">Tabela ainda não criada no banco</p>
                        <p className="mt-2 text-muted-foreground">
                            Aplique a migration{" "}
                            <code className="rounded bg-muted px-1 py-0.5 text-xs">
                                bills
                            </code>{" "}
                            no Supabase ou peça ao administrador. Recarregue o schema do
                            PostgREST se necessário (
                            <code className="rounded bg-muted px-1 py-0.5 text-xs">
                                NOTIFY pgrst, &apos;reload schema&apos;;
                            </code>
                            ).
                        </p>
                    </CardContent>
                </Card>
            </div>
        )
    }

    if (!user) {
        return (
            <p className="text-sm text-muted-foreground">
                Faça login para gerenciar contas a pagar.
            </p>
        )
    }

    const data = bundleQ.data
    if (!data) {
        return (
            <div className="flex flex-col gap-3">
                <BillsPageSkeleton />
            </div>
        )
    }

    const workspaceHasAnything =
        regularRows.length > 0 || paidSnippets.length > 0

    const globalEmpty = !workspaceHasAnything

    let listEmpty = false
    if (mode === "pending") {
        if (pendingFilter === "all") {
            listEmpty = regularRows.length === 0
        } else if (pendingFilter === "overdue") {
            listEmpty = overdueRows.length === 0
        } else {
            listEmpty = soonFilterRows.length === 0
        }
    } else {
        listEmpty = modelSummaries.length === 0
    }

    const hasNoMatches = workspaceHasAnything && listEmpty

    const showPendingEmptyButHasHistory =
        mode === "pending" &&
        pendingFilter === "all" &&
        regularRows.length === 0 &&
        paidSnippets.length > 0

    const detailFallbackBill =
        detailBillId != null
            ? (data.bills.find((b) => b.id === detailBillId) ?? null)
            : null

    const hasTable = !data.tableMissing

    return (
        // A barra e a lista são blocos diferentes: `--space-block`, como em Categorias e Transações.
        <div className="min-w-0 max-w-full space-y-(--space-block)">
            <BillsToolbar
                mode={mode}
                onModeChange={handleModeChange}
                pendingFilter={pendingFilter}
                onPendingFilterChange={setPendingFilter}
                modelFilter={modelFilter}
                onModelFilterChange={setModelFilter}
                sortKey={sortKey}
                sortDir={sortDir}
                onSortChange={(k, d) => {
                    setSortKey(k)
                    setSortDir(d)
                }}
                onNewBill={() => {
                    setEditingBill(null)
                    setFormOpen(true)
                }}
                hasTable={hasTable}
            />

            {globalEmpty ? (
                <Card padding="none">
                    <CardContent
                        role="status"
                        aria-live="polite"
                    >
                        <EmptyState variant="plain" size="lg">
                            <EmptyStateGhost leading="tile" trailing="date" />
                            <EmptyStateTitle>Cadastre suas contas a pagar</EmptyStateTitle>
                            <EmptyStateDescription>
                                Vencimentos variáveis, lembretes e confirmação do valor ao
                                pagar. Faturas de cartão aparecem automaticamente quando houver
                                valor em aberto.
                            </EmptyStateDescription>
                            <EmptyStateActions>
                                <Button
                                    type="button"
                                    onClick={() => {
                                        setEditingBill(null)
                                        setFormOpen(true)
                                    }}
                                >
                                    <PlusIcon aria-hidden />
                                    Nova conta
                                </Button>
                            </EmptyStateActions>
                        </EmptyState>
                    </CardContent>
                </Card>
            ) : hasNoMatches ? (
                <Card padding="none">
                    <CardContent
                        className="px-4 py-12 md:py-14"
                        role="status"
                        aria-live="polite"
                    >
                        <EmptyState variant="plain" size="lg">
                            <EmptyStateIcon variant="stack">
                                <MagnifyingGlassIcon aria-hidden />
                                <ReceiptPercentIcon aria-hidden />
                                <FunnelIcon aria-hidden />
                            </EmptyStateIcon>
                            <EmptyStateTitle>Nenhuma conta com esses filtros</EmptyStateTitle>
                            <EmptyStateDescription>
                                Tente outro filtro ou limpe para ver tudo.
                            </EmptyStateDescription>
                            <EmptyStateActions>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={resetFilters}
                                >
                                    Limpar filtros
                                </Button>
                            </EmptyStateActions>
                        </EmptyState>
                    </CardContent>
                </Card>
            ) : showPendingEmptyButHasHistory ? (
                <Card padding="none">
                    <CardContent className="mx-auto max-w-md px-4 py-8 text-center text-sm text-muted-foreground md:py-10">
                        <p className="mb-4">
                            Nenhuma conta pendente no momento. Você tem pagamentos recentes
                            — veja o histórico na aba{" "}
                            <span className="font-medium text-foreground">Contas</span>.
                        </p>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => handleModeChange("bills")}
                        >
                            Ver contas
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <>
                    {mode === "pending" && casamentos.length > 0 && (
                        <div className="flex flex-col gap-3">
                            {casamentos.map((c) => (
                                <CasamentoContaWireframe
                                    key={`${c.instanciaId}:${c.transacaoId}`}
                                    casamento={c}
                                    onLigar={() => handleLigarPagamento(c)}
                                    onIgnorar={() => setIgnoradosTick((n) => n + 1)}
                                />
                            ))}
                        </div>
                    )}
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                        {mode === "pending"
                            ? sortedPendingCards.map((row) => (
                                  <BillPendingCard
                                      key={row.id}
                                      row={row}
                                      todayYmd={todayYmd}
                                      onOpenDetail={() => {
                                          if (row.kind === "virtual_cc") {
                                              router.push(
                                                  creditCardDetailPath(
                                                      row.virtual.credit_card_id
                                                  )
                                              )
                                              return
                                          }
                                          setDetailBillId(row.bill.id)
                                      }}
                                      onPay={() =>
                                          openPay(
                                              row.kind === "regular"
                                                  ? {
                                                        kind: "regular",
                                                        instance: row.instance,
                                                        bill: row.bill,
                                                    }
                                                  : {
                                                        kind: "virtual_cc",
                                                        virtual: row.virtual,
                                                    }
                                          )
                                      }
                                      onEditModel={() => {
                                          if (row.kind !== "regular") return
                                          setEditingBill(row.bill)
                                          setFormOpen(true)
                                      }}
                                      onSkipInstance={() => {
                                          if (row.kind !== "regular") return
                                          void handleSkipBillInstance({
                                              workspaceId: currentWorkspaceId,
                                              user,
                                              instanceId: row.instance.id,
                                              bill: row.bill,
                                              dueYmd: row.dueYmd,
                                              queryClient: qc,
                                          })
                                      }}
                                      onDeleteBill={() => {
                                          if (row.kind !== "regular") return
                                          setConfirmDeleteBill(row.bill)
                                      }}
                                  />
                              ))
                            : sortedModelCards.map((m) => (
                                  <BillSummaryCard
                                      key={m.bill.id}
                                      bill={m.bill}
                                      todayYmd={todayYmd}
                                      paid90Total={m.paid90Total}
                                      paid90Count={m.paid90Count}
                                      avgCharge={m.avgCharge}
                                      latePay90Count={m.latePay90Count}
                                      nextDueYmd={m.nextDueYmd}
                                      nextAmountHint={m.nextAmountHint}
                                      status={m.status}
                                      onOpenDetail={() =>
                                          setDetailBillId(m.bill.id)
                                      }
                                  />
                              ))}
                    </div>

                    <p className="px-0.5 text-xs leading-relaxed text-muted-foreground">
                        {mode === "pending" ? (
                            <>
                                <span className="text-foreground/90">
                                    {numberBR(sortedPendingCards.length)}
                                </span>
                                <span className="mx-1 text-border">·</span>
                                {pendingFilter === "all" ? (
                                    <span>
                                        {numberBR(regularRows.length)}{" "}
                                        {regularRows.length === 1
                                            ? "pendência no espaço"
                                            : "pendências no espaço"}
                                    </span>
                                ) : (
                                    <span>
                                        na lista filtrada (
                                        {numberBR(regularRows.length)}{" "}
                                        no espaço)
                                    </span>
                                )}
                            </>
                        ) : (
                            <>
                                <span className="text-foreground/90">
                                    {numberBR(sortedModelCards.length)}
                                </span>
                                <span className="mx-1 text-border">·</span>
                                <span>modelos de conta</span>
                            </>
                        )}
                    </p>
                </>
            )}

            <BillDetailSheet
                open={Boolean(detailBillId)}
                onOpenChange={(o) => {
                    if (!o) setDetailBillId(null)
                }}
                billId={detailBillId}
                workspaceId={currentWorkspaceId}
                fallbackBill={detailFallbackBill}
                todayYmd={todayYmd}
                onPay={openPay}
                onEditBill={() => {
                    const b = data.bills.find((x) => x.id === detailBillId)
                    if (b) {
                        setEditingBill(b)
                        setFormOpen(true)
                    }
                }}
                onAskDelete={() => {
                    const b = data.bills.find((x) => x.id === detailBillId)
                    if (b) setConfirmDeleteBill(b)
                }}
                onSkipInstance={(inst, bill) =>
                    void handleSkipBillInstance({
                        workspaceId: currentWorkspaceId,
                        user,
                        instanceId: inst.id,
                        bill,
                        dueYmd: inst.due_date.slice(0, 10),
                        queryClient: qc,
                    })
                }
            />

            <BillFormDialog
                open={formOpen}
                onOpenChange={(o) => {
                    setFormOpen(o)
                    if (!o) setEditingBill(null)
                }}
                editingBill={editingBill}
                expenseCategories={expenseCats}
                creditCards={data.creditCards}
                saving={savingBill}
                onSave={handleSaveBill}
            />

            <PayBillDialog
                open={payOpen}
                onOpenChange={(o) => {
                    setPayOpen(o)
                    if (!o) setPayInput(null)
                }}
                user={user}
                workspaceId={currentWorkspaceId}
                input={payInput}
                categoriesExpense={expenseCats}
                creditCards={data.creditCards}
                saving={paySaving}
                setSaving={setPaySaving}
                onPaid={async () => {
                    toastSuccess("Pagamento registrado", { id: PAY_BILL_TOAST_ID })
                    await onInvalidate()
                }}
            />

            <AlertDialog
                pending={deletingBill}
                open={Boolean(confirmDeleteBill)}
                onOpenChange={(o) => !o && !deletingBill && setConfirmDeleteBill(null)}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Excluir conta?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Remove o modelo e todas as parcelas ligadas a{" "}
                            <strong>{confirmDeleteBill?.name}</strong>.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel type="button">Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                            type="button"
                            pendingLabel="Excluindo…"
                            onClick={(e) => {
                                e.preventDefault()
                                void handleDeleteBill()
                            }}
                        >
                            Excluir
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
