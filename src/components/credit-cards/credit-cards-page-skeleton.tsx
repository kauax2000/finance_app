import { Card } from "@/components/ui/card"
import { CardStackSkeleton } from "@/components/ui/card-stack"
import { LimitBarSkeleton } from "@/components/ui/limit-bar"
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton"

const DEFAULT_CARD_COUNT = 4

/** Um painel esperando: o título, o número grande e uma linha de apoio. */
function PainelSkeleton() {
    return (
        <Card aria-hidden>
            <div className="flex flex-col gap-3">
                <Skeleton shape="text" className="w-24" />
                <Skeleton className="h-8 w-40" />
                <Skeleton shape="text" className="w-48" />
            </div>
        </Card>
    )
}

/** Um cartão da grade esperando: o rosto e as três linhas da legenda. */
function CartaoDaGradeSkeleton() {
    return (
        <div className="flex flex-col gap-3">
            <Skeleton shape="surface" className="aspect-[1.586] w-full" />
            <div className="flex flex-col gap-2 px-1">
                <div className="flex items-center justify-between gap-2">
                    <Skeleton shape="text" className="w-32" />
                    <Skeleton shape="pill" size="sm" />
                </div>
                <Skeleton className="h-7 w-36" />
                <LimitBarSkeleton legend={false} group={false} />
            </div>
        </div>
    )
}

/** No telefone a frase, um painel e a pilha da Carteira; do `md` para cima, a frase, os três painéis e a grade. */
export function CreditCardsPageSkeleton({ cardCount = DEFAULT_CARD_COUNT }: { cardCount?: number }) {
    const tiles = []
    for (let i = 0; i < cardCount; i++) {
        tiles.push(<CartaoDaGradeSkeleton key={`cc-tile-${i}`} />)
    }

    return (
        <SkeletonGroup className="space-y-4" label="Carregando cartões de crédito…" delay>
            <Skeleton shape="text" className="w-72 max-w-full" aria-hidden />
            <div className="flex items-center justify-end md:hidden" aria-hidden>
                <Skeleton shape="control" className="aspect-square" />
            </div>

            <div className="md:hidden" aria-hidden>
                <PainelSkeleton />
            </div>
            <CardStackSkeleton count={cardCount} group={false} className="md:hidden" />
            <div className="hidden flex-col gap-6 md:flex" aria-hidden>
                <div className="grid grid-cols-3 gap-(--space-block)">
                    <PainelSkeleton />
                    <PainelSkeleton />
                    <PainelSkeleton />
                </div>
                <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-3">{tiles}</div>
            </div>
        </SkeletonGroup>
    )
}
