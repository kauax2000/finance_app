import { ChartBars, type ChartConfig } from "@/components/ui/chart"
import { currencyBRL } from "@/lib/formatters"
import { fraseDaFalta, mudancaDePreco, rotulosDasBarras } from "@/lib/subscriptions/agenda"
import { compareYmd } from "@/lib/transaction-date"
import { tileColorFor, tileVividColor } from "@/lib/tile-palette"

type Cobranca = { amount: number; date: string }

/**
 * As últimas cobranças da assinatura em barras (B2): até 6, da mais antiga à mais
 * recente. Todas na cor da categoria mais clara; a última paga na cor cheia do
 * ladrilho, com o valor escrito. O mês que faltou entra com o valor esperado só
 * para ter altura, tracejado (`partial`). Embaixo, a frase da falta (aviso) e a
 * mudança de preço entre as cobranças mostradas.
 */
export function SubscriptionChargesChart({
    cobrancas,
    faltas,
    valorEsperado,
    cor,
}: {
    cobrancas: Cobranca[]
    faltas: string[]
    valorEsperado: number
    cor: string
}) {
    const viva = tileVividColor(tileColorFor(cor) ?? cor)
    const config = {
        valor: { label: "Valor", color: `color-mix(in oklab, ${viva} 40%, transparent)` },
    } satisfies ChartConfig

    const ordenadas = [...cobrancas].sort((a, b) => compareYmd(a.date, b.date))
    const entradas = [
        ...ordenadas.map((c) => ({ ...c, falta: false })),
        ...faltas.map((date) => ({ amount: valorEsperado, date, falta: true })),
    ]
        .sort((a, b) => compareYmd(a.date, b.date))
        .slice(-6)
    const rotulos = rotulosDasBarras(entradas.map((e) => e.date.slice(0, 10)))
    const data = entradas.map((e, i) => ({ x: rotulos[i], valor: e.amount }))
    const rotulosDasFaltas = rotulos.filter((_, i) => entradas[i].falta)
    const ultimaPaga = entradas.findLastIndex((e) => !e.falta)
    const mostradas = ordenadas.filter((c) => entradas.some((e) => !e.falta && e.date === c.date))

    // Só as faltas que ganharam barra: a frase nunca cita um mês fora do gráfico.
    const falta = fraseDaFalta(entradas.filter((e) => e.falta).map((e) => e.date))
    const mudanca = mudancaDePreco(mostradas)
    const mudancaTexto = mudanca && falta ? mudanca.charAt(0).toLowerCase() + mudanca.slice(1) : mudanca

    return (
        <div className="flex flex-col gap-2">
            <ChartBars
                config={config}
                data={data}
                x="x"
                format="currency"
                selected={ultimaPaga >= 0 ? rotulos[ultimaPaga] : null}
                selectedColor={viva}
                valueLabels="selected"
                partial={rotulosDasFaltas.length ? rotulosDasFaltas : undefined}
                yAxis={false}
                grid={false}
                barMax={48}
                tooltip={false}
                aspect="auto"
                label={`Últimas cobranças: ${entradas
                    .map((e, i) => (e.falta ? `${rotulos[i]} sem cobrança` : `${rotulos[i]} ${currencyBRL(e.amount)}`))
                    .join(", ")}`}
                className="h-28 w-full"
            />
            {falta || mudanca ? (
                <p className="px-4 pb-3 text-sm">
                    {falta ? <span className="text-warning-muted-foreground">{falta}</span> : null}
                    {falta && mudanca ? " · " : null}
                    {mudancaTexto ? <span className="text-muted-foreground">{mudancaTexto}</span> : null}
                </p>
            ) : null}
        </div>
    )
}
