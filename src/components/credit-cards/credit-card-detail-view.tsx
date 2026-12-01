"use client"

import { currencyBRL } from "@/lib/formatters"
import { useState } from "react"
import Link from "next/link"
import type { CreditCard, CreditCardInvoicePayment } from "@/lib/supabase"
import type { CreditCardInvoiceAnalytics } from "@/lib/credit-card-invoice-analytics"
import type { CardCycleSnapshot } from "@/lib/credit-card-billing"
import { formatDatePtBr } from "@/lib/credit-card-billing"
import {
    CC_DETAIL_INVOICE_POSTED_EMPTY_MESSAGE,
    type CcTxAnalyticsRow,
    formatCcDetailInvoicePostedShowingFooter,
} from "@/lib/credit-cards-workspace-transactions"
import type { Transaction } from "@/lib/supabase"
import type { WorkspaceMemberDirectoryEntry } from "@/components/dashboard/use-dashboard-data"
import { DashboardRecentTransactions } from "@/components/dashboard/dashboard-recent-transactions"
import { CreditCardInvoiceAnalyticsPanel } from "@/components/credit-cards/credit-card-invoice-analytics-panel"
import { CreditCardFaceTilt } from "@/components/credit-cards/credit-card-face-tilt"
import { RegisteredCreditCardFace } from "@/components/credit-cards/registered-credit-card-face"
import {
    ANCORA_CONFERIR,
    ANCORA_FATURA,
    CreditCardResumo,
} from "@/components/credit-cards/credit-card-resumo"
import type { VirtualCreditCardBill } from "@/lib/bills/credit-card-bill-projector"
import type { ResumoDoCartao } from "@/lib/credit-cards/resumo"
import { ConferirFaturaWireframe } from "@/components/wireframe/conferir-fatura-wireframe"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ArrowUpRightIcon, ChevronDownIcon, EllipsisHorizontalIcon, PencilIcon, PowerIcon, TrashIcon } from "@heroicons/react/16/solid"

import { cn } from "@/lib/utils"

function formatExpiryLine(card: CreditCard): string | null {
    const m = card.expiry_month
    const y = card.expiry_year
    if (m == null || y == null || m < 1 || m > 12) return null
    const yy = y >= 100 ? y % 100 : y
    return `${String(m).padStart(2, "0")}/${String(yy).padStart(2, "0")}`
}

function parseIsoToLocalDate(iso: string): Date | null {
    const s = iso.trim()
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
        const [y, mo, d] = s.slice(0, 10).split("-").map(Number)
        if ([y, mo, d].some((n) => Number.isNaN(n))) return null
        return new Date(y, mo - 1, d, 12, 0, 0, 0)
    }
    const parsed = new Date(s)
    return Number.isNaN(parsed.getTime()) ? null : parsed
}

export type CreditCardDetailViewProps = {
    card: CreditCard
    workspaceId?: string
    /** Current user (required to record invoice payments). */
    userId?: string
    invoicePayments?: CreditCardInvoicePayment[]
    onInvoicePaymentChanged?: () => void | Promise<void>
    snapshot: CardCycleSnapshot | null
    invoiceAnalytics: CreditCardInvoiceAnalytics | null
    transactionsHref: string
    invoiceTransactions: Transaction[]
    /** Todos os lançamentos do cartão carregados (despesas e estornos), para conferir a fatura. */
    cardTransactions?: CcTxAnalyticsRow[]
    /** Recarrega os lançamentos do cartão depois de uma importação. */
    onCardTransactionsChanged?: () => void | Promise<void>
    /** Total de despesas postadas na janela da fatura (antes do limite de exibição). */
    invoicePostedTotalInPeriod: number
    invoicePostedDisplayCap: number
    invoicePeriodYm: string
    memberDirectoryByUserId: Record<string, WorkspaceMemberDirectoryEntry>
    currentUserId?: string | null
    invoicePaidByCardClose?: ReadonlySet<string>
    onTransactionClick?: (transaction: Transaction) => void
    /** Selected billing cycle vs today (0 = current). From credit card detail page. */
    cycleOffset?: number
    cycleOffsetBounds?: { min: number; max: number }
    onCycleOffsetChange?: (next: number) => void
    onEdit: () => void
    onDelete: () => void
    onSetActive?: (active: boolean) => void | Promise<void>
    onInstallmentPlanPress?: (planId: string) => void
    /** O resumo de hoje (o que pagar, o limite, a fatura), da mesma conta da lista. */
    resumo?: ResumoDoCartao | null
    onMarcarPaga?: (fatura: VirtualCreditCardBill) => void | Promise<void>
}

export function CreditCardDetailView({
    card,
    workspaceId,
    userId,
    invoicePayments = [],
    onInvoicePaymentChanged,
    snapshot,
    invoiceAnalytics,
    transactionsHref,
    invoiceTransactions,
    cardTransactions = [],
    onCardTransactionsChanged,
    invoicePostedTotalInPeriod,
    invoicePostedDisplayCap,
    invoicePeriodYm,
    memberDirectoryByUserId,
    currentUserId,
    invoicePaidByCardClose,
    onTransactionClick,
    cycleOffset = 0,
    cycleOffsetBounds = { min: 0, max: 0 },
    onCycleOffsetChange,
    onEdit,
    onDelete,
    onSetActive,
    onInstallmentPlanPress,
    resumo,
    onMarcarPaga,
}: CreditCardDetailViewProps) {
    const [fichaExpanded, setFichaExpanded] = useState(false)

    const invoicePostedListTruncated =
        invoicePostedTotalInPeriod > invoicePostedDisplayCap

    const limitNum =
        card.credit_limit != null ? Number(card.credit_limit) : null
    const openLimitPct =
        snapshot != null && limitNum != null && limitNum > 0
            ? Math.min(
                  100,
                  (snapshot.committedOpenTotal / limitNum) * 100
              )
            : null

    const createdAt = parseIsoToLocalDate(card.created_at)
    const updatedAt = parseIsoToLocalDate(card.updated_at)
    const expiryLine = formatExpiryLine(card)

    return (
        <div className="w-full min-w-0 space-y-6">
            <p className="sr-only">
                Cartão {card.name}, final {card.last_four}.
                {card.brand?.trim() ? ` Bandeira ${card.brand.trim()}.` : ""}
            </p>

            <div className="flex flex-col gap-6 md:flex-row md:items-start">
                <div className="flex w-full min-w-0 flex-col gap-6 md:sticky md:top-(--top-bar-bottom) md:w-90 md:shrink-0">
                    <div className="flex flex-col items-center gap-3">
                        <div className="mx-auto w-full max-w-sm md:max-w-none">
                            <CreditCardFaceTilt className="w-full">
                                <RegisteredCreditCardFace card={card} size="md" />
                            </CreditCardFaceTilt>
                        </div>
                        <Button
                            variant="outline"
                            className="h-8 gap-2"
                            asChild
                        >
                            <Link href={transactionsHref}>
                                <ArrowUpRightIcon className="size-3.5 shrink-0" aria-hidden />
                                Ver transações neste cartão
                            </Link>
                        </Button>
                    </div>

                    <Card padding="none">
                        <CardHeader className="pb-3 pt-4">
                            <div className="flex items-center justify-between gap-3">
                                <div className="min-w-0 flex-1">
                                    <CardTitle className="truncate">
                                        {card.name}
                                    </CardTitle>
                                </div>
                                <div className="flex shrink-0 items-center gap-1.5 pl-1">
                                    <Badge
                                        size="sm"
                                        variant={card.is_active ? "soft" : "outline"}
                                        tone={card.is_active ? "success" : "neutral"}
                                        className="shrink-0"
                                    >
                                        {card.is_active ? "Ativo" : "Inativo"}
                                    </Badge>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button
                                                type="button"
                                                variant="tertiary"
                                                size="icon-md"
                                                className="shrink-0"
                                                aria-label="Mais opções"
                                            >
                                                <EllipsisHorizontalIcon
                                                    aria-hidden
                                                />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent
                                            align="end"
                                            size="lg"
                                        >
                                            <DropdownMenuItem onClick={() => onEdit()}>
                                                <PencilIcon aria-hidden />
                                                Editar
                                            </DropdownMenuItem>
                                            {onSetActive ? (
                                                <DropdownMenuItem
                                                    onClick={() =>
                                                        void onSetActive(!card.is_active)
                                                    }
                                                >
                                                    <PowerIcon aria-hidden />
                                                    {card.is_active
                                                        ? "Desativar cartão"
                                                        : "Ativar cartão"}
                                                </DropdownMenuItem>
                                            ) : null}
                                            <DropdownMenuItem variant="destructive"
                                                onClick={() => onDelete()}
                                            >
                                                <TrashIcon aria-hidden />
                                                Excluir
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="border-t border-border/50 px-4 py-3">
                            <div id="cc-ficha-details" hidden={!fichaExpanded}>
                                {fichaExpanded && (
                                    <>
                                        <p className="pb-2 text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
                                            Ficha do cartão
                                        </p>
                                        <dl className="grid gap-2 text-sm">
                                            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                                                <dt className="text-muted-foreground">Nome</dt>
                                                <dd className="text-right font-medium text-foreground">
                                                    {card.name}
                                                </dd>
                                            </div>
                                            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                                                <dt className="text-muted-foreground">Bandeira</dt>
                                                <dd className="text-right font-medium text-foreground">
                                                    {card.brand?.trim() || "—"}
                                                </dd>
                                            </div>
                                            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                                                <dt className="text-muted-foreground">Final</dt>
                                                <dd className="tabular-nums font-medium text-foreground">
                                                    •••• {card.last_four}
                                                </dd>
                                            </div>
                                            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                                                <dt className="text-muted-foreground">Validade</dt>
                                                <dd className="tabular-nums font-medium text-foreground">
                                                    {expiryLine ?? "—"}
                                                </dd>
                                            </div>
                                            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                                                <dt className="text-muted-foreground">
                                                    Fechamento / vencimento
                                                </dt>
                                                <dd className="text-right font-medium text-foreground">
                                                    Dia {card.closing_day} · Dia {card.due_day}
                                                </dd>
                                            </div>
                                            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                                                <dt className="text-muted-foreground">Limite</dt>
                                                <dd className="tabular-nums font-medium text-foreground">
                                                    {limitNum != null && !Number.isNaN(limitNum)
                                                        ? currencyBRL(limitNum)
                                                        : "—"}
                                                </dd>
                                            </div>
                                            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                                                <dt className="text-muted-foreground">Status</dt>
                                                <dd className="text-right font-medium text-foreground">
                                                    {card.is_active ? "Ativo" : "Inativo"}
                                                </dd>
                                            </div>
                                            {createdAt ? (
                                                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                                                    <dt className="text-muted-foreground">
                                                        Cadastrado em
                                                    </dt>
                                                    <dd className="tabular-nums text-foreground">
                                                        {formatDatePtBr(createdAt)}
                                                    </dd>
                                                </div>
                                            ) : null}
                                            {updatedAt ? (
                                                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                                                    <dt className="text-muted-foreground">
                                                        Atualizado em
                                                    </dt>
                                                    <dd className="tabular-nums text-foreground">
                                                        {formatDatePtBr(updatedAt)}
                                                    </dd>
                                                </div>
                                            ) : null}
                                        </dl>
                                        {!card.is_active ? (
                                            <p className="mt-2 text-xs text-warning-muted-foreground">
                                                Cartão inativo — não aparece ao lançar despesas no
                                                crédito.
                                            </p>
                                        ) : null}
                                    </>
                                )}
                            </div>
                            <Button
                                type="button"
                                variant="tertiary"
                                className={cn(
                                    "h-8 min-h-8 w-full justify-center gap-1.5 px-3 text-xs font-medium text-muted-foreground hover:text-foreground",
                                    fichaExpanded && "mt-3"
                                )}
                                onClick={() => setFichaExpanded((e) => !e)}
                                aria-expanded={fichaExpanded}
                                aria-controls="cc-ficha-details"
                            >
                                {fichaExpanded ? "Ver menos" : "Ver mais"}
                                <ChevronDownIcon
                                    className={cn(
                                        "size-4 transition-transform duration-300",
                                        fichaExpanded && "rotate-180"
                                    )}
                                    aria-hidden
                                />
                            </Button>
                        </CardContent>
                    </Card>
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-6">
                    {resumo && onMarcarPaga ? (
                        <CreditCardResumo
                            resumo={resumo}
                            podeConferir={Boolean(workspaceId && userId)}
                            onMarcarPaga={onMarcarPaga}
                        />
                    ) : null}
                    {invoicePeriodYm ? (
                        <DashboardRecentTransactions
                            transactions={invoiceTransactions}
                            memberDirectoryByUserId={memberDirectoryByUserId}
                            currentUserId={currentUserId}
                            calendarYm={invoicePeriodYm}
                            invoicePaidByCardClose={invoicePaidByCardClose}
                            onTransactionClick={onTransactionClick}
                            sectionTitle="Últimos lançamentos"
                            viewAllHref={transactionsHref}
                            emptyMessage={CC_DETAIL_INVOICE_POSTED_EMPTY_MESSAGE}
                            truncationFooter={
                                invoicePostedListTruncated
                                    ? {
                                          displayedCount: invoiceTransactions.length,
                                          totalCount: invoicePostedTotalInPeriod,
                                          message: formatCcDetailInvoicePostedShowingFooter(
                                              invoiceTransactions.length,
                                              invoicePostedTotalInPeriod
                                          ),
                                          href: transactionsHref,
                                          linkLabel:
                                              "Ver todas as transações neste cartão",
                                      }
                                    : undefined
                            }
                        />
                    ) : null}
                </div>
            </div>

            <div className="space-y-6">
                {snapshot && invoiceAnalytics ? (
                    <div id={ANCORA_FATURA} className="scroll-mt-(--top-bar-bottom)">
                        <CreditCardInvoiceAnalyticsPanel
                            analytics={invoiceAnalytics}
                            snapshot={snapshot}
                            openLimitPct={openLimitPct}
                            workspaceId={workspaceId}
                            cardId={card.id}
                            userId={userId}
                            invoicePayments={invoicePayments}
                            onInvoicePaymentChanged={onInvoicePaymentChanged}
                            invoiceDueDay={card.due_day}
                            cycleOffset={cycleOffset}
                            cycleOffsetBounds={cycleOffsetBounds}
                            onCycleOffsetChange={onCycleOffsetChange}
                            onInstallmentPlanPress={onInstallmentPlanPress}
                        />
                    </div>
                ) : null}

                {workspaceId && userId ? (
                    <div id={ANCORA_CONFERIR} className="scroll-mt-(--top-bar-bottom)">
                        <ConferirFaturaWireframe
                            card={card}
                            transactions={cardTransactions}
                            workspaceId={workspaceId}
                            userId={userId}
                            onMudou={onCardTransactionsChanged}
                        />
                    </div>
                ) : null}
            </div>
        </div>
    )
}
