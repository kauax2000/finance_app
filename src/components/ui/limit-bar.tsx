import * as React from "react"

import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton"
import { currencyBRL } from "@/lib/formatters"
import { cn } from "@/lib/utils"

/**
 * A barra do limite de um cartão: do que o limite é feito — a fatura fechada a
 * pagar (âmbar, o `--warning`), a aberta (a tinta do texto) e as parcelas
 * futuras (tracejadas) — e quanto sobra, "R$ X disponível de R$ Y". O trilho
 * é o limite inteiro; o que fica vazio é o disponível
 * (`docs/design/cartoes/layout-opcoes-6.html`).
 *
 * `ChartSplit` divide um total entre as partes (não sobra trilho vazio, e a cor
 * é chapada, sem tracejado); `Progress` desenha um preenchimento só. Por isso
 * a peça própria.
 */

export type LimitBarSegments = { fechada: number; aberta: number; parcelas: number }

const ORDEM = ["fechada", "aberta", "parcelas"] as const

const NOMES: Record<keyof LimitBarSegments, string> = {
  fechada: "fechada a pagar",
  aberta: "aberta",
  parcelas: "parcelas",
}

/** A tabela por extenso (classe montada não chega ao CSS). O tracejado é a tinta apagada a 135°, como a referência do `ChartSplitCompare`. */
const TINTAS: Record<keyof LimitBarSegments, string> = {
  fechada: "bg-warning",
  aberta: "bg-foreground/60",
  parcelas: "bg-[repeating-linear-gradient(135deg,var(--muted-foreground)_0_3px,transparent_3px_6px)]",
}

const ALTURAS = { sm: "h-1.5", md: "h-2" } as const

/** A largura de cada trecho, em % do trilho com uma casa: acima do limite, os trechos param no fim do trilho, na ordem fechada → aberta → parcelas. */
export function larguraDosTrechos(segments: LimitBarSegments, limite: number): LimitBarSegments {
  let sobra = 100
  const out = { fechada: 0, aberta: 0, parcelas: 0 }
  for (const k of ORDEM) {
    const pct = limite > 0 ? Math.max(0, (segments[k] / limite) * 100) : 0
    out[k] = Math.round(Math.min(pct, sobra) * 10) / 10
    sobra = Math.max(0, sobra - out[k])
  }
  return out
}

type LimitBarProps = Omit<React.ComponentProps<"div">, "children"> & {
  segments: LimitBarSegments
  limite: number
  disponivel: number
  /** `sm` é a barra fina (6px) da legenda de um cartão na grade; `md` (8px) a do detalhe. */
  size?: "sm" | "md"
  /** A legenda dos três trechos, embaixo. */
  legend?: boolean
  /** O nome da barra; o texto alternativo soma a ele o disponível e os três valores. */
  "aria-label"?: string
}

function LimitBar({
  segments,
  limite,
  disponivel,
  size = "md",
  legend = true,
  "aria-label": nome = "Limite",
  className,
  ...props
}: LimitBarProps) {
  const larguras = larguraDosTrechos(segments, limite)
  const passou = disponivel < 0
  const resumo = passou
    ? `${currencyBRL(-disponivel)} acima do limite de ${currencyBRL(limite)}`
    : `${currencyBRL(disponivel)} disponível de ${currencyBRL(limite)}`
  const textoAlternativo = `${nome}: ${resumo}. Fechada a pagar ${currencyBRL(segments.fechada)}, aberta ${currencyBRL(segments.aberta)}, parcelas ${currencyBRL(segments.parcelas)}`

  return (
    <div data-slot="limit-bar" data-size={size} className={cn("flex w-full flex-col gap-1.5", className)} {...props}>
      <div
        role="img"
        aria-label={textoAlternativo}
        data-slot="limit-bar-track"
        className={cn("flex w-full gap-0.5 overflow-hidden rounded-full bg-input-fill", ALTURAS[size])}
      >
        {ORDEM.map((k) =>
          larguras[k] > 0 ? (
            <span key={k} data-slot={`limit-bar-${k}`} className={cn("h-full shrink-0", TINTAS[k])} style={{ width: `${larguras[k]}%` }} />
          ) : null
        )}
      </div>
      <p aria-hidden data-slot="limit-bar-text" className="flex items-baseline justify-between gap-3 text-sm">
        {passou ? (
          <span className="nums font-medium text-destructive">{currencyBRL(-disponivel)} acima do limite</span>
        ) : (
          <span className="nums font-medium text-foreground">{currencyBRL(disponivel)} disponível</span>
        )}
        <span className="nums text-muted-foreground">de {currencyBRL(limite)}</span>
      </p>
      {legend ? (
        <ul aria-hidden data-slot="limit-bar-legend" className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {ORDEM.map((k) => (
            <li key={k} data-slot="limit-bar-legend-item" className="flex items-center gap-1">
              <span className={cn("size-2 shrink-0 rounded-tile", TINTAS[k])} />
              {NOMES[k]}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

/** A barra esperando: o trilho e a linha do texto. `group={false}` dentro de um esqueleto de página. */
function LimitBarSkeleton({ legend = true, group = true, className }: { legend?: boolean; group?: boolean; className?: string }) {
  const ossos = (
    <div data-slot="limit-bar-skeleton" aria-hidden className={cn("flex w-full flex-col gap-1.5", className)}>
      <Skeleton shape="pill" className="h-2 w-full" />
      <div className="flex justify-between gap-3">
        <Skeleton shape="text" className="w-32" />
        <Skeleton shape="text" className="w-20" />
      </div>
      {legend ? <Skeleton shape="text" className="w-48" /> : null}
    </div>
  )
  return group ? <SkeletonGroup label="Carregando o limite…">{ossos}</SkeletonGroup> : ossos
}

export { LimitBar, LimitBarSkeleton }
