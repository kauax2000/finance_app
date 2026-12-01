"use client"

import Link from "next/link"

import { creditCardDetailPath } from "@/config/navigation"
import { CreditCardFaceTilt } from "@/components/credit-cards/credit-card-face-tilt"
import { RegisteredCreditCardFace } from "@/components/credit-cards/registered-credit-card-face"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleRow } from "@/components/ui/collapsible"
import { LimitBar } from "@/components/ui/limit-bar"
import { MoneyDisplay } from "@/components/ui/money-display"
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
 * Um cartão da grade do desktop: o rosto e, embaixo, a legenda (rótulo e selo,
 * o valor, a barra do limite). Rosto e legenda são um alvo só. O convidado
 * (`somenteLeitura`) lê sem link e sem limite.
 */
export function CartaoDaGrade({ item, somenteLeitura }: { item: CartaoDaLista; somenteLeitura: boolean }) {
    const { card, principal, limite, inativo } = item
    const conteudo = (
        <>
            {/* Sobe só o rosto, num invólucro: o transform da inclinação fica no filho. */}
            <div className="w-full transition-transform duration-(--duration-fast) ease-(--ease-out) group-hover:-translate-y-1">
                <CreditCardFaceTilt className="w-full">
                    <RegisteredCreditCardFace card={card} size="md" showInactiveBadge={false} />
                </CreditCardFaceTilt>
            </div>
            <div className="flex flex-col gap-2 px-1">
                <div className="flex items-center justify-between gap-2">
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
                    <MoneyDisplay value={principal.valor} size="xl" className="font-semibold" />
                ) : null}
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
            </div>
        </>
    )

    // O convidado não abre o detalhe (Bloco 7A): o cartão é só leitura.
    if (somenteLeitura) {
        return (
            <Card variant="plain" padding="none" inactive={inativo} className="gap-3">
                {conteudo}
            </Card>
        )
    }
    return (
        <Card variant="plain" padding="none" interactive asChild inactive={inativo} className="group gap-3 text-inherit no-underline hover:shadow-none active:shadow-none">
            <Link href={creditCardDetailPath(card.id)} aria-label={nomeDoLink(item)}>
                {conteudo}
            </Link>
        </Card>
    )
}

function Grade({ itens, somenteLeitura }: { itens: CartaoDaLista[]; somenteLeitura: boolean }) {
    return (
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-3">
            {itens.map((item) => (
                <CartaoDaGrade key={item.card.id} item={item} somenteLeitura={somenteLeitura} />
            ))}
        </div>
    )
}

/**
 * A lista do desktop: a linha fina de totais (só para quem escreve: a RLS do
 * convidado só devolve as compras dele), a grade dos ativos na ordem de
 * `montarCartoesDaLista` e os inativos recolhidos, como na pilha do telefone.
 */
export function CartoesGrade({
    lista,
    resumo,
    somenteLeitura,
}: {
    lista: CartaoDaLista[]
    resumo: ReturnType<typeof resumoDosCartoes>
    somenteLeitura: boolean
}) {
    const ativos = lista.filter((c) => !c.inativo)
    const inativos = lista.filter((c) => c.inativo)
    const limiteTotal = ativos.reduce((s, c) => s + (c.limite?.limite ?? 0), 0)

    return (
        <div className="flex flex-col gap-6">
            {somenteLeitura ? null : (
                <ul aria-label="Totais dos cartões" className="flex flex-wrap gap-2">
                    <li>
                        <Badge size="md" variant="soft" tone={resumo.aPagar > 0 ? "warning" : "neutral"}>
                            A pagar <span className="nums font-semibold">{currencyBRL(resumo.aPagar)}</span>
                        </Badge>
                    </li>
                    {resumo.disponivel != null ? (
                        <li>
                            <Badge size="md" variant="soft" tone="neutral">
                                Disponível <span className="nums font-semibold">{currencyBRL(resumo.disponivel)}</span> de{" "}
                                {currencyBRL(limiteTotal)}
                            </Badge>
                        </li>
                    ) : null}
                    <li>
                        <Badge size="md" variant="soft" tone="neutral">
                            Abertas <span className="nums font-semibold">{currencyBRL(resumo.abertas)}</span>
                        </Badge>
                    </li>
                </ul>
            )}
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
