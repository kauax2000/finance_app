import { hashKey, type QueryClient, type QueryKey } from "@tanstack/react-query"
import { chavesDosDominios } from "@/lib/queries/invalidate-workspace-data"
import { queryRoot } from "@/lib/queries/keys"
import { escreverOtimista } from "@/lib/queries/otimista"
import type { Category, Transaction } from "@/lib/supabase"
import { categorizarEmLote, deleteTransactionById, encerrarInstallmentPlan, marcarConferidos } from "@/lib/transactions/mutations"
import type { ToastOptions } from "@/lib/toast"

const TOAST_DAS_TRANSACOES = "escrita-transacoes"

/**
 * Os domínios que uma escrita de lançamento mexe: os mesmos da ponte
 * `finance:transactions-mutated`. A releitura do fim da escrita otimista é a
 * única desta escrita; quem chama não invalida de novo.
 */
const DOMINIOS = [
    "transactions",
    "categories",
    "credit_card_expense_rows",
    "credit_cards",
    "bills",
    "installment_plans",
    "subscriptions",
] as const

export function chavesDasTransacoes(workspaceId: string): QueryKey[] {
    const vistas = new Set<string>()
    return chavesDosDominios(workspaceId, [...DOMINIOS]).filter((k) => {
        const h = hashKey(k)
        if (vistas.has(h)) return false
        vistas.add(h)
        return true
    })
}

function ehLancamento(x: unknown): x is Transaction {
    return typeof x === "object" && x !== null && "id" in x && "amount" in x && "type" in x
}

function ehListaDeLancamentos(x: unknown): x is Transaction[] {
    return Array.isArray(x) && x.length > 0 && x.every(ehLancamento)
}

/**
 * Aplica `mudar` às listas de lançamentos que o cache guarda: a lista solta
 * (`Transaction[]`) e a página (`{ transactions, totalCount }`, com a contagem
 * acompanhando). O que tem outra forma (somas, bundles) fica como está e
 * espera a releitura.
 */
export function mexerNasTransacoes(dado: unknown, mudar: (ts: Transaction[]) => Transaction[]): unknown {
    if (ehListaDeLancamentos(dado)) return mudar(dado)
    if (typeof dado === "object" && dado !== null && "transactions" in dado) {
        const pagina = dado as { transactions: unknown; totalCount?: unknown }
        if (!Array.isArray(pagina.transactions) || !pagina.transactions.every(ehLancamento)) return dado
        const novas = mudar(pagina.transactions)
        if (novas === pagina.transactions) return dado
        return {
            ...pagina,
            transactions: novas,
            ...(typeof pagina.totalCount === "number"
                ? { totalCount: Math.max(0, pagina.totalCount + novas.length - pagina.transactions.length) }
                : {}),
        }
    }
    return dado
}

/** As contagens de "a conferir": a do aviso de Transações e a do Painel. */
function ehContagemAConferir(chave: QueryKey): boolean {
    return (
        (chave[0] === queryRoot.transacoes && chave[1] === "a-conferir") ||
        (chave[0] === queryRoot.aConferir && chave[2] === "count")
    )
}

/** A página de Transações da primeira página, sem busca nem filtro: onde um lançamento novo aparece. */
function ehPrimeiraPaginaSemFiltro(chave: QueryKey): boolean {
    if (chave[0] !== queryRoot.transacoes || chave[1] !== "pagina") return false
    const e = chave[3] as { page?: number; q?: string; filtros?: unknown[]; type?: string } | undefined
    return e?.page === 1 && !e.q && (e.filtros?.length ?? 0) === 0
}

export type EscritaNasTransacoes = {
    queryClient: QueryClient
    workspaceId: string
    /** As linhas como ficam: devolva o mesmo array quando nada muda. */
    mudar: (ts: Transaction[], chave: QueryKey) => Transaction[]
    /** A contagem de "a conferir" como fica. */
    aConferir?: (n: number) => number
    /** O que não é lista de lançamentos (planos, por exemplo), depois de `mudar`. */
    aplicarNoResto?: (dado: unknown, chave: QueryKey) => unknown
    /**
     * A escrita. Devolve a mensagem de erro (que vira o toast, no lugar da
     * genérica) ou nada quando passou — também quando foi para a fila sem rede.
     */
    escrever: () => Promise<string | null | void>
    mensagemDeErro: string
    opcoesDoToast?: ToastOptions
}

/** `escreverOtimista` nas listas de lançamentos da carteira. Devolve `true` quando a escrita passou. */
export async function escreverNasTransacoes({
    queryClient,
    workspaceId,
    mudar,
    aConferir,
    aplicarNoResto,
    escrever,
    mensagemDeErro,
    opcoesDoToast,
}: EscritaNasTransacoes): Promise<boolean> {
    let erro: string | null = null
    // Um toast só, num assunto fixo: a genérica no título e a do servidor na descrição
    // (lida na hora do toast, depois da falha).
    const toast: ToastOptions = {
        id: TOAST_DAS_TRANSACOES,
        ...opcoesDoToast,
        get description() {
            return erro && erro !== mensagemDeErro ? erro : opcoesDoToast?.description
        },
    }
    const ok = await escreverOtimista<unknown>({
        queryClient,
        chaves: chavesDasTransacoes(workspaceId),
        aplicar: (anterior, chave) => {
            if (typeof anterior === "number") {
                return aConferir && ehContagemAConferir(chave) ? Math.max(0, aConferir(anterior)) : anterior
            }
            const mexido = mexerNasTransacoes(anterior, (ts) => {
                const novas = mudar(ts, chave)
                // A lista "a conferir" do Painel só mostra quem ainda está marcado.
                return chave[0] === queryRoot.aConferir && chave[2] === "list"
                    ? novas.filter((t) => t.needs_review !== false)
                    : novas
            })
            return aplicarNoResto ? aplicarNoResto(mexido, chave) : mexido
        },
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
    return ok
}

/** Linhas das listas que a escrita mexe, para contar quem sai do "a conferir". */
export function linhasNoCache(queryClient: QueryClient, workspaceId: string): Transaction[] {
    const porId = new Map<string, Transaction>()
    for (const chave of chavesDasTransacoes(workspaceId)) {
        for (const [, dado] of queryClient.getQueriesData<unknown>({ queryKey: chave })) {
            mexerNasTransacoes(dado, (ts) => {
                for (const t of ts) porId.set(t.id, t)
                return ts
            })
        }
    }
    return [...porId.values()]
}

/** Quantos dos `ids` estão marcados "a conferir" nas listas do cache. */
export function marcadosAConferir(queryClient: QueryClient, workspaceId: string, ids: readonly string[]): number {
    const set = new Set(ids)
    return linhasNoCache(queryClient, workspaceId).filter((t) => set.has(t.id) && t.needs_review === true).length
}

export { ehPrimeiraPaginaSemFiltro }

function mensagemDe(e: unknown, padrao: string): string {
    return e instanceof Error ? e.message : padrao
}

/** Tira o "a conferir" das `ids` já nas listas; no erro volta e vira toast. Devolve `true` quando gravou. */
export async function conferirNasListas(o: {
    queryClient: QueryClient
    workspaceId: string
    ids: readonly string[]
}): Promise<boolean> {
    const { queryClient, workspaceId, ids } = o
    const sai = new Set(ids)
    const conta = (t: Transaction) => t.needs_review === true && sai.has(t.id)
    const saindo = marcadosAConferir(queryClient, workspaceId, ids)
    return escreverNasTransacoes({
        queryClient,
        workspaceId,
        mudar: (ts) => (ts.some(conta) ? ts.map((t) => (conta(t) ? { ...t, needs_review: false } : t)) : ts),
        aConferir: (n) => n - saindo,
        escrever: async () => {
            try {
                await marcarConferidos([...ids], workspaceId, { avisar: false })
            } catch (e) {
                return mensagemDe(e, MSG_CONFERIR)
            }
        },
        mensagemDeErro: MSG_CONFERIR,
    })
}
const MSG_CONFERIR = "Não foi possível confirmar os lançamentos."

/** A mesma categoria no lote (e sem "a conferir") já nas listas; no erro volta e vira toast. */
export async function categorizarNasListas(o: {
    queryClient: QueryClient
    workspaceId: string
    ids: readonly string[]
    categoria: Category | null
}): Promise<boolean> {
    const { queryClient, workspaceId, ids, categoria } = o
    const sai = new Set(ids)
    const saindo = marcadosAConferir(queryClient, workspaceId, ids)
    const msg = "Não foi possível categorizar os lançamentos."
    return escreverNasTransacoes({
        queryClient,
        workspaceId,
        mudar: (ts) =>
            ts.some((t) => sai.has(t.id))
                ? ts.map((t) =>
                      sai.has(t.id)
                          ? { ...t, category_id: categoria?.id ?? null, category: categoria ?? undefined, needs_review: false }
                          : t,
                  )
                : ts,
        aConferir: (n) => n - saindo,
        escrever: async () => {
            try {
                await categorizarEmLote([...ids], categoria?.id ?? null, workspaceId, { avisar: false })
            } catch (e) {
                return mensagemDe(e, msg)
            }
        },
        mensagemDeErro: msg,
    })
}

type PlanoNoCache = { id: string; is_active?: boolean; total_installments?: number }

function ehPlano(x: unknown): x is PlanoNoCache {
    return typeof x === "object" && x !== null && "id" in x && "total_installments" in x
}

/** Marca o plano como encerrado nas listas de planos (soltas ou no `installmentPlans` de um bundle). */
function encerrarPlanoNoCache(dado: unknown, planId: string): unknown {
    const lista = (xs: unknown[]) =>
        xs.some((x) => ehPlano(x) && x.id === planId)
            ? xs.map((x) => (ehPlano(x) && x.id === planId ? { ...x, is_active: false } : x))
            : xs
    if (Array.isArray(dado)) {
        const novo = lista(dado)
        return novo === dado ? dado : novo
    }
    if (typeof dado === "object" && dado !== null && Array.isArray((dado as { installmentPlans?: unknown }).installmentPlans)) {
        const atual = (dado as { installmentPlans: unknown[] }).installmentPlans
        const novo = lista(atual)
        return novo === atual ? dado : { ...dado, installmentPlans: novo }
    }
    return dado
}

/** Encerra o parcelamento já nas listas (as parcelas lançadas ficam); no erro volta e vira toast. */
export async function encerrarNasListas(o: { queryClient: QueryClient; workspaceId: string; planId: string }): Promise<boolean> {
    const { queryClient, workspaceId, planId } = o
    return escreverNasTransacoes({
        queryClient,
        workspaceId,
        mudar: (ts) => ts,
        aplicarNoResto: (dado) => encerrarPlanoNoCache(dado, planId),
        escrever: async () => {
            const r = await encerrarInstallmentPlan(planId, { avisar: false })
            return r.ok ? null : r.errorMessage
        },
        mensagemDeErro: "Não foi possível encerrar o parcelamento.",
    })
}

/** Exclui um lançamento solto já nas listas; no erro volta e vira toast. */
export async function excluirNasListas(o: { queryClient: QueryClient; workspaceId: string; id: string }): Promise<boolean> {
    const { queryClient, workspaceId, id } = o
    const saindo = marcadosAConferir(queryClient, workspaceId, [id])
    return escreverNasTransacoes({
        queryClient,
        workspaceId,
        mudar: (ts) => (ts.some((t) => t.id === id) ? ts.filter((t) => t.id !== id) : ts),
        aConferir: (n) => n - saindo,
        escrever: async () => {
            const r = await deleteTransactionById(id, workspaceId, { avisar: false })
            return r.ok ? null : r.errorMessage
        },
        mensagemDeErro: "Não foi possível excluir a transação.",
    })
}
