"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * O líquido da marca: faixas das paradas `--brand-*` sobre um fundo índigo quase preto, deformadas por
 * um ruído parado, com o grão da marca. Veio do Wrapped 2026 (docs/design/marca/liquido-neon.md).
 *
 * - `current` (a correnteza): faixas diagonais com o fade inteiro entre as cores, o índigo dissolvendo
 *   no fundo em dois passos, e o calor no canto de baixo, à direita. É o cartão Well Finance.
 * - `edge` (a faixa da borda): faixas concêntricas marcadas, duas paradas por cor, saindo da borda
 *   direita, com o núcleo verde a 40% da altura.
 *
 * Preenche o pai (`absolute inset-0`, o raio herdado): quem monta é `relative` e decide a forma. Parado de
 * propósito, e decorativo (`aria-hidden`). O que se lê por cima fica no lado escuro, à esquerda.
 */
export type BrandLiquidVariant = "current" | "edge"

const RAMPA = ["--brand-green", "--brand-amber", "--brand-coral", "--brand-magenta", "--brand-violet", "--brand-indigo"]

/** O mesmo nome dá o mesmo desenho; nomes diferentes, ruídos diferentes. */
export function brandLiquidSeed(seed: string | number): number {
  if (typeof seed === "number") return Math.abs(Math.round(seed)) % 997
  let h = 7
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) % 997
  return h
}

const cor = (token: string) => ({ stopColor: `var(${token})` })
const fundoEm = (p: number) => ({
  stopColor: `color-mix(in oklch, var(--brand-indigo) ${p}%, var(--brand-liquid-base))`,
})

function Correnteza({ id, seed }: { id: string; seed: number }) {
  const cores: [string, number][] = [
    ["--brand-indigo", 0.34],
    ["--brand-violet", 0.46],
    ["--brand-magenta", 0.58],
    ["--brand-coral", 0.7],
    ["--brand-amber", 0.82],
    ["--brand-green", 0.95],
  ]
  return (
    <>
      <defs>
        <linearGradient id={`${id}-g`} gradientUnits="userSpaceOnUse" x1="0" y1="55" x2="317" y2="195">
          <stop offset={0} style={fundoEm(0)} />
          <stop offset={0.12} style={fundoEm(0)} />
          <stop offset={0.22} style={fundoEm(40)} />
          {cores.map(([t, o]) => (
            <stop key={t} offset={o} style={cor(t)} />
          ))}
        </linearGradient>
        <filter id={`${id}-f`} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.014" numOctaves={2} seed={seed} />
          <feDisplacementMap in="SourceGraphic" scale={110} xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation={2} />
        </filter>
      </defs>
      <rect x={-60} y={-60} width={437} height={320} fill={`url(#${id}-g)`} filter={`url(#${id}-f)`} />
    </>
  )
}

function Borda({ id, seed }: { id: string; seed: number }) {
  // Duas paradas por cor, e um vão curto entre elas: as faixas ficam marcadas.
  const offs = [0, 0.09, 0.12, 0.21, 0.25, 0.36, 0.4, 0.52, 0.56, 0.68, 0.72, 0.82]
  return (
    <>
      <defs>
        <radialGradient id={`${id}-g`} gradientUnits="userSpaceOnUse" cx="320" cy="80" r="300">
          {offs.map((o, i) => (
            <stop key={o} offset={o} style={cor(RAMPA[Math.floor(i / 2)]!)} />
          ))}
          <stop offset={0.9} style={fundoEm(0)} />
        </radialGradient>
        <filter id={`${id}-f`} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.007" numOctaves={2} seed={seed} />
          <feDisplacementMap in="SourceGraphic" scale={90} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      <rect x={-50} y={-50} width={417} height={300} fill={`url(#${id}-g)`} filter={`url(#${id}-f)`} />
    </>
  )
}

export type BrandLiquidProps = {
  /** `current`, a correnteza (o padrão), ou `edge`, a faixa da borda. */
  variant?: BrandLiquidVariant
  /** Muda o ruído: dois fundos com sementes diferentes não saem iguais. Um nome ou um número. */
  seed?: string | number
  className?: string
}

export function BrandLiquid({ variant = "current", seed = 0, className }: BrandLiquidProps) {
  const id = React.useId().replace(/:/g, "")
  const s = brandLiquidSeed(seed)
  return (
    <div
      data-slot="brand-liquid"
      data-variant={variant}
      aria-hidden
      className={cn("brand-liquid", className)}
    >
      <svg viewBox="0 0 317 200" preserveAspectRatio="xMidYMid slice">
        {variant === "edge" ? <Borda id={id} seed={s} /> : <Correnteza id={id} seed={s} />}
      </svg>
    </div>
  )
}
