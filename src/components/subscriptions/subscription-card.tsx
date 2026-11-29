import type * as React from "react"

import { CategoryIconPreview, normalizeCategoryIcon } from "@/components/categories/category-appearance-fields"
import { nomeDaAssinatura, TOM_DA_DISTANCIA } from "@/components/subscriptions/subscription-row"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { ColorTile } from "@/components/ui/color-tile"
import { MoneyDisplay } from "@/components/ui/money-display"
import { dataCurta, dataDaCobranca, distanciaDaCobranca, sufixoDaPeriodicidade } from "@/lib/subscriptions/agenda"
import type { CreditCard, WorkspaceSubscriptionListRow } from "@/lib/supabase"
import { corDaCategoria } from "@/lib/tile-palette"
import { cn } from "@/lib/utils"

/**
 * O cartão da grade de assinaturas: ladrilho e nome, valor com a periodicidade,
 * e no pé a data e a distância da cobrança. O cartão inteiro é o botão que abre
 * o detalhe; os outros props (os do `ContextMenuTrigger asChild`) vão a ele.
 */
export function SubscriptionCard({
  subscription: s,
  hojeYmd,
  onOpen,
  // `cards` fica na assinatura da linha, para os dois entrarem no mesmo gatilho.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  cards: _cards,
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

  return (
    <Card interactive inactive={!s.is_active} asChild>
      <button
        type="button"
        {...botao}
        aria-label={nomeDaAssinatura(s, distancia?.texto)}
        className={cn("w-full text-left", botao.className)}
        onClick={(e) => {
          botao.onClick?.(e)
          if (!e.defaultPrevented) onOpen(s)
        }}
      >
        <CardContent className="flex flex-col gap-3">
          <span className="flex min-w-0 items-center gap-3">
            <ColorTile size="md" color={corDaCategoria(s.category, s.kind)}>
              {s.category ? <CategoryIconPreview name={normalizeCategoryIcon(s.category.icon)} /> : null}
            </ColorTile>
            <span className="min-w-0 truncate font-medium">{s.name}</span>
            {receita ? (
              <Badge tone="income" size="sm">
                Receita
              </Badge>
            ) : null}
          </span>
          <span className="flex items-baseline gap-1">
            <MoneyDisplay
              value={s.amount}
              signed={receita}
              tone={receita ? "income" : "default"}
              className="text-xl font-semibold"
            />
            <span className="text-sm text-muted-foreground">{sufixoDaPeriodicidade(s.billing_interval)}</span>
          </span>
          <span className="flex items-center justify-between gap-2 text-sm">
            <span className="nums text-muted-foreground">{dataCurta(data)}</span>
            {s.is_active ? (
              <span className={cn("whitespace-nowrap", distancia && TOM_DA_DISTANCIA[distancia.tom])}>{distancia?.texto}</span>
            ) : (
              <span className="text-muted-foreground">Pausada</span>
            )}
          </span>
        </CardContent>
      </button>
    </Card>
  )
}
