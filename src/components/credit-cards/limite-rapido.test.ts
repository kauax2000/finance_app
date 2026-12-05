import { beforeEach, describe, expect, it, vi } from "vitest"

import { lerFonte, semComentarios } from "@/test/fonte"

const mut = vi.hoisted(() => ({ updateCreditCard: vi.fn() }))

vi.mock("@/lib/credit-cards/mutations", () => mut)
vi.mock("@/lib/toast", () => ({ toastError: vi.fn(), toastSuccess: vi.fn(), toastInfo: vi.fn() }))
vi.mock("@/lib/supabase", () => ({ supabase: {} }))
vi.mock("@/components/workspace-provider", () => ({ useWorkspace: () => ({ currentWorkspaceId: "ws-1" }) }))

import { salvarLimite, valorDoLimite } from "./limite-rapido"

const update = mut.updateCreditCard

describe("limite-rapido", () => {
    beforeEach(() => update.mockReset())

    it("valorDoLimite aceita o valor e recusa vazio, zero e lixo", () => {
        expect(valorDoLimite("12.000,00")).toBe(12000)
        expect(valorDoLimite("")).toBeNull()
        expect(valorDoLimite("0,00")).toBeNull()
        expect(valorDoLimite("abc")).toBeNull()
    })
    it("salvarLimite manda só o credit_limit", async () => {
        update.mockResolvedValue({ ok: true })
        await expect(salvarLimite({ workspaceId: "ws-1", cardId: "nu", valor: 12000 })).resolves.toEqual({ ok: true })
        expect(update).toHaveBeenCalledWith({ workspaceId: "ws-1", cardId: "nu", patch: { credit_limit: 12000 } })
    })
    it("salvarLimite na fila conta como salvo", async () => {
        update.mockResolvedValue({ ok: true, queued: true })
        await expect(salvarLimite({ workspaceId: "ws-1", cardId: "nu", valor: 1 })).resolves.toEqual({ ok: true })
    })
    it("salvarLimite devolve o erro", async () => {
        update.mockResolvedValue({ ok: false, errorMessage: "falhou" })
        await expect(salvarLimite({ workspaceId: "ws-1", cardId: "nu", valor: 1 })).resolves.toEqual({ ok: false, errorMessage: "falhou" })
    })
    it("o diálogo diz o cartão, abre no campo e salva", () => {
        const src = semComentarios(lerFonte("src/components/credit-cards/limite-rapido.tsx"))
        expect(src).toMatch(/<Dialog[^>]*surface="auto"/)
        expect(src).toMatch(/<DialogContent[^>]*size="sm"/)
        expect(src).toMatch(/`Limite do \$\{card\.name\}`/)
        expect(src).toContain("`${card.name} · final ${card.last_four}`")
        expect(src).toMatch(/<FormInput[^>]*money[^>]*autoFocus|<FormInput[^>]*autoFocus[^>]*money/)
        expect(src).toMatch(/<Dialog[^>]*pending=/)
        expect(src).toMatch(/<CartaoLadrilho/)
        expect(src).toMatch(/<FormInput[^>]*money[^>]*size="xl"/)
        expect(src).toContain("toastSuccess(`Limite do ${card.name} salvo`, { id: \"salvar-limite\" })")
        expect(src).not.toContain("editar=1")
    })
    it("o passo abre um campo no lugar e não deixa o clique chegar ao cartão", () => {
        const src = semComentarios(lerFonte("src/components/credit-cards/limite-rapido.tsx"))
        expect(src).toMatch(/export function PassoDoLimite/)
        expect(src).toMatch(/aria-label="Salvar limite"/)
        expect(src).toMatch(/stopPropagation\(\)/)
        expect(src).toMatch(/key === "Escape"/)
    })
    it("o passo não envia duas vezes: o ✓ lê o pending e o envio tem trava", () => {
        const src = semComentarios(lerFonte("src/components/credit-cards/limite-rapido.tsx"))
        expect(src).toMatch(/<FormSubmit[^>]*aria-label="Salvar limite"/)
        expect(src).toMatch(/enviando\.current\) return/)
    })
    it("o diálogo e o passo impedem o envio nativo: o Enter não recarrega a página", () => {
        const src = semComentarios(lerFonte("src/components/credit-cards/limite-rapido.tsx"))
        const envios = src.match(/const enviar = async \(e: FormEvent<HTMLFormElement>\) => \{\s*e\.preventDefault\(\)/g)
        expect(envios).toHaveLength(2)
    })
})
