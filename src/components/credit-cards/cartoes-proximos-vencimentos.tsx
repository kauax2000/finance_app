import { Card } from "@/components/ui/card"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item"
import { MoneyDisplay } from "@/components/ui/money-display"
import { PageSection, PageSectionHeader, PageSectionTitle } from "@/components/ui/page-section"
import type { proximosVencimentos } from "@/lib/credit-cards/lista"
import { formatMonthShortPtBr, localYmdFromDate, parseYmdLocal } from "@/lib/transaction-date"

/** "4 dez", a data curta do mockup. */
export function diaMesCurto(ymd: string): string {
    const d = parseYmdLocal(ymd)
    return d ? `${d.getDate()} ${formatMonthShortPtBr(d)}` : ymd
}

/** A frase da data: o vencimento que passou é "Venceu", e fica no tom de alerta. */
export function fraseDaData(tipo: "vence" | "fecha", ymd: string, hojeYmd: string): { texto: string; atrasada: boolean } {
    if (tipo === "fecha") return { texto: `Fecha ${diaMesCurto(ymd)}`, atrasada: false }
    const atrasada = ymd < hojeYmd
    return { texto: `${atrasada ? "Venceu" : "Vence"} ${diaMesCurto(ymd)}`, atrasada }
}

/**
 * Os vencimentos (os que passaram sem pagamento no topo) e fechamentos dos
 * próximos 30 dias, por data: a data é o título e o cartão, a legenda. Só para quem escreve.
 */
export function CartoesProximosVencimentos({
    itens,
    nomes,
}: {
    itens: ReturnType<typeof proximosVencimentos>
    /** O nome de cada cartão, por id. */
    nomes: Map<string, string>
}) {
    if (itens.length === 0) return null
    const hojeYmd = localYmdFromDate(new Date())
    return (
        <PageSection size="sm">
            <PageSectionHeader>
                <PageSectionTitle>Vencimentos</PageSectionTitle>
            </PageSectionHeader>
            <Card padding="none">
                <ItemGroup variant="divided">
                    {itens.map((e) => {
                        const data = fraseDaData(e.tipo, e.ymd, hojeYmd)
                        return (
                            <Item key={`${e.tipo}-${e.cardId}-${e.ymd}`} variant="flush">
                                <ItemContent>
                                    <ItemTitle className={data.atrasada ? "text-destructive" : undefined}>
                                        {data.texto}
                                    </ItemTitle>
                                    <ItemDescription className="truncate">{nomes.get(e.cardId) ?? "Cartão"}</ItemDescription>
                                </ItemContent>
                                <ItemActions>
                                    <MoneyDisplay value={e.valor} className="font-semibold" />
                                </ItemActions>
                            </Item>
                        )
                    })}
                </ItemGroup>
            </Card>
        </PageSection>
    )
}
