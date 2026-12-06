"use client"

import type { CSSProperties, ReactNode } from "react"
import Link from "next/link"
import { ChartBarIcon, CreditCardIcon } from "@heroicons/react/20/solid"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartBars } from "@/components/ui/chart"
import { LimitBar } from "@/components/ui/limit-bar"
import { MoneyDisplay, moneyDisplayVariants } from "@/components/ui/money-display"
import { MODO_PARAM } from "@/components/bills/modo-inicial"
import {
    CadastrarLimite,
    CONFIG_GASTO,
    corDaPaleta,
    corDoGasto,
    ddmm,
    estadoDoPagar,
    fraseDaComparacao,
    ICONES_DO_PAGAR,
    Ladrilho,
    limiteDosCartoes,
    mesPorExtenso,
    usePagarFatura,
    type CorDoLadrilho,
} from "@/components/credit-cards/cartoes-paineis"
import { creditCardInvoicePath, ROUTES } from "@/config/navigation"
import type { CartaoDaLista } from "@/lib/credit-cards/lista"
import { resumoDosCartoes } from "@/lib/credit-cards/lista"
import type { GastoDosCartoes, MesDaSerie } from "@/lib/credit-cards/painel"
import { currencyBRL } from "@/lib/formatters"
import { localYmdFromDate } from "@/lib/transaction-date"

/**
 * O valor do par, sem centavos para caber em meia largura de 375px. O leitor de tela ouve o valor
 * cheio (`sr-only`), e o arredondado fica só para os olhos; o `title` serve a quem passa o cursor.
 */
function ValorDoPar({ value }: { value: number | null }) {
    const cheio = value === null ? undefined : currencyBRL(value)
    return (
        <span className="flex min-w-0">
            <MoneyDisplay
                value={value}
                size="xl"
                minimumFractionDigits={0}
                maximumFractionDigits={0}
                tone={value === null ? "muted" : undefined}
                title={cheio}
                aria-hidden={cheio ? true : undefined}
                className="truncate"
            />
            {cheio ? <span className="sr-only">{cheio}</span> : null}
        </span>
    )
}

/** Um dos dois cartões compactos: ladrilho pequeno e rótulo, o valor, o gráfico e uma linha de contexto. */
function CartaoDoPar({
    cor,
    icone,
    rotulo,
    valor,
    grafico,
    contexto,
}: {
    cor: CorDoLadrilho
    icone: ReactNode
    rotulo: string
    valor: number | null
    grafico: ReactNode
    contexto: ReactNode
}) {
    return (
        <Card padding="sm" className="min-w-0">
            <CardContent className="flex min-w-0 flex-col gap-2">
                <div className="flex items-center gap-2">
                    <Ladrilho cor={cor} size="sm">
                        {icone}
                    </Ladrilho>
                    <span className="truncate text-sm text-muted-foreground">{rotulo}</span>
                </div>
                <ValorDoPar value={valor} />
                {grafico}
                <span className="text-xs text-muted-foreground">{contexto}</span>
            </CardContent>
        </Card>
    )
}

/** O "cadastrar" do meio da frase: o mesmo fluxo do painel do desktop (um cartão abre o diálogo; vários, o menu). */
function Cadastrar({ semLimite }: { semLimite: CartaoDaLista[] }) {
    return (
        <CadastrarLimite semLimite={semLimite}>
            {/* O `span` deixa o rótulo em minúscula no meio da frase. */}
            <Button variant="underline" size="xs" className="h-auto px-0 text-xs">
                <span>cadastrar</span>
            </Button>
        </CadastrarLimite>
    )
}

/**
 * "Todos os cartões" no telefone (opção A, 06/12/2026): a fatura a pagar em cima, larga, e Limite e
 * Gasto lado a lado embaixo, sempre à vista. Mesmas regras dos painéis do desktop.
 */
export function CartoesResumoTelefone({
    lista,
    gasto,
    serie,
    onPago,
}: {
    lista: CartaoDaLista[]
    gasto: GastoDosCartoes
    serie: MesDaSerie[]
    onPago: () => void | Promise<void>
}) {
    const { maisAntiga, vencida, cor, icone, prazo, outras } = estadoDoPagar(lista, localYmdFromDate(new Date()))
    const { pagar, pagando } = usePagarFatura(lista, onPago)

    const limite = limiteDosCartoes(lista, resumoDosCartoes(lista))
    const { comLimite, semLimite } = limite
    const nSem = semLimite.length

    const meses = serie.slice(-8)
    const aberta = meses.find((m) => m.aberta)
    const ultimaFechada = meses.findLast((m) => !m.aberta)
    const comparacao = fraseDaComparacao(gasto)
    const corGasto = corDoGasto(gasto)

    return (
        <div className="flex flex-col gap-(--space-block)">
            <Card>
                <CardHeader media={<Ladrilho cor={cor}>{ICONES_DO_PAGAR[icone]}</Ladrilho>}>
                    <CardTitle size="sm">Fatura a pagar</CardTitle>
                    {maisAntiga ? <CardDescription className="truncate">{maisAntiga.card.name}</CardDescription> : null}
                    {prazo ? (
                        <CardAction>
                            <Badge variant="soft" tone={vencida ? "destructive" : "warning"}>
                                {prazo}
                            </Badge>
                        </CardAction>
                    ) : null}
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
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
                    {maisAntiga ? (
                        <div className="flex gap-2">
                            <Button
                                variant="secondary"
                                className="flex-1"
                                disabled={pagando}
                                aria-busy={pagando || undefined}
                                aria-label={`Já paguei a fatura do ${maisAntiga.card.name} de ${mesPorExtenso(maisAntiga.bill.statement_close_date_ymd)}, ${currencyBRL(maisAntiga.bill.amount_estimated)}`}
                                onClick={() => void pagar()}
                            >
                                Já paguei
                            </Button>
                            <Button asChild variant="tertiary">
                                <Link href={creditCardInvoicePath(maisAntiga.card.id, maisAntiga.bill.statement_close_date_ymd)}>Ver fatura</Link>
                            </Button>
                        </div>
                    ) : null}
                </CardContent>
            </Card>

            <div className="grid grid-cols-2 gap-(--space-block)">
                <CartaoDoPar
                    cor={limite.cor}
                    icone={<CreditCardIcon />}
                    rotulo="Limite livre"
                    valor={comLimite.length > 0 ? limite.disponivel : null}
                    grafico={
                        comLimite.length > 0 ? (
                            <LimitBar
                                size="sm"
                                legend={false}
                                segments={limite.segmentos}
                                limite={limite.soma}
                                disponivel={limite.disponivel}
                                aria-label="Limite dos cartões"
                                // shortcut: a `LimitBar` não tem prop para calar a linha "R$ X disponível de R$ Y", que repete o valor do par; trocar por prop quando `ui/` puder mudar.
                                className="[&>[data-slot=limit-bar-text]]:hidden"
                            />
                        ) : null
                    }
                    contexto={
                        comLimite.length === 0 ? (
                            <>
                                Nenhum com limite · <Cadastrar semLimite={semLimite} />
                            </>
                        ) : (
                            <>
                                {nSem > 0
                                    ? `${nSem} ${nSem === 1 ? "cartão sem limite" : "cartões sem limite"} · `
                                    : `de ${currencyBRL(limite.soma, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`}
                                <Cadastrar semLimite={semLimite} />
                            </>
                        )
                    }
                />
                <CartaoDoPar
                    cor={corGasto}
                    icone={<ChartBarIcon />}
                    rotulo="Em aberto"
                    valor={gasto.atual}
                    grafico={
                        meses.length > 0 ? (
                            <div className="tile-tonal" style={{ "--tile-color": corDaPaleta(corGasto) } as CSSProperties}>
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
                                    className="h-7 w-full"
                                />
                            </div>
                        ) : null
                    }
                    contexto={
                        comparacao ? (
                            <span className={comparacao.tom}>{comparacao.texto}</span>
                        ) : gasto.fechaAteYmd ? (
                            `fecham até ${ddmm(gasto.fechaAteYmd)}`
                        ) : null
                    }
                />
            </div>
        </div>
    )
}
