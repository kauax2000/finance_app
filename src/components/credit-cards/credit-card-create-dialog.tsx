"use client"

import { parseMoneyBrl } from "@/lib/money-brl"
import * as React from "react"
import { useRouter } from "next/navigation"
import type { User } from "@supabase/supabase-js"
import { CustomForm, FormCancel, FormSubmit } from "@/components/ui/form"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogSteps,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  CreditCardBillingFields,
  CreditCardCardFields,
} from "@/components/credit-cards/credit-card-form-fields"
import {
  acaoDoEnvio,
  parseExpiryFields,
  type EtapaDoCartao,
} from "@/components/credit-cards/credit-card-form-shared"
import { toastError, toastSuccess } from "@/lib/toast"
import { creditCardDetailPath } from "@/config/navigation"
import { resolveCreditCardForSave } from "@/lib/credit-card-number"
import { createCreditCard } from "@/lib/credit-cards/mutations"
import { dispatchFinanceCreditCardsMutated } from "@/lib/workspace-data-events"

/** O assunto dos toasts do formulário: o sucesso substitui o erro anterior. */
const TOAST_ID = "cadastrar-cartao"

export type CreditCardCreateDialogProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    user: User | null
    workspaceId: string | null
    /** Chamado depois de cadastrar (na fila ou não), antes de fechar. */
    onCreated?: () => void
}

/** O Novo cartão em duas etapas: primeiro o cartão, depois a fatura. */
export function CreditCardCreateDialog({
    open,
    onOpenChange,
    user,
    workspaceId,
    onCreated,
}: CreditCardCreateDialogProps) {
    const router = useRouter()
    const [createFormKey, setCreateFormKey] = React.useState(0)
    const [saving, setSaving] = React.useState(false)
    const [etapa, setEtapa] = React.useState<EtapaDoCartao>(0)

    const [name, setName] = React.useState("")
    const [lastFour, setLastFour] = React.useState("")
    const [brand, setBrand] = React.useState<string | null>(null)
    const [closingDay, setClosingDay] = React.useState("")
    const [dueDay, setDueDay] = React.useState("")
    const [creditLimit, setCreditLimit] = React.useState("")
    const [expiryMonth, setExpiryMonth] = React.useState("")
    const [expiryYear, setExpiryYear] = React.useState("")
    const [holderUserId, setHolderUserId] = React.useState<string | null>(null)

    const resetCreateForm = React.useCallback(() => {
        setName("")
        setLastFour("")
        setBrand(null)
        setClosingDay("")
        setDueDay("")
        setCreditLimit("")
        setExpiryMonth("")
        setExpiryYear("")
        setHolderUserId(null)
        setEtapa(0)
        setCreateFormKey((k) => k + 1)
    }, [])

    // Limpa ao abrir, nunca ao fechar: limpar no fechar re-renderizava a etapa 0 de nome
    // vazio durante a saída, e o rosto piscava o cartão Well Finance (04/12/2026).
    // Ajuste no render (e não em efeito), para o primeiro quadro aberto já vir limpo.
    const [abertoAntes, setAbertoAntes] = React.useState(open)
    if (open !== abertoAntes) {
        setAbertoAntes(open)
        if (open) resetCreateForm()
    }

    // Ao abrir, o autofoco do diálogo já cuida; só a troca de etapa move o foco.
    const etapaAnterior = React.useRef<EtapaDoCartao>(0)
    React.useEffect(() => {
        if (!open) {
            etapaAnterior.current = 0
            return
        }
        if (etapaAnterior.current === etapa) return
        etapaAnterior.current = etapa
        document.getElementById(etapa === 0 ? "cc-global-new-name" : "cc-global-new-close")?.focus()
    }, [etapa, open])

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        const envio = acaoDoEnvio(etapa, { name, lastFour, brand, expiryMonth, expiryYear })
        if (envio.acao === "erro") {
            toastError(envio.message, { id: TOAST_ID })
        } else if (envio.acao === "avancar") {
            setEtapa(1)
        } else {
            void handleCreate()
        }
    }

    const handleCreate = async () => {
        if (!user || !workspaceId) return

        const resolved = resolveCreditCardForSave({ lastFour, brand })
        if (!resolved.ok) {
            toastError(resolved.message, { id: TOAST_ID })
            return
        }
        const closeN = parseInt(closingDay, 10)
        const dueN = parseInt(dueDay, 10)
        if (
            Number.isNaN(closeN) ||
            closeN < 1 ||
            closeN > 31 ||
            Number.isNaN(dueN) ||
            dueN < 1 ||
            dueN > 31
        ) {
            toastError("Dia de fechamento e vencimento devem ser entre 1 e 31", { id: TOAST_ID })
            return
        }

        const exp = parseExpiryFields(expiryMonth, expiryYear)
        if (!exp.ok) {
            toastError(exp.message, { id: TOAST_ID })
            return
        }

        setSaving(true)
        const limitVal = creditLimit.trim()
            ? (parseMoneyBrl(creditLimit) ?? NaN)
            : null
        const insertRow = {
            workspace_id: workspaceId,
            user_id: user.id,
            name: name.trim(),
            last_four: resolved.lastFour,
            brand: resolved.brand,
            closing_day: closeN,
            due_day: dueN,
            credit_limit:
                limitVal !== null && !Number.isNaN(limitVal) ? limitVal : null,
            is_active: true,
            ...(holderUserId ? { holder_user_id: holderUserId } : {}),
            ...(exp.month != null && exp.year != null
                ? { expiry_month: exp.month, expiry_year: exp.year }
                : {}),
        }
        let result: Awaited<ReturnType<typeof createCreditCard>>
        try {
            result = await createCreditCard(insertRow)
        } catch {
            toastError("Não foi possível cadastrar o cartão", { id: TOAST_ID })
            return
        } finally {
            // Se a criação lançar, o botão não fica preso em "salvando".
            setSaving(false)
        }

        if (!result.ok) {
            toastError(result.errorMessage, { id: TOAST_ID })
            return
        }

        if (result.queued) {
            toastSuccess("Cartão salvo offline", {
                id: TOAST_ID,
                description: "Será sincronizado quando houver conexão",
            })
        } else {
            toastSuccess("Cartão cadastrado", {
                id: TOAST_ID,
                action: { label: "Ver", href: creditCardDetailPath(result.cardId) },
            })
        }
        onCreated?.()
        onOpenChange(false)
        dispatchFinanceCreditCardsMutated()
        router.refresh()
    }

    // Enquanto salva, o `pending` do `Dialog` já segura todo pedido de fechar.
    const handleDismiss = (next: boolean) => {
        onOpenChange(next)
    }

    if (!user || !workspaceId) return null

    // Qualquer coisa digitada (ou a segunda etapa) é rascunho: fechar pergunta antes.
    const dirty =
        etapa === 1 ||
        [name, lastFour, closingDay, dueDay, creditLimit, expiryMonth, expiryYear].some((v) => v.trim() !== "") ||
        brand !== null ||
        holderUserId !== null

    // Diálogo no desktop, gaveta alta no telefone (`surface="auto"`).
    return (
        <Dialog
            surface="auto"
            pending={saving}
            dirty={dirty}
            confirmDiscard
            open={open}
            onOpenChange={handleDismiss}
        >
            <DialogContent layout="fixed" fit>
                <CustomForm
                    pending={saving}
                    onSubmit={handleSubmit}
                    className="flex min-h-0 flex-1 flex-col"
                >
                    <DialogHeader>
                        <DialogTitle>
                            {etapa === 0 ? "Novo cartão" : `Fatura do ${name.trim()}`}
                        </DialogTitle>
                        <DialogSteps
                            variant="dots"
                            className="justify-start"
                            current={etapa}
                            total={2}
                            labels={["O cartão", "A fatura"]}
                        />
                    </DialogHeader>
                    <DialogBody>
                        {/* Só uma metade montada: o `required` nativo vale para o que está à vista. */}
                        <div key={`create-global-${createFormKey}`} className="space-y-3 pb-2">
                            {etapa === 0 ? (
                                <CreditCardCardFields
                                    idPrefix="cc-global-new"
                                    name={name}
                                    onNameChange={setName}
                                    lastFour={lastFour}
                                    onLastFourChange={setLastFour}
                                    brand={brand}
                                    onBrandChange={setBrand}
                                    expiryMonth={expiryMonth}
                                    onExpiryMonthChange={setExpiryMonth}
                                    expiryYear={expiryYear}
                                    onExpiryYearChange={setExpiryYear}
                                />
                            ) : (
                                <CreditCardBillingFields
                                    idPrefix="cc-global-new"
                                    closingDay={closingDay}
                                    onClosingDayChange={setClosingDay}
                                    dueDay={dueDay}
                                    onDueDayChange={setDueDay}
                                    creditLimit={creditLimit}
                                    onCreditLimitChange={setCreditLimit}
                                    holderUserId={holderUserId}
                                    onHolderUserIdChange={setHolderUserId}
                                />
                            )}
                        </div>
                    </DialogBody>
                    <DialogFooter className="sm:gap-3">
                        {/* Na 2ª tela o Voltar toma o lugar do Cancelar: o × do topo já fecha (decisão do dono, 04/12/2026). */}
                        {etapa === 1 ? (
                            <Button
                                variant="tertiary"
                                type="button"
                                disabled={saving}
                                onClick={() => setEtapa(0)}
                            >
                                Voltar
                            </Button>
                        ) : (
                            <DialogClose asChild>
                                <FormCancel>Cancelar</FormCancel>
                            </DialogClose>
                        )}
                        <FormSubmit>{etapa === 0 ? "Continuar" : "Adicionar cartão"}</FormSubmit>
                    </DialogFooter>
                </CustomForm>
            </DialogContent>
        </Dialog>
    )
}
