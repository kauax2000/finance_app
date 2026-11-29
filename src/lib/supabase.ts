import { createClient } from '@supabase/supabase-js'

import { fetchComAvisoDeLentidao } from '@/lib/servidor-lento'

/** Same placeholders as `.github/workflows/ci.yml` — build/SSG only. */
const BUILD_PLACEHOLDER_SUPABASE_URL = 'https://placeholder.supabase.co'
const BUILD_PLACEHOLDER_SUPABASE_ANON_KEY =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.placeholder'

function resolveSupabaseEnv(): { url: string; anonKey: string } {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()

    if (url && anonKey) {
        return { url, anonKey }
    }

    // `next build` prerenders app routes; allow CI/Vercel builds before env is configured.
    if (process.env.NEXT_PHASE === 'phase-production-build') {
        return {
            url: BUILD_PLACEHOLDER_SUPABASE_URL,
            anonKey: BUILD_PLACEHOLDER_SUPABASE_ANON_KEY,
        }
    }

    throw new Error(
        'Missing Supabase environment variables. Please ensure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set in your .env.local file.'
    )
}

const { url: supabaseUrl, anonKey: supabaseAnonKey } = resolveSupabaseEnv()

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { fetch: fetchComAvisoDeLentidao },
})

// Types for the database
export interface Profile {
    id: string
    email: string
    full_name: string | null
    avatar_url: string | null
    avatar_color?: string | null
    created_at: string
    updated_at: string
}

export interface Category {
    id: string
    user_id: string
    workspace_id?: string | null
    name: string
    type: 'income' | 'expense'
    color: string | null
    icon: string | null
    created_at: string
    updated_at: string
}

export type TransactionPaymentMethod =
    | 'pix'
    | 'ted'
    | 'debit_card'
    | 'credit_card'
    | 'cash'
    | 'other'

export interface CreditCard {
    id: string
    workspace_id: string
    user_id: string
    name: string
    last_four: string
    brand: string | null
    closing_day: number
    due_day: number
    credit_limit: number | null
    /** MM/YYYY validade; omit or null if not set (older rows / pre-migration) */
    expiry_month?: number | null
    expiry_year?: number | null
    is_active: boolean
    /** O nome do cartão na Wallet do iPhone, aprendido em "A conferir". Opcional: as consultas de colunas explícitas não o trazem. */
    wallet_alias?: string | null
    /** O adulto titular do cartão (Bloco 7B); nulo é o cartão da casa. Opcional: as consultas de colunas explícitas não o trazem. */
    holder_user_id?: string | null
    created_at: string
    updated_at: string
}

export type CreditCardInvoicePaymentStatus = 'paid'

/** User-marked payment for a card invoice (statement close calendar date). */
export interface CreditCardInvoicePayment {
    id: string
    workspace_id: string
    credit_card_id: string
    /** YYYY-MM-DD (Postgres date). */
    statement_close_date: string
    status: CreditCardInvoicePaymentStatus
    paid_at: string
    created_by: string
    created_at: string
    updated_at: string
}

export type CreditCardStatementTotalSource = 'manual' | 'pdf' | 'csv' | 'ofx'

/** Total da fatura segundo o banco, por ciclo (data de fechamento). */
export interface CreditCardStatementTotal {
    id: string
    workspace_id: string
    credit_card_id: string
    /** YYYY-MM-DD (Postgres date). */
    statement_close_date: string
    bank_total: number
    source: CreditCardStatementTotalSource
    created_by: string
    approved_at: string | null
    approved_by: string | null
    created_at: string
    updated_at: string
}

/** Anexo privado (bucket `attachments`): do lançamento, do boleto ou da fatura do banco. */
export interface Attachment {
    id: string
    workspace_id: string
    transaction_id: string | null
    bill_instance_id: string | null
    statement_total_id: string | null
    /** `<workspace_id>/<uuid>.<ext>` no bucket. */
    path: string
    mime: string
    size_bytes: number
    created_by: string
    created_at: string
}

/** Token pessoal de captura; o hash fica no banco e nunca chega ao cliente. */
export interface CaptureToken {
    id: string
    user_id: string
    /** A carteira padrão do que o token lança. */
    workspace_id: string
    name: string
    created_at: string
    last_used_at: string | null
    revoked_at: string | null
    /** A versão do atalho que lançou por último (o cabeçalho `X-Atalho-Versao`); nulo = o atalho antigo, sem formulário. */
    atalho_versao: number | null
    /** O que disparou o atalho por último (o cabeçalho `X-Atalho-Gatilho`); nulo = nunca informou. */
    atalho_gatilho: "siri" | "acao" | "toque" | "bloqueio" | "inicio" | null
}

export type SubscriptionBillingInterval =
    | 'weekly'
    | 'biweekly'
    | 'monthly'
    | 'bimonthly'
    | 'quarterly'
    | 'semiannual'
    | 'yearly'

/** `'income'`: receita recorrente (salário), que nunca usa cartão. */
export type SubscriptionKind = "expense" | "income"

export interface WorkspaceSubscription {
    id: string
    workspace_id: string
    user_id: string
    name: string
    amount: number
    billing_interval: SubscriptionBillingInterval
    currency: string
    start_date: string
    next_billing_date: string | null
    day_of_month: number | null
    /** Dia do mês em que a cobrança cai; mantido pelo banco (trigger `maintain_billing_anchor_day`). */
    billing_anchor_day?: number | null
    category_id: string | null
    notes: string | null
    payment_method: TransactionPaymentMethod | null
    payment_credit_card_id: string | null
    is_active: boolean
    /** Despesa (o padrão) ou receita; o lançamento do ciclo nasce com este tipo. */
    kind: SubscriptionKind
    created_at: string
    updated_at: string
}

/** List row with optional PostgREST embeds. */
export type WorkspaceSubscriptionListRow = WorkspaceSubscription & {
    category?: Category | null
}

/** Contas a Pagar — template recorrente */
export type BillFrequency =
    | "monthly"
    | "bimonthly"
    | "quarterly"
    | "yearly"
    | "one_time"

export interface Bill {
    id: string
    workspace_id: string
    user_id: string
    name: string
    description: string | null
    notes: string | null
    /** Same icon id vocabulary as `categories.icon` (e.g. utensils, receipt). */
    icon: string | null
    category_id: string | null
    frequency: BillFrequency
    due_day_of_month: number
    amount_estimated: number | null
    /** Valor variável: `amount_estimated` é a média das 3 últimas pagas (gatilho `media_da_conta`). */
    valor_variavel: boolean
    start_date: string
    end_date: string | null
    default_payment_method: TransactionPaymentMethod | null
    default_payment_credit_card_id: string | null
    reminder_days_before: number[]
    is_active: boolean
    created_at: string
    updated_at: string
    category?: Category | null
}

export type BillInstanceStatus = "pending" | "paid" | "skipped"

/** Uma parcela/ocorrência de uma conta cadastrada */
export interface BillInstance {
    id: string
    workspace_id: string
    user_id: string
    bill_id: string
    due_date: string
    amount: number | null
    status: BillInstanceStatus
    paid_at: string | null
    paid_amount: number | null
    payment_method: TransactionPaymentMethod | null
    payment_credit_card_id: string | null
    transaction_id: string | null
    notes: string | null
    created_at: string
    updated_at: string
    bill?: Bill | null
}

/** Recurring installment purchase; billing rows are created by `run_installment_billing()`. */
export interface WorkspaceInstallmentPlan {
    id: string
    workspace_id: string
    user_id: string
    category_id: string | null
    description: string | null
    payment_method: TransactionPaymentMethod | null
    payment_credit_card_id: string | null
    total_installments: number
    generated_count: number
    installment_amount: number
    final_installment_amount: number
    next_billing_date: string
    /** Dia do mês das parcelas; mantido pelo banco (trigger `maintain_billing_anchor_day`). */
    billing_anchor_day?: number | null
    is_active: boolean
    /** Os pesos da divisão desta compra (Bloco 7C): `{ user_id, weight }[]`; nulo vale os da carteira. Opcional: o banco sem a migração não a tem. */
    split_weights?: { user_id: string; weight: number }[] | null
    created_at: string
    updated_at: string
}

/** Nested select from workspace_subscriptions (subscription billing). */
export type TransactionSubscriptionRef = Pick<
    WorkspaceSubscription,
    'id' | 'name'
>

/** Nested select from workspace_installment_plans (list embed). */
export type TransactionInstallmentPlanRef = Pick<
    WorkspaceInstallmentPlan,
    | 'id'
    | 'total_installments'
    | 'installment_amount'
    | 'final_installment_amount'
    | 'generated_count'
    | 'is_active'
    | 'next_billing_date'
    | 'description'
    | 'category_id'
    | 'payment_method'
    | 'payment_credit_card_id'
>

export type TransactionSource =
    | 'app'
    | 'quick_text'
    | 'shortcut'
    | 'apple_pay'
    | 'whatsapp'
    | 'share'
    | 'import_pdf'
    | 'import_sheet'
    | 'import_statement'
    | 'recurring'

/** `transactions.capture_meta`: o cartão da Wallet sem casamento, a frase recebida e a IA usada. */
export interface TransactionCaptureMeta {
    walletCard?: string
    texto?: string
    /** O provedor e o modelo, quando a IA leu a foto ou a frase (Bloco 3B). */
    ia?: { provedor: string; modelo: string }
    /** "mcp": chegou por uma IA conectada (o servidor MCP). */
    via?: "mcp"
}

export interface Transaction {
    id: string
    user_id: string
    workspace_id?: string | null
    category_id: string | null
    type: 'income' | 'expense'
    amount: number
    description: string | null
    date: string
    is_recurring: boolean
    recurring_interval: 'daily' | 'weekly' | 'monthly' | null
    payment_method?: TransactionPaymentMethod | null
    payment_credit_card_id?: string | null
    /** Set when this expense was generated from an assinatura. */
    subscription_id?: string | null
    /** Set when this expense was generated from a compra parcelada plan. */
    installment_plan_id?: string | null
    /** 1-based parcel index when generated by installment billing. */
    installment_sequence?: number | null
    /** De onde veio o lançamento (`transactions_source_check`). */
    source: TransactionSource
    /** Importado ou inferido: espera a pessoa confirmar. */
    needs_review: boolean
    /** Lote de importação; lançamento importado não avisa membros. */
    import_batch_id: string | null
    /** O que a captura recebeu e não casou. Opcional: as consultas de colunas explícitas não o trazem. */
    capture_meta?: TransactionCaptureMeta | null
    /** Projeto da carteira (Bloco 7C). Opcional: as consultas de colunas explícitas não o trazem. */
    project_id?: string | null
    /** Quem pagou (Bloco 7C): o autor, ou o responsável do convidado; preenchido pelo banco. Opcional pelo mesmo motivo. */
    paid_by?: string | null
    /** As partes foram escritas à mão (`definir_partes`); o banco não as refaz. Opcional pelo mesmo motivo. */
    shares_manual?: boolean
    created_at: string
    updated_at: string
    // Related data
    category?: Category
    payment_card?: CreditCard | null
    subscription?: TransactionSubscriptionRef | null
    installment_plan?: TransactionInstallmentPlanRef | null
}

/** A parte de um adulto numa despesa de carteira `split` (Bloco 7C); só o banco escreve. */
export interface TransactionShare {
    transaction_id: string
    user_id: string
    amount: number
}

/** Um acerto entre dois adultos da carteira (Bloco 7C). */
export interface Settlement {
    id: string
    workspace_id: string
    from_user: string
    to_user: string
    amount: number
    settled_on: string
    note: string | null
    created_by: string | null
    created_at: string
}

/** O peso de um adulto na divisão da carteira (Bloco 7C); sem linha, vale 1. */
export interface WorkspaceSplitWeight {
    workspace_id: string
    user_id: string
    weight: number
}

export interface Session {
    id: string
    user_id: string
    device_type: 'desktop' | 'mobile' | 'tablet'
    device_name: string
    browser: string
    os: string
    ip_address: string
    user_agent: string
    created_at: string
    last_active_at: string
    is_active: boolean
}

export interface Wallet {
    id: string
    user_id: string
    workspace_id: string
    name: string
    type: string
    balance: number
    color: string | null
    created_at: string
    updated_at?: string
}

export type WorkspaceType = "personal" | "shared"
export type WorkspaceRole = "owner" | "member" | "guest"
/** `everyday` é o dia a dia; `project` é a carteira com dinheiro separado ou gente de fora (Bloco 7C). */
export type WorkspacePurpose = "everyday" | "project"
/** `pooled` é o pote único; `split` divide as despesas entre os adultos (Bloco 7C). */
export type WorkspaceSplitMode = "pooled" | "split"

export interface Workspace {
    id: string
    name: string
    type: WorkspaceType
    created_by: string
    icon: string
    icon_background_color: string
    created_at: string
    updated_at: string
    /** When set, categories/budgets onboarding wizard is not shown. */
    categories_onboarding_completed_at?: string | null
    /** Reserva do mês, que sai do "seguro para gastar"; nula sem reserva. */
    monthly_savings_target: number | null
    /**
     * Bloco 7C. Opcionais: o banco sem a migração não os tem, e o padrão é
     * `everyday` e `pooled`. O período e o orçamento total só valem em `project`.
     */
    purpose?: WorkspacePurpose
    split_mode?: WorkspaceSplitMode
    /** O dia em que a divisão começou; carimbado pelo banco na primeira vez que o modo vira `split`. */
    split_since?: string | null
    starts_on?: string | null
    ends_on?: string | null
    budget_total?: number | null
}

/** Um projeto da carteira (Bloco 7C): um rótulo de planejamento com período e orçamento opcionais. */
export interface Project {
    id: string
    workspace_id: string
    name: string
    starts_on: string | null
    ends_on: string | null
    budget_total: number | null
    /** Arquivado não aceita lançamento novo (`PROJETO_ARQUIVADO`). */
    archived_at: string | null
    created_by: string | null
    created_at: string
    updated_at: string
}

/** Monthly budget cap for a category (workspace-scoped RLS). */
export interface Budget {
    id: string
    user_id: string
    workspace_id: string | null
    category_id: string
    year?: number
    month?: number
    period_start: string
    period_end: string
    amount: number
    threshold_80_sent_at: string | null
    threshold_100_sent_at: string | null
    threshold_over_sent_at: string | null
    /** Copiado para o mês seguinte (`copiar_orcamentos_do_mes`). */
    repeats: boolean
    created_at: string
    updated_at: string
}

/** Row counts from `get_workspace_delete_impact` RPC */
export interface WorkspaceDeleteImpact {
    transactions: number
    budgets: number
    categories: number
    members: number
    other_members: number
    /** Também CASCADE em workspace_id (reportados a partir da Fase 5). */
    credit_cards?: number
    subscriptions?: number
    installment_plans?: number
    bills?: number
}

export interface WorkspaceMember {
    workspace_id: string
    user_id: string
    role: WorkspaceRole
    joined_at: string
    /** Quem responde pelo convidado; nulo para dono e membro. */
    sponsor_user_id: string | null
    workspace?: Workspace
}

export type WorkspaceInviteStatus = "pending" | "accepted" | "revoked" | "expired"

export interface WorkspaceInvite {
    id: string
    workspace_id: string
    invited_email: string | null
    /** O link é sempre `member`; `guest` só por e-mail. */
    role: "member" | "guest"
    /** Convidado menor de idade: exige `consentimento_em` (LGPD, art. 14). */
    menor: boolean
    consentimento_em: string | null
    status: WorkspaceInviteStatus
    expires_at: string
    created_by: string
    created_at: string
    accepted_at: string | null
    usage_count: number
    max_uses: number | null
}
