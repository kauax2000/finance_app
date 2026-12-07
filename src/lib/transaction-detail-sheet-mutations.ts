import {
    TRANSACTION_SAVE_TOAST_ID,
    type InstallmentPlanUpdatePayload,
    type TransactionFormSavePayload,
    type TransactionSaveResult,
} from "@/components/transactions/transaction-form-types"
import { scheduleEvaluateCreditCardAlerts } from "@/lib/credit-card-notifications"
import { invokeEdgeJson } from "@/lib/edge-invoke"
import { isOnline } from "@/lib/offline/connectivity"
import {
    deleteInstallmentPlanCascade,
    deletePlainTransactionById,
    saveTransaction,
    updateInstallmentPlan,
} from "@/lib/transactions/mutations"
import {
    partitionTransactionDeletes,
    type TransactionDeleteRow,
} from "@/lib/transactions/delete-transactions"
import type { Transaction } from "@/lib/supabase"
import { toastError, toastSuccess } from "@/lib/toast"
import type { SupabaseClient, User } from "@supabase/supabase-js"
import type { QueryClient, QueryKey } from "@tanstack/react-query"
import { buildTransactionRow, type SaveTransactionContext } from "@/lib/transactions/mutations"
import {
    ehPrimeiraPaginaSemFiltro,
    escreverNasTransacoes,
    marcadosAConferir,
} from "@/lib/transactions/otimista"
import { numberBR } from "@/lib/formatters"

type DbClient = SupabaseClient

/** O assunto da exclusão: o "excluída" da nova tentativa toma o lugar do erro. */
const DELETE_TOAST_ID = "excluir-transacoes"

export type DeleteTransactionsOptions = {
    rows?: TransactionDeleteRow[]
    /** Com ele, a exclusão é otimista (ver `persistTransactionSave`). */
    queryClient?: QueryClient
}

/**
 * O lançamento como a lista o mostra antes da resposta: editando, os campos
 * novos na linha; criando, uma linha de id provisório no topo da primeira
 * página sem filtro (a releitura do fim a troca pela do banco).
 */
function linhaSalvaNoCache(ctx: SaveTransactionContext, payload: TransactionFormSavePayload) {
    const { user_id: _u, workspace_id: _w, ...campos } = buildTransactionRow(ctx, payload)
    void _u
    void _w
    const editingId = payload.editingId ?? ctx.editingTransactionId ?? null
    const nova = {
        ...campos,
        id: `otimista-${Math.random().toString(36).slice(2)}`,
        user_id: ctx.userId,
        workspace_id: ctx.workspaceId,
        created_at: new Date().toISOString(),
    } as unknown as Transaction
    return (ts: Transaction[], chave: QueryKey): Transaction[] => {
        if (editingId) {
            if (!ts.some((t) => t.id === editingId)) return ts
            return ts.map((t) => (t.id === editingId ? ({ ...t, ...campos } as Transaction) : t))
        }
        return ehPrimeiraPaginaSemFiltro(chave) ? [nova, ...ts] : ts
    }
}

export async function persistTransactionSave(options: {
    supabase: DbClient
    user: User
    workspaceId: string
    payload: TransactionFormSavePayload
    resolveEditingTransaction: (editingId: string) => Transaction | null
    onAfterSuccess: (id?: string) => Promise<void>
    /**
     * Com ele, a escrita é otimista: a linha muda (ou entra) nas listas antes da
     * resposta, volta no erro, e a releitura do fim é a desta escrita — o
     * `onAfterSuccess` não precisa invalidar de novo.
     */
    queryClient?: QueryClient
}): Promise<TransactionSaveResult> {
    const {
        supabase,
        user,
        workspaceId,
        payload,
        resolveEditingTransaction,
        onAfterSuccess,
        queryClient,
    } = options

    void supabase
    void resolveEditingTransaction

    const editing = payload.editingId
        ? resolveEditingTransaction(payload.editingId)
        : null

    const ctx = {
        userId: user.id,
        workspaceId,
        editingTransactionId: payload.editingId,
    }
    let result: Awaited<ReturnType<typeof saveTransaction>>
    if (queryClient) {
        let salvo: typeof result | null = null
        // Contado antes: durante o otimista a linha já aparece conferida.
        const saindo = payload.editingId ? marcadosAConferir(queryClient, workspaceId, [payload.editingId]) : 0
        const ok = await escreverNasTransacoes({
            queryClient,
            workspaceId,
            mudar: linhaSalvaNoCache(ctx, payload),
            aConferir: (n) => n - saindo,
            escrever: async () => {
                salvo = await saveTransaction(ctx, payload)
                return salvo.ok ? null : salvo.errorMessage
            },
            mensagemDeErro: payload.editingId
                ? "Não foi possível atualizar a transação."
                : "Não foi possível criar a transação.",
            opcoesDoToast: { id: TRANSACTION_SAVE_TOAST_ID },
        })
        if (!ok || !salvo) return false
        result = salvo
    } else {
        result = await saveTransaction(ctx, payload)
    }

    if (!result.ok) {
        toastError(result.errorMessage, { id: TRANSACTION_SAVE_TOAST_ID })
        return false
    }

    const offline = !isOnline()

    if (editing) {
        toastSuccess(
            offline ? "Transação atualizada offline" : "Transação atualizada",
            {
                id: TRANSACTION_SAVE_TOAST_ID,
                description: offline ? "Sincroniza quando houver conexão." : undefined,
            }
        )
        if (payload.type === "expense" && isOnline()) {
            void invokeEdgeJson("evaluate-budgets", {
                body: {
                    category_id: payload.categoryId,
                    occurred_at: payload.dateIso,
                    payment_method: payload.paymentMethod,
                    payment_credit_card_id: payload.paymentCreditCardId,
                    // A linha decide carteira e autor (o limite é de quem lançou).
                    transaction_id: payload.editingId,
                },
            }).catch(() => {
                /* non-blocking */
            })
            scheduleEvaluateCreditCardAlerts({
                workspaceId,
                type: payload.type,
                paymentMethod: payload.paymentMethod,
                paymentCreditCardId: payload.paymentCreditCardId,
                categoryId: payload.categoryId,
                dateIso: payload.dateIso,
            })
        }
    } else {
        if (payload.type === "expense" && isOnline()) {
            void invokeEdgeJson("evaluate-budgets", {
                body: {
                    category_id: payload.categoryId,
                    occurred_at: payload.dateIso,
                    payment_method: payload.paymentMethod,
                    payment_credit_card_id: payload.paymentCreditCardId,
                    transaction_id: result.id,
                    workspace_id: workspaceId,
                },
            }).catch(() => {
                /* non-blocking */
            })
            scheduleEvaluateCreditCardAlerts({
                workspaceId,
                type: payload.type,
                paymentMethod: payload.paymentMethod,
                paymentCreditCardId: payload.paymentCreditCardId,
                categoryId: payload.categoryId,
                dateIso: payload.dateIso,
            })
        }

        // Offline não há id.
        const insertedId = result.id
        toastSuccess(offline ? "Transação salva offline" : "Transação criada", {
            id: TRANSACTION_SAVE_TOAST_ID,
            description: offline ? "Sincroniza quando houver conexão." : undefined,
            action: insertedId
                ? { label: "Ver", href: `/transactions?txn=${insertedId}` }
                : undefined,
        })
    }

    await onAfterSuccess(result.id)
    return { id: result.id }
}

export async function persistInstallmentPlanUpdate(options: {
    supabase: DbClient
    planId: string
    payload: InstallmentPlanUpdatePayload
    onAfterSuccess: () => Promise<void>
}): Promise<boolean> {
    const { planId, payload, onAfterSuccess } = options

    const result = await updateInstallmentPlan(planId, payload)

    if (!result.ok) {
        toastError(result.errorMessage, { id: TRANSACTION_SAVE_TOAST_ID })
        return false
    }

    toastSuccess("Plano da compra atualizado", { id: TRANSACTION_SAVE_TOAST_ID })
    await onAfterSuccess()
    return true
}

async function resolveTransactionDeleteRows(
    supabase: DbClient,
    ids: string[],
    workspaceId: string,
    rows?: TransactionDeleteRow[]
): Promise<
    { ok: true; rows: TransactionDeleteRow[] } | { ok: false; errorMessage: string }
> {
    if (rows != null && rows.length > 0) {
        const byId = new Map(rows.map((row) => [row.id, row]))
        return {
            ok: true,
            rows: ids.map((id) => byId.get(id) ?? { id, installment_plan_id: null }),
        }
    }

    const { data, error } = await supabase
        .from("transactions")
        .select("id, installment_plan_id")
        .eq("workspace_id", workspaceId)
        .in("id", ids)

    if (error) {
        return {
            ok: false,
            errorMessage: "Não foi possível carregar as transações para exclusão.",
        }
    }

    const byId = new Map(
        (data ?? []).map((row) => [
            String(row.id),
            {
                id: String(row.id),
                installment_plan_id:
                    row.installment_plan_id != null
                        ? String(row.installment_plan_id)
                        : null,
            },
        ])
    )

    return {
        ok: true,
        rows: ids.map((id) => byId.get(id) ?? { id, installment_plan_id: null }),
    }
}

export async function deleteTransactionsByIds(
    supabase: DbClient,
    ids: string[],
    workspaceId: string,
    options?: DeleteTransactionsOptions
): Promise<boolean> {
    if (!ids.length) return false

    let partes: ReturnType<typeof partitionTransactionDeletes> | null = null
    // Na escrita otimista a releitura é a do fim dela: a ponte não dispara por dentro.
    const avisar = !options?.queryClient
    const executar = async (): Promise<string | null> => {
        const resolved = await resolveTransactionDeleteRows(
            supabase,
            ids,
            workspaceId,
            options?.rows
        )
        if (!resolved.ok) return resolved.errorMessage
        partes = partitionTransactionDeletes(resolved.rows)
        for (const planId of partes.planIds) {
            const result = await deleteInstallmentPlanCascade(planId, workspaceId, { avisar })
            if (!result.ok) return result.errorMessage
        }
        for (const id of partes.plainTransactionIds) {
            const result = await deletePlainTransactionById(id, workspaceId, { avisar })
            if (!result.ok) return result.errorMessage
        }
        return null
    }

    const queryClient = options?.queryClient
    if (queryClient) {
        // As parcelas do mesmo plano saem juntas (o cascade); o plano vem das linhas conhecidas.
        const sai = new Set(ids)
        const planos = new Set(
            (options?.rows ?? []).flatMap((r) => (r.installment_plan_id ? [r.installment_plan_id] : []))
        )
        const saindo = marcadosAConferir(queryClient, workspaceId, ids)
        const ok = await escreverNasTransacoes({
            queryClient,
            workspaceId,
            mudar: (ts) => {
                const ficam = ts.filter(
                    (t) => !sai.has(t.id) && !(t.installment_plan_id && planos.has(t.installment_plan_id))
                )
                return ficam.length === ts.length ? ts : ficam
            },
            aConferir: (n) => n - saindo,
            escrever: executar,
            mensagemDeErro:
                ids.length === 1 ? "Não foi possível excluir a transação." : "Não foi possível excluir as transações.",
            opcoesDoToast: { id: DELETE_TOAST_ID },
        })
        if (!ok) return false
    } else {
        const erro = await executar()
        if (erro) {
            toastError(erro, { id: DELETE_TOAST_ID })
            return false
        }
    }
    if (!partes) return false
    const { planIds, plainTransactionIds } = partes as ReturnType<typeof partitionTransactionDeletes>

    const offline = !isOnline()
    const installmentOnly =
        planIds.length > 0 && plainTransactionIds.length === 0

    if (offline) {
        toastSuccess(
            installmentOnly
                ? planIds.length === 1
                    ? "Cancelamento enfileirado"
                    : `${numberBR(planIds.length)} cancelamentos enfileirados`
                : ids.length === 1
                  ? "Exclusão enfileirada"
                  : `${numberBR(ids.length)} exclusões enfileiradas`,
            { id: DELETE_TOAST_ID, description: "Sincroniza ao voltar online." }
        )
        return true
    }

    if (installmentOnly) {
        toastSuccess(
            planIds.length === 1
                ? "Compra parcelada cancelada"
                : `${numberBR(planIds.length)} compras parceladas canceladas`,
            { id: DELETE_TOAST_ID }
        )
        return true
    }

    toastSuccess(
        ids.length === 1
            ? "Transação excluída"
            : `${numberBR(ids.length)} transações excluídas`,
        { id: DELETE_TOAST_ID }
    )
    return true
}
