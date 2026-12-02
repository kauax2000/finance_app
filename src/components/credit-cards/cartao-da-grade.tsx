"use client"

import { PlusIcon } from "@heroicons/react/16/solid"
import Link from "next/link"

import { creditCardDetailPath } from "@/config/navigation"
import { CreditCardFaceTilt } from "@/components/credit-cards/credit-card-face-tilt"
import { RegisteredCreditCardFace } from "@/components/credit-cards/registered-credit-card-face"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
    DescriptionDetails,
    DescriptionList,
    DescriptionListItem,
    DescriptionTerm,
} from "@/components/ui/description-list"
import { Collapsible, CollapsibleContent, CollapsibleRow } from "@/components/ui/collapsible"
import { LimitBar } from "@/components/ui/limit-bar"
import { MoneyDisplay } from "@/components/ui/money-display"
import { PageHeaderMeta, PageHeaderStat } from "@/components/ui/page-header"
import { buildCardCycleSnapshot } from "@/lib/credit-card-billing"
import { currencyBRL } from "@/lib/formatters"
import { localYmdFromDate } from "@/lib/transaction-date"
import type { CartaoDaLista, TomDoSelo, resumoDosCartoes } from "@/lib/credit-cards/lista"

export const TOM_DO_SELO: Record<TomDoSelo, "warning" | "destructive" | "success" | "neutral"> = {
    ambar: "warning",
    vermelho: "destructive",
    verde: "success",
    neutro: "neutral",
}

/** O nome do link: o texto alternativo da barra não sobe ao `aria-label`, então ele diz tudo. */
function nomeDoLink({ card, principal, limite, inativo }: CartaoDaLista): string {
    const valor = principal.valor != null ? currencyBRL(principal.valor) : null
    const estado = [principal.rotulo, principal.selo?.texto, valor].filter(Boolean).join(", ")
    const partes = [`Abrir cartão ${card.name}, final ${card.last_four}.`, `${estado}.`]
    if (limite) partes.push(`${currencyBRL(limite.disponivel)} disponível de ${currencyBRL(limite.limite)}.`)
    if (inativo) partes.push("Inativo.")
    return partes.join(" ")
}

/** O próximo fechamento do cartão, "DD/MM". */
function fechaEm(item: CartaoDaLista): string {
    const [, m, d] = localYmdFromDate(buildCardCycleSnapshot(item.card, [], new Date()).nextClose).split("-")
    return `${d}/${m}`
}

const LINHA = "flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1"

/** A ficha: a pagar, a fatura aberta e o limite, em linhas divididas por fios. */
function Ficha({ item }: { item: CartaoDaLista }) {
    const { faturas, principal, aberta, limite, card } = item
    return (
        <DescriptionList size="sm" divided>
            <DescriptionListItem className={LINHA}>
                <DescriptionTerm>A pagar</DescriptionTerm>
                <DescriptionDetails className="flex items-center gap-2">
                    {faturas[0] ? (
                        <>
                            {principal.selo ? (
                                <Badge size="sm" variant="soft" tone={TOM_DO_SELO[principal.selo.tom]}>
                                    {principal.selo.texto}
                                </Badge>
                            ) : null}
                            <MoneyDisplay value={faturas[0].amount_estimated} />
                        </>
                    ) : (
                        <span className="text-muted-foreground">nada a pagar</span>
                    )}
                </DescriptionDetails>
            </DescriptionListItem>
            <DescriptionListItem className={LINHA}>
                <DescriptionTerm>Fatura aberta</DescriptionTerm>
                <DescriptionDetails className="flex items-baseline gap-2">
                    <span className="text-xs text-muted-foreground">fecha {fechaEm(item)}</span>
                    <MoneyDisplay value={aberta} />
                </DescriptionDetails>
            </DescriptionListItem>
            <DescriptionListItem className={LINHA}>
                <DescriptionTerm>Limite</DescriptionTerm>
                <DescriptionDetails>
                    {limite ? (
                        `${currencyBRL(limite.disponivel)} livres de ${currencyBRL(limite.limite)}`
                    ) : (
                        <span className="text-muted-foreground">não cadastrado</span>
                    )}
                </DescriptionDetails>
                {limite ? (
                    <div className="basis-full">
                        <LimitBar
                            size="sm"
                            legend={false}
                            segments={limite.segmentos}
                            limite={limite.limite}
                            disponivel={limite.disponivel}
                            aria-label={`Limite do cartão ${card.name}`}
                        />
                    </div>
                ) : null}
            </DescriptionListItem>
        </DescriptionList>
    )
}

/**
 * Um cartão da grade do desktop, no cartão da grade de Assinaturas e Categorias:
 * o rosto em cima e, embaixo, a ficha (a pagar, fatura aberta e limite).
 * O cartão inteiro é o link e realça no cursor como os vizinhos. O convidado
 * (`somenteLeitura`) lê sem link e sem limite.
 */
export function CartaoDaGrade({ item, somenteLeitura }: { item: CartaoDaLista; somenteLeitura: boolean }) {
    const { card, principal, inativo } = item
    const conteudo = (
        <CardContent className="flex flex-col gap-4">
            <CreditCardFaceTilt className="w-full">
                <RegisteredCreditCardFace card={card} size="md" showInactiveBadge={false} />
            </CreditCardFaceTilt>
            {somenteLeitura ? (
                <div className="flex min-w-0 flex-col">
                    <div className="flex min-w-0 items-center justify-between gap-2">
                        <span className="truncate text-sm text-muted-foreground">{principal.rotulo}</span>
                        {principal.selo ? (
                            <Badge size="sm" variant="soft" tone={TOM_DO_SELO[principal.selo.tom]}>
                                {principal.selo.texto}
                            </Badge>
                        ) : null}
                    </div>
                    {/* O convidado não tem valor: sem os pagamentos, ele não sabe o que está pago. */}
                    {principal.valor != null ? (
                        <MoneyDisplay value={principal.valor} className="text-xl font-semibold" />
                    ) : null}
                </div>
            ) : (
                <Ficha item={item} />
            )}
            {inativo ? (
                <Badge size="sm" variant="outline" tone="neutral" className="self-start">
                    Inativo
                </Badge>
            ) : null}
        </CardContent>
    )

    // O convidado não abre o detalhe (Bloco 7A): o cartão é só leitura.
    if (somenteLeitura) {
        return (
            <Card inactive={inativo} className="h-full gap-4">
                {conteudo}
            </Card>
        )
    }
    return (
        <Card
            interactive
            asChild
            inactive={inativo}
            className="h-full gap-4 text-inherit no-underline hover:border-foreground/20 hover:bg-muted/40 hover:shadow-none active:shadow-none md:active:border-foreground/20 md:active:bg-muted/40"
        >
            <Link href={creditCardDetailPath(card.id)} aria-label={nomeDoLink(item)}>
                {conteudo}
            </Link>
        </Card>
    )
}

/** A grade de Assinaturas e Categorias: um, dois e três por linha. */
function Grade({
    itens,
    somenteLeitura,
    onAdicionar,
}: {
    itens: CartaoDaLista[]
    somenteLeitura: boolean
    onAdicionar?: () => void
}) {
    return (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {itens.map((item) => (
                <CartaoDaGrade key={item.card.id} item={item} somenteLeitura={somenteLeitura} />
            ))}
            {onAdicionar ? (
                <Card variant="dashed" interactive asChild className="h-full min-h-40 hover:border-foreground/20 hover:bg-muted/40 active:border-foreground/20 active:bg-muted/40">
                    <button type="button" onClick={onAdicionar} className="items-center justify-center gap-2 text-sm font-medium">
                        <PlusIcon aria-hidden className="size-4" />
                        Adicionar cartão
                    </button>
                </Card>
            ) : null}
        </div>
    )
}

/**
 * Os totais da lista, na faixa do cabeçalho (`PageHeaderMeta`): o que pagar, o
 * que está aberto e o limite livre. Só para quem escreve: a RLS do convidado só
 * devolve as compras dele.
 */
export function CartoesTotais({
    lista,
    resumo,
}: {
    lista: CartaoDaLista[]
    resumo: ReturnType<typeof resumoDosCartoes>
}) {
    const limiteTotal = lista.filter((c) => !c.inativo).reduce((s, c) => s + (c.limite?.limite ?? 0), 0)
    return (
        <PageHeaderMeta aria-label="Totais dos cartões">
            <PageHeaderStat label="A pagar">
                <MoneyDisplay value={resumo.aPagar} />
            </PageHeaderStat>
            <PageHeaderStat label="Faturas abertas">
                <MoneyDisplay value={resumo.abertas} />
            </PageHeaderStat>
            {resumo.disponivel != null ? (
                <PageHeaderStat label={`Limite disponível de ${currencyBRL(limiteTotal)}`}>
                    <MoneyDisplay value={resumo.disponivel} />
                </PageHeaderStat>
            ) : null}
        </PageHeaderMeta>
    )
}

/**
 * A lista do desktop: a grade dos ativos na ordem de `montarCartoesDaLista` e os
 * inativos recolhidos, como na pilha do telefone. Os totais moram no cabeçalho
 * (`CartoesTotais`).
 */
export function CartoesGrade({
    lista,
    somenteLeitura,
    onAdicionar,
}: {
    lista: CartaoDaLista[]
    somenteLeitura: boolean
    onAdicionar?: () => void
}) {
    const ativos = lista.filter((c) => !c.inativo)
    const inativos = lista.filter((c) => c.inativo)

    return (
        <div className="flex flex-col gap-6">
            {ativos.length > 0 || onAdicionar ? (
                <Grade itens={ativos} somenteLeitura={somenteLeitura} onAdicionar={onAdicionar} />
            ) : null}
            {inativos.length > 0 ? (
                <Collapsible>
                    <CollapsibleRow>Cartões inativos · {inativos.length}</CollapsibleRow>
                    <CollapsibleContent findable>
                        <div className="pt-2">
                            <Grade itens={inativos} somenteLeitura={somenteLeitura} />
                        </div>
                    </CollapsibleContent>
                </Collapsible>
            ) : null}
        </div>
    )
}
