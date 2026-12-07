import { hashKey, type QueryClient, type QueryKey } from "@tanstack/react-query"
import { chavesDosDominios } from "@/lib/queries/invalidate-workspace-data"
import { escreverOtimista } from "@/lib/queries/otimista"
import type { ToastOptions } from "@/lib/toast"

/** O assunto do toast de erro de pausar e retomar. */
export const TOAST_DO_ATIVO_DA_ASSINATURA = "assinatura-ativa"

/** Os domínios que a tela de Assinaturas já relia depois de pausar: as chaves desta escrita. */
export function chavesDaAssinatura(workspaceId: string): QueryKey[] {
    const vistas = new Set<string>()
    return chavesDosDominios(workspaceId, ["subscriptions", "transactions"]).filter((k) => {
        const h = hashKey(k)
        if (vistas.has(h)) return false
        vistas.add(h)
        return true
    })
}

type ComAtivo = { id: string; is_active?: boolean | null }

function marcar<T extends ComAtivo>(lista: T[], id: string, ativa: boolean): T[] {
    return lista.map((s) => (s.id === id ? { ...s, is_active: ativa } : s))
}

/** A lista crua (`subscriptionsKeys.list`) ou o pacote da tela (`rows`). O resto fica. */
function marcarNoCache(dado: unknown, id: string, ativa: boolean): unknown {
    if (Array.isArray(dado)) {
        return dado.every((s) => typeof s === "object" && s !== null && "id" in s && "is_active" in s)
            ? marcar(dado as ComAtivo[], id, ativa)
            : dado
    }
    if (typeof dado === "object" && dado !== null && "rows" in dado) {
        const pacote = dado as { rows: unknown }
        if (Array.isArray(pacote.rows)) return { ...pacote, rows: marcar(pacote.rows as ComAtivo[], id, ativa) }
    }
    return dado
}

export type EscritaDoAtivo = {
    queryClient: QueryClient
    workspaceId: string
    subscriptionId: string
    isActive: boolean
    /** A escrita. Devolve a mensagem de erro (vai na descrição do toast) ou nada quando passou ou foi à fila. */
    escrever: () => Promise<string | null | void>
}

/**
 * Pausar ou retomar, otimista: a assinatura muda já na lista e no pacote da
 * tela, e no erro volta, com um toast só. A releitura do fim é a das chaves:
 * quem chama não invalida de novo nem dispara a ponte. Devolve `true` quando passou.
 */
export async function escreverAtivoDaAssinatura({
    queryClient,
    workspaceId,
    subscriptionId,
    isActive,
    escrever,
}: EscritaDoAtivo): Promise<boolean> {
    const mensagemDeErro = isActive ? "Não foi possível retomar a assinatura" : "Não foi possível pausar a assinatura"
    let erro: string | null = null
    const toast: ToastOptions = {
        id: TOAST_DO_ATIVO_DA_ASSINATURA,
        get description() {
            return erro && erro !== mensagemDeErro ? erro : undefined
        },
    }
    return escreverOtimista<unknown>({
        queryClient,
        chaves: chavesDaAssinatura(workspaceId),
        aplicar: (anterior) => marcarNoCache(anterior, subscriptionId, isActive),
        escrever: async () => {
            const msg = await escrever()
            if (msg) {
                erro = msg
                throw new Error(msg)
            }
        },
        mensagemDeErro,
        opcoesDoToast: toast,
    })
}
