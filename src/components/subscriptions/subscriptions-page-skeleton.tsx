import { Card } from "@/components/ui/card"
import { Item, ItemContent, ItemGroup } from "@/components/ui/item"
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

/** Larguras que variam por linha, para a coluna não ler como uma régua. */
const NOMES = ["w-28", "w-36", "w-24"]

/** Dois grupos, como os "Próximos 7 dias" e "Próximos 30 dias" de um mês comum. */
const GRUPOS = [3, 2]

/**
 * A linha da agenda: do `md` para cima a data, o ladrilho, o nome e as colunas de
 * periodicidade (só do `lg`) e distância (osso + recuo somam a coluna: 24 e 36); no telefone, o ladrilho, nome sobre legenda e o valor
 * sobre a data.
 */
function LinhaSkeleton({ i }: { i: number }) {
    return (
        <Item variant="flush" size="md">
            <Skeleton shape="text" className="hidden w-10 shrink-0 md:me-4 md:block" />
            <Skeleton shape="tile" size="md" />
            <ItemContent className="gap-1.5">
                <Skeleton shape="text" className={NOMES[i % NOMES.length]} />
                <Skeleton shape="text" size="xs" className="w-32 md:hidden" />
            </ItemContent>
            <Skeleton shape="text" className="hidden w-14 shrink-0 lg:me-10 lg:block" />
            <Skeleton shape="text" className="hidden w-16 shrink-0 md:me-20 md:block" />
            <ItemContent className="flex-none items-end gap-1.5 md:w-28">
                <Skeleton shape="text" className="w-16" />
                <Skeleton shape="text" size="xs" className="w-24 md:hidden" />
            </ItemContent>
        </Item>
    )
}

export function SubscriptionsPageSkeleton() {
    return (
        <SkeletonGroup className="flex min-w-0 flex-col gap-4" label="Carregando assinaturas…" delay>
            {/* O ⋯ e o "Nova assinatura"; no telefone a subpágina não tem cabeçalho. */}
            <PageHeaderSkeleton description={false} actions={["icon", "md"]} className="max-md:hidden" />
            <div className="flex flex-col gap-(--space-block)">
                <ToolbarSkeleton />
                <div className="flex flex-col gap-6">
                    {GRUPOS.map((linhas, g) => (
                        <div key={g} className="flex flex-col gap-2">
                            <div className="flex items-center justify-between gap-4">
                                <Skeleton shape="text" className="w-32" />
                                <Skeleton shape="text" className="w-16" />
                            </div>
                            <Card padding="none" className="overflow-hidden">
                                <ItemGroup variant="divided">
                                    {Array.from({ length: linhas }, (_, i) => (
                                        <LinhaSkeleton key={i} i={i + g} />
                                    ))}
                                </ItemGroup>
                            </Card>
                        </div>
                    ))}
                </div>
            </div>
        </SkeletonGroup>
    )
}
