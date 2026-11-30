"use client"

import { useEffect, useState, type ReactNode } from "react"
import { QueryCache, QueryClient, useQueryClient } from "@tanstack/react-query"
import { toastError } from "@/lib/toast"
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client"
import { createFinanceQueryPersister } from "@/lib/queries/idb-persister"
import { PERSIST_BUSTER, shouldPersistQuery } from "@/lib/queries/persist"

const MAX_AGE_MS = 24 * 60 * 60 * 1000

function createQueryClient() {
    return new QueryClient({
        // Uma consulta que falha avisa. Antes os bundles trocavam erro por lista
        // vazia e a tela mostrava zero calada; agora eles lançam, e é daqui que a
        // pessoa fica sabendo. Offline fica quieto (o dado vem do cache), e quem já
        // mostra o erro na própria tela marca `meta: { errorToast: false }`.
        queryCache: new QueryCache({
            onError: (error, query) => {
                if (query.meta?.errorToast === false) return
                // Pré-carregamento em segundo plano (ninguém na tela olha a consulta)
                // falha calado: a tela que a usar busca de novo e avisa ali.
                if (query.getObserversCount() === 0) return
                if (typeof navigator !== "undefined" && !navigator.onLine) return
                // Repetidos viram ×2, ×3 na mesma bolha (lib/toast).
                toastError(
                    error instanceof Error && error.message
                        ? error.message
                        : "Não foi possível carregar os dados"
                )
            },
        }),
        defaultOptions: {
            queries: {
                staleTime: 60_000,
                gcTime: MAX_AGE_MS,
                refetchOnWindowFocus: false,
                refetchOnReconnect: "always",
                retry: 1,
            },
        },
    })
}

/** O app volta ao primeiro plano depois de um tempo escondido: as consultas à vista se refazem, sem a pessoa pedir. */
const ESCONDIDO_MINIMO_MS = 60_000

function RevalidarAoVoltar() {
    const qc = useQueryClient()
    useEffect(() => {
        let saiu = 0
        const aoMudar = () => {
            if (document.visibilityState === "hidden") saiu = Date.now()
            else if (saiu && Date.now() - saiu > ESCONDIDO_MINIMO_MS && navigator.onLine) void qc.invalidateQueries()
        }
        document.addEventListener("visibilitychange", aoMudar)
        return () => document.removeEventListener("visibilitychange", aoMudar)
    }, [qc])
    return null
}

export function QueryProvider({ children }: { children: ReactNode }) {
    const [queryClient] = useState(createQueryClient)
    const [persister] = useState(createFinanceQueryPersister)

    return (
        <PersistQueryClientProvider
            client={queryClient}
            persistOptions={{
                persister,
                maxAge: MAX_AGE_MS,
                buster: PERSIST_BUSTER,
                dehydrateOptions: {
                    shouldDehydrateQuery: shouldPersistQuery,
                },
            }}
        >
            <RevalidarAoVoltar />
            {children}
        </PersistQueryClientProvider>
    )
}
