"use client"

import { paymentMethodChipOptions } from "@/lib/payment-methods"
import { CreditCardIcon } from "@heroicons/react/16/solid"
import {
    EmptyState,
    EmptyStateActions,
    EmptyStateDescription,
    EmptyStateIcon,
} from "@/components/ui/empty-state"
import { Button } from "@/components/ui/button"
import {
    Field,
    FieldControl,
    FieldDescription,
    FieldLabel,
    FieldTitle,
} from "@/components/ui/field"
import { useMemo, useState } from "react"
import Link from "next/link"
import type {
    CreditCard,
    SubscriptionBillingInterval,
    SubscriptionKind,
    WorkspaceSubscription,
} from "@/lib/supabase"
import type { PaymentMethod } from "@/lib/payment-methods"
import {
    FormInput,
    FormPickerPopoverContent,
    FormPickerPopoverFooter,
    FormPickerPopoverFooterAction,
    FormPickerPopoverList,
    FormPickerPopoverTrigger,
    FormRadioGroup,
} from "@/components/ui/form"
import { Popover } from "@/components/ui/popover"
import { CreditCardBrandChip } from "@/components/credit-cards/credit-card-brand-chip"
import { CreditCardRows } from "@/components/transactions/transaction-form-fields"
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleRow,
} from "@/components/ui/collapsible"
import { Muted } from "@/components/ui/typography"
import { TransactionFormTypeSegment } from "@/components/transactions/transaction-type-segment"
import { ROUTES } from "@/config/navigation"
import { DatePicker } from "@/components/ui/date-picker"
import { SubscriptionCategoryPicker } from "@/components/subscriptions/subscription-form-pickers"
import {
    SUBSCRIPTION_BILLING_OPTIONS,
    categoriesForKind,
    categoryIdForKind,
    type ExpenseCategoryOption,
} from "@/components/subscriptions/subscription-form-shared"
import { localYmdFromDate, parseYmdLocal } from "@/lib/transaction-date"
export type SubscriptionFormFieldsProps = {
    saving: boolean
    editingSubscription: WorkspaceSubscription | null
    expenseCategories: ExpenseCategoryOption[]
    incomeCategories: ExpenseCategoryOption[]
    categoriesHref: string
    creditCards: CreditCard[]
    creditCardsHref: string
    name: string
    setName: (v: string) => void
    amount: string
    setAmount: (v: string) => void
    billingInterval: SubscriptionBillingInterval
    setBillingInterval: (v: SubscriptionBillingInterval) => void
    billingDate: string
    setBillingDate: (v: string) => void
    categoryId: string
    setCategoryId: (v: string) => void
    notes: string
    setNotes: (v: string) => void
    paymentMethod: PaymentMethod | null
    setPaymentMethod: (v: PaymentMethod | null) => void
    paymentCreditCardId: string
    setPaymentCreditCardId: (v: string) => void
    kind: SubscriptionKind
    setKind: (v: SubscriptionKind) => void
}

export function SubscriptionFormFields({
    saving,
    expenseCategories,
    incomeCategories,
    categoriesHref,
    creditCards,
    creditCardsHref,
    name,
    setName,
    amount,
    setAmount,
    billingInterval,
    setBillingInterval,
    billingDate,
    setBillingDate,
    categoryId,
    setCategoryId,
    notes,
    setNotes,
    paymentMethod,
    setPaymentMethod,
    paymentCreditCardId,
    setPaymentCreditCardId,
    kind,
}: SubscriptionFormFieldsProps) {
    const [cardOpen, setCardOpen] = useState(false)
    const cardSelectOptions = useMemo(() => {
        const active = creditCards.filter((c) => c.is_active)
        if (!paymentCreditCardId) return active
        const sel = creditCards.find((c) => c.id === paymentCreditCardId)
        if (sel && !sel.is_active) {
            return [sel, ...active.filter((c) => c.id !== sel.id)]
        }
        return active
    }, [creditCards, paymentCreditCardId])
    const selectedCard = creditCards.find((c) => c.id === paymentCreditCardId)
    const categoryLabel = "Categoria"

    return (
        <div className="space-y-3 pb-1">
            <FormInput
                id="sub-form-name"
                fieldSize="sm"
                label="Nome"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Netflix"
                className="text-sm"
                required
            />
            <FormInput
                money
                fieldSize="sm"
                label="Valor"
                value={amount}
                onValueChange={setAmount}
                placeholder="0,00"
                required
            />
            <FormRadioGroup
                fieldSize="sm"
                label="Repete"
                variant="chip"
                value={billingInterval}
                onValueChange={(v) =>
                    setBillingInterval(v as SubscriptionBillingInterval)
                }
                options={SUBSCRIPTION_BILLING_OPTIONS}
                disabled={saving}
                className="data-[variant=chip]:grid data-[variant=chip]:grid-cols-4 [&>[data-slot=radio-group-item]]:justify-center [&>[data-slot=radio-group-item]:not(:has([data-state=checked]))]:bg-input-fill/50"
            />
            <Field size="sm">
                <FieldLabel>Próxima cobrança</FieldLabel>
                <FieldDescription>
                    {kind === "income"
                        ? "Entra sozinha neste dia, como o salário."
                        : "A cobrança entra sozinha neste dia, e repete a partir dele."}
                </FieldDescription>
                <FieldControl>
                    <DatePicker
                        id="sub-form-billing-date"
                        value={parseYmdLocal(billingDate)}
                        onChange={(d) =>
                            setBillingDate(
                                d ? localYmdFromDate(d) : localYmdFromDate(new Date())
                            )
                        }
                        placeholder="Selecione a data"
                        displayStyle="relative"
                        showToday
                    />
                </FieldControl>
            </Field>
            {/* O seletor não repassa `id`: o gatilho dele tem o seu, fixo, e o
                rótulo aponta para ele explicitamente. */}
            <Field size="sm">
                <FieldLabel htmlFor="subscription-category-picker" optional>
                    {categoryLabel}
                </FieldLabel>
                <SubscriptionCategoryPicker
                    value={categoryId}
                    onChange={setCategoryId}
                    categories={categoriesForKind(
                        kind,
                        expenseCategories,
                        incomeCategories
                    )}
                    categoriesHref={categoriesHref}
                    disabled={saving}
                    label={categoryLabel}
                />
            </Field>
            {/* Um toque escolhe e outro na escolhida desmarca: a forma é opcional. */}
            <FormRadioGroup
                fieldSize="sm"
                label="Como é cobrada"
                optional
                variant="chip"
                deselectable
                value={paymentMethod ?? ""}
                onValueChange={(next) => {
                    const forma = (next || null) as PaymentMethod | null
                    setPaymentMethod(forma)
                    if (forma !== "credit_card") setPaymentCreditCardId("")
                }}
                options={paymentMethodChipOptions().filter(
                    (o) => kind !== "income" || o.value !== "credit_card"
                )}
                disabled={saving}
                className="data-[variant=chip]:grid data-[variant=chip]:grid-cols-3 [&>[data-slot=radio-group-item]]:justify-center [&>[data-slot=radio-group-item]:not(:has([data-state=checked]))]:bg-input-fill/50"
            />
            {paymentMethod === "credit_card" ? (
                <Field size="sm">
                    {/* Sem cartões não há controle: o `for` apontava para nada, e
                        aqui vira título. */}
                    {cardSelectOptions.length === 0 ? (
                        <FieldTitle>Cartão</FieldTitle>
                    ) : (
                        <FieldLabel htmlFor="sub-form-card">Cartão</FieldLabel>
                    )}
                    {cardSelectOptions.length === 0 ? (
                        <EmptyState size="sm" layout="inline">
                            <EmptyStateIcon>
                                <CreditCardIcon aria-hidden />
                            </EmptyStateIcon>
                            <EmptyStateDescription>
                                Nenhum cartão cadastrado para vincular esta assinatura.
                            </EmptyStateDescription>
                            <EmptyStateActions>
                                <Button variant="link" asChild>
                                    <Link href={creditCardsHref}>Cadastrar cartão</Link>
                                </Button>
                            </EmptyStateActions>
                        </EmptyState>
                    ) : (
                        <Popover open={cardOpen} onOpenChange={setCardOpen}>
                            <FormPickerPopoverTrigger id="sub-form-card" disabled={saving}>
                                {selectedCard ? (
                                    <span className="flex min-w-0 items-center gap-2">
                                        <CreditCardBrandChip brand={selectedCard.brand} />
                                        <span className="min-w-0 truncate">
                                            {selectedCard.name}
                                            <span className="nums text-muted-foreground">
                                                {" "}
                                                •••• {selectedCard.last_four}
                                            </span>
                                        </span>
                                    </span>
                                ) : (
                                    <span className="min-w-0 truncate text-muted-foreground">
                                        Selecione o cartão
                                    </span>
                                )}
                            </FormPickerPopoverTrigger>
                            <FormPickerPopoverContent>
                                <FormPickerPopoverList>
                                    <CreditCardRows
                                        cards={cardSelectOptions}
                                        value={paymentCreditCardId}
                                        onPick={(id) => {
                                            setPaymentCreditCardId(id)
                                            setCardOpen(false)
                                        }}
                                        purchaseIso={null}
                                        embedInScrollContainer
                                    />
                                </FormPickerPopoverList>
                                <FormPickerPopoverFooter>
                                    <FormPickerPopoverFooterAction className="text-xs">
                                        <Link href={creditCardsHref}>
                                            Cadastrar cartão
                                        </Link>
                                    </FormPickerPopoverFooterAction>
                                </FormPickerPopoverFooter>
                            </FormPickerPopoverContent>
                        </Popover>
                    )}
                </Field>
            ) : null}
            <Collapsible defaultOpen={notes.trim() !== ""}>
                <CollapsibleRow underline={false}>Adicionar observação</CollapsibleRow>
                <CollapsibleContent className="pt-1">
                    <FormInput
                        id="sub-form-notes"
                        fieldSize="sm"
                        label="Observações"
                        optional
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="text-sm"
                    />
                </CollapsibleContent>
            </Collapsible>
            {/* O link de dentro do diálogo o fecha antes de abrir a outra tela. */}
            <Muted>
                Paga por boleto ou Pix todo mês?{" "}
                <Button asChild variant="underline" className="h-auto px-0 text-sm">
                    <Link href={`${ROUTES.BILLS}?new=1`}>
                        Cadastre como conta a pagar
                    </Link>
                </Button>
                .
            </Muted>
        </div>
    )
}

/**
 * O tipo da assinatura, no cabeçalho fixo do formulário (como no lançamento):
 * trocar o tipo leva a categoria ao lado certo e, em receita, tira o cartão.
 */
export function SubscriptionFormKindSegment({
    saving,
    kind,
    setKind,
    categoryId,
    setCategoryId,
    expenseCategories,
    incomeCategories,
    paymentMethod,
    setPaymentMethod,
    setPaymentCreditCardId,
}: SubscriptionFormFieldsProps) {
    return (
        <TransactionFormTypeSegment
            aria-label="Tipo da assinatura"
            value={kind}
            disabled={saving}
            onChange={(next) => {
                setKind(next)
                setCategoryId(categoryIdForKind(categoryId, next, expenseCategories, incomeCategories))
                // Receita não usa cartão: a escolha anterior cai.
                if (next === "income" && paymentMethod === "credit_card") {
                    setPaymentMethod(null)
                    setPaymentCreditCardId("")
                }
            }}
        />
    )
}
