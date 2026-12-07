import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { VirtualCreditCardBill } from "@/lib/bills/credit-card-bill-projector"
import { localYmdFromDate } from "@/lib/transaction-date"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { transactionsWorkspaceAuxKeys } from "@/lib/queries/keys"

const workspace = vi.hoisted(() => ({ isAdulto: true }))
const pay = vi.hoisted(() => ({ executePayBillFlow: vi.fn() }))
const toast = vi.hoisted(() => ({ toastError: vi.fn(), toastSuccess: vi.fn(), toastInfo: vi.fn() }))

vi.mock("@/components/workspace-provider", () => ({
    useWorkspace: () => ({ isAdulto: workspace.isAdulto, currentWorkspaceId: "ws-1" }),
}))
vi.mock("@/components/providers", () => ({ useAuth: () => ({ user: { id: "u-1" } }) }))
vi.mock("@/lib/supabase", () => ({ supabase: {} }))
vi.mock("@/lib/bills/pay-bill-flow", () => pay)
vi.mock("@/lib/toast", () => toast)

import { DashboardFaturasAPagar, aindaNaoPaguei, pagarFaturaDoPainel } from "./dashboard-faturas-a-pagar"
import { listarFaturasAPagar } from "./faturas-a-pagar"

const hoje = new Date(2026, 11, 1, 12)

function fatura(id: string, due: string, amount: number): VirtualCreditCardBill {
    return {
        kind: "credit_card_invoice",
        id: `virtual-cc:${id}:2026-11-20`,
        workspace_id: "ws-1",
        credit_card_id: id,
        cardName: id === "nu" ? "Nubank" : "Itaú",
        last_four: "0000",
        due_date_ymd: due,
        statement_close_date_ymd: "2026-11-20",
        amount_estimated: amount,
        alreadyPaid: false,
    }
}

const render = (bills: VirtualCreditCardBill[]) =>
    renderToStaticMarkup(
        h(
            QueryClientProvider,
            { client: new QueryClient() },
            h(DashboardFaturasAPagar, { ...listarFaturasAPagar({ bills, today: hoje }), onPaid: async () => {} }),
        ),
    ).replace(/\u00a0/g, " ")

beforeEach(() => {
    workspace.isAdulto = true
    vi.clearAllMocks()
})

describe("DashboardFaturasAPagar", () => {
    it("o convidado não vê o bloco", () => {
        workspace.isAdulto = false
        expect(render([fatura("nu", "2026-11-28", 100)])).toBe("")
    })

    it("sem faturas não desenha nada", () => {
        expect(render([])).toBe("")
    })

    it("a fatura que vence em breve: âmbar, Já paguei e Ver fatura com ?fatura=", () => {
        const html = render([fatura("nu", "2026-12-04", 2184.3)])
        expect(html).toContain('data-tone="warning"')
        expect(html).toContain("Nubank")
        expect(html).toContain("R$ 2.184,30")
        expect(html).toContain("vence em 3 dias")
        expect(html).toContain("Já paguei")
        expect(html).toContain('href="/credit-cards/nu?fatura=2026-11-20"')
    })

    it("a vencida pergunta, tem as duas respostas e não tem como dispensar", () => {
        const html = render([fatura("nu", "2026-11-28", 100)])
        expect(html).toContain('data-tone="destructive"')
        expect(html).toContain("Venceu em 28 nov. Você já pagou?")
        expect(html).toContain("Sim, já paguei")
        expect(html).toContain("Ainda não paguei")
        // Duas ações só; o Ver fatura é um link dentro da descrição.
        expect(html.match(/data-slot="alert-action"/g)).toHaveLength(2)
        const descricao = html.split('data-slot="alert-description"')[1].split('data-slot="alert-actions"')[0]
        expect(descricao).toContain('href="/credit-cards/nu?fatura=2026-11-20"')
        expect(descricao).toContain("Ver fatura")
        expect(html).not.toContain('data-slot="alert-dismiss"')
        expect(html).not.toContain("Agora não")
        expect(html).not.toContain("Dispensar aviso")
    })

    it("com 3 faturas, 2 linhas e o resumo que leva a Contas a pagar", () => {
        const html = render([fatura("nu", "2026-12-03", 100), fatura("it", "2026-12-09", 200), fatura("nu", "2026-11-28", 50)])
        expect(html.match(/data-slot="alert"/g)).toHaveLength(3)
        expect(html).toContain("3 faturas para pagar")
        expect(html).toContain("R$ 350,00")
        expect(html).toContain('href="/bills?modo=pendentes"')
    })
})

describe("pagarFaturaDoPainel", () => {
    const bill = fatura("nu", "2026-11-28", 100)
    const user = { id: "u-1" } as Parameters<typeof pagarFaturaDoPainel>[0]["user"]

    it("marca como paga pelo fluxo virtual_cc com a data de hoje", async () => {
        pay.executePayBillFlow.mockResolvedValue({ ok: true })
        const onPaid = vi.fn()
        expect(await pagarFaturaDoPainel({ bill, user, workspaceId: "ws-1", onPaid })).toBe(true)
        expect(pay.executePayBillFlow).toHaveBeenCalledWith(
            expect.objectContaining({
                workspaceId: "ws-1",
                input: { kind: "virtual_cc", virtual: bill },
                payload: {
                    amount: 100,
                    paidDateYmd: localYmdFromDate(new Date()),
                    categoryId: null,
                    paymentMethod: null,
                    paymentCreditCardId: null,
                    description: null,
                },
            }),
        )
        expect(toast.toastSuccess).toHaveBeenCalled()
        expect(onPaid).toHaveBeenCalled()
    })

    it("offline mostra o erro e não marca", async () => {
        pay.executePayBillFlow.mockResolvedValue({ ok: false, error: "Pagar conta requer conexão." })
        const onPaid = vi.fn()
        expect(await pagarFaturaDoPainel({ bill, user, workspaceId: "ws-1", onPaid })).toBe(false)
        expect(toast.toastError).toHaveBeenCalledWith("Pagar conta requer conexão.", expect.anything())
        expect(toast.toastSuccess).not.toHaveBeenCalled()
        expect(onPaid).not.toHaveBeenCalled()
    })
})

describe("pagarFaturaDoPainel otimista", () => {
    const bill = fatura("nu", "2026-11-28", 100)
    const user = { id: "u-1" } as Parameters<typeof pagarFaturaDoPainel>[0]["user"]
    const AUX = transactionsWorkspaceAuxKeys.detail("ws-1")
    const pagos = (qc: QueryClient) =>
        (qc.getQueryData(AUX) as { invoicePayments: { credit_card_id: string }[] }).invoicePayments

    it("Já paguei aparece antes da resposta", async () => {
        const qc = new QueryClient()
        qc.setQueryData(AUX, { invoicePayments: [] })
        let resolver!: (v: unknown) => void
        pay.executePayBillFlow.mockReturnValue(new Promise((r) => (resolver = r)))
        const onPaid = vi.fn()
        const p = pagarFaturaDoPainel({ bill, user, workspaceId: "ws-1", onPaid, queryClient: qc })
        await new Promise((r) => setTimeout(r, 0))
        expect(pagos(qc).map((x) => x.credit_card_id)).toEqual(["nu"])
        resolver({ ok: true })
        expect(await p).toBe(true)
        // A releitura do fim é a da escrita: o onPaid (outra releitura) não roda.
        expect(onPaid).not.toHaveBeenCalled()
    })

    it("Já paguei volta no erro, com um toast só", async () => {
        const qc = new QueryClient()
        qc.setQueryData(AUX, { invoicePayments: [] })
        pay.executePayBillFlow.mockResolvedValue({ ok: false, error: "Pagar conta requer conexão." })
        expect(await pagarFaturaDoPainel({ bill, user, workspaceId: "ws-1", onPaid: vi.fn(), queryClient: qc })).toBe(false)
        expect(pagos(qc)).toEqual([])
        expect(toast.toastError).toHaveBeenCalledTimes(1)
        expect(toast.toastSuccess).not.toHaveBeenCalled()
    })
})

describe("aindaNaoPaguei", () => {
    it("só avisa: não grava nada", () => {
        aindaNaoPaguei()
        expect(toast.toastInfo).toHaveBeenCalledWith("Sem problema. Avisamos de novo em alguns dias.", expect.anything())
        expect(pay.executePayBillFlow).not.toHaveBeenCalled()
    })
})
