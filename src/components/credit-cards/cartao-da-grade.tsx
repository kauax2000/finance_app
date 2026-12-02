"use client"

import Link from "next/link"

import { creditCardDetailPath } from "@/config/navigation"
import { CreditCardFaceTilt } from "@/components/credit-cards/credit-card-face-tilt"
import { RegisteredCreditCardFace } from "@/components/credit-cards/registered-credit-card-face"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleRow } from "@/components/ui/collapsible"
import { LimitBar } from "@/components/ui/limit-bar"
import { MoneyDisplay } from "@/components/ui/money-display"
import { PageHeaderMeta, PageHeaderStat } from "@/components/ui/page-header"
import { currencyBRL } from "@/lib/formatters"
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

/**
 * Um cartão da grade do desktop, no cartão da grade de Assinaturas e Categorias:
 * o rosto em cima e, embaixo, o rótulo com o selo, o valor e a barra do limite.
 * O cartão inteiro é o link e realça no cursor como os vizinhos. O convidado
 * (`somenteLeitura`) lê sem link e sem limite.
 */
export function CartaoDaGrade({ item, somenteLeitura }: { item: CartaoDaLista; somenteLeitura: boolean }) {
    const { card, principal, limite, inativo } = item
    const conteudo = (
        <CardContent className="flex flex-col gap-4">
            <CreditCardFaceTilt className="w-full">
                <RegisteredCreditCardFace card={card} size="md" showInactiveBadge={false} />
            </CreditCardFaceTilt>
            <div className="flex min-w-0 flex-col">
                <div className="flex min-w-0 items-center justify-between gap-2">
                    <span className="truncate text-sm text-muted-foreground">{principal.rotulo}</span>
                    {principal.selo ? (
                        <Badge size="sm" variant="soft" tone={TOM_DO_SELO[principal.selo.tom]}>
                            {principal.selo.texto}
                        </Badge>
                    ) : null}
                    {inativo ? (
                        <Badge size="sm" variant="outline" tone="neutral">
                            Inativo
                        </Badge>
                    ) : null}
                </div>
                {/* O convidado não tem valor: sem os pagamentos, ele não sabe o que está pago. */}
                {principal.valor != null ? (
                    <MoneyDisplay value={principal.valor} className="text-xl font-semibold" />
                ) : null}
            </div>
            {limite && !somenteLeitura ? (
                <LimitBar
                    size="sm"
                    legend={false}
                    segments={limite.segmentos}
                    limite={limite.limite}
                    disponivel={limite.disponivel}
                    aria-label={`Limite do cartão ${card.name}`}
                />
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
