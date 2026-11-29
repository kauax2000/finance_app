import type { ReactNode } from "react"
import { PauseIcon, PencilIcon, PlayIcon, TrashIcon } from "@heroicons/react/16/solid"

import type { WorkspaceSubscriptionListRow } from "@/lib/supabase"

export type AcoesDaAssinatura = {
  onEdit: (s: WorkspaceSubscriptionListRow) => void
  onToggleActive: (s: WorkspaceSubscriptionListRow, ativa: boolean) => void
  onDelete: (s: WorkspaceSubscriptionListRow) => void
}

export type AcaoDaAssinatura = {
  id: "editar" | "alternar" | "excluir"
  rotulo: string
  icone: ReactNode
  destrutiva?: boolean
  onSelect: () => void
}

/** Editar, Pausar (ou Reativar) e Excluir: a lista única do ⋯ do cartão e do menu de contexto. */
export function acoesDaAssinatura(s: WorkspaceSubscriptionListRow, a: AcoesDaAssinatura): AcaoDaAssinatura[] {
  return [
    { id: "editar", rotulo: "Editar", icone: <PencilIcon aria-hidden />, onSelect: () => a.onEdit(s) },
    {
      id: "alternar",
      rotulo: s.is_active ? "Pausar" : "Reativar",
      icone: s.is_active ? <PauseIcon aria-hidden /> : <PlayIcon aria-hidden />,
      onSelect: () => a.onToggleActive(s, !s.is_active),
    },
    { id: "excluir", rotulo: "Excluir", icone: <TrashIcon aria-hidden />, destrutiva: true, onSelect: () => a.onDelete(s) },
  ]
}
