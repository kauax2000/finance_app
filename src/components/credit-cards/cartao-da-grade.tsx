"use client"

import type { CSSProperties } from "react"
import Link from "next/link"
import { CheckIcon, ChevronRightIcon } from "@heroicons/react/16/solid"

import { creditCardDetailPath } from "@/config/navigation"
import { CreditCardFaceTilt } from "@/components/credit-cards/credit-card-face-tilt"
import { RegisteredCreditCardFace } from "@/components/credit-cards/registered-credit-card-face"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardLink } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleRow } from "@/components/ui/collapsible"
import { useGlobalShellDialogsOptional } from "@/components/layout/global-shell-dialogs-provider"
import { LimitBar } from "@/components/ui/limit-bar"
import { MoneyDisplay } from "@/components/ui/money-display"
import { Caption } from "@/components/ui/typography"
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

const COR_DO_SELO: Record<TomDoSelo, string> = {
    vermelho: "text-destructive",
    ambar: "text-warning-muted-foreground",
    verde: "text-muted-foreground",
    neutro: "text-muted-foreground",
}

/** A ficha: uma barra só, e a legenda diz o a pagar (com o selo), a aberta e as parcelas. */
function Ficha({ item }: { item: CartaoDaLista }) {
    const { faturas, principal, aberta, limite, card } = item
    // Sem limite, o trilho é o em aberto: a fechada soma as faturas (nunca negativa) e não há parcelas.
    const segmentos = limite?.segmentos ?? {
        fechada: faturas.reduce((t, f) => t + Math.max(0, f.amount_estimated ?? 0), 0),
        aberta,
        parcelas: 0,
    }
    return (
        <LimitBar
            size="sm"
            legend="values"
            segments={segmentos}
            limite={limite?.limite ?? null}
            disponivel={limite?.disponivel ?? 0}
            aria-label={`Limite do cartão ${card.name}`}
            labels={{
                fechada: (
                    <>
                        A pagar
                        {principal.selo ? (
                            <>
                                {" · "}
                                <span className={COR_DO_SELO[principal.selo.tom]}>{principal.selo.texto}</span>
                            </>
                        ) : null}
                    </>
                ),
                aberta: `Aberta · fecha ${fechaEm(item)}`,
                parcelas: "Parcelas futuras",
            }}
        />
    )
}

const PASSO = "relative z-10 flex w-full items-center gap-3 px-3 py-2.5 text-left"
const PASSO_VIVO = "transition-colors duration-(--duration-fast) hover:bg-foreground/9 active:bg-foreground/15"

function Marca({ feito }: { feito?: boolean }) {
    return feito ? (
        <span className="grid size-5.5 shrink-0 place-items-center rounded-full bg-foreground text-background">
            <CheckIcon className="size-3.5" />
        </span>
    ) : (
        <span className="size-5.5 shrink-0 rounded-full border-[1.5px] border-dashed border-muted-foreground" />
    )
}

function Texto({ titulo, sub, feito }: { titulo: string; sub?: string; feito?: boolean }) {
    return (
        <span className="flex min-w-0 flex-1 flex-col">
            <span className={feito ? "text-sm font-medium text-muted-foreground line-through" : "text-sm font-medium"}>
                {titulo}
            </span>
            {sub ? <Caption>{sub}</Caption> : null}
        </span>
    )
}

/** Dois primeiros passos no lugar da barra vazia: lançar a primeira compra e cadastrar o limite. */
function PrimeirosPassos({ item }: { item: CartaoDaLista }) {
    const { card, limite } = item
    const dialogs = useGlobalShellDialogsOptional()
    return (
        <div
            data-slot="primeiros-passos"
            className="relative z-10 flex flex-col divide-y divide-border overflow-hidden rounded-row-lg border border-border bg-card bg-clip-padding"
        >
            {dialogs ? (
                <button
                    type="button"
                    className={`${PASSO} ${PASSO_VIVO}`}
                    onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        dialogs.openTransactionCreate("expense", { cartaoId: card.id })
                    }}
                >
                    <Marca />
                    <Texto titulo="Lançar a primeira compra" sub="Para a fatura começar a contar" />
                    <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" />
                </button>
            ) : null}
            {limite ? (
                <div className={PASSO}>
                    <Marca feito />
                    <Texto titulo="Cadastrar o limite" feito />
                </div>
            ) : (
                <Link href={`${creditCardDetailPath(card.id)}?editar=1`} className={`${PASSO} ${PASSO_VIVO}`}>
                    <Marca />
                    <Texto titulo="Cadastrar o limite" sub="Para ver quanto ainda dá para gastar" />
                    <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" />
                </Link>
            )}
        </div>
    )
}

/**
 * Um cartão da grade do desktop, no cartão da grade de Assinaturas e Categorias:
 * o nome e o final em cima, o rosto e, embaixo, a ficha: uma barra de limite com o valor de cada trecho.
 * O cartão inteiro é o link e realça no cursor como os vizinhos; no cursor e no foco,
 * o "final NNNN" do canto dá lugar a "Ver fatura ›". O convidado
 * (`somenteLeitura`) lê sem link e sem limite.
 */
export function CartaoDaGrade({ item, somenteLeitura }: { item: CartaoDaLista; somenteLeitura: boolean }) {
    const { card, principal, inativo } = item
    const conteudo = (
        <CardContent className="flex flex-col gap-4">
            <div className="flex min-w-0 items-baseline justify-between gap-2">
                {somenteLeitura ? (
                    <span className="truncate font-medium">{card.name}</span>
                ) : (
                    <CardLink asChild className="truncate font-medium">
                        <Link href={creditCardDetailPath(card.id)} aria-label={nomeDoLink(item)}>
                            {card.name}
                        </Link>
                    </CardLink>
                )}
                {somenteLeitura ? (
                    <span className="shrink-0 text-sm text-muted-foreground">final {card.last_four}</span>
                ) : (
                    // As duas etiquetas dividem a mesma célula: a linha não muda de largura na troca.
                    <span className="grid shrink-0 justify-items-end text-sm">
                        <span className="col-start-1 row-start-1 text-muted-foreground transition-[opacity,translate,color] duration-(--duration-fast) group-hover:opacity-0 group-has-[[data-slot=card-link]:focus-visible]:opacity-0 group-active:opacity-0">
                            final {card.last_four}
                        </span>
                        <span
                            aria-hidden="true"
                            className="col-start-1 row-start-1 inline-flex -translate-x-1 items-center text-foreground opacity-0 transition-[opacity,translate,color] duration-(--duration-fast) group-hover:translate-x-0 group-hover:opacity-100 group-has-[[data-slot=card-link]:focus-visible]:translate-x-0 group-has-[[data-slot=card-link]:focus-visible]:opacity-100 group-active:translate-x-0 group-active:opacity-100"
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
            ) : item.semCompras ? (
                <PrimeirosPassos item={item} />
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
            inactive={inativo}
            className="group h-full gap-4 hover:border-foreground/20 hover:bg-muted/40 hover:shadow-none active:shadow-none md:active:border-foreground/20 md:active:bg-muted/40"
        >
            {conteudo}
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
