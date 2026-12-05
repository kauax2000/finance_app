import { CreditCardIcon } from "@heroicons/react/16/solid"

import { ColorTile } from "@/components/ui/color-tile"
import { corDoCartao } from "@/lib/cor-do-cartao"

/** O ladrilho do cartão: a parada da paleta mais perto da cor do rosto dele (cinza no cartão preto). */
export function CartaoLadrilho({
  nome,
  size = "md",
  className,
}: {
  nome: string
  size?: "xs" | "md"
  className?: string
}) {
  return (
    <ColorTile aria-hidden size={size} color={corDoCartao(nome)} className={className}>
      <CreditCardIcon />
    </ColorTile>
  )
}
