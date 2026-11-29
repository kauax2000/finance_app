"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import { EllipsisHorizontalIcon, PencilIcon, TrashIcon } from "@heroicons/react/16/solid"

import { CategoryIconPreview, normalizeCategoryIcon } from "@/components/categories/category-appearance-fields"
import { SubscriptionChargesChart } from "@/components/subscriptions/subscription-charges-chart"
import { Button } from "@/components/ui/button"
import { Card, CardMessage } from "@/components/ui/card"
import { ColorTile } from "@/components/ui/color-tile"
import { DateTile } from "@/components/ui/date-tile"
import {
    DialogBody,
    DialogCloseButton,
    DialogDescription,
    DialogFooter,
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
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup } from "@/components/ui/item"
import { MoneyDisplay } from "@/components/ui/money-display"
import { PageSection, PageSectionHeader, PageSectionLink, PageSectionTitle } from "@/components/ui/page-section"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { Muted } from "@/components/ui/typography"
import { currencyBRL } from "@/lib/formatters"
import { paymentMethodLabel } from "@/lib/payment-methods"
import {
    dataDaCobranca,
    distanciaDaCobranca,
    resumoDoPago,
    sufixoDaPeriodicidade,
    textoDaData,
    textoDaPeriodicidade,
} from "@/lib/subscriptions/agenda"
import type { CreditCard, WorkspaceSubscriptionListRow } from "@/lib/supabase"
import { corDaCategoria } from "@/lib/tile-palette"
import { compareYmd, formatTransactionMonthYearPtBr } from "@/lib/transaction-date"
import { cn } from "@/lib/utils"

type Cobranca = { amount: number; date: string }

// Tabela por extenso: classe montada em tempo de execução não chega ao CSS.
const TOM_DA_DISTANCIA = {
    neutro: "text-muted-foreground",
    perto: "text-warning-muted-foreground",
    atrasada: "text-destructive",
} as const

/** Uma linha de "rótulo · valor" das listas do detalhe (Detalhes, Já pago). */
function Linha({ rotulo, children }: { rotulo: string; children: ReactNode }) {
    return (
        <Item variant="flush" size="sm" className="px-4">
            {/* O rótulo não encolhe ("Forma de cobrança" lê inteiro); quem quebra a
                linha é o valor, encostado à direita. */}
            <ItemContent className="flex-none">
                <ItemDescription>{rotulo}</ItemDescription>
            </ItemContent>
            <ItemActions className="min-w-0 flex-1 justify-end text-end text-sm wrap-anywhere">
                {children}
            </ItemActions>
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
 * A leitura do detalhe da assinatura (D2): identidade centrada, a próxima
 * cobrança, as últimas cobranças em barras, os detalhes em linhas e o rodapé
 * Editar · Pausar. Mora dentro do `SheetContent`; a edição é outro ramo da folha.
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
    const ondeCai =
        noCartao && cartao
            ? `cai no cartão ${cartao.name} •• ${cartao.last_four}`
            : paymentMethodLabel(s.payment_method)
    const forma =
        noCartao && cartao
            ? `${paymentMethodLabel(s.payment_method)} · ${cartao.name} •• ${cartao.last_four}`
            : cartaoSumiu
              ? "Cartão não encontrado"
              : paymentMethodLabel(s.payment_method) || "—"
    // Só o que já caiu: um lançamento com data futura ainda não é cobrança.
    const ultimas = Array.isArray(cobrancas) ? cobrancas.filter((c) => compareYmd(c.date.slice(0, 10), hojeYmd) <= 0) : []
    const pago = resumoDoPago(ultimas)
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
                                    <DropdownMenuItem onClick={onEditar}>
                                        <PencilIcon aria-hidden />
                                        Editar
                                    </DropdownMenuItem>
                                    <DropdownMenuItem variant="destructive" onClick={onExcluir}>
                                        <TrashIcon aria-hidden />
                                        Excluir
                                    </DropdownMenuItem>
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
                <div className="flex flex-col items-center gap-3 text-center">
                    {tile("2xl")}
                    <div ref={nomeRef} className="flex min-w-0 flex-col items-center">
                        <DialogTitle tabIndex={-1} className="page-title text-2xl outline-none">
                            {s.name}
                        </DialogTitle>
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
                    </div>
                </div>

                {data ? (
                    <div
                        className={cn(
                            "flex items-center gap-3 rounded-row-lg p-3",
                            distancia.tom === "perto" ? "bg-warning-muted" : "bg-muted"
                        )}
                    >
                        <DateTile
                            date={data}
                            tone={distancia.tom === "atrasada" ? "overdue" : "default"}
                            className="bg-background"
                        />
                        <div className="min-w-0">
                            <p className="text-sm font-medium">Próxima cobrança: {textoDaData(data)}</p>
                            <Muted>
                                <span className={TOM_DA_DISTANCIA[distancia.tom]}>{distancia.texto}</span>
                                {ondeCai ? ` · ${ondeCai}` : null}
                            </Muted>
                        </div>
                    </div>
                ) : (
                    <div className="rounded-row-lg bg-muted p-3">
                        <Muted>
                            {ativa ? "Sem data da próxima cobrança" : "Pausada — não há próxima cobrança"}
                        </Muted>
                    </div>
                )}

                <PageSection size="sm">
                    <PageSectionHeader
                        actions={
                            <PageSectionLink href={`/transactions?sub=${encodeURIComponent(s.id)}`}>
                                Ver em Transações
                            </PageSectionLink>
                        }
                    >
                        <PageSectionTitle>Últimas cobranças</PageSectionTitle>
                    </PageSectionHeader>
                    {cobrancas === "lendo" ? (
                        <Skeleton className="h-28 w-full" />
                    ) : cobrancas === "erro" ? (
                        <CardMessage tone="destructive">Não foi possível carregar as cobranças.</CardMessage>
                    ) : ultimas.length === 0 ? (
                        <Muted>Nenhuma cobrança caiu ainda.</Muted>
                    ) : (
                        <>
                            <Card padding="sm">
                                <SubscriptionChargesChart
                                    cobrancas={ultimas}
                                    faltas={[]}
                                    valorEsperado={s.amount}
                                    cor={cor ?? "var(--muted-foreground)"}
                                />
                            </Card>
                            {pago ? (
                                <Card padding="none">
                                    <Linha rotulo={receita ? "Já recebido" : "Já pago"}>
                                        {currencyBRL(pago.total)} em {pago.quantidade}{" "}
                                        {pago.quantidade === 1 ? "cobrança" : "cobranças"}
                                    </Linha>
                                </Card>
                            ) : null}
                        </>
                    )}
                </PageSection>

                <PageSection size="sm">
                    <PageSectionHeader>
                        <PageSectionTitle>Detalhes</PageSectionTitle>
                    </PageSectionHeader>
                    <Card padding="none">
                        <ItemGroup variant="divided">
                            <Linha rotulo="Ativa">
                                <Switch
                                    checked={ativa}
                                    pending={activeToggleSaving}
                                    aria-label="Ativa"
                                    onCheckedChange={onAtivaChange}
                                />
                            </Linha>
                            <Linha rotulo="Periodicidade">{textoDaPeriodicidade(s)}</Linha>
                            <Linha rotulo="Categoria">{s.category?.name ?? "Sem categoria"}</Linha>
                            <Linha rotulo="Forma de cobrança">
                                {cartaoSumiu ? (
                                    <Button asChild variant="underline" className="h-auto px-0 text-sm">
                                        <Link href={creditCardsHref}>{forma}</Link>
                                    </Button>
                                ) : (
                                    forma
                                )}
                            </Linha>
                            <Linha rotulo="Desde">{formatTransactionMonthYearPtBr(s.start_date)}</Linha>
                        </ItemGroup>
                    </Card>
                </PageSection>

                {s.notes ? (
                    <PageSection size="sm">
                        <PageSectionHeader>
                            <PageSectionTitle>Observações</PageSectionTitle>
                        </PageSectionHeader>
                        <Muted className="whitespace-pre-wrap">{s.notes}</Muted>
                    </PageSection>
                ) : null}
            </DialogBody>

            <DialogFooter>
                <Button type="button" variant="tertiary" onClick={() => onAtivaChange(!ativa)} disabled={activeToggleSaving}>
                    {ativa ? "Pausar" : "Reativar"}
                </Button>
                <Button type="button" variant="primary" onClick={onEditar}>
                    Editar
                </Button>
            </DialogFooter>
        </div>
    )
}
