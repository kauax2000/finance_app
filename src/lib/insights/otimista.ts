import type { QueryClient, QueryKey } from "@tanstack/react-query"

import { escreverOtimista } from "@/lib/queries/otimista"
import type { ToastOptions } from "@/lib/toast"

/** O assunto do toast de erro dos insights: duas falhas seguidas não empilham. */
export const TOAST_DO_INSIGHT = "insight-marcar"

type ComInsight = { id: string; kind: string; status: string }
type Mudar = (lista: ComInsight[]) => ComInsight[]

/** As duas caixas que leem os insights: a do Painel e a do detalhe da categoria. */
const chavesDosInsights = (workspaceId: string): QueryKey[] => [
    ["insights", workspaceId],
    ["insights-da-categoria", workspaceId],
]

function aplicarNoCache(dado: unknown, mudar: Mudar): unknown {
    if (Array.isArray(dado)) return mudar(dado as ComInsight[])
    if (dado && typeof dado === "object" && Array.isArray((dado as { linhas?: unknown }).linhas)) {
        const d = dado as { linhas: ComInsight[] }
        return { ...d, linhas: mudar(d.linhas) }
    }
    return dado
}

/** A escrita devolve a mensagem de erro, ou `null`; a de cá também, depois do toast. */
async function escrever(
    queryClient: QueryClient,
    workspaceId: string,
    mudar: Mudar,
    gravar: () => Promise<string | null>,
    mensagemDeErro: string,
): Promise<string | null> {
    let erro: string | null = null
    const opcoesDoToast: ToastOptions = {
        id: TOAST_DO_INSIGHT,
        get description() {
            return erro && erro !== mensagemDeErro ? erro : undefined
        },
    }
    await escreverOtimista<unknown>({
        queryClient,
        chaves: chavesDosInsights(workspaceId),
        aplicar: (anterior) => aplicarNoCache(anterior, mudar),
        escrever: async () => {
            erro = await gravar()
            if (erro) throw new Error(erro)
        },
        mensagemDeErro,
        opcoesDoToast,
    })
    return erro
}

/**
 * Marcar um insight, otimista: `seen` só muda o status; descartado e feito saem já da caixa.
 * No erro voltam, com um toast só. Devolve a mensagem do erro, ou `null`.
 */
export function marcarInsightOtimista({
    queryClient,
    workspaceId,
    id,
    status,
    escrever: gravar,
}: {
    queryClient: QueryClient
    workspaceId: string
    id: string
    status: "seen" | "dismissed" | "acted"
    escrever: () => Promise<string | null>
}): Promise<string | null> {
    const mudar: Mudar =
        status === "seen"
            ? (l) => l.map((i) => (i.id === id ? { ...i, status } : i))
            : (l) => l.filter((i) => i.id !== id)
    return escrever(queryClient, workspaceId, mudar, gravar, "Não foi possível atualizar o insight")
}

/** Silenciar um tipo, otimista: os insights dele saem já da caixa e, no erro, voltam. */
export function silenciarInsightOtimista({
    queryClient,
    workspaceId,
    kind,
    escrever: gravar,
}: {
    queryClient: QueryClient
    workspaceId: string
    kind: string
    escrever: () => Promise<string | null>
}): Promise<string | null> {
    return escrever(queryClient, workspaceId, (l) => l.filter((i) => i.kind !== kind), gravar, "Não foi possível silenciar")
}
