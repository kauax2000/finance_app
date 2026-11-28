"use client"

import { PauseIcon, PencilIcon, PlayIcon, TrashIcon } from "@heroicons/react/16/solid"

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
import { agruparAssinaturas, type Ordem } from "@/lib/subscriptions/agenda"
import type { CreditCard, WorkspaceSubscriptionListRow } from "@/lib/supabase"
import { SubscriptionRow } from "./subscription-row"

type Row = WorkspaceSubscriptionListRow

/**
 * A lista da tela (A1): pela próxima cobrança, um cartão por grupo de proximidade
 * com a soma das despesas ao lado do título; por nome ou valor, um cartão só. O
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
  const linhas = (itens: Row[]) => (
    <Card padding="none" className="overflow-hidden">
      <ItemGroup variant="divided">
        {itens.map((s) => (
          <ContextMenu key={s.id}>
            <ContextMenuTrigger asChild>
              <SubscriptionRow subscription={s} cards={cards} hojeYmd={hojeYmd} onOpen={onOpen} />
            </ContextMenuTrigger>
            <ContextMenuContent size="lg" header={<ContextMenuHeader title={s.name} />}>
              <ContextMenuItem onSelect={() => onEdit(s)}>
                <PencilIcon aria-hidden />
                Editar
              </ContextMenuItem>
              <ContextMenuItem onSelect={() => onToggleActive(s, !s.is_active)}>
                {s.is_active ? <PauseIcon aria-hidden /> : <PlayIcon aria-hidden />}
                {s.is_active ? "Pausar" : "Reativar"}
              </ContextMenuItem>
              <ContextMenuSeparator />
              <ContextMenuItem variant="destructive" onSelect={() => onDelete(s)}>
                <TrashIcon aria-hidden />
                Excluir
              </ContextMenuItem>
            </ContextMenuContent>
          </ContextMenu>
        ))}
      </ItemGroup>
    </Card>
  )

  return (
    <div className="flex flex-col gap-6">
      {agruparAssinaturas(rows, hojeYmd, ordem, invertida).map((g) =>
        // Plana (nome ou valor): o cartão só, sem repetir o nome da tela num título.
        g.id === "todas" ? (
          <div key={g.id}>{linhas(g.itens)}</div>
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
