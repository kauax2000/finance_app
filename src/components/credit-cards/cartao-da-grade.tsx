"use client"

import type { CSSProperties } from "react"
import Link from "next/link"
import { ChevronRightIcon } from "@heroicons/react/16/solid"

import { creditCardDetailPath } from "@/config/navigation"
import { CreditCardFaceTilt } from "@/components/credit-cards/credit-card-face-tilt"
import { RegisteredCreditCardFace } from "@/components/credit-cards/registered-credit-card-face"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleRow } from "@/components/ui/collapsible"
import { LimitBar } from "@/components/ui/limit-bar"
import { MoneyDisplay } from "@/components/ui/money-display"
import { corDaLuz } from "@/lib/cartoes-catalogo"
import { buildCardCycleSnapshot } from "@/lib/credit-card-billing"
import { currencyBRL } from "@/lib/formatters"
import { localYmdFromDate } from "@/lib/transaction-date"
import type { CartaoDaLista, TomDoSelo } from "@/lib/credit-cards/lista"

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

/**
 * A cor do cartão numa luz redonda e borrada atrás da metade de baixo do rosto (`.rosto-luz`).
 * O preto e o grafite ganham uma luz fria; a prata empresta a cor do banco (`corDaLuz`).
 */
function LuzDoCartao({ nome }: { nome: string }) {
    return (
        <span
            aria-hidden="true"
            data-slot="luz-do-cartao"
            className="rosto-luz"
            style={{ "--luz": corDaLuz(nome) } as CSSProperties}
        />
    )
}

/** A ficha: o a pagar em foco com o selo, a fatura aberta numa linha e o limite com a barra. */
function Ficha({ item }: { item: CartaoDaLista }) {
    const { faturas, principal, aberta, limite, card } = item
    return (
        <div className="flex flex-col gap-3">
            <div className="flex min-w-0 flex-col">
                <span className="text-sm text-muted-foreground">A pagar</span>
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                    {faturas[0] ? (
                        <>
                            <MoneyDisplay value={faturas[0].amount_estimated} className="text-xl font-semibold" />
                            {principal.selo ? (
                                <Badge className="whitespace-nowrap" size="sm" variant="soft" tone={TOM_DO_SELO[principal.selo.tom]}>
                                    {principal.selo.texto}
                                </Badge>
                            ) : null}
                        </>
                    ) : (
                        <span className="text-xl font-semibold text-muted-foreground">Em dia</span>
                    )}
                </div>
                <span className="text-sm text-muted-foreground">
                    {`fatura aberta ${currencyBRL(aberta)} · fecha ${fechaEm(item)}`}
                </span>
            </div>
            <div className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="text-muted-foreground">Limite</span>
                    {limite ? (
                        <span>{`${currencyBRL(limite.disponivel)} livres de ${currencyBRL(limite.limite)}`}</span>
                    ) : (
                        <span className="text-muted-foreground">não cadastrado</span>
                    )}
                </div>
                {limite ? (
                    <LimitBar
                        size="sm"
                        legend={false}
                        segments={limite.segmentos}
                        limite={limite.limite}
                        disponivel={limite.disponivel}
                        aria-label={`Limite do cartão ${card.name}`}
                    />
                ) : null}
            </div>
        </div>
    )
}

/**
 * Um cartão da grade do desktop, no cartão da grade de Assinaturas e Categorias:
 * o nome e o final em cima, o rosto e, embaixo, a ficha (a pagar, fatura aberta e limite).
 * O cartão inteiro é o link e realça no cursor como os vizinhos; no cursor e no foco,
 * o "final NNNN" do canto dá lugar a "Ver fatura ›". O convidado
 * (`somenteLeitura`) lê sem link e sem limite.
 */
export function CartaoDaGrade({ item, somenteLeitura }: { item: CartaoDaLista; somenteLeitura: boolean }) {
    const { card, principal, inativo } = item
    const conteudo = (
        <CardContent className="flex flex-col gap-4">
            <div className="flex min-w-0 items-baseline justify-between gap-2">
                <span className="truncate font-medium">{card.name}</span>
                {somenteLeitura ? (
                    <span className="shrink-0 text-sm text-muted-foreground">final {card.last_four}</span>
                ) : (
                    // As duas etiquetas dividem a mesma célula: a linha não muda de largura na troca.
                    <span className="grid shrink-0 justify-items-end text-sm">
                        <span className="col-start-1 row-start-1 text-muted-foreground transition-[opacity,translate,color] duration-(--duration-fast) group-hover:opacity-0 group-focus-visible:opacity-0 group-active:opacity-0">
                            final {card.last_four}
                        </span>
                        <span
                            aria-hidden="true"
                            className="col-start-1 row-start-1 inline-flex -translate-x-1 items-center text-foreground opacity-0 transition-[opacity,translate,color] duration-(--duration-fast) group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 group-active:translate-x-0 group-active:opacity-100"
                        >
                            Ver fatura
                            <ChevronRightIcon className="size-4 shrink-0" />
                        </span>
                    </span>
                )}
            </div>
            <div className="relative isolate">
                <LuzDoCartao nome={card.name} />
                <CreditCardFaceTilt className="w-full">
                    <RegisteredCreditCardFace card={card} size="md" showInactiveBadge={false} />
                </CreditCardFaceTilt>
            </div>
            {somenteLeitura ? (
                <div className="flex min-w-0 flex-col">
                    <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1">
                        <span className="truncate text-sm text-muted-foreground">{principal.rotulo}</span>
                        {principal.selo ? (
                            <Badge className="whitespace-nowrap" size="sm" variant="soft" tone={TOM_DO_SELO[principal.selo.tom]}>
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
            className="group h-full gap-4 text-inherit no-underline hover:border-foreground/20 hover:bg-muted/40 hover:shadow-none active:shadow-none md:active:border-foreground/20 md:active:bg-muted/40"
        >
            <Link href={creditCardDetailPath(card.id)} aria-label={nomeDoLink(item)}>
                {conteudo}
            </Link>
        </Card>
    )
}

/** A grade de Assinaturas e Categorias: um, dois e três por linha. */
function Grade({ itens, somenteLeitura }: { itens: CartaoDaLista[]; somenteLeitura: boolean }) {
    return (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {itens.map((item) => (
                <CartaoDaGrade key={item.card.id} item={item} somenteLeitura={somenteLeitura} />
            ))}
        </div>
    )
}

/**
 * A lista do desktop: a grade dos ativos na ordem de `montarCartoesDaLista` e os
 * inativos recolhidos, como na pilha do telefone.
 */
export function CartoesGrade({ lista, somenteLeitura }: { lista: CartaoDaLista[]; somenteLeitura: boolean }) {
    const ativos = lista.filter((c) => !c.inativo)
    const inativos = lista.filter((c) => c.inativo)

    return (
        <div className="flex flex-col gap-6">
            {ativos.length > 0 ? <Grade itens={ativos} somenteLeitura={somenteLeitura} /> : null}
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
