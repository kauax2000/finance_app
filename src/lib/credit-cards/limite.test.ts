import { describe, expect, it } from "vitest"
import type { InstallmentDedupeTx } from "@/lib/credit-card-installment-projection"
import type { WorkspaceInstallmentPlan } from "@/lib/supabase"
import { localNoonDate } from "@/lib/credit-card-billing"
import { limiteDisponivel, parcelasFuturasDoCartao } from "./limite"

describe("limiteDisponivel", () => {
    it("exemplo da spec: 8000 - 2184,30 - 1150 - 760 = 3905,70", () => {
        const r = limiteDisponivel({
            limite: 8000,
            fechadasNaoPagas: [2184.3],
            abertaComprometida: 1150,
            parcelasFuturas: 760,
        })
        expect(r).not.toBeNull()
        expect(r!.disponivel).toBe(3905.7)
        expect(r!.segmentos).toEqual({ fechada: 2184.3, aberta: 1150, parcelas: 760 })
        expect(r!.usoPct).toBeCloseTo(51.18, 1)
    })

    it("limite null ou 0 devolve null", () => {
        const base = { fechadasNaoPagas: [], abertaComprometida: 0, parcelasFuturas: 0 }
        expect(limiteDisponivel({ ...base, limite: null })).toBeNull()
        expect(limiteDisponivel({ ...base, limite: 0 })).toBeNull()
    })

    it("fechada negativa conta 0", () => {
        const r = limiteDisponivel({
            limite: 1000,
            fechadasNaoPagas: [-50, 100],
            abertaComprometida: 0,
            parcelasFuturas: 0,
        })
        expect(r!.segmentos.fechada).toBe(100)
        expect(r!.disponivel).toBe(900)
    })

    it("soma maior que o limite: disponivel negativo e usoPct 100", () => {
        const r = limiteDisponivel({
            limite: 1000,
            fechadasNaoPagas: [800],
            abertaComprometida: 500,
            parcelasFuturas: 0,
        })
        expect(r!.disponivel).toBe(-300)
        expect(r!.usoPct).toBe(100)
    })

    it("soma em centavos inteiros, sem vazar 0,1 + 0,2", () => {
        const r = limiteDisponivel({
            limite: 1,
            fechadasNaoPagas: [0.1],
            abertaComprometida: 0.2,
            parcelasFuturas: 0,
        })
        expect(r!.disponivel).toBe(0.7)
    })
})

describe("parcelasFuturasDoCartao", () => {
    const nextClose = localNoonDate(2026, 11, 10) // 10/12/2026
    const plan = {
        id: "p1",
        is_active: true,
        payment_method: "credit_card",
        payment_credit_card_id: "c1",
        total_installments: 3,
        generated_count: 0,
        installment_amount: 100,
        final_installment_amount: 100,
        next_billing_date: "2026-12-05", // 1ª parcela cai antes de nextClose
        billing_anchor_day: 5,
    } as unknown as WorkspaceInstallmentPlan

    it("parcela de antes do fechamento não entra (já está na fatura aberta)", () => {
        // 05/12 fica de fora; 05/01 e 05/02 entram
        expect(parcelasFuturasDoCartao({ cardId: "c1", nextClose, plans: [plan], transactions: [] })).toBe(200)
    })

    it("parcela já lançada não entra", () => {
        const lancada = {
            type: "expense",
            date: "2027-01-05",
            payment_method: "credit_card",
            payment_credit_card_id: "c1",
            installment_plan_id: "p1",
            installment_sequence: 2,
        } as unknown as InstallmentDedupeTx
        expect(
            parcelasFuturasDoCartao({ cardId: "c1", nextClose, plans: [plan], transactions: [lancada] }),
        ).toBe(100)
    })

    it("plano de outro cartão não entra", () => {
        expect(parcelasFuturasDoCartao({ cardId: "c2", nextClose, plans: [plan], transactions: [] })).toBe(0)
    })
})
