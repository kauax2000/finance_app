import type * as React from "react"

import { CategoryIconPreview, normalizeCategoryIcon } from "@/components/categories/category-appearance-fields"
import { Badge } from "@/components/ui/badge"
import { ColorTile } from "@/components/ui/color-tile"
import { DateTile } from "@/components/ui/date-tile"
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item"
import { MoneyDisplay } from "@/components/ui/money-display"
import { currencyBRL } from "@/lib/formatters"
import { dataDaCobranca, distanciaDaCobranca, legendaDaLinha } from "@/lib/subscriptions/agenda"
import type { CreditCard, WorkspaceSubscriptionListRow } from "@/lib/supabase"
import { corDaCategoria } from "@/lib/tile-palette"
import { cn } from "@/lib/utils"

// Tabela por extenso: classe montada em tempo de execução não chega ao CSS.
const TOM_DA_DISTANCIA = {
  neutro: "text-muted-foreground",
  perto: "text-warning-muted-foreground",
  atrasada: "text-destructive",
} as const

/**
 * A linha da agenda (A1): a folhinha da próxima cobrança, o ladrilho da categoria
 * (só do `md` para cima), nome sobre "periodicidade · forma", e o valor sobre a
 * distância. A linha inteira é o botão que abre o detalhe. Os outros props (os do
 * `ContextMenuTrigger asChild`) vão ao botão.
 */
export function SubscriptionRow({
  subscription: s,
  cards,
  hojeYmd,
  onOpen,
  ...botao
}: {
  subscription: WorkspaceSubscriptionListRow
  cards: CreditCard[]
  hojeYmd: string
  onOpen: (s: WorkspaceSubscriptionListRow) => void
} & Omit<React.ComponentProps<"button">, "children">) {
  const data = dataDaCobranca(s)
  const distancia = s.is_active ? distanciaDaCobranca(data, hojeYmd) : null
  const receita = s.kind === "income"
  const nome = [
    s.name,
    `${receita ? "receita de " : ""}${currencyBRL(s.amount)}`,
    distancia?.texto || (s.is_active ? null : "pausada"),
  ]
    .filter(Boolean)
    .join(", ")

  return (
    <Item variant="flush" size="md" interactive inactive={!s.is_active} asChild>
      <button type="button" {...botao} aria-label={nome} onClick={(e) => {
          botao.onClick?.(e)
          if (!e.defaultPrevented) onOpen(s)
        }}>
        {data ? <DateTile date={data} tone={distancia?.tom === "atrasada" ? "overdue" : "default"} /> : null}
        <ColorTile size="lg" color={corDaCategoria(s.category, s.kind)} className="hidden md:flex">
          {s.category ? <CategoryIconPreview name={normalizeCategoryIcon(s.category.icon)} /> : null}
        </ColorTile>
        <ItemContent>
          <ItemTitle>
            <span className="min-w-0 truncate">{s.name}</span>
            {receita ? (
              <Badge tone="income" size="sm">
                Receita
              </Badge>
            ) : null}
          </ItemTitle>
          <ItemDescription className="truncate">{legendaDaLinha(s, cards)}</ItemDescription>
        </ItemContent>
        <ItemContent className="items-end text-end">
          <MoneyDisplay
            value={s.amount}
            signed={receita}
            tone={receita ? "income" : "default"}
            className="font-medium"
          />
          {distancia?.texto ? (
            <span className={cn("text-xs", TOM_DA_DISTANCIA[distancia.tom])}>{distancia.texto}</span>
          ) : null}
        </ItemContent>
      </button>
    </Item>
  )
}
