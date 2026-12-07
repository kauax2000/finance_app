import { toastError } from "@/lib/toast"

/** O assunto do toast de erro da leitura: duas falhas seguidas não empilham. */
export const TOAST_DA_LEITURA = "notificacao-leitura"

type ComLeitura = { id: string; read_at: string | null }

type EscritaDaLeitura<T extends ComLeitura> = {
    setLista: (f: (cur: T[] | null) => T[] | null) => void
    /** As notificações tocadas, ou todas as não lidas (o "Marcar todas"). */
    ids: string[] | "nao-lidas"
    /** A data de leitura nova; `null` desmarca. */
    readAt: string | null
    gravar: () => Promise<void>
    falha: string
    /** Quando mostrar o toast (o painel espera a folha fechar). */
    avisar?: (mostrar: () => void) => void
}

/**
 * Ler, desmarcar ou marcar todas, otimista: a lista muda já e, no erro, só as
 * notificações que esta escrita mudou voltam à data que tinham (outra escrita
 * em voo não é desfeita), com um toast só. Devolve `true` quando passou.
 */
export async function escreverLeitura<T extends ComLeitura>({
    setLista,
    ids,
    readAt,
    gravar,
    falha,
    avisar = (mostrar) => mostrar(),
}: EscritaDaLeitura<T>): Promise<boolean> {
    const antes = new Map<string, string | null>()
    setLista((cur) => {
        if (!cur) return cur
        return cur.map((n) => {
            const tocada = ids === "nao-lidas" ? !n.read_at : ids.includes(n.id)
            if (!tocada || n.read_at === readAt) return n
            antes.set(n.id, n.read_at)
            return { ...n, read_at: readAt }
        })
    })
    try {
        await gravar()
        return true
    } catch (e) {
        setLista((cur) =>
            cur?.map((n) => (antes.has(n.id) && n.read_at === readAt ? { ...n, read_at: antes.get(n.id) ?? null } : n)) ??
            cur
        )
        const mensagem = e instanceof Error ? e.message : ""
        avisar(() =>
            toastError(falha, { id: TOAST_DA_LEITURA, description: mensagem && mensagem !== falha ? mensagem : undefined })
        )
        return false
    }
}
