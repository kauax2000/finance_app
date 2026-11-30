"use client"

import { useEffect, useState } from "react"

import type { ExpenseCategoryOption, SubscriptionFormPayload } from "@/components/subscriptions/subscription-form-shared"
import { SubscriptionDetailBody } from "@/components/subscriptions/subscription-detail-body"
import { useContextoDaAssinatura } from "@/components/subscriptions/use-contexto-da-assinatura"
import { SubscriptionFormSurface } from "@/components/subscriptions/subscription-form-surface"
import { useSubscriptionForm } from "@/components/subscriptions/use-subscription-form"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import { useIsMobile } from "@/hooks/use-mobile"
import { useWorkspace } from "@/components/workspace-provider"
import { useCobrancasDasAssinaturas } from "@/lib/queries/use-cobrancas-das-assinaturas"
import type { CreditCard, WorkspaceSubscriptionListRow } from "@/lib/supabase"
import { cn } from "@/lib/utils"

export type SubscriptionDetailSheetProps = {
    subscription: WorkspaceSubscriptionListRow | null
    open: boolean
    onOpenChange: (open: boolean) => void
    /** Os cartões da carteira, para "cai no cartão Nubank •• 4321". */
    cards: CreditCard[]
    /** Hoje, em `YYYY-MM-DD`: a distância da próxima cobrança. */
    hojeYmd: string
    expenseCategories: ExpenseCategoryOption[]
    incomeCategories: ExpenseCategoryOption[]
    categoriesHref: string
    creditCards: CreditCard[]
    creditCardsHref: string
    saving: boolean
    onSave: (
        payload: SubscriptionFormPayload,
        subscriptionIdForUpdate?: string | null
    ) => Promise<boolean>
    onDelete: (s: WorkspaceSubscriptionListRow) => void
    /** Toggle active/inactive from view mode without opening the edit form. */
    onActiveChange: (
        subscriptionId: string,
        isActive: boolean
    ) => Promise<boolean>
    activeToggleSaving?: boolean
    /** Grava só a nota, do campo que abre em Detalhes; `true` quando gravou. */
    onNotesChange?: (subscriptionId: string, notes: string | null) => Promise<boolean>
    launchInEditMode?: boolean
    onLaunchEditConsumed?: () => void
}

export function SubscriptionDetailSheet({
    subscription,
    open,
    onOpenChange,
    cards,
    hojeYmd,
    expenseCategories,
    incomeCategories,
    categoriesHref,
    creditCards,
    creditCardsHref,
    saving,
    onSave,
    onDelete,
    onActiveChange,
    activeToggleSaving = false,
    onNotesChange,
    launchInEditMode = false,
    onLaunchEditConsumed,
}: SubscriptionDetailSheetProps) {
    const isMobile = useIsMobile()
    const [detailMode, setDetailMode] = useState<"view" | "edit">("view")
    const [statusActive, setStatusActive] = useState(
        () => subscription?.is_active ?? true
    )
    // O campo da nota aberto com texto não salvo: fechar a folha pergunta antes.
    const [notaSuja, setNotaSuja] = useState(false)
    const s = subscription
    // O cache que a tela de Assinaturas já encheu ao montar: a folha abre com o gráfico pronto.
    const { currentWorkspaceId } = useWorkspace()
    const cobrancasQuery = useCobrancasDasAssinaturas(currentWorkspaceId)
    const cobrancas = cobrancasQuery.data
        ? (cobrancasQuery.data[s?.id ?? ""] ?? [])
        : cobrancasQuery.isError
          ? "erro"
          : "lendo"
    const contexto = useContextoDaAssinatura(s, open, hojeYmd)

    useEffect(() => {
        if (!s) return
        // eslint-disable-next-line react-hooks/set-state-in-effect -- sync optimistic toggle when a different subscription is opened
        setStatusActive(s.is_active)
    }, [s])

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- outra assinatura ou a folha fechada: o rascunho da anterior não pergunta nada
        setNotaSuja(false)
    }, [s?.id, open])

    const {
        handleSubmit,
        fieldsProps,
        formTitle,
        showFooter,
        submitDisabled,
        submitLabel,
    } = useSubscriptionForm({
        active: open && detailMode === "edit" && Boolean(s),
        saving,
        editingSubscription: s,
        expenseCategories,
        incomeCategories,
        categoriesHref,
        creditCards,
        creditCardsHref,
        onSave,
        closeOnSuccess: false,
        onClose: () => onOpenChange(false),
        onSuccess: () => setDetailMode("view"),
    })

    useEffect(() => {
        if (!open) {
            // eslint-disable-next-line react-hooks/set-state-in-effect -- reset view when sheet closes (same as transaction detail)
            setDetailMode("view")
        }
    }, [open])

    useEffect(() => {
        if (!open || !launchInEditMode) return
        // eslint-disable-next-line react-hooks/set-state-in-effect -- open in edit from toolbar/row (same as transaction detail)
        setDetailMode("edit")
        onLaunchEditConsumed?.()
    }, [open, launchInEditMode, onLaunchEditConsumed])

    if (!s) {
        return null
    }

    const commitStatus = (next: boolean) => {
        if (activeToggleSaving || next === statusActive) return
        const prev = statusActive
        setStatusActive(next)
        void onActiveChange(s.id, next).then((ok) => {
            if (!ok) setStatusActive(prev)
        })
    }

    return (
        <Sheet open={open} onOpenChange={onOpenChange} dirty={notaSuja} confirmDiscard>
            <SheetContent
                side="right"
                size="md"
                fillMobileViewport={isMobile}
                onOpenAutoFocus={(e) => {
                    // O foco vai ao nome, e não ao ⋯ (o primeiro botão).
                    const titulo = (e.currentTarget as HTMLElement | null)?.querySelector<HTMLElement>('[data-slot="dialog-title"]')
                    if (!titulo) return
                    e.preventDefault()
                    titulo.focus()
                }}
                onEscapeKeyDown={(e) => {
                    // O Esc do campo da nota cancela o campo, e não fecha a folha.
                    if ((e.target as Element | null)?.closest?.("[data-editor-da-nota]")) e.preventDefault()
                }}
                className={cn(
                    "flex w-full flex-col gap-0 overflow-hidden p-0",
                    isMobile && "rounded-t-modal pt-0 sm:max-w-full"
                )}
            >
                {detailMode === "edit" ? (
                    <div className="flex min-h-0 flex-1 flex-col gap-0">
                        <SubscriptionFormSurface
                            variant="detail-sheet"
                            handleSubmit={handleSubmit}
                            fieldsProps={fieldsProps}
                            formTitle={formTitle}
                            showFooter={showFooter}
                            submitDisabled={submitDisabled}
                            submitLabel={submitLabel}
                            saving={saving}
                            // Cancelar sai da edição, não da folha: a assinatura
                            // continua à vista, como na folha de transação.
                            onCancel={() => setDetailMode("view")}
                        />
                    </div>
                ) : (
                    <SubscriptionDetailBody
                        subscription={s}
                        cards={cards}
                        hojeYmd={hojeYmd}
                        cobrancas={cobrancas}
                        ativa={statusActive}
                        activeToggleSaving={activeToggleSaving}
                        onAtivaChange={commitStatus}
                        onEditar={() => setDetailMode("edit")}
                        onExcluir={() => onDelete(s)}
                        creditCardsHref={creditCardsHref}
                        gastoDaCategoria={contexto.gasto}
                        faturaDoCartao={contexto.fatura}
                        onNotasChange={onNotesChange ? (n) => onNotesChange(s.id, n) : undefined}
                        onRascunhoChange={setNotaSuja}
                    />
                )}
            </SheetContent>
        </Sheet>
    )
}
