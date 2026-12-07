/**
 * As ações de um toque da caixa de insights (Bloco 6B). As `virar_*` marcam o
 * insight `acted` dentro da própria RPC (a falha desfaz a marca junto); as que
 * usam uma mutação que já existe marcam só depois do sucesso dela.
 */
import { computeFirstDueYmd, computeNextBillInstanceDueYmd } from "@/lib/bills/recurrence"
import { currencyBRL } from "@/lib/formatters"
import { destinoDoInsightDeLimite } from "@/lib/papeis/papeis"
import { seguroParaGastar } from "@/lib/previsao/fluxo"
import type { DadosDaPrevisao, Seguro } from "@/lib/previsao/tipos"
import { updateSubscription } from "@/lib/subscriptions/mutations"
import { supabase, type WorkspaceRole } from "@/lib/supabase"
import { formatSupabasePostgrestError } from "@/lib/supabase-errors"
import { textoDoInsight, type Texto } from "./insights"
import { localYmdFromDate } from "@/lib/transaction-date"
import { deleteTransactionById } from "@/lib/transactions/mutations"
import { excluirNasListas } from "@/lib/transactions/otimista"
import type { QueryClient } from "@tanstack/react-query"
import { dispatchFinanceTransactionsMutated } from "@/lib/workspace-data-events"

export type Insight = {
    id: string
    workspace_id: string
    kind: string
    dedupe_key?: string
    payload: Record<string, unknown>
    status: string
    created_at: string
}

/** `erro: null` = a pessoa desistiu (nada a mostrar). */
export type Resultado = { ok: true } | { ok: false; erro: string | null }

/** O que a pessoa confere no diálogo da recorrência. */
export type AjustesDaRecorrencia = {
    nome: string
    valor: number
    dia: number
    categoryId: string | null
    valorVariavel: boolean
}

const texto = (v: unknown) => (typeof v === "string" && v ? v : null)
const ids = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [])

function falha(error: unknown, reserva: string): Resultado {
    return { ok: false, erro: formatSupabasePostgrestError(error) ?? reserva }
}

export async function marcarInsight(id: string, status: "seen" | "dismissed" | "acted"): Promise<string | null> {
    const { error } = await supabase.rpc("marcar_insight", { p_id: id, p_status: status })
    return error ? (formatSupabasePostgrestError(error) ?? "Não foi possível atualizar o insight.") : null
}

/** Os lançamentos que a recorrência achou: a data e o valor, para o diálogo e a próxima conta. */
export async function lancamentosDaRecorrencia(
    insight: Insight,
): Promise<{ ok: true; lancamentos: Array<{ date: string; amount: number }> } | { ok: false; erro: string }> {
    const lista = ids(insight.payload.lancamentos)
    if (lista.length === 0) return { ok: true, lancamentos: [] }
    const { data, error } = await supabase.from("transactions").select("date,amount").in("id", lista)
    if (error) return { ok: false, erro: formatSupabasePostgrestError(error) ?? "Não foi possível ler os lançamentos." }
    return { ok: true, lancamentos: (data as Array<{ date: string; amount: number }> | null) ?? [] }
}

/** Mais de 5% entre o menor e o maior valor: a conta nasce com valor variável sugerido. */
export function sugerirValorVariavel(valores: number[]): boolean {
    if (valores.length < 2) return false
    const min = Math.min(...valores)
    return Math.max(...valores) > min * 1.05
}

/**
 * A pendente que nasce com a conta: o ciclo depois do último lançamento (a data UTC, a mesma da
 * instância paga que a RPC grava), pela recorrência do 6A, e andando de ciclo em ciclo até hoje ou
 * depois: a conta nunca nasce atrasada. Sem lançamento, o primeiro a partir de hoje.
 */
export function proximoVencimentoDaRecorrencia(datas: string[], dia: number, hojeYmd: string): string | null {
    const ultimo = datas.map((d) => d.slice(0, 10)).sort().at(-1)
    if (!ultimo) return computeFirstDueYmd({ startYmd: hojeYmd, dueDayOfMonth: dia })
    const agenda = { frequency: "monthly", due_day_of_month: dia, end_date: null, is_active: true } as const
    let proximo = computeNextBillInstanceDueYmd(agenda, ultimo)
    while (proximo && proximo < hojeYmd) proximo = computeNextBillInstanceDueYmd(agenda, proximo)
    return proximo
}

export async function virarAssinatura(insight: Insight, a: AjustesDaRecorrencia): Promise<Resultado> {
    const { error } = await supabase.rpc("virar_assinatura", {
        p_insight_id: insight.id,
        p_nome: a.nome.trim(),
        p_valor: a.valor,
        p_dia: a.dia,
        p_payment_method: texto(insight.payload.payment_method),
        p_card_id: texto(insight.payload.card_id),
        p_category_id: a.categoryId,
    })
    if (error) return falha(error, "Não foi possível criar a assinatura.")
    dispatchFinanceTransactionsMutated()
    return { ok: true }
}

export async function virarConta(insight: Insight, a: AjustesDaRecorrencia): Promise<Resultado> {
    const lidos = await lancamentosDaRecorrencia(insight)
    if (!lidos.ok) return { ok: false, erro: lidos.erro }
    const { error } = await supabase.rpc("virar_conta", {
        p_insight_id: insight.id,
        p_nome: a.nome.trim(),
        p_dia: a.dia,
        p_valor_variavel: a.valorVariavel,
        p_category_id: a.categoryId,
        p_next_due_date: proximoVencimentoDaRecorrencia(
            lidos.lancamentos.map((l) => l.date),
            a.dia,
            localYmdFromDate(new Date()),
        ),
    })
    if (error) return falha(error, "Não foi possível criar a conta a pagar.")
    dispatchFinanceTransactionsMutated()
    return { ok: true }
}

// ponytail: a mutação já valeu quando o `marcar` falha; o insight volta na
// próxima leitura e repetir a ação é inofensivo (mesmo valor, id já apagado).
async function marcarDepois(insight: Insight): Promise<Resultado> {
    await marcarInsight(insight.id, "acted")
    return { ok: true }
}

export async function atualizarPrecoDaAssinatura(insight: Insight): Promise<Resultado> {
    const subscriptionId = texto(insight.payload.assinaturaId)
    const para = Number(insight.payload.para)
    if (!subscriptionId || !(para > 0)) return { ok: false, erro: "Este insight não aceita essa ação." }
    const r = await updateSubscription({ workspaceId: insight.workspace_id, subscriptionId, payload: { amount: para } })
    if (!r.ok) return { ok: false, erro: r.errorMessage }
    return marcarDepois(insight)
}

type LinhaDoRepetido = { id: string; created_at: string; needs_review: boolean; anexos: number }

/**
 * Dos lançamentos repetidos, o que apagar: fica o que tem anexo, depois o já revisado, depois o
 * mais antigo. Com menos de dois, não há o que apagar (`null`).
 */
export function qualApagar(linhas: LinhaDoRepetido[]): string | null {
    if (linhas.length < 2) return null
    const [, ...resto] = [...linhas].sort(
        (a, b) =>
            Number(b.anexos > 0) - Number(a.anexos > 0) ||
            Number(!b.needs_review) - Number(!a.needs_review) ||
            a.created_at.localeCompare(b.created_at),
    )
    return resto[0].id
}

/** Dos dois lançamentos iguais, apaga o que `qualApagar` manda (o outro fica). */
export async function apagarUm(
    insight: Insight,
    confirmar: (mensagem: string) => boolean = (m) => window.confirm(m),
    /** Com ele, otimista: o lançamento some das listas já, e o erro é o toast da escrita. */
    queryClient?: QueryClient,
): Promise<Resultado> {
    const lista = ids(insight.payload.ids)
    if (lista.length === 0) return { ok: false, erro: "Este insight não aceita essa ação." }
    const lidas = await supabase.from("transactions").select("id,created_at,needs_review").in("id", lista)
    if (lidas.error) return falha(lidas.error, "Não foi possível ler os lançamentos.")
    const linhas = (lidas.data as Array<{ id: string; created_at: string; needs_review: boolean }> | null) ?? []
    const anexados = await supabase.from("attachments").select("transaction_id").in("transaction_id", lista)
    // Sem saber dos anexos, apagar poderia levar o lançamento que tem um: aborta.
    if (anexados.error) return falha(anexados.error, "Não foi possível ler os anexos.")
    const comAnexo = (anexados.data as Array<{ transaction_id: string }> | null) ?? []
    const alvo = qualApagar(
        linhas.map((l) => ({ ...l, anexos: comAnexo.filter((x) => x.transaction_id === l.id).length })),
    )
    // Só um sobrou: a duplicata já foi desfeita, só falta marcar. (A RLS também esconde linhas de
    // quem não pode ler; o papel não está à mão aqui, então os dois casos se tratam igual.)
    if (!alvo) return marcarDepois(insight)
    const descricao = texto(insight.payload.descricao) ?? "o lançamento"
    if (!confirmar(`Apagar um dos dois lançamentos de ${descricao}? O que tem anexo, ou já foi revisado, fica.`))
        return { ok: false, erro: null }
    if (queryClient) {
        const ok = await excluirNasListas({ queryClient, workspaceId: insight.workspace_id, id: alvo })
        if (!ok) return { ok: false, erro: null }
        return marcarDepois(insight)
    }
    const r = await deleteTransactionById(alvo, insight.workspace_id)
    if (!r.ok) return { ok: false, erro: r.errorMessage }
    return marcarDepois(insight)
}

/** O seguro baixo (spec §11): abaixo de 10% da renda do mês, e só com renda. */
export function seguroEstaBaixo(s: Pick<Seguro, "seguro" | "receitas">): boolean {
    const renda = s.receitas.recebidas + s.receitas.previstas
    return renda > 0 && s.seguro < 0.1 * renda
}

/** A linha do relatório do mês: o seguro daquele mês, sempre pela função do Bloco 5, na hora. */
export function linhaDoSeguroDoMes(dados: DadosDaPrevisao, ym: string): string {
    const { seguro } = seguroParaGastar(dados, ym)
    return seguro >= 0 ? "Seguro para gastar: cumprido" : `Seguro para gastar: passou ${currencyBRL(-seguro)}`
}

/**
 * O filtro da leitura da caixa (`.or()` do PostgREST): todo tipo, menos o seguro baixo de um mês
 * que passou. O `textoNaCaixa` o esconde, e sem o filtro ele seguiria ocupando uma das 20 linhas,
 * um fantasma a mais por mês. A chave entre aspas porque `:` é reservado no filtro.
 */
export const filtroDaCaixa = (hojeYmd: string) => `kind.neq.seguro_baixo,dedupe_key.eq."seguro:${hojeYmd.slice(0, 7)}"`

/** O mês do seguro baixo: `payload.ym`, ou o da chave `seguro:{ym}` (os registrados antes do campo). */
function mesDoSeguroBaixo(insight: Insight): string | null {
    if (typeof insight.payload.ym === "string") return insight.payload.ym
    return /^seguro:(\d{4}-\d{2})$/.exec(insight.dedupe_key ?? "")?.[1] ?? null
}

/**
 * O texto que a caixa mostra, ou `null` para não mostrar. O seguro baixo nunca exibe o número
 * guardado: no mês corrente ele é o `seguroParaGastar` de agora (o mesmo do cartão ao lado), e some
 * quando deixou de estar baixo; de um mês que passou, ou sem a previsão carregada, ele não aparece.
 */
export function textoNaCaixa(
    insight: Insight,
    dados: DadosDaPrevisao | null,
    papel: WorkspaceRole | null = null,
): Texto | null {
    if (insight.kind === "limite_pessoa") {
        // O destino sai do papel de quem lê agora, nunca de um guardado no insight.
        const t = textoDoInsight(insight.kind, insight.payload ?? {})
        return t.acao ? { ...t, acao: { ...t.acao, href: destinoDoInsightDeLimite(papel) } } : t
    }
    if (insight.kind !== "seguro_baixo") return textoDoInsight(insight.kind, insight.payload ?? {})
    if (!dados || mesDoSeguroBaixo(insight) !== dados.hojeYmd.slice(0, 7)) return null
    const agora = seguroParaGastar(dados)
    if (!seguroEstaBaixo(agora)) return null
    return textoDoInsight("seguro_baixo", { ...insight.payload, seguro: agora.seguro })
}

/**
 * O status de um toque no link da ação. O sazonal só abre o cadastro, e a conta ainda não existe:
 * ele fica `seen`. Os outros links são a própria ação (ver a fatura, o mês, a previsão).
 */
export const statusAoTocarOLink = (kind: string): "seen" | "acted" => (kind === "sazonal" ? "seen" : "acted")
