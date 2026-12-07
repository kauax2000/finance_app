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
    const eu: EmVoo = { chaves, aInvalidar: [...chaves] }
    voo.add(eu)
    let ok = true
    try {
        await Promise.all(chaves.map((queryKey) => queryClient.cancelQueries({ queryKey })))

        const guardados: [QueryKey, T | undefined][] = chaves.flatMap((queryKey) =>
            queryClient.getQueriesData<T>({ queryKey }),
        )
        const aplicadas: [QueryKey, T | undefined][] = []
        try {
            for (const [chave, anterior] of guardados) {
                // Chave nunca lida fica como está: o otimista não inventa uma lista.
                if (anterior === undefined) continue
                queryClient.setQueryData<T>(chave, aplicar(anterior, chave))
                aplicadas.push([chave, anterior])
            }
        } catch (e) {
            // O cache nunca fica pela metade: as já aplicadas voltam à foto, e o erro sobe.
            for (const [chave, anterior] of aplicadas) queryClient.setQueryData<T>(chave, anterior)
            throw e
        }

        try {
            await escrever()
        } catch {
            ok = false
            // Sozinha em voo, a foto é a verdade; com outra, a releitura do fim decide.
            if (outrasQueCruzam(voo, eu).length === 0) {
                for (const [chave, anterior] of guardados) queryClient.setQueryData<T>(chave, anterior)
            }
            toastError(mensagemDeErro, opcoesDoToast)
        }
    } finally {
        voo.delete(eu)
        // A releitura de uma chave com outra escrita em voo nela fica para essa outra.
        const outras = outrasQueCruzam(voo, eu)
        if (outras.length > 0) {
            for (const o of outras) {
                for (const c of eu.aInvalidar) if (!o.aInvalidar.some((d) => hashKey(d) === hashKey(c))) o.aInvalidar.push(c)
            }
        } else {
            await Promise.all(eu.aInvalidar.map((queryKey) => queryClient.invalidateQueries({ queryKey })))
        }
    }
    return ok
}

type EmVoo = { chaves: readonly QueryKey[]; aInvalidar: QueryKey[] }

/** Uma chave prefixo da outra é a mesma lista (`["lista", ws]` cobre `["lista", ws, { pagina }]`). */
function prefixo(a: QueryKey, b: QueryKey): boolean {
    return a.length <= b.length && hashKey(a) === hashKey(b.slice(0, a.length))
}

function cruzam(a: readonly QueryKey[], b: readonly QueryKey[]): boolean {
    return a.some((x) => b.some((y) => prefixo(x, y) || prefixo(y, x)))
}

function outrasQueCruzam(voo: Set<EmVoo>, eu: EmVoo): EmVoo[] {
    return [...voo].filter((o) => o !== eu && cruzam(o.aInvalidar, eu.aInvalidar))
}

const emVoo = new WeakMap<QueryClient, Set<EmVoo>>()
function emVooDe(qc: QueryClient): Set<EmVoo> {
    let s = emVoo.get(qc)
    if (!s) emVoo.set(qc, (s = new Set()))
    return s
}
