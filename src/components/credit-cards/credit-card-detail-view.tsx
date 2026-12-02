"use client"

import { currencyBRL } from "@/lib/formatters"
import { useEffect, useMemo, useRef } from "react"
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
import { Card, CardContent } from "@/components/ui/card"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { EllipsisHorizontalIcon, PencilIcon, PowerIcon, TrashIcon } from "@heroicons/react/16/solid"
import { CartaoLadrilho } from "@/components/credit-cards/cartao-ladrilho"
import { usePageChromeMenu } from "@/components/layout/page-chrome-provider"
import {
    DescriptionDetails,
    DescriptionList,
    DescriptionListItem,
    DescriptionTerm,
} from "@/components/ui/description-list"
import { PageHeader, PageHeaderActions, PageHeaderTitle, PageHeaderTitleRow } from "@/components/ui/page-header"
import { PageSection, PageSectionHeader, PageSectionTitle } from "@/components/ui/page-section"
import { TopBarAction } from "@/components/ui/top-bar"
import { ROUTES } from "@/config/navigation"
import { useIsMobile } from "@/hooks/use-mobile"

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
    /** Os cartões da carteira, para a cor do ladrilho seguir a mesma ordem da lista. */
    cartoes?: Pick<CreditCard, "id" | "created_at">[]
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
    cartoes = [],
}: CreditCardDetailViewProps) {
    const isMobile = useIsMobile()

    const invoicePostedListTruncated =
        invoicePostedTotalInPeriod > invoicePostedDisplayCap

    const limitNum =
        card.credit_limit != null ? Number(card.credit_limit) : null

    const createdAt = parseIsoToLocalDate(card.created_at)
    const expiryLine = formatExpiryLine(card)

    // O ⋯ do cartão: no desktop ao lado do título, no telefone na cápsula da barra (como a categoria).
    // O nó é memorizado (o `usePageChromeMenu` republica a cada nó novo), e as ações do pai,
    // que chegam como setas novas a cada render, são lidas por ref.
    const acoes = useRef({ onEdit, onDelete, onSetActive })
    useEffect(() => {
        acoes.current = { onEdit, onDelete, onSetActive }
    })
    const podeAtivar = Boolean(onSetActive)
    const menu = useMemo(() => {
        const rotulo = `Opções do cartão ${card.name}`
        return (
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    {isMobile ? (
                        <TopBarAction type="button" label={rotulo} plate tooltip={false}>
                            <EllipsisHorizontalIcon className="size-4" aria-hidden />
                        </TopBarAction>
                    ) : (
                        <Button type="button" variant="tertiary" size="icon-lg" aria-label={rotulo}>
                            <EllipsisHorizontalIcon aria-hidden />
                        </Button>
                    )}
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" size="md">
                    <DropdownMenuItem onSelect={() => acoes.current.onEdit()}>
                        <PencilIcon aria-hidden />
                        Editar
                    </DropdownMenuItem>
                    {podeAtivar ? (
                        <DropdownMenuItem onSelect={() => void acoes.current.onSetActive?.(!card.is_active)}>
                            <PowerIcon aria-hidden />
                            {card.is_active ? "Desativar cartão" : "Ativar cartão"}
                        </DropdownMenuItem>
                    ) : null}
                    <DropdownMenuItem variant="destructive" onSelect={() => acoes.current.onDelete()}>
                        <TrashIcon aria-hidden />
                        Excluir
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        )
    }, [isMobile, card.name, card.is_active, podeAtivar])
    usePageChromeMenu(menu, isMobile)

    return (
        <div className="flex w-full min-w-0 flex-col gap-6">
            <p className="sr-only">
                Cartão {card.name}, final {card.last_four}.
                {card.brand?.trim() ? ` Bandeira ${card.brand.trim()}.` : ""}
            </p>

            {/* O cabeçalho do detalhe da categoria: voltar, ladrilho e nome; no telefone o
                voltar e o ⋯ moram na barra, e a subpágina não tem título. */}
            {isMobile ? null : (
                <PageHeader collapse>
                    <PageHeaderTitleRow
                        back={ROUTES.CREDIT_CARDS}
                        backLabel="Voltar para Cartões"
                        media={<CartaoLadrilho cartaoId={card.id} cartoes={cartoes.length ? cartoes : [card]} />}
                        badge={
                            card.is_active ? null : (
                                <Badge size="sm" variant="outline" tone="neutral">
                                    Inativo
                                </Badge>
                            )
                        }
                    >
                        <PageHeaderTitle asChild>
                            {/* O `<h1>` da página é o da barra do topo. */}
                            <p aria-hidden="true">{card.name}</p>
                        </PageHeaderTitle>
                    </PageHeaderTitleRow>
                    <PageHeaderActions>
                        <Button type="button" variant="tertiary" asChild>
                            <Link href={transactionsHref}>Ver transações</Link>
                        </Button>
                        {menu}
                    </PageHeaderActions>
                </PageHeader>
            )}

            {/* Duas colunas no desktop (o cartão e os dados à esquerda, o que pagar e os lançamentos à
                direita); no telefone, uma: cartão, o que pagar, lançamentos e, por último, os dados. */}
            <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:items-start">
                <div className="flex min-w-0 flex-col gap-6">
                    <div className="mx-auto w-full max-w-sm lg:max-w-none">
                        <CreditCardFaceTilt className="w-full">
                            <RegisteredCreditCardFace card={card} size="md" showInactiveBadge={false} />
                        </CreditCardFaceTilt>
                    </div>
                    {isMobile ? (
                        <Button type="button" variant="secondary" asChild>
                            <Link href={transactionsHref}>Ver transações</Link>
                        </Button>
                    ) : null}
                </div>

                <div className="flex min-w-0 flex-col gap-6 lg:row-span-2">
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

                <PageSection className="min-w-0 lg:col-start-1">
                        <PageSectionHeader>
                            <PageSectionTitle>Dados do cartão</PageSectionTitle>
                        </PageSectionHeader>
                        <Card>
                            <CardContent>
                                <DescriptionList layout="inline" divided>
                                    <DescriptionListItem>
                                        <DescriptionTerm>Final</DescriptionTerm>
                                        <DescriptionDetails className="nums">•••• {card.last_four}</DescriptionDetails>
                                    </DescriptionListItem>
                                    <DescriptionListItem>
                                        <DescriptionTerm>Bandeira</DescriptionTerm>
                                        <DescriptionDetails>{card.brand?.trim() || "—"}</DescriptionDetails>
                                    </DescriptionListItem>
                                    <DescriptionListItem>
                                        <DescriptionTerm>Validade</DescriptionTerm>
                                        <DescriptionDetails className="nums">{expiryLine ?? "—"}</DescriptionDetails>
                                    </DescriptionListItem>
                                    <DescriptionListItem>
                                        <DescriptionTerm>Fecha · vence</DescriptionTerm>
                                        <DescriptionDetails>
                                            dia {card.closing_day} · dia {card.due_day}
                                        </DescriptionDetails>
                                    </DescriptionListItem>
                                    <DescriptionListItem>
                                        <DescriptionTerm>Limite</DescriptionTerm>
                                        <DescriptionDetails className="nums">
                                            {limitNum != null && !Number.isNaN(limitNum) ? currencyBRL(limitNum) : "—"}
                                        </DescriptionDetails>
                                    </DescriptionListItem>
                                    {createdAt ? (
                                        <DescriptionListItem>
                                            <DescriptionTerm>Cadastrado em</DescriptionTerm>
                                            <DescriptionDetails className="nums">{formatDatePtBr(createdAt)}</DescriptionDetails>
                                        </DescriptionListItem>
                                    ) : null}
                                </DescriptionList>
                            </CardContent>
                        </Card>
                        {!card.is_active ? (
                            <p className="text-sm text-muted-foreground">
                                Cartão inativo: não aparece ao lançar despesas no crédito.
                            </p>
                        ) : null}
                </PageSection>
            </div>

            <div className="space-y-6">
                {snapshot && invoiceAnalytics ? (
                    <div id={ANCORA_FATURA} className="scroll-mt-(--top-bar-bottom)">
                        <CreditCardInvoiceAnalyticsPanel
                            analytics={invoiceAnalytics}
                            snapshot={snapshot}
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
