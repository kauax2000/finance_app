import { Card } from "@/components/ui/card"
import { CardStackSkeleton } from "@/components/ui/card-stack"
import { LimitBarSkeleton } from "@/components/ui/limit-bar"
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

/** No telefone a pilha da Carteira; do `md` para cima, a linha de totais e a grade de cartões. */
export function CreditCardsPageSkeleton({ cardCount = DEFAULT_CARD_COUNT }: { cardCount?: number }) {
    const tiles = []
    for (let i = 0; i < cardCount; i++) {
        tiles.push(<CartaoDaGradeSkeleton key={`cc-tile-${i}`} />)
    }

    return (
        <SkeletonGroup className="space-y-4" label="Carregando cartões de crédito…" delay>
            <div className="flex items-center justify-end" aria-hidden>
                <Skeleton shape="control" className="aspect-square md:aspect-auto md:min-w-30" />
            </div>

            <CardStackSkeleton count={cardCount} group={false} className="md:hidden" />
            <div className="hidden flex-col gap-6 md:flex" aria-hidden>
                <div className="flex flex-wrap gap-2">
                    <Skeleton shape="pill" size="md" className="w-40" />
                    <Skeleton shape="pill" size="md" className="w-56" />
                    <Skeleton shape="pill" size="md" className="w-36" />
                </div>
                <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-3">{tiles}</div>
            </div>
        </SkeletonGroup>
    )
}
