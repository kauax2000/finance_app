import { CreditCardTileSkeleton } from "@/components/credit-cards/credit-card-tile"
import { Card } from "@/components/ui/card"
import { CardStackSkeleton } from "@/components/ui/card-stack"
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton"

const DEFAULT_CARD_COUNT = 4

export function CreditCardsHistoryChartSkeleton() {
    return (
        <Card
            padding="none"
            className="aspect-video min-h-60 w-full items-center justify-center"
            aria-hidden
        >
            <Skeleton shape="surface" className="h-40 w-full max-w-md" />
        </Card>
    )
}

/** No telefone a pilha da Carteira; do `md` para cima, a grade de cartões. */
export function CreditCardsPageSkeleton({ cardCount = DEFAULT_CARD_COUNT }: { cardCount?: number }) {
    const tiles = []
    for (let i = 0; i < cardCount; i++) {
        tiles.push(<CreditCardTileSkeleton key={`cc-tile-${i}`} />)
    }

    return (
        <SkeletonGroup className="space-y-4" label="Carregando cartões de crédito…" delay>
            <div className="flex items-center justify-end" aria-hidden>
                <Skeleton shape="control" className="aspect-square md:aspect-auto md:min-w-30" />
            </div>

            <CardStackSkeleton count={cardCount} group={false} className="md:hidden" />
            <div className="hidden grid-cols-2 gap-3 md:grid">{tiles}</div>
        </SkeletonGroup>
    )
}
