import { Card } from "@/components/ui/card"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item"
import { MoneyDisplay } from "@/components/ui/money-display"
import { PageSection, PageSectionHeader, PageSectionTitle } from "@/components/ui/page-section"
import type { proximosVencimentos } from "@/lib/credit-cards/lista"
import { formatMonthShortPtBr, parseYmdLocal } from "@/lib/transaction-date"

/** "4 dez", a data curta do mockup. */
export function diaMesCurto(ymd: string): string {
    const d = parseYmdLocal(ymd)
    return d ? `${d.getDate()} ${formatMonthShortPtBr(d)}` : ymd
}

/** Os vencimentos e fechamentos dos próximos 30 dias, por data. Só para quem escreve. */
export function CartoesProximosVencimentos({
    itens,
    nomes,
}: {
    itens: ReturnType<typeof proximosVencimentos>
    /** O nome de cada cartão, por id. */
    nomes: Map<string, string>
}) {
    if (itens.length === 0) return null
    return (
        <PageSection size="sm">
            <PageSectionHeader>
                <PageSectionTitle>Próximos vencimentos</PageSectionTitle>
            </PageSectionHeader>
            <Card padding="none">
                <ItemGroup variant="divided">
                    {itens.map((e) => (
                        <Item key={`${e.tipo}-${e.cardId}-${e.ymd}`} variant="flush">
                            <ItemContent>
                                <ItemTitle>
                                    {nomes.get(e.cardId) ?? "Cartão"} · {e.tipo}
                                </ItemTitle>
                                <ItemDescription>{diaMesCurto(e.ymd)}</ItemDescription>
                            </ItemContent>
                            <ItemActions>
                                <MoneyDisplay value={e.valor} className="font-medium" />
                            </ItemActions>
                        </Item>
                    ))}
                </ItemGroup>
            </Card>
        </PageSection>
    )
}
