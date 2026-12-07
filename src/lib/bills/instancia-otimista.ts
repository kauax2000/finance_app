import type { QueryClient } from "@tanstack/react-query"

import { escreverOtimista } from "@/lib/queries/otimista"
import type { ToastOptions } from "@/lib/toast"
import { chavesDaFatura } from "./fatura-otimista"

/** Tira a instância das pendentes de qualquer pacote do cache com `pendingInstances`. */
function tirarNoCache(dado: unknown, instanceId: string): unknown {
    if (typeof dado !== "object" || dado === null || !("pendingInstances" in dado)) return dado
    const pacote = dado as { pendingInstances: unknown }
    if (!Array.isArray(pacote.pendingInstances)) return dado
    return { ...pacote, pendingInstances: pacote.pendingInstances.filter((i: { id: string }) => i.id !== instanceId) }
}

/**
 * Pular o mês ou ligar um pagamento achado, otimista: a instância sai já das pendentes e,
 * no erro, volta, com um toast só. A releitura do fim é a das chaves de Contas a pagar
 * (as mesmas que a tela relia): quem chama não invalida de novo. Devolve `true` quando passou.
 */
export async function tirarInstanciaPendente({
    queryClient,
    workspaceId,
    instanceId,
    toastId,
    mensagemDeErro,
    escrever,
}: {
    queryClient: QueryClient
    workspaceId: string
    instanceId: string
    toastId: string
    mensagemDeErro: string
    /** A escrita. Devolve a mensagem de erro, ou `null` quando passou (ou foi para a fila). */
    escrever: () => Promise<string | null>
}): Promise<boolean> {
    let erro: string | null = null
    const opcoesDoToast: ToastOptions = {
        id: toastId,
        get description() {
            return erro && erro !== mensagemDeErro ? erro : undefined
        },
    }
    return escreverOtimista<unknown>({
        queryClient,
        chaves: chavesDaFatura(workspaceId),
        aplicar: (anterior) => tirarNoCache(anterior, instanceId),
        escrever: async () => {
            erro = await escrever()
            if (erro) throw new Error(erro)
        },
        mensagemDeErro,
        opcoesDoToast,
    })
}
