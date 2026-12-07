import { hashKey, type QueryClient, type QueryKey } from "@tanstack/react-query"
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
 * Escritas que se sobrepõem na mesma chave: só a última a terminar invalida
 * (antes, a releitura traria de volta o que a outra ainda não gravou), e a que
 * falha com outra em voo não volta à foto dela (apagaria o toque da outra):
 * espera a releitura do fim.
 *
 * Quem enfileira a escrita sem rede (a fila offline) resolve, não rejeita.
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
    const voo = emVooDe(queryClient)
    const hashes = chaves.map((c) => hashKey(c))
    for (const h of hashes) voo.set(h, (voo.get(h) ?? 0) + 1)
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
        // Sozinha em voo, a foto é a verdade; com outra, a releitura do fim decide.
        if (hashes.every((h) => voo.get(h) === 1)) {
            for (const [chave, anterior] of guardados) queryClient.setQueryData<T>(chave, anterior)
        }
        toastError(mensagemDeErro, opcoesDoToast)
    }

    const livres = chaves.filter((_, i) => {
        const resto = (voo.get(hashes[i]) ?? 1) - 1
        if (resto > 0) voo.set(hashes[i], resto)
        else voo.delete(hashes[i])
        return resto === 0
    })
    await Promise.all(livres.map((queryKey) => queryClient.invalidateQueries({ queryKey })))
    return ok
}

const emVoo = new WeakMap<QueryClient, Map<string, number>>()
function emVooDe(qc: QueryClient): Map<string, number> {
    let m = emVoo.get(qc)
    if (!m) emVoo.set(qc, (m = new Map()))
    return m
}
