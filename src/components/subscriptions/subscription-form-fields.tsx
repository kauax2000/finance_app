"use client"

import { paymentMethodOptions } from "@/lib/payment-methods"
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
import { useMemo } from "react"
import Link from "next/link"
import type {
    CreditCard,
    SubscriptionBillingInterval,
    SubscriptionKind,
    WorkspaceSubscription,
} from "@/lib/supabase"
import type { PaymentMethod } from "@/lib/payment-methods"
import { FormInput } from "@/components/ui/form"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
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
    SUBSCRIPTION_PAYMENT_NONE,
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
    editingSubscription,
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
    setKind,
}: SubscriptionFormFieldsProps) {
    const cardSelectOptions = useMemo(() => {
        const active = creditCards.filter((c) => c.is_active)
        if (!paymentCreditCardId) return active
        const sel = creditCards.find((c) => c.id === paymentCreditCardId)
        if (sel && !sel.is_active) {
            return [sel, ...active.filter((c) => c.id !== sel.id)]
        }
        return active
    }, [creditCards, paymentCreditCardId])

    return (
        <div className="space-y-3 pb-1">
            {/* Fechada: a diferença só interessa a quem está em dúvida. O link
                de dentro do diálogo o fecha antes de abrir a outra tela. */}
            <Collapsible>
                <CollapsibleRow underline={false}>Conta ou assinatura?</CollapsibleRow>
                <CollapsibleContent className="space-y-1 pt-1">
                    <Muted>
                        Assinatura é cobrada sozinha, e o app lança. Se você paga
                        por boleto ou Pix, cadastre como conta a pagar.
                    </Muted>
                    <Button variant="link" asChild>
                        <Link href={`${ROUTES.BILLS}?new=1`}>Nova conta a pagar</Link>
                    </Button>
                </CollapsibleContent>
            </Collapsible>
            <Field size="sm">
                <FieldControl>
                    <TransactionFormTypeSegment
                        aria-label="Tipo da assinatura"
                        value={kind}
                        disabled={saving}
                        onChange={(next) => {
                            setKind(next)
                            setCategoryId(
                                categoryIdForKind(
                                    categoryId,
                                    next,
                                    expenseCategories,
                                    incomeCategories
                                )
                            )
                            // Receita não usa cartão: a escolha anterior cai.
                            if (next === "income" && paymentMethod === "credit_card") {
                                setPaymentMethod(null)
                                setPaymentCreditCardId("")
                            }
                        }}
                    />
                </FieldControl>
                {kind === "income" ? (
                    <FieldDescription>
                        Receita recorrente entra sozinha no dia, como o salário.
                    </FieldDescription>
                ) : null}
            </Field>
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
            <div className="grid gap-3 sm:grid-cols-2">
                <FormInput
                    money
                    fieldSize="sm"
                    label="Valor"
                    value={amount}
                    onValueChange={setAmount}
                    placeholder="0,00"
                    required
                />
                <Field size="sm">
                    <FieldLabel>Periodicidade</FieldLabel>
                    <Select
                        value={billingInterval}
                        onValueChange={(v) =>
                            setBillingInterval(v as SubscriptionBillingInterval)
                        }
                        disabled={saving}
                    >
                        <FieldControl>
                            <SelectTrigger
                                id="sub-form-billing"
                                className="w-full min-w-0"
                            >
                                <SelectValue />
                            </SelectTrigger>
                        </FieldControl>
                        <SelectContent
                            align="start"
                            sideOffset={6}
                        >
                            {SUBSCRIPTION_BILLING_OPTIONS.map((o) => (
                                <SelectItem
                                    key={o.value}
                                    value={o.value}
                                >
                                    {o.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </Field>
            </div>
            {/* A ajuda fica entre o rótulo e o controle, como antes; como
                `FieldDescription` ela passa a entrar no `aria-describedby`. */}
            <Field size="sm">
                <FieldLabel>Data da próxima cobrança</FieldLabel>
                <FieldDescription>
                    Usamos esta data como referência do ciclo (cartão, débito,
                    etc.). Ela é salva como início e próxima cobrança.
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
            <Field size="sm">
                <FieldLabel optional>Forma de cobrança</FieldLabel>
                <FieldDescription>
                    Define como o lançamento automático será registrado (útil para
                    crédito e fatura). Débito automático costuma ser débito em
                    conta.
                </FieldDescription>
                <Select
                    value={
                        paymentMethod === null
                            ? SUBSCRIPTION_PAYMENT_NONE
                            : paymentMethod
                    }
                    onValueChange={(v) => {
                        const next: PaymentMethod | null =
                            v === SUBSCRIPTION_PAYMENT_NONE
                                ? null
                                : (v as PaymentMethod)
                        setPaymentMethod(next)
                        if (next !== "credit_card") {
                            setPaymentCreditCardId("")
                        }
                    }}
                    disabled={saving}
                >
                    <FieldControl>
                        <SelectTrigger
                            id="sub-form-payment-method"
                            className="w-full min-w-0"
                        >
                            <SelectValue placeholder="Não informado" />
                        </SelectTrigger>
                    </FieldControl>
                    <SelectContent
                        align="start"
                        sideOffset={6}
                    >
                        <SelectItem
                            value={SUBSCRIPTION_PAYMENT_NONE}
                            variant="none"
                        >
                            Não informado
                        </SelectItem>
                        {paymentMethodOptions()
                            .filter(
                                (o) =>
                                    kind !== "income" ||
                                    o.value !== "credit_card"
                            )
                            .map((o) => (
                                <SelectItem
                                    key={o.value}
                                    value={o.value}
                                >
                                    {o.label}
                                </SelectItem>
                            ))}
                    </SelectContent>
                </Select>
            </Field>
            {paymentMethod === "credit_card" ? (
                <Field size="sm">
                    {/* Sem cartões não há controle: o `for` apontava para nada, e
                        aqui vira título. */}
                    {cardSelectOptions.length === 0 ? (
                        <FieldTitle>Cartão de crédito</FieldTitle>
                    ) : (
                        <FieldLabel>Cartão de crédito</FieldLabel>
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
                        <Select
                            value={
                                paymentCreditCardId
                                    ? paymentCreditCardId
                                    : "__pick__"
                            }
                            onValueChange={(v) =>
                                setPaymentCreditCardId(
                                    v === "__pick__" ? "" : v
                                )
                            }
                            disabled={saving}
                        >
                            <FieldControl>
                                <SelectTrigger
                                    id="sub-form-card"
                                    className="w-full min-w-0"
                                >
                                    <SelectValue placeholder="Selecione o cartão" />
                                </SelectTrigger>
                            </FieldControl>
                            <SelectContent
                                align="start"
                                sideOffset={6}
                            >
                                <SelectItem
                                    value="__pick__"
                                >
                                    Selecione o cartão
                                </SelectItem>
                                {cardSelectOptions.map((c) => (
                                    <SelectItem
                                        key={c.id}
                                        value={c.id}
                                    >
                                        {c.name} · •••• {c.last_four}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    )}
                </Field>
            ) : null}
            {/* O seletor não repassa `id`: o gatilho dele tem o seu, fixo, e o
                rótulo aponta para ele explicitamente. */}
            <Field size="sm">
                <FieldLabel htmlFor="subscription-category-picker" optional>
                    {kind === "income"
                        ? "Categoria de receita"
                        : "Categoria de despesa"}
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
                    label={
                        kind === "income"
                            ? "Categoria de receita"
                            : "Categoria de despesa"
                    }
                />
            </Field>
            <FormInput
                id="sub-form-notes"
                fieldSize="sm"
                label="Observações"
                optional
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="text-sm"
            />
        </div>
    )
}
