import type * as React from "react"

import { CategoryIconPreview, normalizeCategoryIcon } from "@/components/categories/category-appearance-fields"
import { subscriptionBillingIntervalLabel } from "@/components/subscriptions/subscription-form-shared"
import { Badge } from "@/components/ui/badge"
import { ColorTile } from "@/components/ui/color-tile"
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item"
import { MoneyDisplay } from "@/components/ui/money-display"
import { currencyBRL } from "@/lib/formatters"
import { dataComDia, dataCurta, dataDaCobranca, distanciaDaCobranca, legendaCurta } from "@/lib/subscriptions/agenda"
import type { CreditCard, WorkspaceSubscriptionListRow } from "@/lib/supabase"
import { corDaCategoria } from "@/lib/tile-palette"
import { cn } from "@/lib/utils"

// Tabela por extenso: classe montada em tempo de execução não chega ao CSS.
export const TOM_DA_DISTANCIA = {
  neutro: "text-muted-foreground",
  perto: "text-warning-muted-foreground",
  atrasada: "text-destructive",
} as const

/** O nome acessível da assinatura (a linha e o cartão leem o mesmo). */
export function nomeDaAssinatura(s: WorkspaceSubscriptionListRow, distanciaTexto?: string | null) {
  return [
    s.name,
    `${s.kind === "income" ? "receita de " : ""}${currencyBRL(s.amount)}`,
    distanciaTexto || (s.is_active ? null : "pausada"),
  ]
    .filter(Boolean)
    .join(", ")
}

/**
 * A linha da agenda (L1c/L1). Do `md` para cima, uma linha em colunas fixas: data
 * curta, ladrilho, nome, periodicidade (só do `lg`, para o nome caber com a barra
 * lateral aberta), distância e valor. No telefone, o ladrilho, nome sobre
 * "periodicidade · forma" e o valor sobre "dia, data · distância" (atrasada, só a
 * distância). A
 * linha inteira é o botão que abre o detalhe. Os outros props (os do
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
  const atrasada = distancia?.tom === "atrasada"
  const receita = s.kind === "income"
  const nome = nomeDaAssinatura(s, distancia?.texto)

  return (
    <Item variant="flush" size="md" interactive inactive={!s.is_active} asChild>
      <button type="button" {...botao} aria-label={nome} onClick={(e) => {
          botao.onClick?.(e)
          if (!e.defaultPrevented) onOpen(s)
        }}>
        <span className="hidden w-14 shrink-0 text-sm font-medium nums md:block">{dataCurta(data)}</span>
        <ColorTile size="md" color={corDaCategoria(s.category, s.kind)}>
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
          <ItemDescription className="truncate md:hidden">{legendaCurta(s, cards)}</ItemDescription>
        </ItemContent>
        <span className="hidden w-24 shrink-0 text-sm text-muted-foreground lg:block">
          {subscriptionBillingIntervalLabel(s.billing_interval)}
        </span>
        <span className={cn("hidden w-36 shrink-0 whitespace-nowrap text-sm md:block", distancia && TOM_DA_DISTANCIA[distancia.tom])}>
          {distancia?.texto}
        </span>
        <ItemContent className="flex-none items-end text-end md:w-28">
          <MoneyDisplay
            value={s.amount}
            signed={receita}
            tone={receita ? "income" : "default"}
            className="font-medium"
          />
          <span className="text-xs text-muted-foreground md:hidden">
            {/* Atrasada, a distância já diz tudo: a data apertaria o nome. */}
            {atrasada ? null : dataComDia(data)}
            {distancia?.texto ? (
              <>
                {atrasada ? null : " · "}
                <span className={TOM_DA_DISTANCIA[distancia.tom]}>{distancia.texto}</span>
              </>
            ) : null}
          </span>
        </ItemContent>
      </button>
    </Item>
  )
}
