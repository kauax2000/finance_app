import { ChartBars, type ChartConfig } from "@/components/ui/chart"
import { Muted } from "@/components/ui/typography"
import { currencyBRL } from "@/lib/formatters"
import { mudancaDePreco, rotulosDasBarras } from "@/lib/subscriptions/agenda"
import { compareYmd } from "@/lib/transaction-date"
import { tileColorFor, tileVividColor } from "@/lib/tile-palette"

type Cobranca = { amount: number; date: string }

const CONFIG = { valor: { label: "Valor", color: "var(--muted)" } } satisfies ChartConfig

/**
 * As últimas cobranças da assinatura em barras (D2): até 6, da mais antiga à mais
 * recente, a mais recente na cor da categoria (a do ladrilho), e a próxima
 * tracejada (`partial`). Embaixo, a frase da mudança de preço entre as mostradas.
 */
export function SubscriptionChargesChart({
    cobrancas,
    proxima,
    cor,
}: {
    cobrancas: Cobranca[]
    proxima: Cobranca | null
    cor: string
}) {
    const ultimas = [...cobrancas].sort((a, b) => compareYmd(a.date, b.date)).slice(-6)
    const barras = proxima ? [...ultimas, proxima] : ultimas
    const rotulos = rotulosDasBarras(barras.map((c) => c.date.slice(0, 10)))
    const data = barras.map((c, i) => ({ x: rotulos[i], valor: c.amount }))
    const recente = ultimas.length ? rotulos[ultimas.length - 1] : null
    const frase = mudancaDePreco(ultimas)

    return (
        <div className="flex flex-col gap-2">
            <ChartBars
                config={CONFIG}
                data={data}
                x="x"
                format="currency"
                selected={recente}
                selectedColor={tileVividColor(tileColorFor(cor) ?? cor)}
                partial={proxima ? [rotulos.at(-1)!] : undefined}
                yAxis={false}
                grid={false}
                barMax={48}
                aspect="auto"
                label={`Últimas cobranças: ${data
                    .map((d, i) => `${proxima && i === data.length - 1 ? "próxima, " : ""}${d.x} ${currencyBRL(d.valor)}`)
                    .join(", ")}`}
                className="h-28 w-full"
            />
            {frase ? <Muted className="text-warning-muted-foreground">{frase}</Muted> : null}
        </div>
    )
}
