"use client"

import {
    EmptyState,
    EmptyStateActions,
    EmptyStateDescription,
    EmptyStateGhost,
    EmptyStateIcon,
    EmptyStateTitle,
} from "@/components/ui/empty-state"
import { currencyBRL } from "@/lib/formatters"
import { ArrowDownTrayIcon, EllipsisHorizontalIcon, PlusIcon } from "@heroicons/react/16/solid"
import { ArrowPathRoundedSquareIcon, FunnelIcon, BanknotesIcon } from "@heroicons/react/24/outline"
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/components/providers"
import { useWorkspace } from "@/components/workspace-provider"
import type { CreditCard, WorkspaceSubscriptionListRow } from "@/lib/supabase"
import { toastError, toastSuccess } from "@/lib/toast"
import { SUBSCRIPTION_SAVE_TOAST_ID } from "@/components/subscriptions/use-subscription-form"
import { Card, CardContent, CardMessage } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogList,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { PageHeader, PageHeaderActions, PageHeaderTitle, PageHeaderTitleRow } from "@/components/ui/page-header"
import { ROUTES } from "@/config/navigation"
import { useIsMobile } from "@/hooks/use-mobile"
import { SubscriptionAgenda } from "@/components/subscriptions/subscription-agenda"
import { SubscriptionFormDialog } from "@/components/subscriptions/subscription-form-dialog"
import { SubscriptionDetailSheet } from "@/components/subscriptions/subscription-detail-sheet"
import { SubscriptionsPageSkeleton } from "@/components/subscriptions/subscriptions-page-skeleton"
import { SubscriptionsToolbar } from "@/components/subscriptions/subscriptions-toolbar"
import {
    agruparAssinaturas,
    dataDaCobranca,
    escreverEstadoDaTela,
    filtrarAssinaturas,
    lerEstadoDaTela,
    subValido,
    textoDaPeriodicidade,
    type EstadoDaTela,
} from "@/lib/subscriptions/agenda"
import {
    subscriptionBillingIntervalLabel,
    type SubscriptionFormPayload,
} from "@/components/subscriptions/subscription-form-shared"
import {
    createSubscription,
    deleteSubscriptions,
    setSubscriptionActive,
    updateSubscription,
} from "@/lib/subscriptions/mutations"
import { downloadCsv, toCsv, type CsvColumn } from "@/lib/data-table/csv"
import { paymentMethodLabel } from "@/lib/payment-methods"
import { dispatchFinanceSubscriptionsMutated } from "@/lib/workspace-data-events"
import { localYmdFromDate } from "@/lib/transaction-date"
import { invalidateWorkspaceData } from "@/lib/queries/invalidate-workspace-data"
import { useSubscriptionsPageBundle } from "@/lib/queries/use-subscriptions-page-bundle"

type Row = WorkspaceSubscriptionListRow

/** As colunas do "Exportar CSV": o que a linha e o detalhe mostram, com o valor cru para somar no Excel. */
function colunasDoCsv(cards: CreditCard[]): CsvColumn<Row>[] {
    return [
        { header: "Nome", value: (s) => s.name },
        { header: "Tipo", value: (s) => (s.kind === "income" ? "Receita" : "Despesa") },
        { header: "Valor", value: (s) => Number(s.amount) },
        { header: "Periodicidade", value: textoDaPeriodicidade },
        { header: "Próxima cobrança", value: (s) => dataDaCobranca(s) },
        { header: "Categoria", value: (s) => s.category?.name },
        {
            header: "Forma",
            value: (s) => {
                const card =
                    s.payment_method === "credit_card"
                        ? cards.find((c) => c.id === s.payment_credit_card_id)
                        : undefined
                return card ? `${card.name} •• ${card.last_four}` : paymentMethodLabel(s.payment_method)
            },
        },
        { header: "Status", value: (s) => (s.is_active ? "Ativa" : "Pausada") },
    ]
}

export default function SubscriptionsPageClient() {
    const queryClient = useQueryClient()
    const router = useRouter()
    const pathname = usePathname()
    const searchParams = useSearchParams()
    const isMobile = useIsMobile()
    const { user, loading: authLoading } = useAuth()
    const {
        currentWorkspaceId,
        loading: workspaceLoading,
        error: workspaceError,
    } = useWorkspace()

    const bundleQuery = useSubscriptionsPageBundle(
        !authLoading && !workspaceLoading && currentWorkspaceId
            ? currentWorkspaceId
            : null,
        Boolean(user && !authLoading && !workspaceLoading),
    )
    const bundle = bundleQuery.data
    const rows = useMemo(() => bundle?.rows ?? [], [bundle?.rows])
    const categories = useMemo(
        () => bundle?.categories ?? [],
        [bundle?.categories],
    )
    const creditCards = useMemo(
        () => bundle?.creditCards ?? [],
        [bundle?.creditCards],
    )
    const tableMissing = bundle?.tableMissing ?? false

    const loading =
        authLoading ||
        workspaceLoading ||
        (Boolean(user && currentWorkspaceId) && bundleQuery.isPending)

    const hojeYmd = localYmdFromDate(new Date())

    // --- Estado: a URL é a fonte; o otimista cobre o vão até o `replace` chegar
    // (o mesmo de Transações), senão dois toques seguidos se atropelam.
    const qs = searchParams.toString()
    const lido = useMemo(() => lerEstadoDaTela(new URLSearchParams(qs)), [qs])
    const [otimista, setOtimista] = useState<{ de: string; estado: EstadoDaTela } | null>(null)
    if (otimista && otimista.de !== qs) setOtimista(null)
    const estado = otimista?.de === qs ? otimista.estado : lido
    // O sentido da ordem fica na tela, como em Categorias: trocar o critério volta ao sentido de partida.
    const [invertida, setInvertida] = useState(false)
    const estadoRef = useRef(estado)
    const urlRef = useRef(qs)
    useLayoutEffect(() => {
        estadoRef.current = estado
    })
    useLayoutEffect(() => {
        urlRef.current = qs
    }, [qs])

    const setEstado = useCallback(
        (parcial: Partial<EstadoDaTela>) => {
            const novo = { ...estadoRef.current, ...parcial }
            estadoRef.current = novo
            setOtimista({ de: qs, estado: novo })
            // Escreve a partir da URL mais nova, nunca do `qs` do render.
            const s = escreverEstadoDaTela(new URLSearchParams(urlRef.current), parcial).toString()
            urlRef.current = s
            router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false })
        },
        [qs, router, pathname],
    )

    const refreshBundle = useCallback(async () => {
        if (!currentWorkspaceId) return
        await invalidateWorkspaceData(queryClient, currentWorkspaceId, {
            domains: ["subscriptions", "transactions"],
        })
    }, [currentWorkspaceId, queryClient])

    const [saving, setSaving] = useState(false)
    const [activeToggleSaving, setActiveToggleSaving] = useState(false)

    const [formOpen, setFormOpen] = useState(false)

    const [pendingDelete, setPendingDelete] = useState<Row | null>(null)
    const [deleting, setDeleting] = useState(false)

    const [detailLaunchEdit, setDetailLaunchEdit] = useState(false)

    const didConsumeNewQuery = useRef(false)

    const expenseCategories = useMemo(
        () => categories.filter((c) => c.type === "expense"),
        [categories]
    )
    const incomeCategories = useMemo(
        () => categories.filter((c) => c.type === "income"),
        [categories]
    )

    const filtradas = useMemo(
        () => filtrarAssinaturas(rows, estado),
        [rows, estado]
    )

    const detailSub = useMemo(
        () => rows.find((r) => r.id === subValido(estado.sub, rows)) ?? null,
        [rows, estado.sub]
    )
    // A folha fica montada com a última linha válida, para fechar animando (×, Esc,
    // fora, Excluir); trocar de carteira a esquece.
    const [ultimoDetalhe, setUltimoDetalhe] = useState<Row | null>(null)
    useEffect(() => {
        if (detailSub) setUltimoDetalhe(detailSub)
    }, [detailSub])
    const folhaSub = detailSub ?? ultimoDetalhe

    // Trocar de carteira zera a tela. Só a troca: o primeiro id (null → id) é a
    // chegada, e um `?sub=` vindo de um link fica.
    const prevWorkspaceIdRef = useRef<string | null>(null)
    useEffect(() => {
        const anterior = prevWorkspaceIdRef.current
        prevWorkspaceIdRef.current = currentWorkspaceId
        if (anterior === currentWorkspaceId) return
        didConsumeNewQuery.current = false
        setUltimoDetalhe(null)
        if (anterior !== null) setEstado({ tipo: "todas", ordem: "proxima", sub: null })
    }, [currentWorkspaceId, setEstado])

    // Um `?sub=` que não acha a linha (apagada, de outra carteira) sai, depois do carregamento.
    useEffect(() => {
        if (!bundleQuery.isSuccess || bundleQuery.isFetching) return
        if (estado.sub && !subValido(estado.sub, rows)) setEstado({ sub: null })
    }, [bundleQuery.isSuccess, bundleQuery.isFetching, estado.sub, rows, setEstado])

    const openCreate = () => setFormOpen(true)

    useEffect(() => {
        if (authLoading || workspaceLoading || loading) return
        if (formOpen) return
        if (didConsumeNewQuery.current) return
        if (searchParams.get("new") !== "1") return

        didConsumeNewQuery.current = true
        setFormOpen(true)

        const nextParams = new URLSearchParams(searchParams.toString())
        nextParams.delete("new")
        const next = nextParams.toString()
        router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false })
    }, [
        authLoading,
        workspaceLoading,
        loading,
        formOpen,
        pathname,
        router,
        searchParams,
    ])

    const openDetail = useCallback(
        (s: Row, opts?: { edit?: boolean }) => {
            setDetailLaunchEdit(opts?.edit === true)
            setEstado({ sub: s.id })
        },
        [setEstado]
    )

    const handleDetailLaunchEditConsumed = useCallback(() => {
        setDetailLaunchEdit(false)
    }, [])

    const handleFormOpenChange = (open: boolean) => {
        if (!open && saving) return
        setFormOpen(open)
    }

    const handleSaveSubscription = async (
        payload: SubscriptionFormPayload,
        subscriptionIdForUpdate?: string | null
    ): Promise<boolean> => {
        if (!user || !currentWorkspaceId) return false

        const updateId = subscriptionIdForUpdate ?? null

        setSaving(true)
        try {
            if (updateId) {
                const result = await updateSubscription({
                    workspaceId: currentWorkspaceId,
                    subscriptionId: updateId,
                    payload,
                })
                if (!result.ok) {
                    toastError(result.errorMessage, { id: SUBSCRIPTION_SAVE_TOAST_ID })
                    return false
                }
                toastSuccess("Assinatura atualizada", {
                    id: SUBSCRIPTION_SAVE_TOAST_ID,
                    description: result.queued
                        ? "Sincroniza ao voltar online"
                        : undefined,
                })
            } else {
                const result = await createSubscription({
                    workspaceId: currentWorkspaceId,
                    userId: user.id,
                    payload,
                })
                if (!result.ok) {
                    toastError(result.errorMessage, { id: SUBSCRIPTION_SAVE_TOAST_ID })
                    return false
                }
                toastSuccess("Assinatura cadastrada", {
                    id: SUBSCRIPTION_SAVE_TOAST_ID,
                    description: result.queued
                        ? "Sincroniza ao voltar online"
                        : undefined,
                })
            }
            dispatchFinanceSubscriptionsMutated()
            void refreshBundle()
            return true
        } finally {
            setSaving(false)
        }
    }

    const handleToggleSubscriptionActive = useCallback(
        async (id: string, next: boolean): Promise<boolean> => {
            if (!user || !currentWorkspaceId) return false
            setActiveToggleSaving(true)
            try {
                const result = await setSubscriptionActive({
                    workspaceId: currentWorkspaceId,
                    subscriptionId: id,
                    isActive: next,
                })
                if (!result.ok) {
                    toastError(result.errorMessage)
                    return false
                }
                dispatchFinanceSubscriptionsMutated()
                await refreshBundle()
                return true
            } finally {
                setActiveToggleSaving(false)
            }
        },
        [user, currentWorkspaceId, refreshBundle]
    )

    const confirmDelete = async () => {
        if (!pendingDelete) return

        setDeleting(true)
        const result = currentWorkspaceId
            ? await deleteSubscriptions({ workspaceId: currentWorkspaceId, ids: [pendingDelete.id] })
            : ({ ok: false, errorMessage: "Carteira indisponível" } as const)

        setDeleting(false)
        if (!result.ok) {
            toastError(result.errorMessage, { id: "excluir-assinatura" })
            return
        }
        dispatchFinanceSubscriptionsMutated()
        toastSuccess("Assinatura removida", { id: "excluir-assinatura" })
        setPendingDelete(null)
        void refreshBundle()
    }

    const limparFiltros = () => setEstado({ tipo: "todas" })

    // Na ordem da tela: os grupos de cima para baixo.
    const exportar = () =>
        downloadCsv(
            "assinaturas.csv",
            toCsv(
                agruparAssinaturas(filtradas, hojeYmd, estado.ordem, invertida).flatMap((g) => g.itens),
                colunasDoCsv(creditCards)
            )
        )

    if (workspaceError) {
        return (
            <Card>
                <CardMessage tone="destructive">
                    {workspaceError}
                </CardMessage>
            </Card>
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

    if (loading) {
        return <SubscriptionsPageSkeleton />
    }

    if (tableMissing) {
        return (
            <div className="space-y-3">
                <Card>
                    <CardContent className="py-6 text-sm">
                        <p className="font-medium">Tabela ainda não criada no banco</p>
                        <p className="mt-2 text-muted-foreground">
                            Aplique a migração{" "}
                            <code className="rounded bg-muted px-1 py-0.5 text-xs">
                                supabase/migrations/20260403150000_workspace_subscriptions.sql
                            </code>{" "}
                            e recarregue o schema do PostgREST (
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

    return (
        <div className="flex min-w-0 flex-col gap-4">
            {/* No telefone a subpágina não tem título (o nome sobe à barra ao rolar), e
                "Nova assinatura" mora na barra da lista. */}
            {isMobile ? null : (
                <PageHeader collapse>
                    <PageHeaderTitleRow>
                        <PageHeaderTitle asChild>
                            {/* O `<h1>` da página é o da barra do topo. */}
                            <p aria-hidden="true">Assinaturas</p>
                        </PageHeaderTitle>
                    </PageHeaderTitleRow>
                    {/* Sem `primary`: a mais usada na ponta direita, com fundo; o ⋯ à esquerda, sem. */}
                    <PageHeaderActions>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button type="button" variant="tertiary" size="icon-lg" aria-label="Mais ações">
                                    <EllipsisHorizontalIcon aria-hidden />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" size="sm">
                                <DropdownMenuItem onSelect={exportar} disabled={filtradas.length === 0}>
                                    <ArrowDownTrayIcon aria-hidden />
                                    Exportar CSV
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                        <Button type="button" variant="secondary" onClick={openCreate}>
                            <PlusIcon aria-hidden />
                            Nova assinatura
                        </Button>
                    </PageHeaderActions>
                </PageHeader>
            )}

            {/* A barra e a lista são blocos diferentes: `--space-block`, como em Categorias e Transações. */}
            <div className="space-y-(--space-block)">
                <SubscriptionsToolbar
                    tipo={estado.tipo}
                    onTipoChange={(tipo) => setEstado({ tipo })}
                    ordem={estado.ordem}
                    onOrdemChange={(ordem) => {
                        setInvertida(false)
                        setEstado({ ordem })
                    }}
                    invertida={invertida}
                    onInvertidaChange={setInvertida}
                    onNewSubscription={openCreate}
                    disabled={rows.length === 0}
                />

                {rows.length === 0 ? (
                    <Card padding="none">
                        <CardContent
                            role="status"
                            aria-live="polite"
                        >
                            <EmptyState variant="plain" size="lg">
                                <EmptyStateGhost leading="tile" trailing="date" />
                                <EmptyStateTitle>Cadastre suas assinaturas</EmptyStateTitle>
                                <EmptyStateDescription>
                                    Registre serviços recorrentes para acompanhar valores,
                                    datas de cobrança e vínculo com transações.
                                </EmptyStateDescription>
                                <EmptyStateActions>
                                    <Button
                                        type="button"
                                        onClick={openCreate}
                                    >
                                        <PlusIcon aria-hidden />
                                        Nova assinatura
                                    </Button>
                                </EmptyStateActions>
                            </EmptyState>
                        </CardContent>
                    </Card>
                ) : filtradas.length === 0 ? (
                    <EmptyState variant="plain">
                        <EmptyStateIcon variant="stack">
                            <BanknotesIcon aria-hidden />
                            <ArrowPathRoundedSquareIcon aria-hidden />
                            <FunnelIcon aria-hidden />
                        </EmptyStateIcon>
                        <EmptyStateTitle>Nenhuma assinatura deste tipo</EmptyStateTitle>
                        <EmptyStateDescription>
                            Mostre todas para ver as outras.
                        </EmptyStateDescription>
                        <EmptyStateActions>
                            <Button type="button" variant="outline" onClick={limparFiltros}>
                                Ver todas
                            </Button>
                        </EmptyStateActions>
                    </EmptyState>
                ) : (
                    <SubscriptionAgenda
                        rows={filtradas}
                        cards={creditCards}
                        hojeYmd={hojeYmd}
                        ordem={estado.ordem}
                        invertida={invertida}
                        onOpen={(s) => openDetail(s)}
                        onEdit={(s) => openDetail(s, { edit: true })}
                        onToggleActive={(s, ativa) => void handleToggleSubscriptionActive(s.id, ativa)}
                        onDelete={setPendingDelete}
                    />
                )}
            </div>

            <SubscriptionFormDialog
                open={formOpen}
                onOpenChange={handleFormOpenChange}
                editingSubscription={null}
                expenseCategories={expenseCategories}
                incomeCategories={incomeCategories}
                categoriesHref={ROUTES.DASHBOARD_CATEGORIES}
                creditCards={creditCards}
                creditCardsHref={ROUTES.CREDIT_CARDS}
                saving={saving}
                onSave={handleSaveSubscription}
            />

            {folhaSub ? (
                <SubscriptionDetailSheet
                    subscription={folhaSub}
                    open={Boolean(detailSub)}
                    onOpenChange={(next) => {
                        if (next) return
                        setDetailLaunchEdit(false)
                        setEstado({ sub: null })
                    }}
                    cards={creditCards}
                    hojeYmd={hojeYmd}
                    expenseCategories={expenseCategories}
                    incomeCategories={incomeCategories}
                    categoriesHref={ROUTES.DASHBOARD_CATEGORIES}
                    creditCards={creditCards}
                    creditCardsHref={ROUTES.CREDIT_CARDS}
                    saving={saving}
                    onSave={handleSaveSubscription}
                    launchInEditMode={detailLaunchEdit}
                    onLaunchEditConsumed={handleDetailLaunchEditConsumed}
                    onDelete={(s) => {
                        setEstado({ sub: null })
                        setPendingDelete(s)
                    }}
                    onActiveChange={handleToggleSubscriptionActive}
                    activeToggleSaving={activeToggleSaving}
                />
            ) : null}

            <AlertDialog
                pending={deleting}
                open={pendingDelete !== null}
                onOpenChange={(open) => {
                    if (!open && !deleting) setPendingDelete(null)
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Excluir assinatura?</AlertDialogTitle>
                        <AlertDialogDescription>
                            <p>Esta ação não pode ser desfeita.</p>
                            {pendingDelete ? (
                                <>
                                    <p className="text-foreground">
                                        A assinatura{" "}
                                        <span className="font-medium">
                                            “{pendingDelete.name}”
                                        </span>{" "}
                                        será removida.
                                    </p>
                                    <AlertDialogList>
                                        <li>
                                            Lançamentos já registrados no
                                            extrato não são removidos.
                                        </li>
                                        <li>
                                            {currencyBRL(Number(pendingDelete.amount))}{" "}
                                            ·{" "}
                                            {subscriptionBillingIntervalLabel(pendingDelete.billing_interval)}
                                        </li>
                                    </AlertDialogList>
                                </>
                            ) : null}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel
                            type="button"
                        >
                            Cancelar
                        </AlertDialogCancel>
                        <AlertDialogAction
                            pendingLabel="Excluindo…"
                            type="button"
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
        </div>
    )
}
