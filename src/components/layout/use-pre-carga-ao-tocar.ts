"use client"

import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { prefetchNavRouteHref } from "@/components/layout/sidebar-route-prefetch"
import { useAuth } from "@/components/providers"
import { useWorkspace } from "@/components/workspace-provider"
import { criarPreCargaAoTocar } from "@/components/layout/pre-carga-ao-tocar"

/**
 * O `prefetchNavRouteHref` da barra lateral do desktop, para o telefone: chamado
 * no `pointerdown` e no foco de um link (no dedo não há `mouseenter`). Só busca
 * o dado; a navegação continua no clique.
 */
export function usePreCargaAoTocar(): (href: string) => void {
    const queryClient = useQueryClient()
    const { currentWorkspaceId } = useWorkspace()
    const { user } = useAuth()
    const atual = React.useRef({ queryClient, currentWorkspaceId, user })
    React.useEffect(() => {
        atual.current = { queryClient, currentWorkspaceId, user }
    })
    const [preCarregar] = React.useState(() =>
        criarPreCargaAoTocar((href) => {
            const { queryClient: qc, currentWorkspaceId: ws, user: u } = atual.current
            if (!ws) return false
            prefetchNavRouteHref(qc, ws, href, u)
            return true
        }),
    )
    return preCarregar
}
