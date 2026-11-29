import type * as React from "react"
import { ChevronRightIcon, EllipsisVerticalIcon } from "@heroicons/react/16/solid"

import { CategoryIconPreview, normalizeCategoryIcon } from "@/components/categories/category-appearance-fields"
import { acoesDaAssinatura, type AcoesDaAssinatura } from "@/components/subscriptions/subscription-actions"
import { nomeDaAssinatura, TOM_DA_DISTANCIA } from "@/components/subscriptions/subscription-row"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardLink, CardTitle } from "@/components/ui/card"
import { ColorTile } from "@/components/ui/color-tile"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { MoneyDisplay } from "@/components/ui/money-display"
import { dataCurta, dataDaCobranca, distanciaDaCobranca, sufixoDaPeriodicidade } from "@/lib/subscriptions/agenda"
import type { CreditCard, WorkspaceSubscriptionListRow } from "@/lib/supabase"
import { corDaCategoria } from "@/lib/tile-palette"
import { cn } from "@/lib/utils"

/**
 * O cartão da grade de assinaturas, como o de Categorias: o nome abre o detalhe pelo
 * `CardLink` (a película esticada), o cartão realça no cursor com a seta ao lado do
 * nome, e as ações moram no ⋯. Os outros props (os do `ContextMenuTrigger asChild`)
 * vão à raiz do cartão.
 */
export function SubscriptionCard({
  subscription: s,
  hojeYmd,
  onOpen,
  onEdit,
  onToggleActive,
  onDelete,
  // `cards` fica na assinatura da linha, para os dois entrarem no mesmo gatilho.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  cards: _cards,
  ...raiz
}: {
  subscription: WorkspaceSubscriptionListRow
  cards: CreditCard[]
  hojeYmd: string
  onOpen: (s: WorkspaceSubscriptionListRow) => void
} & AcoesDaAssinatura &
  Omit<React.ComponentProps<"div">, "children">) {
  const data = dataDaCobranca(s)
  const distancia = s.is_active ? distanciaDaCobranca(data, hojeYmd) : null
  const receita = s.kind === "income"
  const acoes = acoesDaAssinatura(s, { onEdit, onToggleActive, onDelete })

  return (
    <Card
      {...raiz}
      inactive={!s.is_active}
      className={cn(
        "group h-full hover:border-foreground/20 hover:bg-muted/40 md:active:border-foreground/20 md:active:bg-muted/40",
        raiz.className
      )}
    >
      <CardHeader
        media={
          <ColorTile size="md" color={corDaCategoria(s.category, s.kind)}>
            {s.category ? <CategoryIconPreview name={normalizeCategoryIcon(s.category.icon)} /> : null}
          </ColorTile>
        }
      >
        <CardTitle className="flex min-w-0 items-center gap-1 self-center leading-snug">
          <CardLink asChild>
            <button
              type="button"
              aria-label={nomeDaAssinatura(s, distancia?.texto)}
              className="min-w-0 truncate text-left"
              onClick={() => onOpen(s)}
            >
              {s.name}
            </button>
          </CardLink>
          <ChevronRightIcon
            aria-hidden
            className="size-4 shrink-0 text-muted-foreground opacity-0 transition-[opacity,translate,color] duration-(--duration-fast) group-hover:translate-x-0.5 group-hover:text-foreground group-hover:opacity-100 group-active:translate-x-0.5 group-active:text-foreground group-active:opacity-100 group-focus-within:translate-x-0.5 group-focus-within:text-foreground group-focus-within:opacity-100 max-md:hidden"
          />
          {receita ? (
            <Badge tone="income" size="sm">
              Receita
            </Badge>
          ) : null}
        </CardTitle>
        <CardAction>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="tertiary"
                size="icon-md"
                // No cursor o ⋯ só aparece com ele sobre o cartão (o teclado o acha pelo foco); no toque fica sempre à vista.
                className={cn(
                  "text-muted-foreground hover:text-foreground active:text-foreground",
                  "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 data-[state=open]:opacity-100 pointer-coarse:opacity-100"
                )}
                aria-label={`Opções da assinatura ${s.name}`}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <EllipsisVerticalIcon aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" size="sm">
              {acoes.map((a) => (
                <DropdownMenuItem key={a.id} variant={a.destrutiva ? "destructive" : undefined} onSelect={a.onSelect}>
                  {a.icone}
                  {a.rotulo}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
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
    </Card>
  )
}
