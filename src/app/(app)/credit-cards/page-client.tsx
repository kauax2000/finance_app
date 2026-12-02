"use client"

import { parseMoneyBrl } from "@/lib/money-brl"
import { PlusIcon } from "@heroicons/react/16/solid"
import { useEffect, useMemo, useRef, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/components/providers"
import { useWorkspace } from "@/components/workspace-provider"
import { createCreditCard } from "@/lib/credit-cards/mutations"
import { toastError, toastSuccess, toastWarning } from "@/lib/toast"
import { creditCardDetailPath } from "@/config/navigation"
import { Alert, AlertAction, AlertActions, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { CustomForm, FormCancel, FormSubmit } from "@/components/ui/form"
import {
    Card,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import { CreditCardsEmptyState } from "@/components/credit-cards/credit-cards-empty-state"
import { CartoesGrade } from "@/components/credit-cards/cartao-da-grade"
import { Button } from "@/components/ui/button"
import { Muted } from "@/components/ui/typography"
import { PageHeader, PageHeaderActions, PageHeaderDescription, PageHeaderTitle, PageHeaderTitleRow } from "@/components/ui/page-header"
import { CreditCardsPageSkeleton } from "@/components/credit-cards/credit-cards-page-skeleton"
import { CartoesPilha } from "@/components/credit-cards/cartoes-pilha"
import { FraseDaSituacao as Frase } from "@/components/credit-cards/frase-da-situacao"
import { CartoesPaineis } from "@/components/credit-cards/cartoes-paineis"
import { useIsMobile } from "@/hooks/use-mobile"
import { PageSection, PageSectionHeader, PageSectionTitle } from "@/components/ui/page-section"
import { montarCartoesDaLista } from "@/lib/credit-cards/lista"
import { fraseDaSituacao, gastoDosCartoes, serieDasFaturas } from "@/lib/credit-cards/painel"
import {
    Toolbar,
    ToolbarActions,
    ToolbarButton,
} from "@/components/ui/toolbar"
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { CreditCardFormFields } from "@/components/credit-cards/credit-card-form-fields"
import { parseExpiryFields } from "@/components/credit-cards/credit-card-form-shared"
import { resolveCreditCardForSave } from "@/lib/credit-card-number"
import type { CcTxRow } from "@/lib/credit-cards-workspace-transactions"
import { invalidateWorkspaceData } from "@/lib/queries/invalidate-workspace-data"
import { useCreditCardsPageBundle } from "@/lib/queries/use-credit-cards-page-bundle"
/** O assunto dos toasts do cadastro: o sucesso substitui o erro anterior. */
const CREATE_TOAST_ID = "cadastrar-cartao"

export default function CreditCardsPageClient() {
    const queryClient = useQueryClient()
    const router = useRouter()
    const pathname = usePathname()
    const searchParams = useSearchParams()
    const { user, loading: authLoading } = useAuth()
    const { currentWorkspaceId, loading: workspaceLoading, isAdulto } = useWorkspace()
    // O convidado (Bloco 7A) só lê: sem cadastrar, e o cartão não abre a fatura.
    const podeEscrever = isAdulto
    const bundleQuery = useCreditCardsPageBundle(
        !authLoading && !workspaceLoading && currentWorkspaceId
            ? currentWorkspaceId
            : null,
        Boolean(user && !authLoading && !workspaceLoading),
    )
    const bundle = bundleQuery.data
    const cards = useMemo(() => bundle?.cards ?? [], [bundle?.cards])
    const ccTransactions = useMemo<CcTxRow[]>(
        () => bundle?.ccTransactions ?? [],
        [bundle?.ccTransactions],
    )
    const installmentPlans = useMemo(
        () => bundle?.installmentPlans ?? [],
        [bundle?.installmentPlans],
    )
    const creditCardsTableMissing = bundle?.creditCardsTableMissing ?? false
    const loading =
        authLoading ||
        workspaceLoading ||
        (Boolean(user && currentWorkspaceId) && bundleQuery.isPending)
    const [saving, setSaving] = useState(false)
    const [createOpen, setCreateOpen] = useState(false)
    const [createFormKey, setCreateFormKey] = useState(0)
    const didConsumeNewQuery = useRef(false)
    const isMobile = useIsMobile()

    const [name, setName] = useState("")
    const [cardNumber, setCardNumber] = useState("")
    const [closingDay, setClosingDay] = useState("")
    const [dueDay, setDueDay] = useState("")
    const [creditLimit, setCreditLimit] = useState("")
    const [expiryMonth, setExpiryMonth] = useState("")
    const [expiryYear, setExpiryYear] = useState("")
    const [holderUserId, setHolderUserId] = useState<string | null>(null)

    const canCreateCard =
        !authLoading &&
        !workspaceLoading &&
        !loading &&
        Boolean(user && currentWorkspaceId) &&
        !creditCardsTableMissing

    useEffect(() => {
        didConsumeNewQuery.current = false
    }, [currentWorkspaceId])

    useEffect(() => {
        if (authLoading || workspaceLoading || loading) return
        if (!podeEscrever) return
        if (createOpen) return
        if (didConsumeNewQuery.current) return
        if (searchParams.get("new") !== "1") return

        didConsumeNewQuery.current = true

        const nextParams = new URLSearchParams(searchParams.toString())
        nextParams.delete("new")
        const qs = nextParams.toString()
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })

        requestAnimationFrame(() => {
            setCreateFormKey((k) => k + 1)
            setCreateOpen(true)
        })
    }, [
        authLoading,
        workspaceLoading,
        loading,
        createOpen,
        podeEscrever,
        pathname,
        router,
        searchParams,
    ])

    // A lista e os painéis: um `today` só por dado novo, passado às funções puras.
    const telefone = useMemo(() => {
        const today = new Date()
        const lista = montarCartoesDaLista({
            cards,
            ccRows: ccTransactions,
            installmentPlans,
            invoicePayments: bundle?.invoicePayments ?? [],
            statementTotals: bundle?.statementTotals ?? [],
            today,
            somenteLeitura: !podeEscrever,
        })
        // O convidado só vê as compras dele: sem frase, sem painéis, sem números.
        if (!podeEscrever) return { lista, frase: null, gasto: null, serie: null }
        const ativos = cards.filter((c) => c.is_active)
        return {
            lista,
            frase: fraseDaSituacao(lista, today),
            gasto: gastoDosCartoes({ cards: ativos, transactions: ccTransactions, installmentPlans, today }),
            serie: serieDasFaturas({ cards: ativos, transactions: ccTransactions, installmentPlans, today, meses: 8 }),
        }
    }, [cards, ccTransactions, installmentPlans, bundle?.invoicePayments, bundle?.statementTotals, podeEscrever])
    const { frase, gasto, serie } = telefone
    // Os painéis somam só os ativos: com um inativo na grade, a contagem diz "ativos".
    const nAtivos = cards.filter((c) => c.is_active).length
    const contagemDosPaineis =
        nAtivos < cards.length ? `${nAtivos} ${nAtivos === 1 ? "ativo" : "ativos"}` : `${nAtivos} ${nAtivos === 1 ? "cartão" : "cartões"}`

    // Pagar a fatura refaz os cartões (a lista e os painéis), as contas e os lançamentos.
    const aoPagar = async () => {
        if (!currentWorkspaceId) return
        await invalidateWorkspaceData(queryClient, currentWorkspaceId, {
            domains: ["credit_cards", "credit_card_expense_rows", "installment_plans", "bills", "transactions"],
        })
    }

    const resetCreateForm = () => {
        setName("")
        setCardNumber("")
        setClosingDay("")
        setDueDay("")
        setCreditLimit("")
        setExpiryMonth("")
        setExpiryYear("")
        setHolderUserId(null)
    }

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!user || !currentWorkspaceId) return

        const resolved = resolveCreditCardForSave({
            digits: cardNumber,
            mode: "create",
        })
        if (!resolved.ok) {
            toastError(resolved.message, { id: CREATE_TOAST_ID })
            return
        }
        if (resolved.luhnWarning) {
            toastWarning(
                "O número informado pode estar incorreto. Verifique os dígitos."
            )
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
            toastError("Dia de fechamento e vencimento devem ser entre 1 e 31", { id: CREATE_TOAST_ID })
            return
        }

        const exp = parseExpiryFields(expiryMonth, expiryYear)
        if (!exp.ok) {
            toastError(exp.message, { id: CREATE_TOAST_ID })
            return
        }

        setSaving(true)
        const limitVal = creditLimit.trim()
            ? (parseMoneyBrl(creditLimit) ?? NaN)
            : null
        const insertRow = {
            workspace_id: currentWorkspaceId,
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
        const result = await createCreditCard(insertRow)
        setSaving(false)

        if (!result.ok) {
            toastError(result.errorMessage, { id: CREATE_TOAST_ID })
            return
        }

        if (result.queued) {
            toastSuccess("Cartão salvo offline", {
                id: CREATE_TOAST_ID,
                description: "Será sincronizado quando houver conexão",
            })
        } else {
            toastSuccess("Cartão cadastrado", {
                id: CREATE_TOAST_ID,
                action: { label: "Ver", href: creditCardDetailPath(result.cardId) },
            })
        }
        resetCreateForm()
        setCreateOpen(false)
        if (currentWorkspaceId) {
            void invalidateWorkspaceData(queryClient, currentWorkspaceId, {
                domains: ["credit_cards", "credit_card_expense_rows", "installment_plans"],
            })
        }
    }

    if (authLoading || workspaceLoading || loading) {
        return <CreditCardsPageSkeleton />
    }

    if (!user || !currentWorkspaceId) {
        return (
            <Muted>Escolha uma carteira para gerenciar cartões.</Muted>
        )
    }

    // Sem dado e com erro, a lista não mostra o vazio ("cadastrar"): diz que falhou.
    if (bundleQuery.isError && !bundle) {
        return (
            <Alert tone="destructive">
                <AlertTitle>Não foi possível carregar os cartões</AlertTitle>
                <AlertDescription>{bundleQuery.error.message}</AlertDescription>
                <AlertActions placement="inline">
                    <AlertAction onClick={() => void bundleQuery.refetch()}>Tentar novamente</AlertAction>
                </AlertActions>
            </Alert>
        )
    }

    if (creditCardsTableMissing) {
        return (
            <div className="space-y-4">
                <h1 className="text-lg font-semibold tracking-tight">
                    Cartões de crédito
                </h1>
                <Card>
                    <CardHeader>
                        <CardTitle>
                            Cartões indisponíveis no momento
                        </CardTitle>
                        <CardDescription>
                            Não foi possível carregar seus cartões. Tente de novo em alguns
                            minutos.
                        </CardDescription>
                    </CardHeader>
                </Card>
                {/* O passo a passo do banco é para quem desenvolve: em produção
                    a pessoa só vê o aviso acima. */}
                {process.env.NODE_ENV === "development" ? (
                <Card>
                    <CardHeader>
                        <CardTitle>
                            Tabela ainda não criada no banco
                        </CardTitle>
                        <CardDescription className="space-y-3">
                            <p>
                                O Supabase retornou o erro PGRST205: a tabela{" "}
                                <code className="rounded bg-muted px-1 py-0.5 text-xs text-foreground">
                                    public.credit_cards
                                </code>{" "}
                                não está no cache do PostgREST (normalmente a migração ainda
                                não foi aplicada).
                            </p>
                            <ol className="list-inside list-decimal space-y-2 text-foreground">
                                <li>
                                    No projeto Supabase, abra o SQL Editor e execute o arquivo
                                    de migração{" "}
                                    <code className="rounded bg-muted px-1 py-0.5 text-xs">
                                        supabase/migrations/20260403140000_credit_cards_payment.sql
                                    </code>{" "}
                                    do repositório (ou rode{" "}
                                    <code className="rounded bg-muted px-1 py-0.5 text-xs">
                                        supabase db push
                                    </code>
                                    ).
                                </li>
                                <li>
                                    Recarregue o schema do PostgREST: no SQL Editor execute{" "}
                                    <code className="rounded bg-muted px-1 py-0.5 text-xs">
                                        NOTIFY pgrst, &apos;reload schema&apos;;
                                    </code>
                                    , ou em Dashboard → Settings → API use a opção de recarregar
                                    o schema, se disponível.
                                </li>
                            </ol>
                        </CardDescription>
                    </CardHeader>
                </Card>
                ) : null}
            </div>
        )
    }

    return (
        <div className="flex min-w-0 flex-col gap-4">
            {/* No telefone a tela de aba não tem título; "Novo cartão" mora na barra da lista. No
                desktop, o cabeçalho de Assinaturas e Categorias, com os totais na faixa dele. */}
            {isMobile ? (
                <>
                    {podeEscrever && frase ? (
                        <Muted>
                            <Frase partes={frase} />
                        </Muted>
                    ) : null}
                    {podeEscrever ? (
                        <Toolbar>
                            <ToolbarActions>
                                <ToolbarButton
                                    type="button"
                                    variant="secondary"
                                    collapse
                                    icon={<PlusIcon aria-hidden />}
                                    label="Novo cartão"
                                    disabled={!canCreateCard}
                                    onClick={() => setCreateOpen(true)}
                                />
                            </ToolbarActions>
                        </Toolbar>
                    ) : null}
                </>
            ) : (
                <PageHeader collapse>
                    <PageHeaderTitleRow>
                        <PageHeaderTitle asChild>
                            {/* O `<h1>` da página é o da barra do topo. */}
                            <p aria-hidden="true">Cartões</p>
                        </PageHeaderTitle>
                    </PageHeaderTitleRow>
                    {/* Sem `primary`: a ação única é `secondary`. */}
                    {podeEscrever ? (
                        <PageHeaderActions>
                            <Button
                                type="button"
                                variant="secondary"
                                disabled={!canCreateCard}
                                onClick={() => setCreateOpen(true)}
                            >
                                <PlusIcon aria-hidden />
                                Novo cartão
                            </Button>
                        </PageHeaderActions>
                    ) : null}
                    {podeEscrever && frase ? (
                        <PageHeaderDescription>
                            <Frase partes={frase} />
                        </PageHeaderDescription>
                    ) : null}
                </PageHeader>
            )}

            {cards.length === 0 ? (
                <CreditCardsEmptyState onAddCard={podeEscrever ? () => setCreateOpen(true) : undefined} />
            ) : (
                <>
                    {/* O convidado não vê painéis: a RLS só devolve as compras dele. */}
                    {/* Os títulos dizem que os painéis somam todos os cartões: sem eles, cada painel
                        parecia ser do cartão da grade logo abaixo. */}
                    {podeEscrever && gasto && serie ? (
                        <PageSection>
                            <PageSectionHeader>
                                <PageSectionTitle count={contagemDosPaineis}>Todos os cartões</PageSectionTitle>
                            </PageSectionHeader>
                            <CartoesPaineis
                                lista={telefone.lista}
                                gasto={gasto}
                                serie={serie}
                                onPago={aoPagar}
                                layout={isMobile ? "carrossel" : "grade"}
                            />
                        </PageSection>
                    ) : null}
                    <PageSection>
                        {podeEscrever && gasto && serie ? (
                            <PageSectionHeader>
                                <PageSectionTitle>Seus cartões</PageSectionTitle>
                            </PageSectionHeader>
                        ) : null}
                        {isMobile ? (
                            <CartoesPilha lista={telefone.lista} somenteLeitura={!podeEscrever} />
                        ) : (
                            <CartoesGrade
                                lista={telefone.lista}
                                somenteLeitura={!podeEscrever}
                                onAdicionar={podeEscrever ? () => setCreateOpen(true) : undefined}
                            />
                        )}
                    </PageSection>
                </>
            )}

            {/* Diálogo no desktop, gaveta alta no telefone (`surface="auto"`).
                Enquanto salva, o `pending` segura todo pedido de fechar. */}
            <Dialog
                surface="auto"
                pending={saving}
                open={createOpen}
                onOpenChange={(o) => {
                    if (o) setCreateFormKey((k) => k + 1)
                    setCreateOpen(o)
                    if (!o) resetCreateForm()
                }}
            >
                <DialogContent layout="fixed">
                    <CustomForm
                        pending={saving}
                        onSubmit={handleCreate}
                        className="flex min-h-0 flex-1 flex-col"
                    >
                        <DialogHeader>
                            <DialogTitle>Cadastro de cartão</DialogTitle>
                            <DialogDescription>
                                Dados para identificar o cartão nas despesas (não armazenamos o
                                número completo).
                            </DialogDescription>
                        </DialogHeader>
                        <DialogBody>
                            <div className="space-y-3 pb-2">
                                <CreditCardFormFields
                                    formKey={`create-${createFormKey}`}
                                    idPrefix="cc-new"
                                    name={name}
                                    onNameChange={setName}
                                    cardNumber={cardNumber}
                                    onCardNumberChange={setCardNumber}
                                    closingDay={closingDay}
                                    onClosingDayChange={setClosingDay}
                                    dueDay={dueDay}
                                    onDueDayChange={setDueDay}
                                    creditLimit={creditLimit}
                                    onCreditLimitChange={setCreditLimit}
                                    expiryMonth={expiryMonth}
                                    onExpiryMonthChange={setExpiryMonth}
                                    expiryYear={expiryYear}
                                    onExpiryYearChange={setExpiryYear}
                                    holderUserId={holderUserId}
                                    onHolderUserIdChange={setHolderUserId}
                                />
                            </div>
                        </DialogBody>
                        <DialogFooter className="sm:gap-3">
                            <DialogClose asChild>
                                <FormCancel>Cancelar</FormCancel>
                            </DialogClose>
                            <FormSubmit>Cadastrar</FormSubmit>
                        </DialogFooter>
                    </CustomForm>
                </DialogContent>
            </Dialog>
        </div>
    )
}
