import { describe, expect, it, vi } from "vitest"

vi.mock("@/lib/supabase", () => ({ supabase: {} }))
import { agruparCobrancas } from "./use-cobrancas-das-assinaturas"

describe("agruparCobrancas", () => {
    it("separa por assinatura, guarda a ordem, converte o valor e corta a data", () => {
        expect(
            agruparCobrancas([
                { subscription_id: "a", amount: "55.9", date: "2026-11-02T00:00:00" },
                { subscription_id: "b", amount: 10, date: "2026-10-20" },
                { subscription_id: null, amount: 1, date: "2026-10-01" },
                { subscription_id: "a", amount: 55.9, date: "2026-10-02" },
            ]),
        ).toEqual({
            a: [
                { amount: 55.9, date: "2026-11-02" },
                { amount: 55.9, date: "2026-10-02" },
            ],
            b: [{ amount: 10, date: "2026-10-20" }],
        })
    })
})
