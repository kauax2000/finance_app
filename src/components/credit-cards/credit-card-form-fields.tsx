"use client"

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
import {
    Combobox,
    ComboboxClear,
    ComboboxContent,
    ComboboxField,
    ComboboxItem,
    ComboboxList,
    ComboboxTextField,
} from "@/components/ui/combobox"
import { FormInput } from "@/components/ui/form"
import { bandeiraDoNome, coresDoCartao, sugerir } from "@/lib/cartoes-catalogo"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { TitularDoCartaoField } from "@/components/credit-cards/titular-do-cartao-field"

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
                <FieldLegend variant="label" className="mb-3 text-foreground">
                    O cartão
                </FieldLegend>
                <Field size="sm">
                    <FieldLabel>Nome</FieldLabel>
                    <Combobox
                        variant="input"
                        value={name}
                        // Escolher uma linha grava o produto; digitar não mexe na bandeira,
                        // e uma bandeira já escolhida nunca é sobrescrita.
                        onValueChange={(produto) => {
                            onNameChange(produto)
                            const sugerida = bandeiraDoNome(produto)
                            if (!brand && sugerida) onBrandChange(sugerida)
                        }}
                        inputValue={name}
                        // `sugerir` já filtra (inclusive pelo apelido do banco) e ordena.
                        shouldFilter={false}
                        // Quem digita o próprio apelido e dá Enter não troca pelo produto destacado.
                        enterEscolheSoDepoisDeSetas
                        onInputValueChange={onNameChange}
                    >
                        <ComboboxField>
                            <FieldControl>
                                <ComboboxTextField
                                    id={`${idPrefix}-name`}
                                    placeholder="Ex.: Nubank Roxinho"
                                    required
                                />
                            </FieldControl>
                            <ComboboxClear />
                        </ComboboxField>
                        {/* Sem item de "vazio": nome livre vale, e lista vazia só fecha. */}
                        <ComboboxContent>
                            <ComboboxList>
                                {sugerir(name).map(({ produto, banco }) => {
                                    const cor = coresDoCartao(produto)
                                    return (
                                        <ComboboxItem
                                            key={produto}
                                            value={produto}
                                            textValue={produto}
                                            description={banco.nome}
                                            media={
                                                <span
                                                    aria-hidden="true"
                                                    className="size-5 rounded-full"
                                                    style={{
                                                        background: `linear-gradient(135deg, ${cor.c0}, ${cor.c2})`,
                                                    }}
                                                />
                                            }
                                        >
                                            {produto}
                                        </ComboboxItem>
                                    )
                                })}
                            </ComboboxList>
                        </ComboboxContent>
                    </Combobox>
                </Field>
                <FieldRow stack={false}>
                    <FormInput
                        id={`${idPrefix}-last-four`}
                        fieldSize="sm"
                        label="Final"
                        inputMode="numeric"
                        value={lastFour}
                        onChange={(e) =>
                            onLastFourChange(e.target.value.replace(/\D/g, "").slice(0, 4))
                        }
                        placeholder="4 dígitos"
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
                        label="Fecha dia"
                        value={closingDay}
                        onChange={onClosingDayChange}
                    />
                    <DaySelect
                        id={`${idPrefix}-due`}
                        label="Vence dia"
                        value={dueDay}
                        onChange={onDueDayChange}
                    />
                </div>
                <CreditCardBillingFormPreview closingDay={closingDay} dueDay={dueDay} />
            </FieldSet>
            <FormInput
                money
                fieldSize="sm"
                label="Limite"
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
