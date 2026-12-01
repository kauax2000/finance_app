"use client"

import type * as React from "react"
import { useRouter } from "next/navigation"

import { creditCardDetailPath } from "@/config/navigation"
import { brandToPalette } from "@/components/credit-cards/credit-card-brand-theme"
import { RegisteredCreditCardFace } from "@/components/credit-cards/registered-credit-card-face"
import { CardStack, type CardStackEntry } from "@/components/ui/card-stack"
import { Collapsible, CollapsibleContent, CollapsibleRow } from "@/components/ui/collapsible"
import { MoneyDisplay } from "@/components/ui/money-display"
import { currencyBRL } from "@/lib/formatters"
import type { CartaoDaLista } from "@/lib/credit-cards/lista"

/**
 * A faixa de um cartão na pilha: a cor do cartão (a base escura do rosto com as
 * luzes da bandeira) e, em cima, nome e prazo à esquerda, valor e tipo à
 * direita. Sem vidro: o `backdrop-filter` deixa os cantos retos no Chrome.
 */
function FaixaDoCartao({ item }: { item: CartaoDaLista }) {
    const palette = brandToPalette(item.card.brand)
    const [tipo, prazo] = item.principal.rotulo.split(" · ")
    return (
        <div
            className="dark flex items-start justify-between gap-3 bg-background px-4 pt-3 text-foreground"
            style={
                {
                    "--cc-accent-a": palette.accentA,
                    "--cc-accent-b": palette.accentB,
                    backgroundImage:
                        "radial-gradient(110% 160% at 8% 0%, color-mix(in oklch, var(--cc-accent-a) 50%, transparent) 0%, transparent 60%), radial-gradient(95% 160% at 100% 100%, color-mix(in oklch, var(--cc-accent-b) 45%, transparent) 0%, transparent 66%)",
                } as React.CSSProperties
            }
        >
            <div className="min-w-0">
                <p className="truncate text-sm font-medium">{item.card.name}</p>
                <p className="truncate text-xs text-muted-foreground">{prazo}</p>
            </div>
            <div className="shrink-0 text-right">
                {item.principal.valor != null ? (
                    <MoneyDisplay value={item.principal.valor} className="block font-semibold" />
                ) : null}
                <p className="text-xs text-muted-foreground">{tipo.toLowerCase()}</p>
            </div>
        </div>
    )
}

function entradas(lista: CartaoDaLista[]): CardStackEntry[] {
    return lista.map((item) => ({
        id: item.card.id,
        label: [
            item.card.name,
            item.principal.rotulo,
            item.principal.valor != null ? currencyBRL(item.principal.valor) : null,
            item.inativo ? "inativo" : null,
        ]
            .filter(Boolean)
            .join(", "),
        strip: <FaixaDoCartao item={item} />,
        face: <RegisteredCreditCardFace card={item.card} size="md" showInactiveBadge={false} />,
    }))
}

/**
 * A lista de cartões do telefone: a pilha da Carteira com os ativos, na ordem
 * de `montarCartoesDaLista` (a urgência), e os inativos recolhidos embaixo.
 * O convidado (`somenteLeitura`) vê a pilha só para ler: os cartões não são botões.
 */
export function CartoesPilha({ lista, somenteLeitura }: { lista: CartaoDaLista[]; somenteLeitura: boolean }) {
    const router = useRouter()
    const ativos = lista.filter((c) => !c.inativo)
    const inativos = lista.filter((c) => c.inativo)
    // O convidado não abre o detalhe: sem `onSelect`, a pilha só se lê (nenhum botão).
    const abrir = somenteLeitura ? undefined : (id: string) => router.push(creditCardDetailPath(id))

    return (
        <div className="flex flex-col gap-4">
            {ativos.length > 0 ? <CardStack aria-label="Cartões ativos" items={entradas(ativos)} onSelect={abrir} /> : null}
            {inativos.length > 0 ? (
                <Collapsible>
                    <CollapsibleRow>Cartões inativos · {inativos.length}</CollapsibleRow>
                    <CollapsibleContent findable>
                        <CardStack
                            aria-label="Cartões inativos"
                            items={entradas(inativos)}
                            onSelect={abrir}
                            className="pt-2 opacity-80"
                        />
                    </CollapsibleContent>
                </Collapsible>
            ) : null}
        </div>
    )
}
