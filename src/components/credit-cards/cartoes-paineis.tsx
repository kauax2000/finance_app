"use client"

import { cloneElement, useRef, useState, type CSSProperties, type ReactElement, type ReactNode, type Ref } from "react"
import Link from "next/link"
import type { User } from "@supabase/supabase-js"

import { useAuth } from "@/components/providers"
import { useWorkspace } from "@/components/workspace-provider"
import { pagarFaturaDoPainel } from "@/components/dashboard/dashboard-faturas-a-pagar"
import {
    CalendarIcon,
    ChartBarIcon,
    CheckIcon,
    ClockIcon,
    CreditCardIcon,
    ExclamationTriangleIcon,
} from "@heroicons/react/20/solid"

import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Carousel, CarouselContent, CarouselDots, CarouselItem } from "@/components/ui/carousel"
import { ChartBars, type ChartConfig } from "@/components/ui/chart"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuHeader,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { LimitBar } from "@/components/ui/limit-bar"
import { MoneyDisplay, moneyDisplayVariants } from "@/components/ui/money-display"
import { StatCardIcon } from "@/components/ui/stat-card"
import { CartaoLadrilho } from "@/components/credit-cards/cartao-ladrilho"
import { MODO_PARAM } from "@/components/bills/modo-inicial"
import { LimiteDialog } from "@/components/credit-cards/limite-rapido"
import { ROUTES } from "@/config/navigation"
import { estagioDaFatura, rotuloDoPrazo } from "@/lib/credit-cards/fatura-estagio"
import type { CartaoDaLista } from "@/lib/credit-cards/lista"
import { resumoDosCartoes } from "@/lib/credit-cards/lista"
import { faturaMaisAntiga, type GastoDosCartoes, type MesDaSerie } from "@/lib/credit-cards/painel"
import { CARD_LIMIT_BANDS } from "@/lib/budget-bands"
import { currencyBRL } from "@/lib/formatters"
import type { CreditCard } from "@/lib/supabase"
import { TILE_PALETTE } from "@/lib/tile-palette"
import { cn } from "@/lib/utils"
import { formatMonthLongPtBr, localYmdFromDate } from "@/lib/transaction-date"

type Resumo = ReturnType<typeof resumoDosCartoes>

const ddmm = (ymd: string) => ymd.slice(8, 10) + "/" + ymd.slice(5, 7)

/** "2026-10-20" → "outubro" (dia 1 ao meio-dia local: não cai no mês vizinho por fuso). */
const mesPorExtenso = (ymd: string) =>
    formatMonthLongPtBr(new Date(Number(ymd.slice(0, 4)), Number(ymd.slice(5, 7)) - 1, 1, 12))

export type CorDoLadrilho = "âmbar" | "azul" | "violeta" | "coral" | "verde" | "vermelho"

/**
 * A cor de cada painel é a da casa (âmbar, azul, violeta) no dia a dia e muda com o estado:
 * coral e âmbar pedem atenção, vermelho pede ação, verde é a boa notícia. Verde e vermelho
 * vêm dos tokens de estado (não da paleta que a pessoa escolhe); o `tile-vivid` lê só o matiz.
 */
export const corDaPaleta = (nome: CorDoLadrilho) =>
    nome === "verde"
        ? "var(--success)"
        : nome === "vermelho"
          ? "var(--destructive)"
          : TILE_PALETTE.find((p) => p.nome === nome)!.hex

/** O ladrilho do assunto no cabeçalho do painel: a cor da paleta, na versão viva. */
export function Ladrilho({
    cor,
    children,
    size = "lg",
}: {
    cor: CorDoLadrilho
    children: ReactNode
    size?: "sm" | "lg"
}) {
    return (
        <StatCardIcon size={size} color={corDaPaleta(cor)} tint="vivid">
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

const ICONES_DO_PAGAR = {
    ok: <CheckIcon className="size-5" data-icon="ok" />,
    calendario: <CalendarIcon className="size-5" data-icon="calendario" />,
    relogio: <ClockIcon className="size-5" data-icon="relogio" />,
    alerta: <ExclamationTriangleIcon className="size-5" data-icon="alerta" />,
}

/** O estado do "Pagar" sem JSX: o desktop e o telefone leem a mesma regra. */
export function estadoDoPagar(lista: CartaoDaLista[], hojeYmd: string) {
    const maisAntiga = faturaMaisAntiga(lista)
    let contexto = "Nenhuma fatura fechada para pagar"
    let tom = "text-muted-foreground"
    let icone: keyof typeof ICONES_DO_PAGAR = "ok"
    let vencida = false
    let cor: CorDoLadrilho = "verde"
    let prazo: string | null = null
    if (maisAntiga) {
        const { bill, card } = maisAntiga
        const { estagio, dias } = estagioDaFatura(bill.due_date_ymd, hojeYmd)
        vencida = estagio === "vencida"
        prazo = rotuloDoPrazo(estagio, dias)
        contexto = `${card.name} · ${prazo}${vencida ? "" : `, ${ddmm(bill.due_date_ymd)}`}`
        icone = "calendario"
        cor = "âmbar"
        if (vencida) {
            cor = "vermelho"
            tom = "text-destructive-muted-foreground"
            icone = "alerta"
        } else if (estagio === "vence_em_breve") {
            tom = "text-warning-muted-foreground"
            cor = "coral"
            icone = "relogio"
        }
    }
    const outras = maisAntiga ? resumoDosCartoes(lista).nFaturas - 1 : 0
    return { maisAntiga, vencida, cor, tom, icone, prazo, contexto, outras }
}

/** O "Já paguei": quem paga e se está pagando; `onPago` só roda se o pagamento deu certo. */
export function usePagarFatura(lista: CartaoDaLista[], onPago: () => void | Promise<void>) {
    const { user } = useAuth()
    const { currentWorkspaceId } = useWorkspace()
    const [pagando, setPagando] = useState(false)
    const maisAntiga = faturaMaisAntiga(lista)

    const pagar = async () => {
        if (!maisAntiga || !user || !currentWorkspaceId || pagando) return
        setPagando(true)
        try {
            await pagarMaisAntiga({ item: maisAntiga, user, workspaceId: currentWorkspaceId, onPago })
        } finally {
            setPagando(false)
        }
    }
    return { pagar, pagando }
}

export function PainelPagar({
    lista,
    onPago,
}: {
    lista: CartaoDaLista[]
    resumo: Resumo
    onPago: () => void | Promise<void>
}) {
    const { maisAntiga, vencida, cor, tom, icone: chaveDoIcone, contexto, outras } = estadoDoPagar(
        lista,
        localYmdFromDate(new Date()),
    )
    const icone = ICONES_DO_PAGAR[chaveDoIcone]
    const { pagar, pagando } = usePagarFatura(lista, onPago)

    return (
        <Card className={PAINEL}>
            <CardHeader
                className={CABECALHO_QUEBRA}
                media={<Ladrilho cor={cor}>{icone}</Ladrilho>}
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
                            aria-label={`Já paguei a fatura do ${maisAntiga.card.name} de ${mesPorExtenso(maisAntiga.bill.statement_close_date_ymd)}, ${currencyBRL(maisAntiga.bill.amount_estimated)}`}
                            onClick={() => void pagar()}
                        >
                            Já paguei
                        </Button>
                    </CardAction>
                ) : null}
            </CardHeader>
            <CardContent className="flex flex-col">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    {maisAntiga ? (
                        <MoneyDisplay
                            value={maisAntiga.bill.amount_estimated}
                            size="2xl"
                            className={vencida ? "text-destructive" : undefined}
                        />
                    ) : (
                        <span className={moneyDisplayVariants({ size: "2xl", mono: false })}>Em dia</span>
                    )}
                    {outras >= 1 ? (
                        <Button asChild variant="underline" className="h-auto px-0 text-sm text-muted-foreground">
                            <Link href={`${ROUTES.BILLS}?${MODO_PARAM}=pendentes`}>
                                <span>+{outras} {outras === 1 ? "fatura" : "faturas"}</span>
                            </Link>
                        </Button>
                    ) : null}
                </div>
                <span className={`text-sm ${tom}`}>{contexto}</span>
            </CardContent>
        </Card>
    )
}

/** Os números do "Limite": quem tem limite, a soma, as fatias da barra e a cor do painel. */
export function limiteDosCartoes(lista: CartaoDaLista[], resumo: Resumo) {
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
    const disponivel = resumo.disponivel ?? 0
    const usoPct = soma > 0 ? ((soma - disponivel) / soma) * 100 : 0
    const cor: CorDoLadrilho =
        comLimite.length === 0 ? "azul" : disponivel < 0 ? "vermelho" : usoPct > CARD_LIMIT_BANDS[1] ? "âmbar" : "azul"
    return { comLimite, semLimite, soma, segmentos, disponivel, cor }
}

/**
 * O "Cadastrar limite": `children` é o gatilho. Com um cartão sem limite abre o diálogo direto; com
 * dois ou mais pergunta "Qual cartão?". Leva junto o diálogo e o foco de volta ao gatilho.
 */
export function CadastrarLimite({
    semLimite,
    children,
    gatilhoEm,
}: {
    semLimite: CartaoDaLista[]
    children: ReactElement
    /** Onde o gatilho mora (ex.: a `CardAction`). Só roda com cartão sem limite; o diálogo fica montado de qualquer jeito. */
    gatilhoEm?: (gatilho: ReactNode) => ReactNode
}) {
    // O último cartão escolhido fica montado: o diálogo fecha com animação e só então esvazia.
    const [cartaoDoLimite, setCartaoDoLimite] = useState<CreditCard | null>(null)
    const [aberto, setAberto] = useState(false)
    const gatilho = useRef<HTMLButtonElement>(null)
    const escolher = (card: CreditCard) => {
        setCartaoDoLimite(card)
        setAberto(true)
    }
    const botao = (extra: { onClick?: () => void }) =>
        cloneElement(children as ReactElement<{ ref?: Ref<HTMLButtonElement>; onClick?: () => void }>, {
            ref: gatilho,
            ...extra,
        })

    // O diálogo não depende do gatilho: quando o último cartão ganha limite, o gatilho some e ele fecha com animação.
    const gatilhoDoLimite =
        semLimite.length === 0 ? null : semLimite.length === 1 ? (
            botao({ onClick: () => escolher(semLimite[0].card) })
        ) : (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>{botao({})}</DropdownMenuTrigger>
                    <DropdownMenuContent align="end" size="lg" onCloseAutoFocus={(e) => aberto && e.preventDefault()}>
                        <DropdownMenuHeader title="Qual cartão?" />
                        {semLimite.map((c) => (
                            <DropdownMenuItem key={c.card.id} onSelect={() => escolher(c.card)}>
                                <CartaoLadrilho nome={c.card.name} size="xs" />
                                <span className="flex min-w-0 flex-col">
                                    <span className="truncate">{c.card.name}</span>
                                    <span className="text-xs text-muted-foreground">final {c.card.last_four}</span>
                                </span>
                            </DropdownMenuItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>
        )

    return (
        <>
            {gatilhoDoLimite && gatilhoEm ? gatilhoEm(gatilhoDoLimite) : gatilhoDoLimite}
            {cartaoDoLimite ? (
                <LimiteDialog card={cartaoDoLimite} open={aberto} onOpenChange={setAberto} retornoFoco={gatilho} />
            ) : null}
        </>
    )
}

export function PainelLimite({ lista, resumo }: { lista: CartaoDaLista[]; resumo: Resumo }) {
    const { comLimite, semLimite, soma, segmentos, disponivel, cor } = limiteDosCartoes(lista, resumo)

    return (
        <Card className={PAINEL}>
            <CardHeader
                className={CABECALHO_QUEBRA}
                media={
                    <Ladrilho cor={cor}>
                        <CreditCardIcon className="size-5" />
                    </Ladrilho>
                }
            >
                <CardTitle size="sm" className="self-center">Limite</CardTitle>
                <CadastrarLimite
                    semLimite={semLimite}
                    gatilhoEm={(gatilho) => <CardAction className={ACAO_QUEBRA}>{gatilho}</CardAction>}
                >
                    <Button variant="secondary" size="sm">
                        Cadastrar limite
                    </Button>
                </CadastrarLimite>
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
                            disponivel={disponivel}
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
    // A tinta do `tile-tonal` (na `CardAction`), na cor do ladrilho: forte no claro, acesa no escuro.
    valor: { label: "Fatura", color: "color-mix(in oklab, var(--tile-ink) 45%, transparent)" },
} satisfies ChartConfig

export function fraseDaComparacao(gasto: GastoDosCartoes): { texto: string; tom: string } | null {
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

/** O mesmo corte de 5% da frase de comparação. */
export function corDoGasto(gasto: GastoDosCartoes): CorDoLadrilho {
    return gasto.variacao === null || Math.abs(gasto.variacao) <= 0.05 ? "violeta" : gasto.variacao < 0 ? "verde" : "coral"
}

export function PainelGasto({ gasto, serie }: { gasto: GastoDosCartoes; serie: MesDaSerie[] }) {
    const meses = serie.slice(-8)
    const aberta = meses.find((m) => m.aberta)
    const ultimaFechada = meses.findLast((m) => !m.aberta)
    const comparacao = fraseDaComparacao(gasto)
    const cor = corDoGasto(gasto)

    return (
        <Card className={PAINEL}>
            <CardHeader
                className={CABECALHO_QUEBRA}
                media={
                    <Ladrilho cor={cor}>
                        <ChartBarIcon className="size-5" />
                    </Ladrilho>
                }
            >
                <CardTitle size="sm" className="self-center">Gasto</CardTitle>
                {/* A miniatura mora no lugar da ação dos outros painéis: os três têm as mesmas três linhas. */}
                {meses.length > 0 ? (
                    <CardAction
                        className={cn(ACAO_QUEBRA, "tile-tonal")}
                        style={{ "--tile-color": corDaPaleta(cor) } as CSSProperties}
                    >
                    <ChartBars
                        config={CONFIG_GASTO}
                        data={meses.map((m) => ({ x: m.rotulo, valor: m.valor }))}
                        x="x"
                        format="currency"
                        selected={ultimaFechada?.rotulo ?? null}
                        selectedColor="var(--tile-ink)"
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
