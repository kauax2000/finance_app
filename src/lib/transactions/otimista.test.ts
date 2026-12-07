import { QueryClient } from "@tanstack/react-query"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { Transaction } from "@/lib/supabase"

const h = vi.hoisted(() => ({
    save: null as null | ((...a: unknown[]) => Promise<unknown>),
    excluir: vi.fn(),
    encerrar: vi.fn(),
    cascata: vi.fn(),
    categorizar: vi.fn(),
    conferir: vi.fn(),
    conferirTodos: vi.fn(),
    online: true,
    toastError: vi.fn(),
    toastSuccess: vi.fn(),
    dispatch: vi.fn(),
}))

vi.mock("@/lib/supabase", () => ({ supabase: {} }))
vi.mock("@/lib/toast", () => ({
    toastError: (...a: unknown[]) => h.toastError(...a),
    toastSuccess: (...a: unknown[]) => h.toastSuccess(...a),
}))
vi.mock("@/lib/offline/connectivity", () => ({ isOnline: () => h.online }))
vi.mock("@/lib/edge-invoke", () => ({ invokeEdgeJson: () => Promise.resolve() }))
vi.mock("@/lib/credit-card-notifications", () => ({ scheduleEvaluateCreditCardAlerts: () => {} }))
vi.mock("@/lib/workspace-data-events", () => ({ dispatchFinanceTransactionsMutated: () => h.dispatch() }))
// A fila offline de verdade guarda no IndexedDB: aqui ela só enfileira.
vi.mock("@/lib/offline/mutation-gateway", () => ({
    executeMutation: async (o: { onQueued?: () => void; onlineFn: () => Promise<unknown> }) => {
        if (h.online) return { ok: true, data: await o.onlineFn() }
        o.onQueued?.()
        return { ok: true, queued: true, mutationId: "m1" }
    },
}))
vi.mock("@/lib/transactions/mutations", async (original) => {
    const real = await original<typeof import("@/lib/transactions/mutations")>()
    return {
        ...real,
        saveTransaction: (...a: Parameters<typeof real.saveTransaction>) =>
            h.save ? h.save(...a) : real.saveTransaction(...a),
        deletePlainTransactionById: (...a: unknown[]) => h.excluir(...a),
        deleteTransactionById: (...a: unknown[]) => h.excluir(...a),
        encerrarInstallmentPlan: (...a: unknown[]) => h.encerrar(...a),
        deleteInstallmentPlanCascade: (...a: unknown[]) => h.cascata(...a),
        categorizarEmLote: (...a: unknown[]) => h.categorizar(...a),
        marcarConferidos: (...a: unknown[]) => h.conferir(...a),
        marcarTodosConferidos: (...a: unknown[]) => h.conferirTodos(...a),
    }
})

import { deleteTransactionsByIds, persistTransactionSave } from "@/lib/transaction-detail-sheet-mutations"
import { categorizarNasListas, conferirNasListas, encerrarNasListas, excluirNasListas } from "./otimista"
import { installmentPlansKeys } from "@/lib/queries/keys"
import { transacoesKeys } from "@/lib/queries/keys"

const WS = "ws1"
const PAGINA = transacoesKeys.pagina(WS, { type: "all", q: "", filtros: [], sort: { key: "date", dir: "desc" }, page: 1 })
const CONTAGEM = transacoesKeys.aConferir(WS)
const USER = { id: "u1" } as never

function linha(id: string, extra: Partial<Transaction> = {}): Transaction {
    return {
        id,
        user_id: "u1",
        workspace_id: WS,
        type: "expense",
        amount: 10,
        description: id,
        date: "2026-12-01",
        category_id: null,
        needs_review: false,
        ...extra,
    } as Transaction
}

type Pagina = { transactions: Transaction[]; totalCount: number }

function criar() {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    qc.setQueryData<Pagina>(PAGINA, {
        transactions: [linha("a", { needs_review: true }), linha("b"), linha("c", { installment_plan_id: "p1" })],
        totalCount: 3,
    })
    qc.setQueryData<number>(CONTAGEM, 1)
    return qc
}

const ids = (qc: QueryClient) => qc.getQueryData<Pagina>(PAGINA)!.transactions.map((t) => t.id)

function adiada<T = unknown>() {
    let resolver!: (v: T) => void
    let rejeitar!: (e: unknown) => void
    const promessa = new Promise<T>((res, rej) => {
        resolver = res
        rejeitar = rej
    })
    return { promessa, resolver, rejeitar }
}

const payload = (extra: Record<string, unknown> = {}) =>
    ({
        type: "expense",
        amount: 42,
        description: "Mercado",
        dateIso: "2026-12-05",
        categoryId: null,
        isRecurring: false,
        recurringInterval: null,
        paymentMethod: "pix",
        paymentCreditCardId: null,
        ...extra,
    }) as never

function salvar(qc: QueryClient, p: unknown) {
    return persistTransactionSave({
        supabase: {} as never,
        user: USER,
        workspaceId: WS,
        payload: p as never,
        resolveEditingTransaction: () => null,
        onAfterSuccess: async () => {},
        queryClient: qc,
    })
}

beforeEach(() => {
    h.save = null
    h.online = true
    for (const f of [h.encerrar, h.excluir, h.cascata, h.categorizar, h.conferir, h.conferirTodos, h.toastError, h.toastSuccess, h.dispatch])
        f.mockReset()
})

describe("transações otimistas", () => {
    it("lançar aparece antes da resposta", async () => {
        const qc = criar()
        const servidor = adiada()
        h.save = () => servidor.promessa
        const feito = salvar(qc, payload())
        await vi.waitFor(() => expect(ids(qc)).toHaveLength(4))
        expect(qc.getQueryData<Pagina>(PAGINA)!.transactions[0]).toMatchObject({ description: "Mercado", amount: 42 })
        expect(qc.getQueryData<Pagina>(PAGINA)!.totalCount).toBe(4)
        servidor.resolver({ ok: true, id: "novo" })
        await expect(feito).resolves.toEqual({ id: "novo" })
    })

    it("lançar volta no erro", async () => {
        const qc = criar()
        h.save = async () => ({ ok: false, errorMessage: "Sem permissão." })
        await expect(salvar(qc, payload())).resolves.toBe(false)
        expect(ids(qc)).toEqual(["a", "b", "c"])
        // A mensagem do servidor fica no toast (o mesmo assunto da genérica).
        expect(h.toastError).toHaveBeenCalledTimes(1)
        expect(h.toastError.mock.calls[0][1]).toMatchObject({ description: "Sem permissão." })
    })

    it("editar aparece antes da resposta e tira o a conferir", async () => {
        const qc = criar()
        const servidor = adiada()
        h.save = () => servidor.promessa
        const feito = salvar(qc, payload({ editingId: "a", amount: 99 }))
        await vi.waitFor(() =>
            expect(qc.getQueryData<Pagina>(PAGINA)!.transactions[0]).toMatchObject({ id: "a", amount: 99, needs_review: false }),
        )
        expect(qc.getQueryData(CONTAGEM)).toBe(0)
        servidor.resolver({ ok: true })
        await feito
    })

    it("editar volta no erro", async () => {
        const qc = criar()
        h.save = async () => ({ ok: false, errorMessage: "falhou" })
        await salvar(qc, payload({ editingId: "a", amount: 99 }))
        expect(h.toastError).toHaveBeenCalledTimes(1)
        expect(qc.getQueryData<Pagina>(PAGINA)!.transactions[0]).toMatchObject({ id: "a", amount: 10, needs_review: true })
        expect(qc.getQueryData(CONTAGEM)).toBe(1)
    })

    it("excluir uma aparece antes da resposta", async () => {
        const qc = criar()
        const servidor = adiada()
        h.excluir.mockReturnValue(servidor.promessa)
        const feito = deleteTransactionsByIds({} as never, ["b"], WS, { rows: [{ id: "b", installment_plan_id: null }], queryClient: qc })
        await vi.waitFor(() => expect(ids(qc)).toEqual(["a", "c"]))
        // Otimista: a ponte não dispara por dentro; a releitura é a do fim da escrita.
        expect(h.excluir).toHaveBeenCalledWith("b", WS, { avisar: false })
        servidor.resolver({ ok: true })
        await expect(feito).resolves.toBe(true)
    })

    it("excluir em lote aparece antes da resposta (a parcelada sai pelo plano)", async () => {
        const qc = criar()
        const servidor = adiada()
        h.excluir.mockReturnValue(servidor.promessa)
        h.cascata.mockResolvedValue({ ok: true })
        const feito = deleteTransactionsByIds({} as never, ["a", "c"], WS, {
            rows: [
                { id: "a", installment_plan_id: null },
                { id: "c", installment_plan_id: "p1" },
            ],
            queryClient: qc,
        })
        await vi.waitFor(() => expect(ids(qc)).toEqual(["b"]))
        expect(qc.getQueryData(CONTAGEM)).toBe(0)
        servidor.resolver({ ok: true })
        await expect(feito).resolves.toBe(true)
    })

    it("excluir volta no erro", async () => {
        const qc = criar()
        h.excluir.mockResolvedValue({ ok: false, errorMessage: "falhou" })
        const ok = await deleteTransactionsByIds({} as never, ["a", "b"], WS, {
            rows: [
                { id: "a", installment_plan_id: null },
                { id: "b", installment_plan_id: null },
            ],
            queryClient: qc,
        })
        expect(ok).toBe(false)
        expect(ids(qc)).toEqual(["a", "b", "c"])
        expect(qc.getQueryData(CONTAGEM)).toBe(1)
        expect(h.toastError).toHaveBeenCalledTimes(1)
        expect(h.toastError.mock.calls[0][1]).toMatchObject({ description: "falhou" })
    })

    it("mudar categoria aparece antes da resposta", async () => {
        const qc = criar()
        const servidor = adiada()
        h.categorizar.mockReturnValue(servidor.promessa)
        const cat = { id: "cat1", name: "Mercado" } as never
        const feito = categorizarNasListas({ queryClient: qc, workspaceId: WS, ids: ["a", "b"], categoria: cat })
        await vi.waitFor(() =>
            expect(qc.getQueryData<Pagina>(PAGINA)!.transactions.slice(0, 2)).toEqual([
                expect.objectContaining({ id: "a", category_id: "cat1", needs_review: false }),
                expect.objectContaining({ id: "b", category_id: "cat1" }),
            ]),
        )
        expect(qc.getQueryData(CONTAGEM)).toBe(0)
        servidor.resolver(undefined)
        await expect(feito).resolves.toBe(true)
    })

    it("mudar categoria volta no erro", async () => {
        const qc = criar()
        h.categorizar.mockRejectedValue(new Error("falhou"))
        const ok = await categorizarNasListas({ queryClient: qc, workspaceId: WS, ids: ["a"], categoria: null })
        expect(ok).toBe(false)
        expect(h.categorizar).toHaveBeenCalledWith(["a"], null, WS, { avisar: false })
        expect(h.toastError).toHaveBeenCalledTimes(1)
        expect(qc.getQueryData<Pagina>(PAGINA)!.transactions[0]).toMatchObject({ id: "a", needs_review: true })
        expect(qc.getQueryData(CONTAGEM)).toBe(1)
    })

    it("conferir aparece antes da resposta, sem a ponte, e volta no erro com um toast só", async () => {
        const qc = criar()
        const servidor = adiada()
        h.conferir.mockReturnValue(servidor.promessa)
        const feito = conferirNasListas({ queryClient: qc, workspaceId: WS, ids: ["a"] })
        await vi.waitFor(() => expect(qc.getQueryData(CONTAGEM)).toBe(0))
        expect(h.conferir).toHaveBeenCalledWith(["a"], WS, { avisar: false })
        servidor.rejeitar(new Error("falhou"))
        await expect(feito).resolves.toBe(false)
        expect(qc.getQueryData(CONTAGEM)).toBe(1)
        expect(qc.getQueryData<Pagina>(PAGINA)!.transactions[0].needs_review).toBe(true)
        expect(h.toastError).toHaveBeenCalledTimes(1)
    })

    it("sem rede vai para a fila sem erro", async () => {
        h.online = false
        const qc = criar()
        // O `saveTransaction` de verdade: sem rede, o gateway enfileira e resolve.
        const r = await salvar(qc, payload())
        expect(r).toEqual({ id: undefined })
        expect(h.toastError).not.toHaveBeenCalled()
        expect(h.dispatch).toHaveBeenCalled()
        // O otimista fica: a linha espera a fila sincronizar.
        expect(ids(qc)).toHaveLength(4)
        expect(h.toastSuccess).toHaveBeenCalledWith("Transação salva offline", expect.anything())
    })

    it("encerrar parcelada aparece antes da resposta, sem a ponte", async () => {
        const qc = criar()
        const PLANOS = installmentPlansKeys.list(WS)
        qc.setQueryData(PLANOS, [{ id: "p1", is_active: true, total_installments: 3 }])
        const servidor = adiada()
        h.encerrar.mockReturnValue(servidor.promessa)
        const feito = encerrarNasListas({ queryClient: qc, workspaceId: WS, planId: "p1" })
        await vi.waitFor(() => expect(qc.getQueryData(PLANOS)).toEqual([expect.objectContaining({ id: "p1", is_active: false })]))
        expect(h.encerrar).toHaveBeenCalledWith("p1", { avisar: false })
        servidor.resolver({ ok: true })
        await expect(feito).resolves.toBe(true)
    })

    it("encerrar parcelada volta no erro com um toast só", async () => {
        const qc = criar()
        const PLANOS = installmentPlansKeys.list(WS)
        qc.setQueryData(PLANOS, [{ id: "p1", is_active: true, total_installments: 3 }])
        h.encerrar.mockResolvedValue({ ok: false, errorMessage: "falhou" })
        await expect(encerrarNasListas({ queryClient: qc, workspaceId: WS, planId: "p1" })).resolves.toBe(false)
        expect(qc.getQueryData(PLANOS)).toEqual([expect.objectContaining({ id: "p1", is_active: true })])
        expect(h.toastError).toHaveBeenCalledTimes(1)
    })

    it("apagar repetido aparece antes da resposta, sem a ponte", async () => {
        const qc = criar()
        const servidor = adiada()
        h.excluir.mockReturnValue(servidor.promessa)
        const feito = excluirNasListas({ queryClient: qc, workspaceId: WS, id: "b" })
        await vi.waitFor(() => expect(ids(qc)).toEqual(["a", "c"]))
        expect(h.excluir).toHaveBeenCalledWith("b", WS, { avisar: false })
        servidor.resolver({ ok: true })
        await expect(feito).resolves.toBe(true)
    })

    it("apagar repetido volta no erro com um toast só", async () => {
        const qc = criar()
        h.excluir.mockResolvedValue({ ok: false, errorMessage: "falhou" })
        await expect(excluirNasListas({ queryClient: qc, workspaceId: WS, id: "b" })).resolves.toBe(false)
        expect(ids(qc)).toEqual(["a", "b", "c"])
        expect(h.toastError).toHaveBeenCalledTimes(1)
    })
})
