import { coresDoCartao } from "@/lib/cartoes-catalogo"
import { TILE_PALETTE } from "@/lib/tile-palette"

/** Matiz, saturação e claridade (HSL) de `#rrggbb` ou de `hsl(h s% l%)`; outra forma, `null`. */
function hsl(cor: string): [number, number, number] | null {
  const m = /^hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\)$/.exec(cor)
  if (m) return [Number(m[1]), Number(m[2]) / 100, Number(m[3]) / 100]
  if (!/^#[0-9a-f]{6}$/i.test(cor)) return null
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16) / 255)
  const mx = Math.max(r, g, b)
  const mn = Math.min(r, g, b)
  const l = (mx + mn) / 2
  if (mx === mn) return [0, 0, l]
  const d = mx - mn
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn)
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, s, l]
}

const distancia = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b))
const PARADAS = TILE_PALETTE.map((p) => ({ hex: p.hex, matiz: hsl(p.hex)![0] }))

/**
 * A cor do ladrilho de um cartão: a parada da paleta dos ladrilhos (`TILE_PALETTE`) mais perto,
 * pelo matiz, da cor principal do rosto dele (`coresDoCartao(nome).c1`). O Nubank Ultravioleta
 * cai no violeta. Cartão preto ou grafite (pouca saturação ou muito escuro, como o Bradesco
 * Infinity) não tem matiz: `null`, o cinza neutro do `ColorTile`. O Well Finance, sem banco,
 * fica no violeta da marca.
 */
export function corDoCartao(nome: string): string | null {
  const cores = coresDoCartao(nome)
  if (cores.well) return TILE_PALETTE.find((p) => p.nome === "violeta")!.hex
  const c = hsl(cores.c1)
  if (!c || c[1] < 0.15 || c[2] < 0.12) return null
  return PARADAS.reduce((a, b) => (distancia(b.matiz, c[0]) < distancia(a.matiz, c[0]) ? b : a)).hex
}
