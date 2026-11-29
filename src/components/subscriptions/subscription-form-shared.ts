import { parseMoneyBrl } from "@/lib/money-brl"
import type {
    Category,
    SubscriptionBillingInterval,
    SubscriptionKind,
    TransactionPaymentMethod,
} from "@/lib/supabase"
import { paymentMethodChipOptions, type PaymentMethod } from "@/lib/payment-methods"

export const SUBSCRIPTION_SELECT_NONE = "__none__"

export const SUBSCRIPTION_BILLING_OPTIONS: {
    value: SubscriptionBillingInterval
    label: string
}[] = [
    // Do ciclo mais curto ao mais longo.
    { value: "weekly", label: "Semanal" },
    { value: "biweekly", label: "Quinzenal" },
    { value: "monthly", label: "Mensal" },
    { value: "bimonthly", label: "Bimestral" },
    { value: "quarterly", label: "Trimestral" },
    { value: "semiannual", label: "Semestral" },
    { value: "yearly", label: "Anual" },
]

/**
 * As fichas do formulário: semanal e quinzenal quase nunca são assinatura e
 * ficam de fora (o banco segue aceitando as sete). Editando uma assinatura que
 * já usa uma delas, a dela volta à lista, para a escolha aparecer marcada.
 */
export function subscriptionBillingChoices(
    atual: SubscriptionBillingInterval
): { value: SubscriptionBillingInterval; label: string }[] {
    return SUBSCRIPTION_BILLING_OPTIONS.filter(
        (o) => (o.value !== "weekly" && o.value !== "biweekly") || o.value === atual
    )
}

/**
 * As formas que cabem numa assinatura. Despesa: só as que cobram sozinhas
 * (o que se paga à mão é conta a pagar). Receita: como o dinheiro entra.
 * Editando uma assinatura que já usa outra forma, a dela volta ao fim da
 * lista, para a escolha aparecer marcada.
 */
const FORMAS_DA_ASSINATURA: Record<SubscriptionKind, { value: PaymentMethod; label: string }[]> = {
    expense: [
        { value: "credit_card", label: "Crédito" },
        { value: "debit_card", label: "Débito" },
        { value: "ted", label: "Débito em conta" },
        { value: "pix", label: "Pix Automático" },
    ],
    income: [
        { value: "pix", label: "Pix" },
        { value: "ted", label: "Transferência" },
        { value: "cash", label: "Dinheiro" },
        { value: "other", label: "Outro" },
    ],
}

export function subscriptionPaymentChoices(
    tipo: SubscriptionKind,
    atual: PaymentMethod | null
): { value: PaymentMethod; label: string }[] {
    const formas = FORMAS_DA_ASSINATURA[tipo]
    if (!atual || formas.some((f) => f.value === atual)) return formas
    const dela = paymentMethodChipOptions().find((o) => o.value === atual)
    return dela ? [...formas, dela] : formas
}

/** A forma escolhida segue valendo no outro tipo? Senão, a troca a limpa. */
export function subscriptionPaymentFits(tipo: SubscriptionKind, forma: PaymentMethod | null): boolean {
    return forma === null || FORMAS_DA_ASSINATURA[tipo].some((f) => f.value === forma)
}

export function subscriptionBillingIntervalLabel(
    i: SubscriptionBillingInterval
): string {
    return SUBSCRIPTION_BILLING_OPTIONS.find((o) => o.value === i)?.label ?? i
}

export type SubscriptionFormPayload = {
    name: string
    amount: number
    billing_interval: SubscriptionBillingInterval
    currency: string
    start_date: string
    next_billing_date: string | null
    day_of_month: number | null
    category_id: string | null
    notes: string | null
    payment_method: TransactionPaymentMethod | null
    payment_credit_card_id: string | null
    is_active: boolean
    kind: SubscriptionKind
}

export const SUBSCRIPTION_PAYMENT_NONE = "__none__" as const

function parseAmount(raw: string): number | null {
    const n = parseMoneyBrl(raw)
    if (n == null || n < 0) return null
    return n
}

/** One calendar date: stored as both `start_date` and `next_billing_date`. */
export function buildSubscriptionFormPayload(opts: {
    name: string
    amountStr: string
    billing: SubscriptionBillingInterval
    billingDate: string
    cId: string
    n: string
    active: boolean
    paymentMethod: PaymentMethod | null
    paymentCreditCardId: string
    /** Ausente vale despesa. */
    kind?: SubscriptionKind
}):
    | { ok: true; payload: SubscriptionFormPayload }
    | { ok: false; error: string } {
    const amt = parseAmount(opts.amountStr)
    if (amt === null) {
        return { ok: false, error: "Informe um valor válido (ex.: 29,90)." }
    }
    if (!opts.name.trim()) {
        return { ok: false, error: "Informe o nome da assinatura." }
    }
    const ymd = opts.billingDate.trim()
    if (!ymd) {
        return {
            ok: false,
            error: "Informe a data da próxima cobrança.",
        }
    }
    const kind = opts.kind ?? "expense"
    // Receita no cartão é estorno, não assinatura: o banco recusa (Tarefa 1).
    const pm =
        kind === "income" && opts.paymentMethod === "credit_card"
            ? null
            : opts.paymentMethod
    const pcc =
        pm === "credit_card"
            ? opts.paymentCreditCardId.trim() || null
            : null

    return {
        ok: true,
        payload: {
            name: opts.name.trim(),
            amount: amt,
            billing_interval: opts.billing,
            currency: "BRL",
            start_date: ymd,
            next_billing_date: ymd,
            day_of_month: null,
            category_id:
                opts.cId !== SUBSCRIPTION_SELECT_NONE ? opts.cId : null,
            notes: opts.n.trim() ? opts.n.trim() : null,
            payment_method: pm,
            payment_credit_card_id: pcc,
            is_active: opts.active,
            kind,
        },
    }
}

export type ExpenseCategoryOption = Pick<Category, "id" | "name" | "color" | "icon">

/** As categorias que o seletor oferece: a receita escolhe entre as de receita. */
export function categoriesForKind(
    kind: SubscriptionKind,
    expenseCategories: ExpenseCategoryOption[],
    incomeCategories: ExpenseCategoryOption[]
): ExpenseCategoryOption[] {
    return kind === "income" ? incomeCategories : expenseCategories
}

/** Ao trocar o tipo, a categoria que não existe na lista nova cai. */
export function categoryIdForKind(
    categoryId: string,
    kind: SubscriptionKind,
    expenseCategories: ExpenseCategoryOption[],
    incomeCategories: ExpenseCategoryOption[]
): string {
    return categoriesForKind(kind, expenseCategories, incomeCategories).some(
        (c) => c.id === categoryId
    )
        ? categoryId
        : SUBSCRIPTION_SELECT_NONE
}
