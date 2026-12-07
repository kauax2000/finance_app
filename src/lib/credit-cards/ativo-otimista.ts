import { hashKey, type QueryClient } from "@tanstack/react-query"

import { chavesDosDominios } from "@/lib/queries/invalidate-workspace-data"
import { escreverOtimista } from "@/lib/queries/otimista"
import type { ToastOptions } from "@/lib/toast"
import { setCreditCardActive } from "./mutations"

/** O assunto do toast que o detalhe do cartão já usa. */
export const TOAST_DO_ATIVO_DO_CARTAO = "ativar-cartao"

type ComAtivo = { id: string; is_active?: boolean | null }

function marcar(lista: unknown[], cardId: string, ativo: boolean): unknown[] {
    return lista.map((c) =>
        c && typeof c === "object" && (c as ComAtivo).id === cardId ? { ...(c as ComAtivo), is_active: ativo } : c,
    )
}

/** A lista crua, ou cada lista de um pacote (`creditCards` e companhia). */
function marcarNoCache(dado: unknown, cardId: string, ativo: boolean): unknown {
    if (Array.isArray(dado)) return marcar(dado, cardId, ativo)
    if (!dado || typeof dado !== "object") return dado
    let mudou = false
    const novo: Record<string, unknown> = { ...(dado as Record<string, unknown>) }
    for (const [k, v] of Object.entries(novo)) {
        if (Array.isArray(v) && v.some((c) => c && typeof c === "object" && (c as ComAtivo).id === cardId)) {
            novo[k] = marcar(v, cardId, ativo)
            mudou = true
        }
    }
    return mudou ? novo : dado
}

/**
 * Arquivar ou reativar, otimista: o cartão muda já (estado local e cache dos cartões) e, no
 * erro, volta, com um toast só. Sem a ponte de Cartões: a releitura do fim é a das chaves
 * dos mesmos domínios que a ponte relia (cartões, linhas da fatura e parcelas).
 * Na fila offline resolve. Devolve `true` quando passou.
 */
export async function escreverAtivoDoCartao({
    queryClient,
    workspaceId,
    cardId,
    isActive,
    setLocal,
}: {
    queryClient: QueryClient
    workspaceId: string
    cardId: string
    isActive: boolean
    /** O estado local da tela (o cartão do detalhe). */
    setLocal: (ativo: boolean) => void
}): Promise<boolean> {
    const mensagemDeErro = isActive ? "Não foi possível ativar o cartão" : "Não foi possível desativar o cartão"
    let erro: string | null = null
    const opcoesDoToast: ToastOptions = {
        id: TOAST_DO_ATIVO_DO_CARTAO,
        get description() {
            return erro && erro !== mensagemDeErro ? erro : undefined
        },
    }
    const vistas = new Set<string>()
    const chaves = chavesDosDominios(workspaceId, ["credit_cards", "credit_card_expense_rows", "installment_plans"]).filter((k) => {
        const h = hashKey(k)
        if (vistas.has(h)) return false
        vistas.add(h)
        return true
    })
    setLocal(isActive)
    const ok = await escreverOtimista<unknown>({
        queryClient,
        chaves,
        aplicar: (anterior) => marcarNoCache(anterior, cardId, isActive),
        escrever: async () => {
            const r = await setCreditCardActive({ workspaceId, cardId, isActive }, { avisar: false })
            if (!r.ok) {
                erro = r.errorMessage
                throw new Error(r.errorMessage)
            }
        },
        mensagemDeErro,
        opcoesDoToast,
    })
    if (!ok) setLocal(!isActive)
    return ok
}
