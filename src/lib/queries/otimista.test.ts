import { QueryClient } from "@tanstack/react-query"
import { beforeEach, describe, expect, it, vi } from "vitest"

const toastError = vi.fn()
vi.mock("@/lib/toast", () => ({ toastError: (...a: unknown[]) => toastError(...a) }))

import { escreverOtimista } from "./otimista"

type Linha = { id: string; nome: string }
const LISTA = ["lista", "ws1"] as const
const FILTRADA = ["lista", "ws1", { pagina: 2 }] as const

function criar() {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    qc.setQueryData<Linha[]>(LISTA, [{ id: "a", nome: "A" }])
    qc.setQueryData<Linha[]>(FILTRADA, [{ id: "b", nome: "B" }])
    return qc
}

function adiada() {
    let resolver!: () => void
    let rejeitar!: (e: unknown) => void
    const promessa = new Promise<void>((res, rej) => {
        resolver = res
        rejeitar = rej
    })
    return { promessa, resolver, rejeitar }
}

describe("escreverOtimista", () => {
    beforeEach(() => toastError.mockReset())

    it("mostra o novo antes da resposta e invalida as chaves no fim", async () => {
        const qc = criar()
        const invalidar = vi.spyOn(qc, "invalidateQueries")
        const servidor = adiada()
        const feito = escreverOtimista<Linha[]>({
            queryClient: qc,
            chaves: [LISTA],
            aplicar: (antes) => antes?.map((l) => ({ ...l, nome: l.nome + "!" })),
            escrever: () => servidor.promessa,
            mensagemDeErro: "Não foi possível salvar.",
        })
        await vi.waitFor(() => expect(qc.getQueryData(LISTA)).toEqual([{ id: "a", nome: "A!" }]))
        // A chave é prefixo: a página filtrada também muda.
        expect(qc.getQueryData(FILTRADA)).toEqual([{ id: "b", nome: "B!" }])
        expect(invalidar).not.toHaveBeenCalled()
        servidor.resolver()
        await expect(feito).resolves.toBe(true)
        expect(invalidar).toHaveBeenCalledWith({ queryKey: LISTA })
        expect(toastError).not.toHaveBeenCalled()
    })

    it("no erro devolve o cache de antes e mostra o erro uma vez", async () => {
        const qc = criar()
        const invalidar = vi.spyOn(qc, "invalidateQueries")
        const ok = await escreverOtimista<Linha[]>({
            queryClient: qc,
            chaves: [LISTA],
            aplicar: () => [],
            escrever: () => Promise.reject(new Error("recusado")),
            mensagemDeErro: "Não foi possível excluir.",
        })
        expect(ok).toBe(false)
        expect(qc.getQueryData(LISTA)).toEqual([{ id: "a", nome: "A" }])
        expect(qc.getQueryData(FILTRADA)).toEqual([{ id: "b", nome: "B" }])
        expect(toastError).toHaveBeenCalledTimes(1)
        expect(toastError).toHaveBeenCalledWith("Não foi possível excluir.", undefined)
        expect(invalidar).toHaveBeenCalledWith({ queryKey: LISTA })
    })

    it("duas chamadas seguidas: a segunda vê o resultado da primeira", async () => {
        const qc = criar()
        const primeira = adiada()
        const um = escreverOtimista<Linha[]>({
            queryClient: qc,
            chaves: [LISTA],
            aplicar: (antes) => antes?.map((l) => ({ ...l, nome: "editado" })),
            escrever: () => primeira.promessa,
            mensagemDeErro: "x",
        })
        let vista: Linha[] | undefined
        const dois = escreverOtimista<Linha[]>({
            queryClient: qc,
            chaves: [LISTA],
            aplicar: (antes, chave) => {
                if (chave.length === LISTA.length) vista = antes
                return antes?.filter((l) => l.id !== "a")
            },
            escrever: async () => {},
            mensagemDeErro: "x",
        })
        await dois
        expect(vista).toEqual([{ id: "a", nome: "editado" }])
        expect(qc.getQueryData(LISTA)).toEqual([])
        primeira.resolver()
        await um
    })

    it("não cria dado numa chave que ainda não foi lida", async () => {
        const qc = new QueryClient()
        await escreverOtimista<Linha[]>({
            queryClient: qc,
            chaves: [["vazia"]],
            aplicar: () => [{ id: "z", nome: "Z" }],
            escrever: async () => {},
            mensagemDeErro: "x",
        })
        expect(qc.getQueryData(["vazia"])).toBeUndefined()
    })
})
