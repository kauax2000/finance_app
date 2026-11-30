"use client"

import { Fragment, type ReactNode } from "react"

import { acoesDaAssinatura } from "@/components/subscriptions/subscription-actions"
import { Card } from "@/components/ui/card"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuHeader,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import { ItemGroup } from "@/components/ui/item"
import { MoneyDisplay } from "@/components/ui/money-display"
import { PageSection, PageSectionHeader, PageSectionTitle } from "@/components/ui/page-section"
import { useIsMobile } from "@/hooks/use-mobile"
import { SwipeRow } from "@/lib/swipe-row"
import { agruparAssinaturas, type Ordem } from "@/lib/subscriptions/agenda"
import type { CreditCard, WorkspaceSubscriptionListRow } from "@/lib/supabase"
import { SubscriptionCard } from "./subscription-card"
import { SubscriptionRow } from "./subscription-row"

type Row = WorkspaceSubscriptionListRow

/**
 * A lista da tela (A1): pela próxima cobrança, um cartão por grupo de proximidade
 * com a soma das despesas ao lado do título; pelas outras ordens, uma grade de cartões. O
 * clique direito e o toque longo abrem Editar, Pausar (ou Reativar) e Excluir.
 */
export function SubscriptionAgenda({
  rows,
  cards,
  hojeYmd,
  ordem,
  invertida = false,
  onOpen,
  onEdit,
  onToggleActive,
  onDelete,
}: {
  rows: Row[]
  cards: CreditCard[]
  hojeYmd: string
  ordem: Ordem
  invertida?: boolean
  onOpen: (s: Row) => void
  onEdit: (s: Row) => void
  onToggleActive: (s: Row, ativa: boolean) => void
  onDelete: (s: Row) => void
}) {
  const telefone = useIsMobile()
  const acoes = { onEdit, onToggleActive, onDelete }
  /** O menu de contexto de uma assinatura, em volta da linha ou do cartão. */
  const comMenu = (s: Row, gatilho: ReactNode, desligado = false) => (
    <ContextMenu key={s.id}>
      <ContextMenuTrigger asChild disabled={desligado}>
        {gatilho}
      </ContextMenuTrigger>
      <ContextMenuContent size="lg" header={<ContextMenuHeader title={s.name} />}>
        {acoesDaAssinatura(s, acoes).map((a) => (
          <Fragment key={a.id}>
            {a.id === "excluir" ? <ContextMenuSeparator /> : null}
            <ContextMenuItem variant={a.destrutiva ? "destructive" : undefined} onSelect={a.onSelect}>
              {a.icone}
              {a.rotulo}
            </ContextMenuItem>
          </Fragment>
        ))}
      </ContextMenuContent>
    </ContextMenu>
  )

  const linhas = (itens: Row[]) => (
    <Card padding="none" className="overflow-hidden">
      <ItemGroup variant="divided">
        {itens.map((s) => (
          // No telefone a linha desliza e mostra Editar, Pausar e Excluir, as mesmas do menu de contexto.
          <SwipeRow
            key={s.id}
            row={s}
            label={s.name}
            actions={acoesDaAssinatura(s, acoes).map((a) => ({
              label: a.rotulo,
              icon: a.icone,
              swipeIcon: a.iconeDeslize,
              variant: a.destrutiva ? ("destructive" as const) : undefined,
              onSelect: a.onSelect,
            }))}
          >
            {comMenu(s, <SubscriptionRow subscription={s} cards={cards} hojeYmd={hojeYmd} onOpen={onOpen} />)}
          </SwipeRow>
        ))}
      </ItemGroup>
    </Card>
  )

  const grade = (itens: Row[]) => (
    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
      {itens.map((s) =>
        comMenu(
          s,
          <SubscriptionCard
            subscription={s}
            cards={cards}
            hojeYmd={hojeYmd}
            onOpen={onOpen}
            onEdit={onEdit}
            onToggleActive={onToggleActive}
            onDelete={onDelete}
          />,
          telefone
        )
      )}
    </div>
  )

  return (
    <div className="flex flex-col gap-6">
      {agruparAssinaturas(rows, hojeYmd, ordem, invertida).map((g) =>
        // Plana (criação, nome ou valor): a grade de cartões, sem repetir o nome da tela num título.
        g.id === "todas" ? (
          <div key={g.id}>{grade(g.itens)}</div>
        ) : (
          <PageSection key={g.id} size="sm" className="gap-2">
            <PageSectionHeader
              actions={
                g.soma != null ? (
                  <MoneyDisplay value={g.soma} tone="muted" className="font-semibold" />
                ) : undefined
              }
            >
              <PageSectionTitle className="font-semibold text-muted-foreground">{g.titulo}</PageSectionTitle>
            </PageSectionHeader>
            {linhas(g.itens)}
          </PageSection>
        )
      )}
    </div>
  )
}
