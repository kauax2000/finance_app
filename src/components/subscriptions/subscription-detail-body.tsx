"use client"

import Link from "next/link"
import { useEffect, useRef, useState, type Ref } from "react"
import { EllipsisHorizontalIcon, PauseIcon, PlayIcon } from "@heroicons/react/16/solid"
import { ArrowPathIcon, BanknotesIcon, CreditCardIcon, PencilSquareIcon, PlusIcon } from "@heroicons/react/20/solid"

import { CategoryIconPreview, normalizeCategoryIcon } from "@/components/categories/category-appearance-fields"
import { acoesDaAssinatura } from "@/components/subscriptions/subscription-actions"
import { SubscriptionChargesChart } from "@/components/subscriptions/subscription-charges-chart"
import { TOM_DA_DISTANCIA } from "@/components/subscriptions/subscription-row"
import type { FaturaDoCartao, GastoDaCategoria, Lendo } from "@/components/subscriptions/use-contexto-da-assinatura"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardMessage } from "@/components/ui/card"
import { ColorTile } from "@/components/ui/color-tile"
import { DateTile } from "@/components/ui/date-tile"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
    DialogBody,
    DialogCloseButton,
    DialogDescription,
    DialogHeader,
    DialogHeaderRow,
    DialogTitle,
    useDialogHeaderDock,
} from "@/components/ui/dialog"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Form, FormActions, FormCancel, FormSubmit, FormTextarea } from "@/components/ui/form"
import {
    Item,
    ItemActions,
    ItemChevron,
    ItemContent,
    ItemDescription,
    ItemGroup,
    ItemMedia,
    ItemTitle,
} from "@/components/ui/item"
import { MoneyDisplay } from "@/components/ui/money-display"
import { PageSection, PageSectionHeader, PageSectionTitle } from "@/components/ui/page-section"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { Muted } from "@/components/ui/typography"
import { categoryDetailPath, creditCardDetailPath } from "@/config/navigation"
import { BUDGET_BANDS } from "@/lib/budget-bands"
import { currencyBRL } from "@/lib/formatters"
import { paymentMethodLabel } from "@/lib/payment-methods"
import {
    dataDaCobranca,
    distanciaDaCobranca,
    faltasDaAssinatura,
    resumoDoPago,
    sufixoDaPeriodicidade,
    textoDaData,
    textoDaPeriodicidade,
} from "@/lib/subscriptions/agenda"
import type { CreditCard, WorkspaceSubscriptionListRow } from "@/lib/supabase"
import { corDaCategoria } from "@/lib/tile-palette"
import { compareYmd, formatTransactionMonthYearPtBr } from "@/lib/transaction-date"

type Cobranca = { amount: number; date: string }

/** A descrição que espera um dado: o esqueleto de texto, no corpo da descrição (`text-xs`), fora do `<p>`. */
const esperando = <Skeleton shape="text" className="w-24 text-xs" />

/** Uma linha "Adicionar…" de Detalhes: o ladrilho tracejado com o +; abre o Editar ou o campo da nota. */
function LinhaDeAdicionar({
    children,
    onClick,
    ref,
}: {
    children: string
    onClick: () => void
    ref?: Ref<HTMLButtonElement>
}) {
    return (
        <Item variant="flush" size="sm" interactive asChild className="px-4">
            <button ref={ref} type="button" onClick={onClick}>
                <ItemMedia variant="square" dashed>
                    <PlusIcon className="size-5" aria-hidden />
                </ItemMedia>
                <ItemContent>
                    <ItemTitle className="text-muted-foreground">{children}</ItemTitle>
                </ItemContent>
                <ItemChevron />
            </button>
        </Item>
    )
}

/** A nota que vai ao banco: só espaços é nota nenhuma; o resto fica como foi digitado. */
export function notaParaSalvar(texto: string): string | null {
    return texto.trim() ? texto : null
}

export type SubscriptionDetailBodyProps = {
    subscription: WorkspaceSubscriptionListRow
    cards: CreditCard[]
    hojeYmd: string
    /** As cobranças vinculadas (`transactions.subscription_id`), todas; `"lendo"` e `"erro"` enquanto não há. */
    cobrancas: Cobranca[] | "lendo" | "erro"
    /** O ativo otimista (o interruptor muda antes do banco responder). */
    ativa: boolean
    activeToggleSaving?: boolean
    onAtivaChange: (next: boolean) => void
    onEditar: () => void
    onExcluir: () => void
    creditCardsHref: string
    /** O gasto do mês na categoria (com o limite, em despesa); ausente = `null`. */
    gastoDaCategoria?: Lendo<GastoDaCategoria> | null
    /** A fatura aberta do cartão que paga; ausente = `null`. */
    faturaDoCartao?: Lendo<FaturaDoCartao> | null
    /**
     * Grava só a nota; `true` quando gravou. Com ele a Observação abre o campo no
     * lugar da linha; sem ele, as duas linhas abrem o Editar.
     */
    onNotasChange?: (notas: string | null) => Promise<boolean>
    /** O campo da nota aberto com texto diferente do salvo (o Descartar da folha). */
    onRascunhoChange?: (sujo: boolean) => void
}

/**
 * A leitura do detalhe da assinatura, seção por seção (29/11/2026): o topo da
 * folha do lançamento (T1), a próxima cobrança num cartão de contorno (P3), as
 * últimas cobranças em barras com o "Já pago" no pé (B2), os detalhes que levam a
 * algum lugar (D2) e as ações no ⋯, sem rodapé. Mora dentro do `SheetContent`; a
 * edição é outro ramo da folha.
 */
export function SubscriptionDetailBody({
    subscription: s,
    cards,
    hojeYmd,
    cobrancas,
    ativa,
    activeToggleSaving = false,
    onAtivaChange,
    onEditar,
    onExcluir,
    creditCardsHref,
    gastoDaCategoria = null,
    faturaDoCartao = null,
    onNotasChange,
    onRascunhoChange,
}: SubscriptionDetailBodyProps) {
    const [nomeRef, nomeSubiu] = useDialogHeaderDock<HTMLDivElement>()
    const receita = s.kind === "income"
    const cor = corDaCategoria(s.category, s.kind)
    const data = ativa ? dataDaCobranca(s) : null
    const distancia = distanciaDaCobranca(data, hojeYmd)
    const cartao = s.payment_credit_card_id ? cards.find((c) => c.id === s.payment_credit_card_id) : undefined
    const noCartao = s.payment_method === "credit_card"
    const cartaoSumiu = noCartao && Boolean(s.payment_credit_card_id) && !cartao
    const nomeDoCartao = cartao ? `${cartao.name} •• ${cartao.last_four}` : null
    // Só o que já caiu: um lançamento com data futura ainda não é cobrança.
    const ultimas = Array.isArray(cobrancas) ? cobrancas.filter((c) => compareYmd(c.date.slice(0, 10), hojeYmd) <= 0) : []
    const pago = resumoDoPago(ultimas)
    const faltas = faltasDaAssinatura({ ...s, is_active: ativa }, ultimas, hojeYmd)
    const acoes = acoesDaAssinatura(
        { ...s, is_active: ativa },
        { onEdit: onEditar, onToggleActive: (_, v) => onAtivaChange(v), onDelete: onExcluir }
    )
    const dataPorExtenso = data ? textoDaData(data) : ""

    // A observação se escreve no lugar da linha (30/11/2026); o Editar fica para o resto.
    const [editandoNota, setEditandoNota] = useState(false)
    const [rascunho, setRascunho] = useState("")
    const [notaDe, setNotaDe] = useState(s.id)
    if (notaDe !== s.id) {
        // Outra assinatura na folha: o campo da anterior fecha.
        setNotaDe(s.id)
        setEditandoNota(false)
    }
    const notaSuja = editandoNota && rascunho !== (s.notes ?? "")
    useEffect(() => {
        onRascunhoChange?.(notaSuja)
    }, [notaSuja, onRascunhoChange])
    // Saindo (o Editar troca o corpo), o rascunho não segura a folha.
    useEffect(() => () => onRascunhoChange?.(false), [onRascunhoChange])
    // Fechado o campo, o textarea sai e o foco cairia no body: ele volta à linha da nota.
    const linhaDaNotaRef = useRef<HTMLButtonElement>(null)
    const fecharNota = () => {
        setEditandoNota(false)
        requestAnimationFrame(() => linhaDaNotaRef.current?.focus())
    }
    const abrirNota = () => {
        setRascunho(s.notes ?? "")
        setEditandoNota(true)
    }
    // Aberto o campo, a folha rola o bastante para ele e os botões caberem à vista; já à vista,
    // nada se mexe (`nearest`), e o `scroll-padding` do corpo segura a borda da dissolução.
    const editorDaNotaRef = useRef<HTMLFormElement>(null)
    useEffect(() => {
        const el = editorDaNotaRef.current
        if (!editandoNota || !el) return
        const win = el.ownerDocument.defaultView ?? window
        const reduzido = win.matchMedia("(prefers-reduced-motion: reduce)").matches
        const quadro = win.requestAnimationFrame(() =>
            el.scrollIntoView({ block: "nearest", behavior: reduzido ? "auto" : "smooth" })
        )
        return () => win.cancelAnimationFrame(quadro)
    }, [editandoNota])
    const linhaDaNota = (
        <>
            <ItemMedia variant="square">
                <PencilSquareIcon className="size-5" aria-hidden />
            </ItemMedia>
            <ItemContent>
                <ItemDescription>Observação</ItemDescription>
                <span className="block text-sm whitespace-pre-wrap wrap-anywhere">{s.notes}</span>
            </ItemContent>
        </>
    )
    const salvarNota = async () => {
        const nota = notaParaSalvar(rascunho)
        if (nota === (s.notes ?? null) || (await onNotasChange?.(nota))) fecharNota()
    }
    const tile = (size: "xs" | "lg" | "2xl") => (
        <ColorTile size={size} color={cor}>
            {s.category ? (
                <CategoryIconPreview name={normalizeCategoryIcon(s.category.icon)} />
            ) : (
                <span aria-hidden>{s.name.charAt(0).toUpperCase()}</span>
            )}
        </ColorTile>
    )

    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <DialogHeader>
                <DialogHeaderRow
                    centerShown={nomeSubiu}
                    center={
                        <span className="flex h-6 min-w-0 max-w-full items-center justify-center gap-2">
                            {tile("xs")}
                            <span className="min-w-0 truncate text-sm font-medium">{s.name}</span>
                        </span>
                    }
                    endAdornment={
                        <>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button type="button" variant="tertiary" size="icon-md" aria-label="Mais opções">
                                        <EllipsisHorizontalIcon aria-hidden />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" size="sm">
                                    {acoes.map((a) => (
                                        <DropdownMenuItem
                                            key={a.id}
                                            variant={a.destrutiva ? "destructive" : undefined}
                                            disabled={a.id === "alternar" && activeToggleSaving}
                                            onSelect={a.onSelect}
                                        >
                                            {a.icone}
                                            {a.rotulo}
                                        </DropdownMenuItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>
                            <DialogCloseButton placement="inline" />
                        </>
                    }
                />
            </DialogHeader>
            <DialogDescription className="sr-only">
                Assinatura {s.name}, {currencyBRL(s.amount)} {sufixoDaPeriodicidade(s.billing_interval)}.
            </DialogDescription>

            <DialogBody className="flex flex-col gap-6 max-md:[--dialog-body-pt:0px]">
                {/* O topo (T1), o da folha do lançamento: ladrilho, nome e valor; o resto mora em Detalhes. */}
                <div className="flex flex-col items-center gap-3 text-center">
                    {tile("2xl")}
                    <div className="flex min-w-0 flex-col items-center gap-1">
                        <div ref={nomeRef} className="flex min-w-0 items-center justify-center">
                            <DialogTitle tabIndex={-1} className="outline-none">
                                {s.name}
                            </DialogTitle>
                        </div>
                        <p className="flex items-baseline gap-1">
                            <MoneyDisplay
                                size="3xl"
                                value={s.amount}
                                signed={receita}
                                tone={receita ? "income" : undefined}
                            />
                            <span className="text-sm text-muted-foreground">
                                {sufixoDaPeriodicidade(s.billing_interval)}
                            </span>
                        </p>
                    </div>
                </div>

                {/* A próxima cobrança (P3): contorno, sem fundo; só a distância leva cor. */}
                <Card padding="sm">
                    <CardContent className="flex items-center gap-3">
                        {data ? (
                            <DateTile date={data} tone={distancia.tom === "atrasada" ? "overdue" : "default"} />
                        ) : null}
                        <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium">
                                {data
                                    ? dataPorExtenso.charAt(0).toUpperCase() + dataPorExtenso.slice(1)
                                    : ativa
                                      ? "Sem data da próxima cobrança"
                                      : "Pausada"}
                            </p>
                            {data ? (
                                <Muted>
                                    <span className={TOM_DA_DISTANCIA[distancia.tom]}>{distancia.texto}</span>
                                    {" · próxima cobrança"}
                                </Muted>
                            ) : !ativa ? (
                                <Muted>Não há próxima cobrança</Muted>
                            ) : null}
                        </div>
                        {/* Pausar é parar a próxima cobrança: o atalho mora no cartão dela (o ⋯ também tem). */}
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    type="button"
                                    size="icon-md"
                                    variant={ativa ? "secondary" : "primary"}
                                    aria-label={ativa ? "Pausar assinatura" : "Reativar assinatura"}
                                    // `aria-disabled`, e não `disabled`: com `disabled` o Tooltip embrulha o
                                    // botão num span, o React o remonta e o foco do teclado se perde.
                                    aria-disabled={activeToggleSaving || undefined}
                                    aria-busy={activeToggleSaving || undefined}
                                    className="ml-auto"
                                    onClick={() => {
                                        if (!activeToggleSaving) onAtivaChange(!ativa)
                                    }}
                                >
                                    {ativa ? <PauseIcon /> : <PlayIcon />}
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>{ativa ? "Pausar" : "Reativar"}</TooltipContent>
                        </Tooltip>
                    </CardContent>
                </Card>

                <PageSection size="sm">
                    <PageSectionHeader>
                        <PageSectionTitle>Últimas cobranças</PageSectionTitle>
                    </PageSectionHeader>
                    {cobrancas === "lendo" ? (
                        <Skeleton className="h-28 w-full" />
                    ) : cobrancas === "erro" ? (
                        <CardMessage tone="destructive">Não foi possível carregar as cobranças.</CardMessage>
                    ) : ultimas.length === 0 ? (
                        <Muted>Nenhuma cobrança caiu ainda.</Muted>
                    ) : (
                        // As barras (B2) e, no pé do mesmo cartão, o que já foi pago.
                        <Card padding="none">
                            <SubscriptionChargesChart
                                cobrancas={ultimas}
                                faltas={faltas}
                                valorEsperado={s.amount}
                                cor={cor ?? "var(--muted-foreground)"}
                            />
                            {pago ? (
                                <Item variant="flush" size="sm" interactive asChild className="px-4">
                                    <Link href={`/transactions?sub=${encodeURIComponent(s.id)}`}>
                                        <ItemContent>
                                            <ItemTitle>
                                                {`${receita ? "Já recebido" : "Já pago"} · ${pago.quantidade} ${
                                                    pago.quantidade === 1 ? "cobrança" : "cobranças"
                                                }`}
                                            </ItemTitle>
                                            <ItemDescription>
                                                {`desde ${formatTransactionMonthYearPtBr(
                                                    ultimas.map((c) => c.date.slice(0, 10)).sort(compareYmd)[0]
                                                )}`}
                                            </ItemDescription>
                                        </ItemContent>
                                        <ItemActions>
                                            <MoneyDisplay value={pago.total} className="font-semibold" />
                                        </ItemActions>
                                        <ItemChevron />
                                    </Link>
                                </Item>
                            ) : null}
                        </Card>
                    )}
                </PageSection>

                {/* Detalhes (E): a ficha inteira, sempre, com o que cada campo pesa no mês. */}
                <PageSection size="sm">
                    <PageSectionHeader>
                        <PageSectionTitle>Detalhes</PageSectionTitle>
                    </PageSectionHeader>
                    <Card padding="none">
                        <ItemGroup variant="divided">
                            <Item variant="flush" size="sm" className="px-4">
                                <ItemMedia variant="square">
                                    <ArrowPathIcon className="size-5" aria-hidden />
                                </ItemMedia>
                                <ItemContent>
                                    <ItemTitle>{textoDaPeriodicidade(s)}</ItemTitle>
                                    <ItemDescription>
                                        {`Começou em ${formatTransactionMonthYearPtBr(s.start_date)}`}
                                    </ItemDescription>
                                </ItemContent>
                            </Item>

                            {noCartao && (cartao || cartaoSumiu) ? (
                                <Item variant="flush" size="sm" interactive asChild className="px-4">
                                    <Link href={cartao ? creditCardDetailPath(cartao.id) : creditCardsHref}>
                                        <ItemMedia variant="square">
                                            <CreditCardIcon className="size-5" aria-hidden />
                                        </ItemMedia>
                                        <ItemContent>
                                            <ItemTitle>{nomeDoCartao ?? "Cartão não encontrado"}</ItemTitle>
                                            {cartao && faturaDoCartao === "lendo" ? (
                                                <div className="flex items-center gap-1">
                                                    <ItemDescription>Crédito ·</ItemDescription>
                                                    {esperando}
                                                </div>
                                            ) : (
                                                <ItemDescription>
                                                    {cartao && typeof faturaDoCartao === "object" && faturaDoCartao
                                                        ? [
                                                              "Crédito",
                                                              "Fatura atual",
                                                              cartao.closing_day
                                                                  ? `Fecha dia ${cartao.closing_day}`
                                                                  : null,
                                                              currencyBRL(faturaDoCartao.total),
                                                          ]
                                                              .filter(Boolean)
                                                              .join(" · ")
                                                        : "Crédito"}
                                                </ItemDescription>
                                            )}
                                        </ItemContent>
                                        <ItemChevron />
                                    </Link>
                                </Item>
                            ) : (
                                <Item variant="flush" size="sm" className="px-4">
                                    <ItemMedia variant="square">
                                        {noCartao ? (
                                            <CreditCardIcon className="size-5" aria-hidden />
                                        ) : (
                                            <BanknotesIcon className="size-5" aria-hidden />
                                        )}
                                    </ItemMedia>
                                    <ItemContent>
                                        <ItemTitle>
                                            {paymentMethodLabel(s.payment_method) || "Sem forma de pagamento"}
                                        </ItemTitle>
                                        <ItemDescription>
                                            {receita ? "Recebe por" : "Forma de pagamento"}
                                        </ItemDescription>
                                    </ItemContent>
                                </Item>
                            )}

                            {s.category ? (
                                <Item variant="flush" size="sm" interactive asChild className="px-4">
                                    <Link
                                        href={categoryDetailPath(
                                            s.category.id,
                                            receita ? { type: "income" } : undefined
                                        )}
                                    >
                                        <ItemMedia variant="square">{tile("lg")}</ItemMedia>
                                        <ItemContent>
                                            <ItemTitle>{s.category.name}</ItemTitle>
                                            {gastoDaCategoria === "lendo" ? (
                                                esperando
                                            ) : gastoDaCategoria && gastoDaCategoria !== "erro" ? (
                                                <>
                                                    <ItemDescription>
                                                        {receita
                                                            ? `${currencyBRL(gastoDaCategoria.lancado)} recebido no mês`
                                                            : gastoDaCategoria.limite != null
                                                              ? `${currencyBRL(gastoDaCategoria.lancado)} de ${currencyBRL(gastoDaCategoria.limite)}`
                                                              : `${currencyBRL(gastoDaCategoria.lancado)} no mês`}
                                                    </ItemDescription>
                                                    {/* Sem limite não há barra: uma barra sem teto não diz nada. */}
                                                    {!receita && gastoDaCategoria.limite != null ? (
                                                        <Progress
                                                            value={gastoDaCategoria.lancado}
                                                            max={gastoDaCategoria.limite}
                                                            bands={BUDGET_BANDS}
                                                            size="sm"
                                                            className="mt-1.5"
                                                            aria-label={`Orçamento de ${s.category.name}`}
                                                        />
                                                    ) : null}
                                                </>
                                            ) : null}
                                        </ItemContent>
                                        <ItemChevron />
                                    </Link>
                                </Item>
                            ) : (
                                <LinhaDeAdicionar onClick={onEditar}>Adicionar categoria</LinhaDeAdicionar>
                            )}

                            {onNotasChange && editandoNota ? (
                                <Form
                                    ref={editorDaNotaRef}
                                    labels="hidden"
                                    data-editor-da-nota=""
                                    className="px-4 py-3"
                                    onSubmit={(e) => {
                                        e.preventDefault()
                                        return salvarNota()
                                    }}
                                >
                                    <FormTextarea
                                        label="Observação"
                                        placeholder="Escreva uma observação…"
                                        autoFocus
                                        minRows={3}
                                        value={rascunho}
                                        onChange={(e) => setRascunho(e.target.value)}
                                        onKeyDown={(e) => {
                                            // A folha deixa este Esc passar (`onEscapeKeyDown`): ele cancela o campo.
                                            if (e.key === "Escape") fecharNota()
                                        }}
                                    />
                                    <FormActions>
                                        <FormCancel onClick={fecharNota}>Cancelar</FormCancel>
                                        <FormSubmit>Salvar</FormSubmit>
                                    </FormActions>
                                </Form>
                            ) : s.notes && onNotasChange ? (
                                <Item variant="flush" size="sm" interactive asChild className="px-4">
                                    <button ref={linhaDaNotaRef} type="button" onClick={abrirNota}>
                                        {linhaDaNota}
                                    </button>
                                </Item>
                            ) : s.notes ? (
                                <Item variant="flush" size="sm" className="px-4">
                                    {linhaDaNota}
                                </Item>
                            ) : (
                                <LinhaDeAdicionar ref={linhaDaNotaRef} onClick={onNotasChange ? abrirNota : onEditar}>
                                    Adicionar observação
                                </LinhaDeAdicionar>
                            )}
                        </ItemGroup>
                    </Card>
                </PageSection>
            </DialogBody>
        </div>
    )
}
