import { describe, expect, it } from "vitest"
import {
    advanceBilling,
    expandSubscriptionChargesInYmdRange,
    rewindBilling,
} from "./subscription-billing-projection"
import type { WorkspaceSubscription } from "@/lib/supabase"
import { localYmdFromDate } from "@/lib/transaction-date"

function date(y: number, m0: number, d: number): Date {
    return new Date(y, m0, d, 12, 0, 0, 0)
}

function baseSubscription(
    overrides: Partial<WorkspaceSubscription> = {},
): WorkspaceSubscription {
    return {
        id: "sub-1",
        workspace_id: "ws-1",
        user_id: "user-1",
        name: "Plano bimestral",
        amount: 99.9,
        billing_interval: "bimonthly",
        currency: "BRL",
        start_date: "2026-01-01",
        next_billing_date: "2026-01-01",
        day_of_month: null,
        category_id: null,
        notes: null,
        payment_method: null,
        payment_credit_card_id: null,
        is_active: true,
        kind: "expense",
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
        ...overrides,
    }
}

describe("advanceBilling / rewindBilling (bimonthly)", () => {
    it("advances by 2 months", () => {
        const d = date(2026, 0, 15)
        const next = advanceBilling(d, "bimonthly")
        expect(localYmdFromDate(next)).toBe("2026-03-15")
    })

    it("rewinds by 2 months", () => {
        const d = date(2026, 2, 15)
        const prev = rewindBilling(d, "bimonthly")
        expect(localYmdFromDate(prev)).toBe("2026-01-15")
    })

    it("clamps end-of-month when advancing", () => {
        const d = date(2026, 0, 31)
        const next = advanceBilling(d, "bimonthly")
        expect(localYmdFromDate(next)).toBe("2026-03-31")
    })
})

describe("expandSubscriptionChargesInYmdRange (bimonthly)", () => {
    it("projects charges every 2 months within range", () => {
        const sub = baseSubscription()
        const charges = expandSubscriptionChargesInYmdRange(
            sub,
            "2026-01-01",
            "2026-06-30",
        )
        expect(charges.map((c) => c.chargeYmd)).toEqual([
            "2026-01-01",
            "2026-03-01",
            "2026-05-01",
        ])
    })

    it("returns empty for inactive subscription", () => {
        const sub = baseSubscription({ is_active: false })
        const charges = expandSubscriptionChargesInYmdRange(
            sub,
            "2026-01-01",
            "2026-06-30",
        )
        expect(charges).toEqual([])
    })
})

describe("expandSubscriptionChargesInYmdRange (faixa antes da âncora)", () => {
    // A âncora é `next_billing_date`: uma assinatura pausada deixa ela parada no passado,
    // e uma faixa anterior a ela precisa trazer TODAS as cobranças da faixa, não só a última.
    it("semanal: traz as quatro quartas de maio, com a âncora em junho", () => {
        const sub = baseSubscription({
            billing_interval: "weekly",
            start_date: "2026-01-01",
            next_billing_date: "2026-06-10",
        })
        const charges = expandSubscriptionChargesInYmdRange(sub, "2026-05-01", "2026-05-31")
        expect(charges.map((c) => c.chargeYmd)).toEqual([
            "2026-05-06",
            "2026-05-13",
            "2026-05-20",
            "2026-05-27",
        ])
    })

    it("mensal: traz as três cobranças da faixa, com a âncora em junho", () => {
        const sub = baseSubscription({
            billing_interval: "monthly",
            start_date: "2026-01-10",
            next_billing_date: "2026-06-10",
        })
        const charges = expandSubscriptionChargesInYmdRange(sub, "2026-01-01", "2026-03-31")
        expect(charges.map((c) => c.chargeYmd)).toEqual(["2026-01-10", "2026-02-10", "2026-03-10"])
    })
})
