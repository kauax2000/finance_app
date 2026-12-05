"use client"

import { useEffect } from "react"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import { useAuth } from "@/components/providers"
import { useWorkspace } from "@/components/workspace-provider"
import { useNotificationsUi } from "@/components/layout/notifications-ui-provider"
import { NotificationsPanel, prepararNotificacoes } from "@/components/layout/notifications-panel"
import { useIsMobile } from "@/hooks/use-mobile"

export function NotificationsSheet() {
    const { isOpen, close, open, registrarPreparo } = useNotificationsUi()
    const isMobile = useIsMobile()
    const userId = useAuth().user?.id
    const { currentWorkspaceId } = useWorkspace()

    // A busca que o abrir espera: a folha monta já com a lista nova.
    useEffect(() => {
        registrarPreparo(
            userId && currentWorkspaceId ? () => prepararNotificacoes(userId, currentWorkspaceId) : null
        )
        return () => registrarPreparo(null)
    }, [userId, currentWorkspaceId, registrarPreparo])

    return (
        <Sheet
            open={isOpen}
            onOpenChange={(next) => {
                if (next) void open()
                else close()
            }}
        >
            {/* O nome é o título do cabeçalho; não há descrição além dele. */}
            {/* A folha padrão: à direita, flutuante e `sm` (384), sem eixo escrito. */}
            <SheetContent
                fillMobileViewport={isMobile}
                aria-describedby={undefined}
                // A rampa de cima do corpo dobra (48px): com 24 o fio entre duas linhas e o
                // texto ainda cruzavam a base das abas nítidos, como uma quebra. A de baixo
                // fica nos 24 da casa.
                className="[--dialog-body-fade-h:--spacing(12)] [--dialog-body-fade-end-h:--spacing(6)]"
            >
                <NotificationsPanel isActive={isOpen} />
            </SheetContent>
        </Sheet>
    )
}
