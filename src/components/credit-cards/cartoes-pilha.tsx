"use client"

import { useRouter } from "next/navigation"

import { creditCardDetailPath } from "@/config/navigation"
import { RegisteredCreditCardFace } from "@/components/credit-cards/registered-credit-card-face"
import { CardStack, type CardStackEntry } from "@/components/ui/card-stack"
import { Collapsible, CollapsibleContent, CollapsibleRow } from "@/components/ui/collapsible"
import { MoneyDisplay } from "@/components/ui/money-display"
import { coresDoCartao } from "@/lib/cartoes-catalogo"
import { currencyBRL } from "@/lib/formatters"
import type { CartaoDaLista } from "@/lib/credit-cards/lista"

/**
 * A faixa de um cartão na pilha: o degradê das cores do cartão (do catálogo,
 * pelo nome) e, em cima, nome e prazo à esquerda, valor e tipo à direita, em
 * branco gravado como o rosto. Sem vidro: o `backdrop-filter` deixa os cantos
 * retos no Chrome.
 */
function FaixaDoCartao({ item }: { item: CartaoDaLista }) {
    const { c0, c1, c2 } = coresDoCartao(item.card.name)
    const [tipo, prazo] = item.principal.rotulo.split(" · ")
    return (
        <div
            className="rosto-faixa flex items-start justify-between gap-3 px-4 pt-3"
            style={{ backgroundImage: `linear-gradient(135deg, ${c0}, ${c1} 55%, ${c2})` }}
        >
            <div className="min-w-0">
                <p className="truncate text-sm font-medium">{item.card.name}</p>
                <p className="rosto-faixa-sec truncate text-xs">{prazo}</p>
            </div>
            <div className="shrink-0 text-right">
                {item.principal.valor != null ? (
                    <MoneyDisplay value={item.principal.valor} className="block font-semibold text-inherit" />
                ) : null}
                <p className="rosto-faixa-sec text-xs">{tipo.toLowerCase()}</p>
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
        // O rosto escreve o banco, não o nome: "Nubank da Maria" e "Nubank" seriam
        // iguais. Embaixo, e não em cima, porque o topo fica sob a faixa de trás.
        face: (
            <>
                <RegisteredCreditCardFace card={item.card} size="md" showInactiveBadge={false} />
                <span data-slot="cartao-pilha-nome" className="mt-2 flex min-w-0 items-baseline justify-between gap-2 px-1">
                    <span className="truncate text-sm font-medium">{item.card.name}</span>
                    <span className="shrink-0 text-sm text-muted-foreground">final {item.card.last_four}</span>
                </span>
            </>
        ),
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
