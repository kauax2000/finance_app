import { QueryClient, QueryObserver } from "@tanstack/react-query"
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

    it("sobrepostas: a releitura só vem quando a última termina, e não ressuscita o excluído", async () => {
        const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
        let servidor: Linha[] = [{ id: "a", nome: "A" }, { id: "b", nome: "B" }]
        const leitura = vi.fn(async () => servidor.map((l) => ({ ...l })))
        const obs = new QueryObserver(qc, { queryKey: LISTA, queryFn: leitura })
        const sair = obs.subscribe(() => {})
        await vi.waitFor(() => expect(qc.getQueryData(LISTA)).toHaveLength(2))
        leitura.mockClear()

        const editar = adiada()
        const excluir = adiada()
        const um = escreverOtimista<Linha[]>({
            queryClient: qc, chaves: [LISTA], mensagemDeErro: "x",
            aplicar: (antes) => antes?.map((l) => (l.id === "a" ? { ...l, nome: "A!" } : l)),
            escrever: () => editar.promessa,
        })
        const dois = escreverOtimista<Linha[]>({
            queryClient: qc, chaves: [LISTA], mensagemDeErro: "x",
            aplicar: (antes) => antes?.filter((l) => l.id !== "b"),
            escrever: () => excluir.promessa,
        })
        await vi.waitFor(() => expect(qc.getQueryData(LISTA)).toEqual([{ id: "a", nome: "A!" }]))
        servidor = [{ id: "a", nome: "A!" }, { id: "b", nome: "B" }] // o servidor ainda tem o "b"
        editar.resolver()
        await um
        expect(leitura).not.toHaveBeenCalled()
        expect(qc.getQueryData(LISTA)).toEqual([{ id: "a", nome: "A!" }])
        servidor = [{ id: "a", nome: "A!" }]
        excluir.resolver()
        await dois
        await vi.waitFor(() => expect(leitura).toHaveBeenCalledTimes(1))
        expect(qc.getQueryData(LISTA)).toEqual([{ id: "a", nome: "A!" }])
        sair()
    })

    it("sobrepostas: a que falha não apaga o toque da outra em voo", async () => {
        const qc = criar()
        const invalidar = vi.spyOn(qc, "invalidateQueries")
        const primeira = adiada()
        const segunda = adiada()
        const um = escreverOtimista<Linha[]>({
            queryClient: qc, chaves: [LISTA], mensagemDeErro: "falhou",
            aplicar: (antes) => antes?.map((l) => ({ ...l, nome: l.nome + "1" })),
            escrever: () => primeira.promessa,
        })
        const dois = escreverOtimista<Linha[]>({
            queryClient: qc, chaves: [LISTA], mensagemDeErro: "x",
            aplicar: (antes) => antes?.map((l) => ({ ...l, nome: l.nome + "2" })),
            escrever: () => segunda.promessa,
        })
        await vi.waitFor(() => expect(qc.getQueryData(LISTA)).toEqual([{ id: "a", nome: "A12" }]))
        primeira.rejeitar(new Error("recusado"))
        await expect(um).resolves.toBe(false)
        expect(toastError).toHaveBeenCalledTimes(1)
        expect(qc.getQueryData(LISTA)).toEqual([{ id: "a", nome: "A12" }])
        expect(invalidar).not.toHaveBeenCalled()
        segunda.resolver()
        await dois
        expect(invalidar).toHaveBeenCalledWith({ queryKey: LISTA })
    })

    it("chaves em prefixo contam como a mesma lista: sem releitura no meio, sem foto por cima", async () => {
        const qc = criar()
        const invalidar = vi.spyOn(qc, "invalidateQueries")
        const pagina = adiada()
        const lista = adiada()
        const um = escreverOtimista<Linha[]>({
            queryClient: qc, chaves: [FILTRADA], mensagemDeErro: "x",
            aplicar: (antes) => antes?.map((l) => ({ ...l, nome: "P" })),
            escrever: () => pagina.promessa,
        })
        const dois = escreverOtimista<Linha[]>({
            queryClient: qc, chaves: [LISTA], mensagemDeErro: "falhou",
            aplicar: (antes) => antes?.map((l) => ({ ...l, nome: l.nome + "L" })),
            escrever: () => lista.promessa,
        })
        await vi.waitFor(() => expect(qc.getQueryData(FILTRADA)).toEqual([{ id: "b", nome: "PL" }]))
        lista.rejeitar(new Error("recusado"))
        await expect(dois).resolves.toBe(false)
        // A falha do prefixo não volta à foto por cima da página em voo, nem relê.
        expect(qc.getQueryData(FILTRADA)).toEqual([{ id: "b", nome: "PL" }])
        expect(invalidar).not.toHaveBeenCalled()
        pagina.resolver()
        await um
        expect(invalidar).toHaveBeenCalledWith({ queryKey: FILTRADA })
        expect(invalidar).toHaveBeenCalledWith({ queryKey: LISTA })
    })

    it("um aplicar que lança não prende a contagem: a escrita seguinte invalida", async () => {
        const qc = criar()
        const invalidar = vi.spyOn(qc, "invalidateQueries")
        await expect(
            escreverOtimista<Linha[]>({
                queryClient: qc, chaves: [LISTA], mensagemDeErro: "x",
                aplicar: () => { throw new Error("bug") },
                escrever: async () => {},
            }),
        ).rejects.toThrow("bug")
        invalidar.mockClear()
        await escreverOtimista<Linha[]>({
            queryClient: qc, chaves: [LISTA], mensagemDeErro: "x",
            aplicar: (antes) => antes,
            escrever: async () => {},
        })
        expect(invalidar).toHaveBeenCalledWith({ queryKey: LISTA })
    })

    it("aplicar que lança no meio devolve as chaves já aplicadas e relança", async () => {
        const qc = criar()
        const escrever = vi.fn(async () => {})
        let vez = 0
        await expect(
            escreverOtimista<Linha[]>({
                queryClient: qc,
                chaves: [LISTA],
                mensagemDeErro: "x",
                aplicar: (anterior) => {
                    vez++
                    if (vez === 2) throw new Error("aplicar quebrou")
                    return [...(anterior ?? []), { id: "z", nome: "Z" }]
                },
                escrever,
            }),
        ).rejects.toThrow("aplicar quebrou")
        expect(qc.getQueryData(LISTA)).toEqual([{ id: "a", nome: "A" }])
        expect(qc.getQueryData(FILTRADA)).toEqual([{ id: "b", nome: "B" }])
        expect(escrever).not.toHaveBeenCalled()
    })
})
