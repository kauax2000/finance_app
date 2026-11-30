import type { ReactNode } from "react"
import { PauseIcon, PencilIcon, PlayIcon, TrashIcon } from "@heroicons/react/16/solid"
import {
  PauseIcon as PauseIcon20,
  PencilIcon as PencilIcon20,
  PlayIcon as PlayIcon20,
  TrashIcon as TrashIcon20,
} from "@heroicons/react/20/solid"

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
  /** O ícone de 20 do deslize da linha (`SwipeRow`). */
  iconeDeslize: ReactNode
  destrutiva?: boolean
  onSelect: () => void
}

/** Editar, Pausar (ou Reativar) e Excluir: a lista única do ⋯ do cartão e do menu de contexto. */
export function acoesDaAssinatura(s: WorkspaceSubscriptionListRow, a: AcoesDaAssinatura): AcaoDaAssinatura[] {
  return [
    { id: "editar", rotulo: "Editar", icone: <PencilIcon aria-hidden />, iconeDeslize: <PencilIcon20 aria-hidden />, onSelect: () => a.onEdit(s) },
    {
      id: "alternar",
      rotulo: s.is_active ? "Pausar" : "Reativar",
      icone: s.is_active ? <PauseIcon aria-hidden /> : <PlayIcon aria-hidden />,
      iconeDeslize: s.is_active ? <PauseIcon20 aria-hidden /> : <PlayIcon20 aria-hidden />,
      onSelect: () => a.onToggleActive(s, !s.is_active),
    },
    { id: "excluir", rotulo: "Excluir", icone: <TrashIcon aria-hidden />, iconeDeslize: <TrashIcon20 aria-hidden />, destrutiva: true, onSelect: () => a.onDelete(s) },
  ]
}
