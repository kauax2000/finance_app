"use client"

import { ArrowTrendingUpIcon, BanknotesIcon, LanguageIcon } from "@heroicons/react/16/solid"
import Link from "next/link"
import { Fragment } from "react"
import { MenuDeOrdem, type OpcaoDeOrdem } from "@/components/layout/menu-de-ordem"
import { Button } from "@/components/ui/button"
import type { CriterioDeOrdem } from "@/lib/categoria-situacao"
import { formatMonthLongPtBr } from "@/lib/transaction-date"

type Tipo = "expense" | "income"

/** "novembro" no ano corrente; "novembro de 2025" fora dele. */
export function mesNaFrase(ym: string, anoAtual: number): string {
    const [ano, mes] = ym.split("-").map(Number)
    const nome = formatMonthLongPtBr(new Date(ano, mes - 1, 1)).toLocaleLowerCase("pt-BR")
    return ano === anoAtual ? nome : `${nome} de ${ano}`
}

const mesDaFrase = (ym: string) => mesNaFrase(ym, new Date().getFullYear())

const opcoesDeOrdem = (tipo: Tipo): OpcaoDeOrdem<CriterioDeOrdem>[] => [
    { value: "maior", label: tipo === "income" ? "Receita" : "Gasto", icon: BanknotesIcon, sentidos: ["Maior primeiro", "Menor primeiro"] },
    { value: "nome", label: "Nome", icon: LanguageIcon, sentidos: ["A → Z", "Z → A"] },
    { value: "variacao", label: "Variação", icon: ArrowTrendingUpIcon, sentidos: ["Mais subiu", "Mais caiu"] },
]

/** A ordem da grade: o `MenuDeOrdem` com os critérios de Categorias; no telefone (`compacta`) a barra cola o gatilho ao "+". */
export function OrdemDasCategorias({
    tipo,
    ...props
}: {
    tipo: Tipo
    criterio: CriterioDeOrdem
    onCriterioChange: (c: CriterioDeOrdem) => void
    invertida: boolean
    onInvertidaChange: (invertida: boolean) => void
    compacta?: boolean
}) {
    return <MenuDeOrdem assunto="categorias" opcoes={opcoesDeOrdem(tipo)} {...props} />
}

/** O rodapé da grade: as categorias sem movimento no mês, cada uma com o link para o detalhe. */
export function SemMovimentoNoMes({
    categorias,
    mesYm,
    tipo,
}: {
    categorias: { id: string; name: string; href: string }[]
    mesYm: string
    tipo: Tipo
}) {
    if (categorias.length === 0) return null
    return (
        <p className="text-sm text-muted-foreground">
            {tipo === "income" ? "Sem receita" : "Sem gasto"} em {mesDaFrase(mesYm)}:{" "}
            {categorias.map((c, i) => (
                <Fragment key={c.id}>
                    {i > 0 ? ", " : null}
                    <Button asChild variant="underline" className="h-auto px-0 text-sm">
                        <Link href={c.href}>{c.name}</Link>
                    </Button>
                </Fragment>
            ))}
        </p>
    )
}
