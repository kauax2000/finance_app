"use client"

import Link from "next/link"
import type { CSSProperties, ReactNode } from "react"
import {
    BanknotesIcon,
    CreditCardIcon,
    EllipsisHorizontalIcon,
    PauseIcon,
    PlayIcon,
} from "@heroicons/react/16/solid"

import { CategoryIconPreview, normalizeCategoryIcon } from "@/components/categories/category-appearance-fields"
import { acoesDaAssinatura } from "@/components/subscriptions/subscription-actions"
import { SubscriptionChargesChart } from "@/components/subscriptions/subscription-charges-chart"
import { TOM_DA_DISTANCIA } from "@/components/subscriptions/subscription-row"
import { Badge, BadgeDot } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardMessage } from "@/components/ui/card"
import { ColorTile } from "@/components/ui/color-tile"
import { DateTile } from "@/components/ui/date-tile"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
    DialogBody,
    DialogCloseButton,
    DialogDescription,
    DialogHeader,
    DialogHeaderRow,
    DialogTitle,
    useDialogHeaderDock,
} from "@/components/ui/dialog"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Item, ItemActions, ItemChevron, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item"
import { MoneyDisplay } from "@/components/ui/money-display"
import { PageSection, PageSectionHeader, PageSectionTitle } from "@/components/ui/page-section"
import { Skeleton } from "@/components/ui/skeleton"
import { Caption, Muted } from "@/components/ui/typography"
import { categoryDetailPath, creditCardDetailPath } from "@/config/navigation"
import { currencyBRL } from "@/lib/formatters"
import { paymentMethodLabel } from "@/lib/payment-methods"
import {
    dataDaCobranca,
    distanciaDaCobranca,
    faltasDaAssinatura,
    resumoDoPago,
    sufixoDaPeriodicidade,
    textoDaData,
    textoDaPeriodicidade,
} from "@/lib/subscriptions/agenda"
import type { CreditCard, WorkspaceSubscriptionListRow } from "@/lib/supabase"
import { corDaCategoria, tileColorFor } from "@/lib/tile-palette"
import { compareYmd, formatTransactionMonthYearPtBr } from "@/lib/transaction-date"

type Cobranca = { amount: number; date: string }

/** Uma linha de "rótulo · valor" de Detalhes; com `href`, a linha inteira é o link, com o ›. */
function Linha({ rotulo, href, children }: { rotulo: string; href?: string; children: ReactNode }) {
    // O rótulo não encolhe; quem quebra a linha é o valor, encostado à direita.
    const corpo = (
        <>
            <ItemContent className="flex-none">
                <ItemDescription>{rotulo}</ItemDescription>
            </ItemContent>
            <ItemActions className="min-w-0 flex-1 justify-end text-end text-sm wrap-anywhere">
                {children}
            </ItemActions>
            {href ? <ItemChevron /> : null}
        </>
    )
    return href ? (
        <Item variant="flush" size="sm" interactive asChild className="px-4">
            <Link href={href}>{corpo}</Link>
        </Item>
    ) : (
        <Item variant="flush" size="sm" className="px-4">
            {corpo}
        </Item>
    )
}

export type SubscriptionDetailBodyProps = {
    subscription: WorkspaceSubscriptionListRow
    cards: CreditCard[]
    hojeYmd: string
    /** As cobranças vinculadas (`transactions.subscription_id`), todas; `"lendo"` e `"erro"` enquanto não há. */
    cobrancas: Cobranca[] | "lendo" | "erro"
    /** O ativo otimista (o interruptor muda antes do banco responder). */
    ativa: boolean
    activeToggleSaving?: boolean
    onAtivaChange: (next: boolean) => void
    onEditar: () => void
    onExcluir: () => void
    creditCardsHref: string
}

/**
 * A leitura do detalhe da assinatura, seção por seção (29/11/2026): o topo da
 * folha do lançamento (T1), a próxima cobrança num cartão de contorno (P3), as
 * últimas cobranças em barras com o "Já pago" no pé (B2), os detalhes que levam a
 * algum lugar (D2) e as ações no ⋯, sem rodapé. Mora dentro do `SheetContent`; a
 * edição é outro ramo da folha.
 */
export function SubscriptionDetailBody({
    subscription: s,
    cards,
    hojeYmd,
    cobrancas,
    ativa,
    activeToggleSaving = false,
    onAtivaChange,
    onEditar,
    onExcluir,
    creditCardsHref,
}: SubscriptionDetailBodyProps) {
    const [nomeRef, nomeSubiu] = useDialogHeaderDock<HTMLDivElement>()
    const receita = s.kind === "income"
    const cor = corDaCategoria(s.category, s.kind)
    const data = ativa ? dataDaCobranca(s) : null
    const distancia = distanciaDaCobranca(data, hojeYmd)
    const cartao = s.payment_credit_card_id ? cards.find((c) => c.id === s.payment_credit_card_id) : undefined
    const noCartao = s.payment_method === "credit_card"
    const cartaoSumiu = noCartao && Boolean(s.payment_credit_card_id) && !cartao
    const nomeDoCartao = cartao ? `${cartao.name} •• ${cartao.last_four}` : null
    const pagamento = noCartao && nomeDoCartao ? nomeDoCartao : paymentMethodLabel(s.payment_method)
    // Só o que já caiu: um lançamento com data futura ainda não é cobrança.
    const ultimas = Array.isArray(cobrancas) ? cobrancas.filter((c) => compareYmd(c.date.slice(0, 10), hojeYmd) <= 0) : []
    const pago = resumoDoPago(ultimas)
    const faltas = faltasDaAssinatura({ ...s, is_active: ativa }, ultimas, hojeYmd)
    const acoes = acoesDaAssinatura(
        { ...s, is_active: ativa },
        { onEdit: onEditar, onToggleActive: (_, v) => onAtivaChange(v), onDelete: onExcluir }
    )
    const dataPorExtenso = data ? textoDaData(data) : ""
    const temDetalhes = Boolean(s.category || (noCartao && (cartao || cartaoSumiu)) || s.notes)
    const tile = (size: "xs" | "2xl") => (
        <ColorTile size={size} color={cor}>
            {s.category ? (
                <CategoryIconPreview name={normalizeCategoryIcon(s.category.icon)} />
            ) : (
                <span aria-hidden>{s.name.charAt(0).toUpperCase()}</span>
            )}
        </ColorTile>
    )

    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <DialogHeader>
                <DialogHeaderRow
                    centerShown={nomeSubiu}
                    center={
                        <span className="flex h-6 min-w-0 max-w-full items-center justify-center gap-2">
                            {tile("xs")}
                            <span className="min-w-0 truncate text-sm font-medium">{s.name}</span>
                        </span>
                    }
                    endAdornment={
                        <>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button type="button" variant="tertiary" size="icon-md" aria-label="Mais opções">
                                        <EllipsisHorizontalIcon aria-hidden />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" size="sm">
                                    {acoes.map((a) => (
                                        <DropdownMenuItem
                                            key={a.id}
                                            variant={a.destrutiva ? "destructive" : undefined}
                                            disabled={a.id === "alternar" && activeToggleSaving}
                                            onSelect={a.onSelect}
                                        >
                                            {a.icone}
                                            {a.rotulo}
                                        </DropdownMenuItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>
                            <DialogCloseButton placement="inline" />
                        </>
                    }
                />
            </DialogHeader>
            <DialogDescription className="sr-only">
                Assinatura {s.name}, {currencyBRL(s.amount)} {sufixoDaPeriodicidade(s.billing_interval)}.
            </DialogDescription>

            <DialogBody className="flex flex-col gap-6 max-md:[--dialog-body-pt:0px]">
                {/* O topo (T1), o da folha do lançamento: ladrilho, nome, valor, a frequência e os chips. */}
                <div className="flex flex-col items-center gap-3 text-center">
                    {tile("2xl")}
                    <div className="flex min-w-0 flex-col items-center gap-1">
                        <div ref={nomeRef} className="flex min-w-0 items-center justify-center">
                            <DialogTitle tabIndex={-1} className="outline-none">
                                {s.name}
                            </DialogTitle>
                        </div>
                        <p className="flex items-baseline gap-1">
                            <MoneyDisplay
                                size="3xl"
                                value={s.amount}
                                signed={receita}
                                tone={receita ? "income" : undefined}
                            />
                            <span className="text-sm text-muted-foreground">
                                {sufixoDaPeriodicidade(s.billing_interval)}
                            </span>
                        </p>
                        <Caption>
                            {`${textoDaPeriodicidade(s)} · desde ${formatTransactionMonthYearPtBr(s.start_date)}`}
                        </Caption>
                    </div>
                    <div className="flex flex-wrap justify-center gap-2">
                        {pagamento ? (
                            <Badge size="md" tone="neutral">
                                {noCartao ? <CreditCardIcon /> : <BanknotesIcon />}
                                {pagamento}
                            </Badge>
                        ) : null}
                        {/* O ponto veste a cor da categoria pela mesma régua do ladrilho (`tile-vivid`), nunca crua. */}
                        <Badge
                            size="md"
                            tone="neutral"
                            className={s.category ? "tile-vivid [--badge-dot:var(--tile-surface)]" : undefined}
                            style={
                                s.category
                                    ? ({
                                          "--tile-color": tileColorFor(s.category.color) ?? "var(--muted-foreground)",
                                      } as CSSProperties)
                                    : undefined
                            }
                        >
                            {s.category ? <BadgeDot /> : null}
                            {s.category?.name ?? "Sem categoria"}
                        </Badge>
                    </div>
                </div>

                {/* A próxima cobrança (P3): contorno, sem fundo; só a distância leva cor. */}
                <Card padding="sm">
                    <CardContent className="flex items-center gap-3">
                        {data ? (
                            <DateTile date={data} tone={distancia.tom === "atrasada" ? "overdue" : "default"} />
                        ) : null}
                        <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium">
                                {data
                                    ? dataPorExtenso.charAt(0).toUpperCase() + dataPorExtenso.slice(1)
                                    : ativa
                                      ? "Sem data da próxima cobrança"
                                      : "Pausada"}
                            </p>
                            {data ? (
                                <Muted>
                                    <span className={TOM_DA_DISTANCIA[distancia.tom]}>{distancia.texto}</span>
                                    {" · próxima cobrança"}
                                </Muted>
                            ) : !ativa ? (
                                <Muted>Não há próxima cobrança</Muted>
                            ) : null}
                        </div>
                        {/* Pausar é parar a próxima cobrança: o atalho mora no cartão dela (o ⋯ também tem). */}
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    type="button"
                                    size="icon-md"
                                    variant={ativa ? "secondary" : "primary"}
                                    aria-label={ativa ? "Pausar assinatura" : "Reativar assinatura"}
                                    // `aria-disabled`, e não `disabled`: com `disabled` o Tooltip embrulha o
                                    // botão num span, o React o remonta e o foco do teclado se perde.
                                    aria-disabled={activeToggleSaving || undefined}
                                    aria-busy={activeToggleSaving || undefined}
                                    className="ml-auto"
                                    onClick={() => {
                                        if (!activeToggleSaving) onAtivaChange(!ativa)
                                    }}
                                >
                                    {ativa ? <PauseIcon /> : <PlayIcon />}
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>{ativa ? "Pausar" : "Reativar"}</TooltipContent>
                        </Tooltip>
                    </CardContent>
                </Card>

                <PageSection size="sm">
                    <PageSectionHeader>
                        <PageSectionTitle>Últimas cobranças</PageSectionTitle>
                    </PageSectionHeader>
                    {cobrancas === "lendo" ? (
                        <Skeleton className="h-28 w-full" />
                    ) : cobrancas === "erro" ? (
                        <CardMessage tone="destructive">Não foi possível carregar as cobranças.</CardMessage>
                    ) : ultimas.length === 0 ? (
                        <Muted>Nenhuma cobrança caiu ainda.</Muted>
                    ) : (
                        // As barras (B2) e, no pé do mesmo cartão, o que já foi pago.
                        <Card padding="none">
                            <SubscriptionChargesChart
                                cobrancas={ultimas}
                                faltas={faltas}
                                valorEsperado={s.amount}
                                cor={cor ?? "var(--muted-foreground)"}
                            />
                            {pago ? (
                                <Item variant="flush" size="sm" interactive asChild className="px-4">
                                    <Link href={`/transactions?sub=${encodeURIComponent(s.id)}`}>
                                        <ItemContent>
                                            <ItemTitle>
                                                {`${receita ? "Já recebido" : "Já pago"} · ${pago.quantidade} ${
                                                    pago.quantidade === 1 ? "cobrança" : "cobranças"
                                                }`}
                                            </ItemTitle>
                                            <ItemDescription>
                                                {`desde ${formatTransactionMonthYearPtBr(
                                                    ultimas.map((c) => c.date.slice(0, 10)).sort(compareYmd)[0]
                                                )}`}
                                            </ItemDescription>
                                        </ItemContent>
                                        <ItemActions>
                                            <MoneyDisplay value={pago.total} className="font-semibold" />
                                        </ItemActions>
                                        <ItemChevron />
                                    </Link>
                                </Item>
                            ) : null}
                        </Card>
                    )}
                </PageSection>

                {/* Detalhes (D2): só o que leva a algum lugar; sem nenhuma linha, a seção some. */}
                {temDetalhes ? (
                    <PageSection size="sm">
                        <PageSectionHeader>
                            <PageSectionTitle>Detalhes</PageSectionTitle>
                        </PageSectionHeader>
                        <Card padding="none">
                            <ItemGroup variant="divided">
                                {s.category ? (
                                    <Linha
                                        rotulo="Categoria"
                                        href={categoryDetailPath(s.category.id, receita ? { type: "income" } : undefined)}
                                    >
                                        <span className="flex min-w-0 items-center gap-2">
                                            {tile("xs")}
                                            <span className="truncate">{s.category.name}</span>
                                        </span>
                                    </Linha>
                                ) : null}
                                {noCartao && cartao ? (
                                    <Linha rotulo="Cartão" href={creditCardDetailPath(cartao.id)}>
                                        {nomeDoCartao}
                                    </Linha>
                                ) : cartaoSumiu ? (
                                    <Linha rotulo="Cartão" href={creditCardsHref}>
                                        Cartão não encontrado
                                    </Linha>
                                ) : null}
                                {s.notes ? (
                                    <Linha rotulo="Observação">
                                        <span className="text-start whitespace-pre-wrap">{s.notes}</span>
                                    </Linha>
                                ) : null}
                            </ItemGroup>
                        </Card>
                    </PageSection>
                ) : null}
            </DialogBody>
        </div>
    )
}
