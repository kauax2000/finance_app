"use client"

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
    FieldLabel,
    FieldRow,
    FieldTitle,
} from "@/components/ui/field"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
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
import { useIsMobile } from "@/hooks/use-mobile"
import { Popover } from "@/components/ui/popover"
import { CartaoLadrilho } from "@/components/credit-cards/cartao-ladrilho"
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
    categoriesForKind,
    categoryIdForKind,
    subscriptionBillingChoices,
    subscriptionPaymentChoices,
    subscriptionPaymentFits,
    type ExpenseCategoryOption,
} from "@/components/subscriptions/subscription-form-shared"
import { resumoDaRecorrencia } from "@/lib/subscriptions/agenda"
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
    const isMobile = useIsMobile()
    const [cardOpen, setCardOpen] = useState(false)
    const [obsAberta, setObsAberta] = useState(false)
    const resumo = resumoDaRecorrencia(billingInterval, billingDate, kind)
    const activeCards = useMemo(
        () => creditCards.filter((c) => c.is_active),
        [creditCards]
    )
    const selectedCard = creditCards.find((c) => c.id === paymentCreditCardId)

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
            {/* Quando e de quanto em quanto tempo numa linha só (empilha no
                telefone), e a frase embaixo confirma com as próximas datas. */}
            <div className="space-y-2">
                <FieldRow size="sm">
                    <Field size="sm">
                        <FieldLabel>Frequência</FieldLabel>
                        <Select
                            value={billingInterval}
                            onValueChange={(v) =>
                                setBillingInterval(v as SubscriptionBillingInterval)
                            }
                            disabled={saving}
                        >
                            <FieldControl>
                                <SelectTrigger id="sub-form-billing" className="w-full min-w-0">
                                    <SelectValue />
                                </SelectTrigger>
                            </FieldControl>
                            <SelectContent align="start" sideOffset={6}>
                                {subscriptionBillingChoices(billingInterval).map((o) => (
                                    <SelectItem key={o.value} value={o.value}>
                                        {o.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </Field>
                    <Field size="sm">
                        <FieldLabel>Próxima cobrança</FieldLabel>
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
                                // Meia linha: a data curta cabe; a frase embaixo a escreve por extenso.
                                displayStyle="numeric"
                                showToday
                            />
                        </FieldControl>
                    </Field>
                </FieldRow>
                {resumo ? (
                    <p data-slot="resumo-da-recorrencia" aria-live="polite" className="text-sm text-muted-foreground">
                        {resumo.frase}:{" "}
                        <span className="nums text-foreground">{resumo.datas.join(" · ")}</span>
                    </p>
                ) : null}
            </div>
            {/* O seletor não repassa `id`: o gatilho dele tem o seu, fixo, e o
                rótulo aponta para ele explicitamente. */}
            <Field size="sm">
                <FieldLabel htmlFor="subscription-category-picker" optional>
                    Categoria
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
                    label="Categoria"
                />
            </Field>
            {/* Um toque escolhe e outro na escolhida desmarca: a forma é opcional.
                Na despesa, só o que cobra sozinho; na receita, como entra. */}
            <FormRadioGroup
                fieldSize="sm"
                label={kind === "income" ? "Como é recebida" : "Como é cobrada"}
                optional
                variant="chip"
                deselectable
                value={paymentMethod ?? ""}
                onValueChange={(next) => {
                    const forma = (next || null) as PaymentMethod | null
                    setPaymentMethod(forma)
                    if (forma !== "credit_card") setPaymentCreditCardId("")
                }}
                options={subscriptionPaymentChoices(kind, paymentMethod)}
                disabled={saving}
                className="data-[variant=chip]:grid data-[variant=chip]:grid-cols-2 [&>[data-slot=radio-group-item]]:justify-center [&>[data-slot=radio-group-item]:not(:has([data-state=checked]))]:bg-input-fill/50"
            />
            {paymentMethod === "credit_card" ? (
                <Field size="sm">
                    {/* Sem cartões não há controle: o `for` apontava para nada, e
                        aqui vira título. */}
                    {activeCards.length === 0 ? (
                        <FieldTitle>Cartão</FieldTitle>
                    ) : (
                        <FieldLabel htmlFor="sub-form-card">Cartão</FieldLabel>
                    )}
                    {activeCards.length === 0 ? (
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
                        <Popover modal={isMobile} open={cardOpen} onOpenChange={setCardOpen}>
                            <FormPickerPopoverTrigger id="sub-form-card" disabled={saving}>
                                {selectedCard ? (
                                    <span className="flex min-w-0 items-center gap-2">
                                        <CartaoLadrilho size="xs" cartaoId={selectedCard.id} cartoes={creditCards} />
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
                                        cards={activeCards}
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
            <Collapsible
                open={obsAberta || notes.trim() !== ""}
                onOpenChange={setObsAberta}
            >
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
                Paga você mesmo todo mês, por boleto ou Pix?{" "}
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
                // A forma que não cabe no outro tipo cai (receita não usa cartão;
                // despesa não é cobrada em dinheiro).
                if (!subscriptionPaymentFits(next, paymentMethod)) {
                    setPaymentMethod(null)
                    setPaymentCreditCardId("")
                }
            }}
        />
    )
}
