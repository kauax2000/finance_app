import type { QueryClient, QueryKey } from "@tanstack/react-query"
import { toastError, type ToastOptions } from "@/lib/toast"

export type EscritaOtimista<T> = {
    queryClient: QueryClient
    /** As chaves que a escrita mexe. Valem como prefixo: `["lista", ws]` cobre todas as páginas. */
    chaves: readonly QueryKey[]
    /** O dado que a tela mostra já, a partir do que está no cache (sem mutar o anterior). */
    aplicar: (anterior: T | undefined, chave: QueryKey) => T | undefined
    /** A escrita de verdade. Rejeitar (ou lançar) desfaz. */
    escrever: () => Promise<unknown>
    mensagemDeErro: string
    opcoesDoToast?: ToastOptions
}

/**
 * A escrita otimista do app, na receita do `definirOtimista` do lançamento
 * inteligente: cancela as leituras em voo (uma releitura antiga pisaria no
 * toque), guarda o cache, mostra o novo, escreve; no erro devolve o guardado e
 * mostra o toast de erro; no fim invalida as chaves, para o servidor dar a
 * última palavra. Sem toast de sucesso.
 *
 * Devolve `true` quando a escrita passou.
 */
export async function escreverOtimista<T>({
    queryClient,
    chaves,
    aplicar,
    escrever,
    mensagemDeErro,
    opcoesDoToast,
}: EscritaOtimista<T>): Promise<boolean> {
    await Promise.all(chaves.map((queryKey) => queryClient.cancelQueries({ queryKey })))

    const guardados: [QueryKey, T | undefined][] = chaves.flatMap((queryKey) =>
        queryClient.getQueriesData<T>({ queryKey }),
    )
    for (const [chave, anterior] of guardados) {
        // Chave nunca lida fica como está: o otimista não inventa uma lista.
        if (anterior === undefined) continue
        queryClient.setQueryData<T>(chave, aplicar(anterior, chave))
    }

    let ok = true
    try {
        await escrever()
    } catch {
        ok = false
        for (const [chave, anterior] of guardados) queryClient.setQueryData<T>(chave, anterior)
        toastError(mensagemDeErro, opcoesDoToast)
    }

    await Promise.all(chaves.map((queryKey) => queryClient.invalidateQueries({ queryKey })))
    return ok
}
