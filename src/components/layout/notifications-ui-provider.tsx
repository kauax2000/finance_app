"use client"

import {
    createContext,
    Suspense,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react"
import { unreadAfterDelta } from "@/lib/unread-count"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

export type NotificationsUiContextValue = {
    open: () => Promise<void>
    close: () => void
    toggle: () => void
    isOpen: boolean
    /** A lista está sendo buscada antes de a folha abrir. */
    abrindo: boolean
    /** Quem desenha a folha registra a busca que roda antes de abrir. */
    registrarPreparo: (preparar: (() => Promise<void>) | null) => void
    unreadCount: number
    setUnreadCount: (n: number) => void
    adjustUnreadCount: (delta: number) => void
    /** Increment to trigger unread badge refresh in the bell. */
    invalidateUnreadBadge: () => void
    badgeNonce: number
}

/** O teto da espera antes de abrir: com a rede lenta, abre com a guardada e a busca corrige. */
const TETO_DO_PREPARO_MS = 1200

const NotificationsUiContext = createContext<NotificationsUiContextValue | null>(null)

function NotificationsQuerySyncInner() {
    const searchParams = useSearchParams()
    const router = useRouter()
    const pathname = usePathname()
    const { open } = useNotificationsUi()

    useEffect(() => {
        if (searchParams.get("notifications") !== "1") return
        void open()
        const next = new URLSearchParams(searchParams.toString())
        next.delete("notifications")
        const q = next.toString()
        router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false })
    }, [searchParams, pathname, router, open])

    return null
}

export function NotificationsUiProvider({ children }: { children: ReactNode }) {
    const [isOpen, setIsOpen] = useState(false)
    const [unreadCount, setUnreadCount] = useState(0)
    const [badgeNonce, setBadgeNonce] = useState(0)

    const [abrindo, setAbrindo] = useState(false)
    const prepararRef = useRef<(() => Promise<void>) | null>(null)
    const abrindoRef = useRef(false)
    const isOpenRef = useRef(false)
    isOpenRef.current = isOpen
    const registrarPreparo = useCallback((preparar: (() => Promise<void>) | null) => {
        prepararRef.current = preparar
    }, [])

    // Primeiro a lista, depois a folha: ela abre já atualizada (05/12/2026).
    const open = useCallback(async () => {
        if (isOpenRef.current || abrindoRef.current) return
        abrindoRef.current = true
        setAbrindo(true)
        try {
            const preparar = prepararRef.current
            if (preparar) {
                await Promise.race([
                    preparar().catch(() => undefined),
                    new Promise((r) => setTimeout(r, TETO_DO_PREPARO_MS)),
                ])
            }
        } finally {
            abrindoRef.current = false
            setAbrindo(false)
        }
        setIsOpen(true)
    }, [])
    const close = useCallback(() => setIsOpen(false), [])
    const toggle = useCallback(() => {
        if (isOpenRef.current) setIsOpen(false)
        else void open()
    }, [open])
    const adjustUnreadCount = useCallback((delta: number) => {
        setUnreadCount((cur) => unreadAfterDelta(cur, delta))
    }, [])
    const invalidateUnreadBadge = useCallback(() => setBadgeNonce((n) => n + 1), [])

    const value = useMemo<NotificationsUiContextValue>(
        () => ({
            open,
            close,
            toggle,
            isOpen,
            abrindo,
            registrarPreparo,
            unreadCount,
            setUnreadCount,
            adjustUnreadCount,
            invalidateUnreadBadge,
            badgeNonce,
        }),
        [
            open,
            close,
            toggle,
            isOpen,
            abrindo,
            registrarPreparo,
            unreadCount,
            setUnreadCount,
            adjustUnreadCount,
            invalidateUnreadBadge,
            badgeNonce,
        ]
    )

    return (
        <NotificationsUiContext.Provider value={value}>
            <Suspense fallback={null}>
                <NotificationsQuerySyncInner />
            </Suspense>
            {children}
        </NotificationsUiContext.Provider>
    )
}

export function useNotificationsUi(): NotificationsUiContextValue {
    const ctx = useContext(NotificationsUiContext)
    if (!ctx) {
        throw new Error("useNotificationsUi must be used within NotificationsUiProvider")
    }
    return ctx
}
