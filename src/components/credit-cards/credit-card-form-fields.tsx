"use client"

import * as React from "react"
import { LockClosedIcon } from "@heroicons/react/16/solid"
import {
    Field,
    FieldControl,
    FieldLabel,
    FieldLegend,
    FieldRow,
    FieldSet,
} from "@/components/ui/field"
import { CreditCardBillingFormPreview } from "@/components/credit-cards/credit-card-billing-form-preview"
import { RegisteredCreditCardFace } from "@/components/credit-cards/registered-credit-card-face"
import {
    BANDEIRAS_DO_FORMULARIO,
    CREDIT_CARD_BRAND_UNIDENTIFIED,
} from "@/lib/credit-card-number"
import { FormInput } from "@/components/ui/form"
import { Caption } from "@/components/ui/typography"
import { bandeiraDoNome } from "@/lib/cartoes-catalogo"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { TitularDoCartaoField } from "@/components/credit-cards/titular-do-cartao-field"

/** Por que pedimos o Final: aparece no primeiro foco do campo. */
export const POR_QUE_O_FINAL =
    "Só os 4 últimos dígitos, nunca o número inteiro. Eles separam este cartão dos outros nas listas e acham a compra certa quando você lança pelo iPhone."

const DAY_OPTIONS = Array.from({ length: 31 }, (_, i) => String(i + 1))

const billingDaySelectTriggerClass = "w-full min-w-0"

export type CreditCardFormFieldsProps = {
    /** Bumps when the dialog/card instance resets (for parent remount semantics). */
    formKey: string
    idPrefix: string
    name: string
    onNameChange: (v: string) => void
    /** Os 4 últimos dígitos; o número inteiro nunca é pedido. */
    lastFour: string
    onLastFourChange: (v: string) => void
    /** A bandeira gravada (ou `null` enquanto a pessoa não escolheu). */
    brand: string | null
    onBrandChange: (v: string) => void
    closingDay: string
    onClosingDayChange: (v: string) => void
    dueDay: string
    onDueDayChange: (v: string) => void
    creditLimit: string
    onCreditLimitChange: (v: string) => void
    expiryMonth: string
    onExpiryMonthChange: (v: string) => void
    /** Em 4 dígitos (2032); o campo mostra "MM/AA". */
    expiryYear: string
    onExpiryYearChange: (v: string) => void
    /** O titular (Bloco 7B); sem o `onHolderUserIdChange`, o campo não aparece. */
    holderUserId?: string | null
    onHolderUserIdChange?: (v: string | null) => void
}

function DaySelect({
    id,
    label,
    value,
    onChange,
}: {
    id: string
    label: string
    value: string
    onChange: (v: string) => void
}) {
    return (
        <Field size="sm">
            <FieldLabel>{label}</FieldLabel>
            <Select value={value || undefined} onValueChange={onChange} required>
                {/* O embrulho vai no gatilho, não na raiz do `Select`. */}
                <FieldControl>
                    <SelectTrigger id={id} className={billingDaySelectTriggerClass}>
                        <SelectValue placeholder="Dia" />
                    </SelectTrigger>
                </FieldControl>
                <SelectContent align="start" sideOffset={6}>
                    {DAY_OPTIONS.map((d) => (
                        <SelectItem key={d} value={d}>
                            {d}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </Field>
    )
}

/**
 * O que a pessoa digitou na validade → o texto "MM/AA" e o par mês/ano (ano em 4 dígitos).
 * A barra só aparece com o ano começado, para o apagar não travar nela.
 */
export function formatarValidade(raw: string): { texto: string; mes: string; ano: string } {
    const d = raw.replace(/\D/g, "").slice(0, 4)
    const mes = d.slice(0, 2)
    const yy = d.slice(2)
    return { texto: yy ? `${mes}/${yy}` : mes, mes, ano: yy.length === 2 ? `20${yy}` : yy }
}

function toInt(v: string): number | null {
    const n = parseInt(v, 10)
    return Number.isNaN(n) ? null : n
}

type Metade<K extends keyof CreditCardFormFieldsProps> = Pick<CreditCardFormFieldsProps, K>

export type CreditCardCardFieldsProps = Metade<
    | "idPrefix" | "name" | "onNameChange" | "lastFour" | "onLastFourChange" | "brand" | "onBrandChange"
    | "expiryMonth" | "onExpiryMonthChange" | "expiryYear" | "onExpiryYearChange"
>

export type CreditCardBillingFieldsProps = Metade<
    | "idPrefix" | "closingDay" | "onClosingDayChange" | "dueDay" | "onDueDayChange"
    | "creditLimit" | "onCreditLimitChange" | "holderUserId" | "onHolderUserIdChange"
>

/** O cartão ao vivo e o grupo "O cartão". */
export function CreditCardCardFields({
    idPrefix,
    name,
    onNameChange,
    lastFour,
    onLastFourChange,
    brand,
    onBrandChange,
    expiryMonth,
    onExpiryMonthChange,
    expiryYear,
    onExpiryYearChange,
}: CreditCardCardFieldsProps) {
    // A frase do Final só aparece com o campo em foco (decisão do dono, 04/12/2026).
    const [finalEmFoco, setFinalEmFoco] = React.useState(false)
    // Bandeira salva fora das fichas (texto livre antigo) aparece como "Outra".
    const chipMarcado =
        brand == null
            ? ""
            : BANDEIRAS_DO_FORMULARIO.some((b) => b.valor === brand)
              ? brand
              : CREDIT_CARD_BRAND_UNIDENTIFIED

    return (
        <>
            <RegisteredCreditCardFace
                size="md"
                showInactiveBadge={false}
                card={{
                    id: "novo",
                    name: name || "Nome do cartão",
                    last_four: lastFour.padEnd(4, "0"),
                    brand,
                    expiry_month: toInt(expiryMonth),
                    expiry_year: expiryYear.length === 4 ? toInt(expiryYear) : null,
                    is_active: true,
                }}
            />
            <FieldSet size="sm" className="gap-3">
                {/* O rosto acima já diz que o grupo é o cartão: o nome fica só para o leitor de tela. */}
                <FieldLegend className="sr-only">O cartão</FieldLegend>
                {/* O nome é texto livre: o rosto acima deduz banco, cor e bandeira dele. */}
                <FormInput
                    id={`${idPrefix}-name`}
                    fieldSize="sm"
                    label="Nome do cartão"
                    value={name}
                    onChange={(e) => onNameChange(e.target.value)}
                    // Ao sair do campo, a bandeira que o nome diz marca a ficha, se nenhuma foi escolhida.
                    onBlur={() => {
                        const sugerida = bandeiraDoNome(name)
                        if (!brand && sugerida) onBrandChange(sugerida)
                    }}
                    placeholder="Ex.: Nubank Roxinho"
                    autoComplete="off"
                    required
                />
                <FieldRow stack={false}>
                    <FormInput
                        id={`${idPrefix}-last-four`}
                        fieldSize="sm"
                        label="Últimos 4 dígitos"
                        inputMode="numeric"
                        value={lastFour}
                        onChange={(e) =>
                            onLastFourChange(e.target.value.replace(/\D/g, "").slice(0, 4))
                        }
                        onFocus={() => setFinalEmFoco(true)}
                        onBlur={() => setFinalEmFoco(false)}
                        aria-describedby={`${idPrefix}-last-four-why`}
                        placeholder="Ex.: 4821"
                        className="text-sm tabular-nums"
                        required
                    />
                    <FormInput
                        id={`${idPrefix}-expiry`}
                        fieldSize="sm"
                        label="Validade"
                        optional
                        inputMode="numeric"
                        autoComplete="cc-exp"
                        value={formatarValidade(`${expiryMonth}${expiryYear.length >= 4 ? expiryYear.slice(2) : expiryYear}`).texto}
                        onChange={(e) => {
                            const v = formatarValidade(e.target.value)
                            onExpiryMonthChange(v.mes)
                            onExpiryYearChange(v.ano)
                        }}
                        placeholder="MM/AA"
                        className="text-sm tabular-nums"
                    />
                </FieldRow>
                {/* Antes do foco fica só para o leitor de tela; o campo a cita no aria-describedby. */}
                <div
                    id={`${idPrefix}-last-four-why`}
                    className={
                        finalEmFoco
                            ? "disclosure-reveal flex items-start gap-2"
                            : "sr-only"
                    }
                >
                    <LockClosedIcon
                        aria-hidden="true"
                        className="mt-px size-4 shrink-0 text-muted-foreground"
                    />
                    <Caption className="min-w-0 flex-1">{POR_QUE_O_FINAL}</Caption>
                </div>
                <FieldSet size="sm" className="gap-1.5">
                    <FieldLegend variant="label" className="mb-1.5 text-foreground">
                        Bandeira
                    </FieldLegend>
                    <RadioGroup
                        variant="chip"
                        value={chipMarcado}
                        onValueChange={onBrandChange}
                    >
                        {BANDEIRAS_DO_FORMULARIO.map((b) => (
                            <RadioGroupItem key={b.valor} value={b.valor}>
                                {b.rotulo}
                            </RadioGroupItem>
                        ))}
                    </RadioGroup>
                </FieldSet>
            </FieldSet>
        </>
    )
}

/** O grupo "A fatura", o limite e o titular. */
export function CreditCardBillingFields({
    idPrefix,
    closingDay,
    onClosingDayChange,
    dueDay,
    onDueDayChange,
    creditLimit,
    onCreditLimitChange,
    holderUserId = null,
    onHolderUserIdChange,
}: CreditCardBillingFieldsProps) {
    return (
        <>
            <FieldSet size="sm" className="gap-3">
                <FieldLegend variant="label" className="mb-3 text-foreground">
                    A fatura
                </FieldLegend>
                <div className="grid grid-cols-2 gap-3">
                    <DaySelect
                        id={`${idPrefix}-close`}
                        label="Fecha no dia"
                        value={closingDay}
                        onChange={onClosingDayChange}
                    />
                    <DaySelect
                        id={`${idPrefix}-due`}
                        label="Vence no dia"
                        value={dueDay}
                        onChange={onDueDayChange}
                    />
                </div>
                <CreditCardBillingFormPreview closingDay={closingDay} dueDay={dueDay} />
            </FieldSet>
            <FormInput
                money
                fieldSize="sm"
                label="Limite do cartão"
                optional
                value={creditLimit}
                onValueChange={onCreditLimitChange}
                placeholder="0,00"
            />
            {onHolderUserIdChange ? (
                <TitularDoCartaoField id={`${idPrefix}-titular`} valor={holderUserId} onChange={onHolderUserIdChange} />
            ) : null}
        </>
    )
}

export function CreditCardFormFields(p: CreditCardFormFieldsProps) {
    return (
        <>
            <CreditCardCardFields {...p} />
            <CreditCardBillingFields {...p} />
        </>
    )
}
