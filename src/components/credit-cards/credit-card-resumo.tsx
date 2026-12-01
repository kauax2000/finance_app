"use client"

import { useState } from "react"

import { TOM_DO_SELO } from "@/components/credit-cards/cartao-da-grade"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
    DescriptionDetails,
    DescriptionList,
    DescriptionListItem,
    DescriptionTerm,
} from "@/components/ui/description-list"
import { LimitBar } from "@/components/ui/limit-bar"
import { MoneyDisplay } from "@/components/ui/money-display"
import { PageSection, PageSectionHeader, PageSectionTitle } from "@/components/ui/page-section"
import type { VirtualCreditCardBill } from "@/lib/bills/credit-card-bill-projector"
import type { ResumoDoCartao } from "@/lib/credit-cards/resumo"
import { currencyBRL } from "@/lib/formatters"

/** As âncoras das seções de baixo, que "Ver fatura" e "Conferir" levam. */
export const ANCORA_FATURA = "fatura"
export const ANCORA_CONFERIR = "conferir"

/**
 * A coluna da direita da segunda tela: o que pagar e as ações, o limite com a
 * composição e a fatura. Os números saem de `montarResumoDoCartao`, a mesma
 * conta da lista. "Marcar como paga" só existe com fatura fechada a pagar.
 */
export function CreditCardResumo({
    resumo,
    podeConferir,
    onMarcarPaga,
}: {
    resumo: ResumoDoCartao
    podeConferir: boolean
    onMarcarPaga: (fatura: VirtualCreditCardBill) => void | Promise<void>
}) {
    const { item, parcelasFuturas, melhorDia, comprandoHojeVence } = resumo
    const { principal, limite, faturas, aberta, card } = item
    const [pagando, setPagando] = useState(false)
    const aPagar = faturas[0]

    const marcar = async () => {
        if (!aPagar) return
        setPagando(true)
        try {
            await onMarcarPaga(aPagar)
        } finally {
            setPagando(false)
        }
    }

    return (
        <div className="flex min-w-0 flex-col gap-6">
            <Card padding="md" className="gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm text-muted-foreground">{principal.rotulo}</span>
                    {principal.selo ? (
                        <Badge size="sm" variant="soft" tone={TOM_DO_SELO[principal.selo.tom]}>
                            {principal.selo.texto}
                        </Badge>
                    ) : null}
                </div>
                <MoneyDisplay value={principal.valor} size="3xl" className="font-semibold" />
                <div className="flex flex-wrap gap-2">
                    {aPagar ? (
                        <Button variant="primary" disabled={pagando} aria-busy={pagando || undefined} onClick={() => void marcar()}>
                            Marcar como paga
                        </Button>
                    ) : null}
                    <Button variant="secondary" asChild>
                        <a href={`#${ANCORA_FATURA}`}>Ver fatura</a>
                    </Button>
                    {podeConferir ? (
                        <Button variant="tertiary" asChild>
                            <a href={`#${ANCORA_CONFERIR}`}>Conferir</a>
                        </Button>
                    ) : null}
                </div>
            </Card>

            {limite ? (
                <PageSection>
                    <PageSectionHeader>
                        <PageSectionTitle>Limite</PageSectionTitle>
                    </PageSectionHeader>
                    <Card padding="md">
                        <LimitBar
                            segments={limite.segmentos}
                            limite={limite.limite}
                            disponivel={limite.disponivel}
                            aria-label={`Limite do cartão ${card.name}`}
                        />
                    </Card>
                </PageSection>
            ) : null}

            <PageSection>
                <PageSectionHeader>
                    <PageSectionTitle>Fatura</PageSectionTitle>
                </PageSectionHeader>
                <Card padding="md">
                    <DescriptionList layout="inline" divided>
                        <DescriptionListItem>
                            <DescriptionTerm>Aberta</DescriptionTerm>
                            <DescriptionDetails>{currencyBRL(aberta)}</DescriptionDetails>
                        </DescriptionListItem>
                        <DescriptionListItem>
                            <DescriptionTerm>Parcelas futuras</DescriptionTerm>
                            <DescriptionDetails>{currencyBRL(parcelasFuturas)}</DescriptionDetails>
                        </DescriptionListItem>
                        <DescriptionListItem>
                            <DescriptionTerm>Melhor dia de compra</DescriptionTerm>
                            <DescriptionDetails>dia {melhorDia}</DescriptionDetails>
                        </DescriptionListItem>
                        <DescriptionListItem>
                            <DescriptionTerm>Comprando hoje, vence</DescriptionTerm>
                            <DescriptionDetails>{comprandoHojeVence}</DescriptionDetails>
                        </DescriptionListItem>
                    </DescriptionList>
                </Card>
            </PageSection>
        </div>
    )
}
