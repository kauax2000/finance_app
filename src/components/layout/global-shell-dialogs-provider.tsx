"use client"

import * as React from "react"
import { useAuth } from "@/components/providers"
import { useWorkspace } from "@/components/workspace-provider"
import { TransactionFormDialog } from "@/components/transactions/transaction-form-dialog"
import { persistInstallmentPlanCreate } from "@/components/transactions/transaction-form-persistence"
import type {
    InstallmentPlanFormSavePayload,
    TransactionFormSavePayload,
    TransactionSaveResult,
    InstallmentPlanSaveResult,
} from "@/components/transactions/transaction-form-types"
import type { NewTransactionMode } from "@/lib/transactions/new-transaction-mode"
import type { TransactionFormKind } from "@/components/transactions/transaction-type-segment"
import { SubscriptionFormDialog } from "@/components/subscriptions/subscription-form-dialog"
import type { SubscriptionFormPayload } from "@/components/subscriptions/subscription-form-shared"
import { CreditCardCreateDialog } from "@/components/credit-cards/credit-card-create-dialog"
import { CategoryCreateDialog } from "@/components/categories/category-create-dialog"
import { WorkspaceInviteDialog } from "@/components/members/workspace-invite-dialog"
import { ROUTES } from "@/config/navigation"
import { supabase, type SubscriptionKind } from "@/lib/supabase"
import { useCategoriesQuery } from "@/lib/queries/use-categories"
import { useCreditCardsQuery } from "@/lib/queries/use-credit-cards"
import { persistTransactionSave } from "@/lib/transaction-detail-sheet-mutations"
import { useQueryClient } from "@tanstack/react-query"
import { toastError, toastSuccess } from "@/lib/toast"
import {
    dispatchFinanceTransactionsMutated,
    dispatchFinanceSubscriptionsMutated,
} from "@/lib/workspace-data-events"
import { createSubscription } from "@/lib/subscriptions/mutations"

export type GlobalShellDialogsContextValue = {
    /**
     * `frase`: a frase rápida já escrita no formulário; `fotoInicial`: a foto que a
     * "Foto do recibo" lê ao abrir. As duas vêm do compartilhar do Android.
     */
    openTransactionCreate: (
        mode: NewTransactionMode,
        opts?: { frase?: string; fotoInicial?: File; cartaoId?: string }
    ) => void
    openCategoryCreate: () => void
    /** `kind` abre o formulário já em despesa (o padrão) ou em receita. */
    openSubscriptionCreate: (kind?: SubscriptionKind) => void
    openCreditCardCreate: () => void
    openMemberInvite: () => void
}

const GlobalShellDialogsContext =
    React.createContext<GlobalShellDialogsContextValue | null>(null)

export function useGlobalShellDialogsOptional(): GlobalShellDialogsContextValue | null {
    return React.useContext(GlobalShellDialogsContext)
}

function modeToLaunchKind(mode: NewTransactionMode): TransactionFormKind {
    if (mode === "installment") return "installment"
    if (mode === "income") return "income"
    return "expense"
}

export function GlobalShellDialogsProvider({
    children,
}: {
    children: React.ReactNode
}) {
    const { user } = useAuth()
    const { currentWorkspaceId, isWorkspaceOwner } = useWorkspace()

    const canManageMembers = Boolean(
        currentWorkspaceId && isWorkspaceOwner(currentWorkspaceId)
    )

    const [txOpen, setTxOpen] = React.useState(false)
    const [createLaunchKind, setCreateLaunchKind] =
        React.useState<TransactionFormKind>("expense")
    const [txSaving, setTxSaving] = React.useState(false)
    const [createFrase, setCreateFrase] = React.useState<string | undefined>()
    const [createCartao, setCreateCartao] = React.useState<string | undefined>()
    const [createFoto, setCreateFoto] = React.useState<File | undefined>()

    const [categoryOpen, setCategoryOpen] = React.useState(false)

    const [subscriptionOpen, setSubscriptionOpen] = React.useState(false)
    const [subscriptionSaving, setSubscriptionSaving] = React.useState(false)
    const [subscriptionKind, setSubscriptionKind] = React.useState<SubscriptionKind>("expense")

    const [creditCardOpen, setCreditCardOpen] = React.useState(false)

    const [inviteOpen, setInviteOpen] = React.useState(false)

    const categoriesQuery = useCategoriesQuery(
        user && currentWorkspaceId ? currentWorkspaceId : null,
    )
    const creditCardsQuery = useCreditCardsQuery(
        user && currentWorkspaceId ? currentWorkspaceId : null,
    )

    const txCategories = categoriesQuery.data ?? []
    const txCreditCards = creditCardsQuery.data ?? []

    const queryClient = useQueryClient()
    const afterTxMutation = React.useCallback(async () => {
        dispatchFinanceTransactionsMutated()
    }, [])

    const openTransactionCreate = React.useCallback(
        (
            mode: NewTransactionMode,
            opts?: { frase?: string; fotoInicial?: File; cartaoId?: string },
        ) => {
            setCreateLaunchKind(modeToLaunchKind(mode))
            setCreateFrase(opts?.frase)
            setCreateFoto(opts?.fotoInicial)
            setCreateCartao(opts?.cartaoId)
            setTxOpen(true)
        },
        [],
    )

    const handleTxOpenChange = React.useCallback((open: boolean) => {
        setTxOpen(open)
        // Fechar solta a frase e a foto do compartilhar (até 10 MB na memória).
        if (!open) {
            setCreateFrase(undefined)
            setCreateFoto(undefined)
            setCreateCartao(undefined)
        }
    }, [])

    const handleTxSave = React.useCallback(
        async (payload: TransactionFormSavePayload): Promise<TransactionSaveResult> => {
            if (!user || !currentWorkspaceId) return false

            setTxSaving(true)
            const ok = await persistTransactionSave({
                supabase,
                user,
                workspaceId: currentWorkspaceId,
                payload,
                resolveEditingTransaction: () => null,
                // Otimista: a releitura é a do fim da escrita, no lugar da ponte.
                queryClient,
                onAfterSuccess: async () => {},
            })
            setTxSaving(false)
            if (ok) setTxOpen(false)
            return ok
        },
        [user, currentWorkspaceId, queryClient]
    )

    const handleTxSaveInstallmentPlan = React.useCallback(
        async (payload: InstallmentPlanFormSavePayload): Promise<InstallmentPlanSaveResult> => {
            if (!user || !currentWorkspaceId) return false

            setTxSaving(true)
            const ok = await persistInstallmentPlanCreate({
                supabase,
                user,
                workspaceId: currentWorkspaceId,
                payload,
                onAfterSuccess: afterTxMutation,
            })
            setTxSaving(false)
            if (ok) setTxOpen(false)
            return ok
        },
        [user, currentWorkspaceId, afterTxMutation]
    )

    const openSubscriptionCreate = React.useCallback((kind: SubscriptionKind = "expense") => {
        setSubscriptionKind(kind)
        setSubscriptionOpen(true)
    }, [])

    const handleSubscriptionOpenChange = React.useCallback((open: boolean) => {
        if (!open && subscriptionSaving) return
        setSubscriptionOpen(open)
    }, [subscriptionSaving])

    const handleSaveSubscription = React.useCallback(
        async (
            payload: SubscriptionFormPayload,
            subscriptionIdForUpdate?: string | null
        ): Promise<boolean> => {
            if (!user || !currentWorkspaceId) return false
            if (subscriptionIdForUpdate) return false

            setSubscriptionSaving(true)
            try {
                const result = await createSubscription({
                    workspaceId: currentWorkspaceId,
                    userId: user.id,
                    payload,
                })
                if (!result.ok) {
                    toastError(result.errorMessage, { id: "cadastrar-assinatura" })
                    return false
                }
                toastSuccess("Assinatura cadastrada", {
                    id: "cadastrar-assinatura",
                    description: result.queued ? "Sincroniza ao voltar online." : undefined,
                })
                dispatchFinanceSubscriptionsMutated()
                return true
            } finally {
                setSubscriptionSaving(false)
            }
        },
        [user, currentWorkspaceId]
    )

    const { expenseCategories, incomeCategories } = React.useMemo(() => {
        const pick = (type: "expense" | "income") =>
            txCategories
                .filter((c) => c.type === type)
                .map((c) => ({
                    id: c.id,
                    name: c.name,
                    color: c.color,
                    icon: c.icon,
                }))
        return { expenseCategories: pick("expense"), incomeCategories: pick("income") }
    }, [txCategories])

    const openCategoryCreate = React.useCallback(() => {
        setCategoryOpen(true)
    }, [])

    const openCreditCardCreate = React.useCallback(() => {
        setCreditCardOpen(true)
    }, [])

    const openMemberInvite = React.useCallback(() => {
        setInviteOpen(true)
    }, [])

    const value = React.useMemo(
        () => ({
            openTransactionCreate,
            openCategoryCreate,
            openSubscriptionCreate,
            openCreditCardCreate,
            openMemberInvite,
        }),
        [
            openTransactionCreate,
            openCategoryCreate,
            openSubscriptionCreate,
            openCreditCardCreate,
            openMemberInvite,
        ],
    )

    return (
        <GlobalShellDialogsContext.Provider value={value}>
            {children}
            <TransactionFormDialog
                open={txOpen}
                onOpenChange={handleTxOpenChange}
                editingTransaction={null}
                defaultLaunchKind={createLaunchKind}
                categories={txCategories}
                creditCards={txCreditCards}
                categoriesHref={ROUTES.DASHBOARD_CATEGORIES}
                creditCardsHref={ROUTES.CREDIT_CARDS}
                saving={txSaving}
                onSave={handleTxSave}
                onSaveInstallmentPlan={handleTxSaveInstallmentPlan}
                fraseInicial={createFrase}
                cartaoInicial={createCartao}
                fotoInicial={createFoto}
            />
            <CategoryCreateDialog
                open={categoryOpen}
                onOpenChange={setCategoryOpen}
                user={user}
                workspaceId={currentWorkspaceId}
            />
            <SubscriptionFormDialog
                open={subscriptionOpen}
                onOpenChange={handleSubscriptionOpenChange}
                editingSubscription={null}
                initialKind={subscriptionKind}
                expenseCategories={expenseCategories}
                incomeCategories={incomeCategories}
                categoriesHref={ROUTES.DASHBOARD_CATEGORIES}
                creditCards={txCreditCards}
                creditCardsHref={ROUTES.CREDIT_CARDS}
                saving={subscriptionSaving}
                onSave={handleSaveSubscription}
            />
            <CreditCardCreateDialog
                open={creditCardOpen}
                onOpenChange={setCreditCardOpen}
                user={user}
                workspaceId={currentWorkspaceId}
            />
            <WorkspaceInviteDialog
                open={inviteOpen}
                onOpenChange={setInviteOpen}
                user={user}
                workspaceId={currentWorkspaceId}
                canManageMembers={canManageMembers}
            />
        </GlobalShellDialogsContext.Provider>
    )
}
