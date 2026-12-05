"use client"

import { useState } from "react"

import { useWorkspace } from "@/components/workspace-provider"
import {
    Dialog,
    DialogBody,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Form, FormCancel, FormError, FormInput, FormSubmit } from "@/components/ui/form"
import { updateCreditCard } from "@/lib/credit-cards/mutations"
import { parseMoneyBrl } from "@/lib/money-brl"
import type { CreditCard } from "@/lib/supabase"
import { toastSuccess } from "@/lib/toast"

/** O limite digitado, ou `null` se vazio, inválido ou não positivo. */
export function valorDoLimite(texto: string): number | null {
    const v = parseMoneyBrl(texto)
    return v !== null && v > 0 ? v : null
}

/** Grava só o `credit_limit`; na fila offline conta como salvo. */
export async function salvarLimite(input: {
    workspaceId: string
    cardId: string
    valor: number
}): Promise<{ ok: true } | { ok: false; errorMessage: string }> {
    const r = await updateCreditCard({
        workspaceId: input.workspaceId,
        cardId: input.cardId,
        patch: { credit_limit: input.valor },
    })
    return r.ok ? { ok: true } : { ok: false, errorMessage: r.errorMessage }
}

export function LimiteDialog({
    card,
    open,
    onOpenChange,
}: {
    card: CreditCard
    open: boolean
    onOpenChange: (open: boolean) => void
}) {
    const { currentWorkspaceId } = useWorkspace()
    const [texto, setTexto] = useState("")
    const [erro, setErro] = useState<string | null>(null)
    const valor = valorDoLimite(texto)

    const enviar = async () => {
        if (valor === null || !currentWorkspaceId) return
        setErro(null)
        const r = await salvarLimite({ workspaceId: currentWorkspaceId, cardId: card.id, valor })
        if (!r.ok) {
            setErro(r.errorMessage)
            return
        }
        toastSuccess(`Limite do ${card.name} salvo`, { id: "salvar-limite" })
        onOpenChange(false)
    }

    return (
        <Dialog surface="auto" open={open} onOpenChange={onOpenChange}>
            <DialogContent size="sm">
                <Form onSubmit={enviar}>
                    <DialogHeader>
                        <DialogTitle>{`Limite do ${card.name}`}</DialogTitle>
                        <DialogDescription>{`${card.name} · final ${card.last_four}`}</DialogDescription>
                    </DialogHeader>
                    <DialogBody>
                        <FormInput
                            money
                            autoFocus
                            label="Limite total"
                            value={texto}
                            onValueChange={setTexto}
                        />
                        <FormError>{erro}</FormError>
                    </DialogBody>
                    <DialogFooter>
                        <FormCancel onClick={() => onOpenChange(false)}>Cancelar</FormCancel>
                        <FormSubmit disabled={valor === null}>Salvar</FormSubmit>
                    </DialogFooter>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
