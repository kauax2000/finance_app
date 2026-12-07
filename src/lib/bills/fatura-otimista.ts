import { hashKey, type QueryClient, type QueryKey } from "@tanstack/react-query"
import { chavesDosDominios } from "@/lib/queries/invalidate-workspace-data"
import { escreverOtimista } from "@/lib/queries/otimista"
import type { ToastOptions } from "@/lib/toast"

/** O mesmo assunto de toast que as telas da fatura já usam. */
export const TOAST_DO_PAGAMENTO_DA_FATURA = "pagamento-fatura"

/** Os domínios que o "Já paguei" do Painel já relia: as chaves desta escrita. */
const DOMINIOS = ["bills", "transactions", "credit_cards", "credit_card_expense_rows"] as const

export function chavesDaFatura(workspaceId: string): QueryKey[] {
    const vistas = new Set<string>()
    return chavesDosDominios(workspaceId, [...DOMINIOS]).filter((k) => {
        const h = hashKey(k)
        if (vistas.has(h)) return false
        vistas.add(h)
        return true
    })
}

type Pagamento = { credit_card_id: string; statement_close_date: string; status: string }

export type AlvoDaFatura = {
    cardId: string
    /** YYYY-MM-DD: o fechamento da fatura. */
    closeYmd: string
    pago: boolean
    userId: string
}

/** A lista de pagamentos como fica: tira a fatura do cartão e, ao marcar, põe a linha paga. */
export function marcarFaturaNosPagamentos<T extends Pagamento>(lista: T[], alvo: AlvoDaFatura): T[] {
    const outras = lista.filter(
        (p) => !(p.credit_card_id === alvo.cardId && p.statement_close_date.slice(0, 10) === alvo.closeYmd),
    )
    if (!alvo.pago) return outras
    const agora = new Date().toISOString()
    const linha = {
        id: `otimista-${alvo.cardId}-${alvo.closeYmd}`,
        credit_card_id: alvo.cardId,
        statement_close_date: alvo.closeYmd,
        status: "paid",
        paid_at: agora,
        created_by: alvo.userId,
        created_at: agora,
    } as unknown as T
    return [...outras, linha]
}

/** Em qualquer pacote do cache com `invoicePayments` (aux, Contas a pagar, Cartões). `null` fica: não se sabe. */
function marcarFaturaNoCache(dado: unknown, alvo: AlvoDaFatura): unknown {
    if (typeof dado !== "object" || dado === null || !("invoicePayments" in dado)) return dado
    const pacote = dado as { invoicePayments: unknown }
    if (!Array.isArray(pacote.invoicePayments)) return dado
    return { ...pacote, invoicePayments: marcarFaturaNosPagamentos(pacote.invoicePayments as Pagamento[], alvo) }
}

export type EscritaDaFatura = AlvoDaFatura & {
    queryClient: QueryClient
    workspaceId: string
    /** A escrita. Devolve a mensagem de erro (vai na descrição do toast) ou nada quando passou. */
    escrever: () => Promise<string | null | void>
    mensagemDeErro: string
}

/**
 * Marcar ou desmarcar a fatura paga, otimista: a fatura muda já em todo pacote
 * do cache, e no erro volta, com um toast só. A releitura do fim é a das chaves
 * da fatura: quem chama não invalida de novo. Devolve `true` quando passou.
 */
export async function escreverPagamentoDaFatura({
    queryClient,
    workspaceId,
    escrever,
    mensagemDeErro,
    ...alvo
}: EscritaDaFatura): Promise<boolean> {
    let erro: string | null = null
    const toast: ToastOptions = {
        id: TOAST_DO_PAGAMENTO_DA_FATURA,
        get description() {
            return erro && erro !== mensagemDeErro ? erro : undefined
        },
    }
    return escreverOtimista<unknown>({
        queryClient,
        chaves: chavesDaFatura(workspaceId),
        aplicar: (anterior) => marcarFaturaNoCache(anterior, alvo),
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
