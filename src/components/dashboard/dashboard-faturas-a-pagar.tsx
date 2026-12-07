"use client"

import { useState } from "react"
import Link from "next/link"
import type { User } from "@supabase/supabase-js"
import { useQueryClient, type QueryClient } from "@tanstack/react-query"

import { useAuth } from "@/components/providers"
import { useWorkspace } from "@/components/workspace-provider"
import {
    Alert,
    AlertAction,
    AlertActions,
    AlertDescription,
    AlertTitle,
} from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { MoneyDisplay } from "@/components/ui/money-display"
import { MODO_PARAM } from "@/components/bills/modo-inicial"
import { ROUTES, creditCardDetailPath } from "@/config/navigation"
import type { VirtualCreditCardBill } from "@/lib/bills/credit-card-bill-projector"
import { escreverPagamentoDaFatura } from "@/lib/bills/fatura-otimista"
import { executePayBillFlow } from "@/lib/bills/pay-bill-flow"
import { diaMes } from "@/lib/credit-cards/lista"
import { supabase } from "@/lib/supabase"
import { toastError, toastInfo, toastSuccess } from "@/lib/toast"
import { localYmdFromDate } from "@/lib/transaction-date"

import type { FaturaAPagar } from "./faturas-a-pagar"

const TOAST_ID = "pagamento-fatura"

/**
 * O "Já paguei" do Painel: o mesmo fluxo do detalhe do cartão. Offline o fluxo devolve o erro e nada muda.
 * Com o `queryClient` é otimista: a fatura sai da lista já, volta no erro, e a releitura do fim é a da
 * escrita (o `onPaid` não roda).
 */
export async function pagarFaturaDoPainel(args: {
    bill: VirtualCreditCardBill
    user: User
    workspaceId: string
    onPaid: () => Promise<void> | void
    queryClient?: QueryClient
}): Promise<boolean> {
    const { bill, user, workspaceId, onPaid, queryClient } = args
    const pagar = () =>
        executePayBillFlow({
            supabase,
            user,
            workspaceId,
            input: { kind: "virtual_cc", virtual: bill },
            payload: {
                amount: bill.amount_estimated,
                paidDateYmd: localYmdFromDate(new Date()),
                categoryId: null,
                paymentMethod: null,
                paymentCreditCardId: null,
                description: null,
            },
        })
    if (queryClient) {
        const ok = await escreverPagamentoDaFatura({
            queryClient,
            workspaceId,
            cardId: bill.credit_card_id,
            closeYmd: bill.statement_close_date_ymd,
            pago: true,
            userId: user.id,
            escrever: async () => {
                const res = await pagar()
                return res.ok ? null : res.error
            },
            mensagemDeErro: "Não foi possível marcar a fatura como paga",
        })
        if (ok) toastSuccess("Fatura marcada como paga", { id: TOAST_ID })
        return ok
    }
    const res = await pagar()
    if (!res.ok) {
        toastError(res.error, { id: TOAST_ID })
        return false
    }
    toastSuccess("Fatura marcada como paga", { id: TOAST_ID })
    await onPaid()
    return true
}

/** Não grava nada nem dispensa: a linha continua vermelha, e o servidor segue avisando. */
export function aindaNaoPaguei() {
    toastInfo("Sem problema. Avisamos de novo em alguns dias.", { id: TOAST_ID })
}

const verFaturaHref = (bill: VirtualCreditCardBill) =>
    `${creditCardDetailPath(bill.credit_card_id)}?fatura=${bill.statement_close_date_ymd}`

export function DashboardFaturasAPagar({
    linhas,
    resumo,
    onPaid,
}: {
    linhas: FaturaAPagar[]
    resumo: { total: number; n: number } | null
    onPaid: () => Promise<void> | void
}) {
    const { user } = useAuth()
    const { isAdulto, currentWorkspaceId } = useWorkspace()
    const queryClient = useQueryClient()
    const [pagando, setPagando] = useState<string | null>(null)

    if (!isAdulto || linhas.length === 0) return null

    const pagar = async (bill: VirtualCreditCardBill) => {
        if (!user || !currentWorkspaceId || pagando) return
        setPagando(bill.id)
        try {
            await pagarFaturaDoPainel({ bill, user, workspaceId: currentWorkspaceId, onPaid, queryClient })
        } finally {
            setPagando(null)
        }
    }

    return (
        <section aria-label="Faturas a pagar" className="flex flex-col gap-(--space-inline)">
            {linhas.map(({ bill, estagio, rotulo, tom }) => {
                const vencida = estagio === "vencida"
                const ocupado = pagando === bill.id
                return (
                    <Alert key={bill.id} tone={tom}>
                        <AlertTitle>
                            {bill.cardName} ·{" "}
                            <MoneyDisplay value={bill.amount_estimated} className="text-current" /> · {rotulo}
                        </AlertTitle>
                        {/* Vencida: duas respostas só, e o Ver fatura desce à frase como link. */}
                        {vencida ? (
                            <AlertDescription>
                                Venceu em {diaMes(bill.due_date_ymd)}. Você já pagou?{" "}
                                <Button asChild variant="underline" className="h-auto px-0 text-current">
                                    <Link href={verFaturaHref(bill)}>Ver fatura</Link>
                                </Button>
                            </AlertDescription>
                        ) : null}
                        <AlertActions>
                            <AlertAction
                                disabled={pagando !== null}
                                aria-busy={ocupado || undefined}
                                onClick={() => void pagar(bill)}
                            >
                                {vencida ? "Sim, já paguei" : "Já paguei"}
                            </AlertAction>
                            {vencida ? (
                                <AlertAction outline={false} onClick={aindaNaoPaguei}>
                                    Ainda não paguei
                                </AlertAction>
                            ) : (
                                <AlertAction outline={false} asChild>
                                    <Link href={verFaturaHref(bill)}>Ver fatura</Link>
                                </AlertAction>
                            )}
                        </AlertActions>
                    </Alert>
                )
            })}
            {resumo ? (
                <Alert>
                    <AlertTitle>
                        {resumo.n} faturas para pagar ·{" "}
                        <MoneyDisplay value={resumo.total} className="text-current" />
                    </AlertTitle>
                    <AlertActions placement="inline">
                        <AlertAction asChild>
                            <Link href={`${ROUTES.BILLS}?${MODO_PARAM}=pendentes`}>Ver todas</Link>
                        </AlertAction>
                    </AlertActions>
                </Alert>
            ) : null}
        </section>
    )
}
