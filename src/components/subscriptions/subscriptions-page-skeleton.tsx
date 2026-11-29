import { Card, CardContent } from "@/components/ui/card"
import { PageHeaderSkeleton } from "@/components/ui/page-header"
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton"

/**
 * A barra da tela: a busca e, no desktop, as abas de tipo à esquerda e o
 * "Ordenar" (terciário: só o texto) à direita; no telefone, a busca e o "Nova
 * assinatura" (que no desktop mora no cabeçalho).
 */
function ToolbarSkeleton() {
    return (
        <div className="flex items-center gap-2">
            <Skeleton shape="control" className="min-w-0 flex-1 md:w-55 md:flex-none" />
            <Skeleton shape="control" className="hidden w-64 md:block" />
            <Skeleton shape="text" className="ms-auto hidden w-16 md:block md:me-3" />
            <Skeleton shape="control" className="w-41 md:hidden" />
        </div>
    )
}

/** Larguras que variam por cartão, para a grade não ler como uma régua. */
const NOMES = ["w-28", "w-36", "w-24"]

/** A grade da lista: seis cartões, na forma do `SubscriptionCard` (ladrilho, nome, valor e pé). */
function CartaoSkeleton({ i }: { i: number }) {
    return (
        <Card>
            <CardContent className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                    <Skeleton shape="tile" size="xl" />
                    <Skeleton shape="text" className={NOMES[i % NOMES.length]} />
                </div>
                <Skeleton shape="text" className="w-20" />
                <Skeleton shape="text" size="xs" className="w-32" />
            </CardContent>
        </Card>
    )
}

export function SubscriptionsPageSkeleton() {
    return (
        <SkeletonGroup className="flex min-w-0 flex-col gap-4" label="Carregando assinaturas…" delay>
            {/* O ⋯ e o "Nova assinatura"; no telefone a subpágina não tem cabeçalho. */}
            <PageHeaderSkeleton description={false} actions={["icon", "md"]} className="max-md:hidden" />
            <div className="flex flex-col gap-(--space-block)">
                <ToolbarSkeleton />
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }, (_, i) => (
                        <CartaoSkeleton key={i} i={i} />
                    ))}
                </div>
            </div>
        </SkeletonGroup>
    )
}
