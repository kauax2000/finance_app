import type { CreditCard } from "@/lib/supabase"
import { TILE_PALETTE } from "@/lib/tile-palette"

/**
 * A cor de um cartão: a posição dele entre todos os da carteira (ativos e
 * inativos), por `created_at` e depois `id`, módulo as oito paradas da marca.
 * Cartão ausente da lista cai na primeira parada.
 */
export function corDoCartao(
  cartaoId: string,
  cartoes: Pick<CreditCard, "id" | "created_at">[]
): string {
  const ordem = [...cartoes].sort(
    (a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id)
  )
  const i = Math.max(0, ordem.findIndex((c) => c.id === cartaoId))
  return TILE_PALETTE[i % TILE_PALETTE.length].hex
}
