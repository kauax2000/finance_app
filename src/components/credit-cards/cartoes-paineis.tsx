"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import type { User } from "@supabase/supabase-js"

import { useAuth } from "@/components/providers"
import { useWorkspace } from "@/components/workspace-provider"
import { pagarFaturaDoPainel } from "@/components/dashboard/dashboard-faturas-a-pagar"
import { CreditCardIcon, ChartBarIcon, ExclamationTriangleIcon } from "@heroicons/react/20/solid"

import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Carousel, CarouselContent, CarouselDots, CarouselItem } from "@/components/ui/carousel"
import { ChartBars, type ChartConfig } from "@/components/ui/chart"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { LimitBar } from "@/components/ui/limit-bar"
import { MoneyDisplay } from "@/components/ui/money-display"
import { StatCardIcon } from "@/components/ui/stat-card"
import { MODO_PARAM } from "@/components/bills/modo-inicial"
import { ROUTES, creditCardDetailPath } from "@/config/navigation"
import { estagioDaFatura } from "@/lib/credit-cards/fatura-estagio"
import type { CartaoDaLista } from "@/lib/credit-cards/lista"
import { resumoDosCartoes } from "@/lib/credit-cards/lista"
import { faturaMaisAntiga, type GastoDosCartoes, type MesDaSerie } from "@/lib/credit-cards/painel"
import { currencyBRL } from "@/lib/formatters"
import { formatMonthLongPtBr, localYmdFromDate } from "@/lib/transaction-date"

type Resumo = ReturnType<typeof resumoDosCartoes>

const ddmm = (ymd: string) => ymd.slice(8, 10) + "/" + ymd.slice(5, 7)

/** "2026-10-20" → "outubro" (dia 1 ao meio-dia local: não cai no mês vizinho por fuso). */
const mesPorExtenso = (ymd: string) =>
    formatMonthLongPtBr(new Date(Number(ymd.slice(0, 4)), Number(ymd.slice(5, 7)) - 1, 1, 12))

/** O ladrilho do assunto no cabeçalho do painel: as variáveis do tom que o `StatCardIcon` lê. */
const TOM_LADRILHO = {
    neutro: "[--stat-tile:var(--muted)] [--stat-tile-ink:var(--muted-foreground)]",
    aviso: "[--stat-tile:var(--warning-muted)] [--stat-tile-ink:var(--warning-muted-foreground)]",
    perigo: "[--stat-tile:var(--destructive-muted)] [--stat-tile-ink:var(--destructive-muted-foreground)]",
}

function Ladrilho({ tom = "neutro", children }: { tom?: keyof typeof TOM_LADRILHO; children: ReactNode }) {
    return (
        <StatCardIcon size="lg" className={TOM_LADRILHO[tom]}>
            {children}
        </StatCardIcon>
    )
}

/**
 * Quem decide a quebra é a largura interna do cabeçalho (`@container/card-header`, do `CardHeader`):
 * abaixo de 14rem a ação desce para a linha de baixo, à esquerda, em vez de cortar o título. `!`
 * porque o `CardHeader` posiciona a ação com seletores de especificidade maior.
 */
const ACAO_QUEBRA =
    "@max-[14rem]/card-header:col-span-2! @max-[14rem]/card-header:col-start-2! @max-[14rem]/card-header:row-start-2! @max-[14rem]/card-header:mt-1 @max-[14rem]/card-header:h-auto! @max-[14rem]/card-header:self-start! @max-[14rem]/card-header:justify-self-start!"

/**
 * O próprio cabeçalho não consulta a si mesmo: quem o mede é o painel (`@container`), cuja largura é a
 * do cabeçalho mais o recuo de 2rem. Nos mesmos 14rem do cabeçalho, a grade perde a coluna vazia da
 * ação (e o `gap-x` dela) e o título fica com a largura toda.
 */
const PAINEL = "@container h-full"
const CABECALHO_QUEBRA = "@max-[16rem]:grid-cols-[auto_minmax(0,1fr)]!"

const nFaturas = (n: number) => `${n} ${n === 1 ? "fatura" : "faturas"}`

/** O "Já paguei" do painel: o fluxo do Painel; `onPago` só roda se o pagamento deu certo. */
export async function pagarMaisAntiga(args: {
    item: NonNullable<ReturnType<typeof faturaMaisAntiga>>
    user: User
    workspaceId: string
    onPago: () => void | Promise<void>
}) {
    await pagarFaturaDoPainel({
        bill: args.item.bill,
        user: args.user,
        workspaceId: args.workspaceId,
        onPaid: args.onPago,
    })
}

export function PainelPagar({
    lista,
    resumo,
    onPago,
}: {
    lista: CartaoDaLista[]
    resumo: Resumo
    onPago: () => void | Promise<void>
}) {
    const { user } = useAuth()
    const { currentWorkspaceId } = useWorkspace()
    const [pagando, setPagando] = useState(false)
    const maisAntiga = faturaMaisAntiga(lista)

    let contexto = "Nada para pagar"
    let tom = "text-muted-foreground"
    let tomLadrilho: keyof typeof TOM_LADRILHO = "neutro"
    let vencida = false
    if (maisAntiga) {
        const { estagio } = estagioDaFatura(maisAntiga.bill.due_date_ymd, localYmdFromDate(new Date()))
        vencida = estagio === "vencida"
        const data = ddmm(maisAntiga.bill.due_date_ymd)
        contexto = `${nFaturas(resumo.nFaturas)} · ${vencida ? `a mais antiga venceu ${data}` : `a próxima vence ${data}`}`
        if (vencida) {
            tom = "text-destructive-muted-foreground"
            tomLadrilho = "perigo"
        } else if (estagio === "vence_em_breve") {
            tom = "text-warning-muted-foreground"
            tomLadrilho = "aviso"
        }
    }

    const pagar = async () => {
        if (!maisAntiga || !user || !currentWorkspaceId || pagando) return
        setPagando(true)
        try {
            await pagarMaisAntiga({ item: maisAntiga, user, workspaceId: currentWorkspaceId, onPago })
        } finally {
            setPagando(false)
        }
    }

    return (
        <Card className={PAINEL}>
            <CardHeader
                className={CABECALHO_QUEBRA}
                media={
                    <Ladrilho tom={tomLadrilho}>
                        <ExclamationTriangleIcon className="size-5" />
                    </Ladrilho>
                }
            >
                <CardTitle size="sm" className="self-center">Pagar</CardTitle>
                {maisAntiga ? (
                    <CardAction className={ACAO_QUEBRA}>
                        {/* `secondary`: o único `primary` da tela é o "Adicionar" da barra lateral. */}
                        <Button
                            variant="secondary"
                            size="sm"
                            disabled={pagando}
                            aria-busy={pagando || undefined}
                            aria-label={`Já paguei a fatura de ${mesPorExtenso(maisAntiga.bill.statement_close_date_ymd)}`}
                            onClick={() => void pagar()}
                        >
                            Já paguei
                        </Button>
                    </CardAction>
                ) : null}
            </CardHeader>
            <CardContent className="flex flex-col">
                <MoneyDisplay value={resumo.aPagar} size="2xl" className={vencida ? "text-destructive" : undefined} />
                <span className={`text-sm ${tom}`}>
                    {contexto}
                    {maisAntiga && resumo.nFaturas >= 2 ? (
                        <>
                            {" · "}
                            <Button asChild variant="underline" className="h-auto px-0 text-current">
                                <Link href={`${ROUTES.BILLS}?${MODO_PARAM}=pendentes`}><span>ver todas</span></Link>
                            </Button>
                        </>
                    ) : null}
                </span>
            </CardContent>
        </Card>
    )
}

export function PainelLimite({ lista, resumo }: { lista: CartaoDaLista[]; resumo: Resumo }) {
    const ativos = lista.filter((c) => !c.inativo)
    const comLimite = ativos.filter((c) => c.limite)
    const semLimite = ativos.filter((c) => !c.limite)
    const soma = comLimite.reduce((s, c) => s + c.limite!.limite, 0)
    const segmentos = comLimite.reduce(
        (s, c) => ({
            fechada: s.fechada + c.limite!.segmentos.fechada,
            aberta: s.aberta + c.limite!.segmentos.aberta,
            parcelas: s.parcelas + c.limite!.segmentos.parcelas,
        }),
        { fechada: 0, aberta: 0, parcelas: 0 },
    )
    const editar = (id: string) => `${creditCardDetailPath(id)}?editar=1`

    return (
        <Card className={PAINEL}>
            <CardHeader
                className={CABECALHO_QUEBRA}
                media={
                    <Ladrilho>
                        <CreditCardIcon className="size-5" />
                    </Ladrilho>
                }
            >
                <CardTitle size="sm" className="self-center">Limite</CardTitle>
                {comLimite.length === 0 && semLimite.length > 0 ? (
                    <CardAction className={ACAO_QUEBRA}>
                        {semLimite.length === 1 ? (
                            <Button asChild variant="secondary" size="sm">
                                <Link href={editar(semLimite[0].card.id)}>Cadastrar limite</Link>
                            </Button>
                        ) : (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="secondary" size="sm">
                                        Cadastrar limite
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="start">
                                    {semLimite.map((c) => (
                                        <DropdownMenuItem key={c.card.id} asChild>
                                            <Link href={editar(c.card.id)}>{c.card.name}</Link>
                                        </DropdownMenuItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}
                    </CardAction>
                ) : null}
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
                {comLimite.length > 0 ? (
                    <>
                        <div className="flex flex-col">
                            <MoneyDisplay value={resumo.disponivel} size="2xl" />
                            <span className="text-sm text-muted-foreground">
                                livres de {currencyBRL(soma)}
                                {semLimite.length > 0
                                    ? ` · ${semLimite.length} ${semLimite.length === 1 ? "cartão sem limite" : "cartões sem limite"}`
                                    : ""}
                            </span>
                        </div>
                        <LimitBar
                            size="sm"
                            legend={false}
                            segments={segmentos}
                            limite={soma}
                            disponivel={resumo.disponivel ?? 0}
                            aria-label="Limite dos cartões"
                        />
                    </>
                ) : (
                    <div className="flex flex-col">
                        <MoneyDisplay value={null} size="2xl" tone="muted" />
                        <span className="text-sm text-muted-foreground">Nenhum cartão com limite cadastrado</span>
                    </div>
                )}
            </CardContent>
        </Card>
    )
}

const CONFIG_GASTO = {
    valor: { label: "Fatura", color: "color-mix(in oklab, var(--foreground) 25%, transparent)" },
} satisfies ChartConfig

function fraseDaComparacao(gasto: GastoDosCartoes): { texto: string; tom: string } | null {
    if (gasto.anterior === null) return { texto: "Primeira fatura destes cartões", tom: "text-muted-foreground" }
    // Curto ("nov."), para a comparação caber na linha do fechamento.
    const mes = `${mesPorExtenso(`${gasto.ymAnterior}-01`).slice(0, 3)}.`
    if (gasto.variacao === null) {
        // Fatura anterior sem base (estornos): sem percentual, só a diferença em reais.
        const mais = Math.round(gasto.atual - gasto.anterior)
        if (mais <= 0) return null
        const reais = currencyBRL(mais, { minimumFractionDigits: 0, maximumFractionDigits: 0 })
        return { texto: `${reais} a mais que ${mes}`, tom: "text-muted-foreground" }
    }
    const pct = Math.round(Math.abs(gasto.variacao) * 100)
    if (Math.abs(gasto.variacao) <= 0.05) return { texto: `igual a ${mes}`, tom: "text-muted-foreground" }
    return gasto.variacao < 0
        ? { texto: `${pct}% abaixo de ${mes}`, tom: "text-success-muted-foreground" }
        : { texto: `${pct}% acima de ${mes}`, tom: "text-warning-muted-foreground" }
}

export function PainelGasto({ gasto, serie }: { gasto: GastoDosCartoes; serie: MesDaSerie[] }) {
    const meses = serie.slice(-8)
    const aberta = meses.find((m) => m.aberta)
    const ultimaFechada = meses.findLast((m) => !m.aberta)
    const comparacao = fraseDaComparacao(gasto)

    return (
        <Card className={PAINEL}>
            <CardHeader
                className={CABECALHO_QUEBRA}
                media={
                    <Ladrilho>
                        <ChartBarIcon className="size-5" />
                    </Ladrilho>
                }
            >
                <CardTitle size="sm" className="self-center">Gasto</CardTitle>
                {/* A miniatura mora no lugar da ação dos outros painéis: os três têm as mesmas três linhas. */}
                {meses.length > 0 ? (
                    <CardAction className={ACAO_QUEBRA}>
                    <ChartBars
                        config={CONFIG_GASTO}
                        data={meses.map((m) => ({ x: m.rotulo, valor: m.valor }))}
                        x="x"
                        format="currency"
                        selected={ultimaFechada?.rotulo ?? null}
                        selectedColor="var(--foreground)"
                        partial={aberta ? [aberta.rotulo] : undefined}
                        xAxis={false}
                        yAxis={false}
                        grid={false}
                        tooltip={false}
                        aspect="auto"
                        label={`Faturas dos últimos meses: ${meses.map((m) => `${m.rotulo} ${currencyBRL(m.valor)}`).join(", ")}`}
                        className="h-8 w-22 shrink-0"
                    />
                    </CardAction>
                ) : null}
            </CardHeader>
            <CardContent className="flex min-w-0 flex-col">
                <MoneyDisplay value={gasto.atual} size="2xl" />
                {/* Uma linha só: o Gasto é o painel mais alto e decide a altura dos três. */}
                <span className="text-sm text-muted-foreground">
                    {gasto.fechaAteYmd ? `fecham até ${ddmm(gasto.fechaAteYmd)}` : comparacao ? null : "faturas abertas"}
                    {gasto.fechaAteYmd && comparacao ? " · " : null}
                    {comparacao ? <span className={comparacao.tom}>{comparacao.texto}</span> : null}
                </span>
            </CardContent>
        </Card>
    )
}

export function CartoesPaineis({
    lista,
    gasto,
    serie,
    onPago,
    layout,
}: {
    lista: CartaoDaLista[]
    gasto: GastoDosCartoes
    serie: MesDaSerie[]
    onPago: () => void | Promise<void>
    layout: "grade" | "carrossel"
}) {
    const resumo = resumoDosCartoes(lista)
    const paineis = [
        <PainelPagar key="pagar" lista={lista} resumo={resumo} onPago={onPago} />,
        <PainelLimite key="limite" lista={lista} resumo={resumo} />,
        <PainelGasto key="gasto" gasto={gasto} serie={serie} />,
    ]

    if (layout === "grade") {
        // Os três da mesma altura: a linha da grade estica, e cada painel ocupa a célula (`h-full`).
        return <div className="grid gap-(--space-block) md:grid-cols-3">{paineis}</div>
    }
    return (
        <Carousel aria-label="Painéis dos cartões" controls="none" fade={false} className="flex flex-col gap-(--space-inline)">
            <CarouselContent>
                {paineis.map((p) => (
                    <CarouselItem key={p.key} className="basis-[85%]">
                        {p}
                    </CarouselItem>
                ))}
            </CarouselContent>
            <CarouselDots variant="pill" />
        </Carousel>
    )
}
