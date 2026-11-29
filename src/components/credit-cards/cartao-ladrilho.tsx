import { CreditCardIcon as CreditCardMini } from "@heroicons/react/20/solid"
import { CreditCardIcon as CreditCardMicro } from "@heroicons/react/16/solid"

import { ColorTile } from "@/components/ui/color-tile"
import { corDoCartao } from "@/lib/cor-do-cartao"
import type { CreditCard } from "@/lib/supabase"

/** O ladrilho do cartão: a cor dele pela posição na carteira, com o ícone de cartão. */
export function CartaoLadrilho({
  cartaoId,
  cartoes,
  size = "md",
  className,
}: {
  cartaoId: string
  cartoes: Pick<CreditCard, "id" | "created_at">[]
  size?: "xs" | "md"
  className?: string
}) {
  const Icone = size === "xs" ? CreditCardMicro : CreditCardMini
  return (
    <ColorTile aria-hidden size={size} color={corDoCartao(cartaoId, cartoes)} className={className}>
      <Icone />
    </ColorTile>
  )
}
