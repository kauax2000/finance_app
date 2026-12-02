import type { LeituraDoMes, MotivoDoMes, ParteDaFrase } from "@/lib/composicao-do-mes"
import type { CategoryAggregate } from "@/lib/credit-card-invoice-analytics"
import { currencyBRL } from "@/lib/formatters"

/** Abaixo de 5% de diferença a fatura "está perto da anterior": não há manchete de subida nem de queda. */
const PERTO = 0.05
/** Os motivos (as pílulas): as maiores diferenças em reais, em qualquer direção. */
const MOTIVOS = 3
/** Os nomes que a frase cita: os maiores na direção da manchete. */
const NOMES_NA_FRASE = 2

const reais = (v: number) => currencyBRL(v, { minimumFractionDigits: 0, maximumFractionDigits: 0 })
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]
/** "dezembro" de "2026-12". */
export const mesDaFatura = (ym: string) => MESES[Number(ym.slice(5, 7)) - 1] ?? ym
const chave = (c: Pick<CategoryAggregate, "categoryId" | "name">) => c.categoryId ?? `sem:${c.name}`
const juntar = (nomes: string[]) => (nomes.length > 1 ? `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}` : (nomes[0] ?? ""))

/**
 * A "Leitura da fatura" (C2, 2/dez/2026): a forma da Leitura do mês da categoria, contra a fatura anterior.
 * A manchete diz quanto a fatura está maior ou menor; o apoio, a diferença em reais e quem puxou; os motivos
 * são as categorias que mais mudaram, com a diferença exata (o total desta menos o da anterior). A `chave`
 * do motivo é a da categoria (`categoryId`, ou `sem:<nome>`), para quem desenha achar a cor dela.
 */
export function leituraDaFatura({
    atual,
    anterior,
    ym,
    ymAnterior,
    categorias,
    categoriasAnteriores,
}: {
    /** O valor desta fatura. */
    atual: number
    /** O valor da fatura anterior (0 sem fatura anterior). */
    anterior: number
    ym: string
    ymAnterior: string
    categorias: CategoryAggregate[]
    categoriasAnteriores: CategoryAggregate[]
}): LeituraDoMes {
    const mes = mesDaFatura(ym)
    const mesAntes = mesDaFatura(ymAnterior)
    const forte = (texto: string): ParteDaFrase => ({ texto, forte: true })

    if (anterior <= 0) {
        return {
            tom: "info",
            manchete: [{ texto: `Ainda não dá para comparar a fatura de ${mes}` }],
            apoio: [{ texto: "a anterior não tem lançamentos neste cartão." }],
            motivos: [],
            sugestao: null,
        }
    }

    // A diferença por categoria: as duas faturas, pela mesma chave.
    const nomes = new Map<string, string>()
    const deltas = new Map<string, number>()
    for (const c of categorias) {
        nomes.set(chave(c), c.name)
        deltas.set(chave(c), (deltas.get(chave(c)) ?? 0) + c.total)
    }
    for (const c of categoriasAnteriores) {
        if (!nomes.has(chave(c))) nomes.set(chave(c), c.name)
        deltas.set(chave(c), (deltas.get(chave(c)) ?? 0) - c.total)
    }
    const motivos: MotivoDoMes[] = [...deltas]
        .map(([k, d]) => ({ chave: k, nome: nomes.get(k) ?? "", delta: Math.round(d * 100) / 100, parte: "variavel" as const }))
        .filter((m) => Math.abs(m.delta) >= 1)
        .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))

    const diferenca = atual - anterior
    const variacao = diferenca / anterior
    if (Math.abs(variacao) < PERTO) {
        return {
            tom: "info",
            manchete: [{ texto: `A fatura de ${mes} está perto da de ${mesAntes}` }],
            apoio: [forte(reais(Math.abs(diferenca))), { texto: " de diferença." }],
            motivos: motivos.slice(0, MOTIVOS),
            sugestao: null,
        }
    }

    const subiu = diferenca > 0
    const puxaram = motivos.filter((m) => Math.sign(m.delta) === Math.sign(diferenca)).slice(0, NOMES_NA_FRASE)
    const pct = `${Math.round(Math.abs(variacao) * 100)}%`
    return {
        tom: subiu ? "warning" : "success",
        manchete: [
            { texto: `Sua fatura de ${mes} está ` },
            { texto: `${pct} ${subiu ? "maior" : "menor"}`, tom: subiu ? "warning" : "success" },
        ],
        apoio: [
            forte(reais(Math.abs(diferenca))),
            { texto: ` ${subiu ? "acima" : "abaixo"} de ${mesAntes}${puxaram.length ? `, mais por ${juntar(puxaram.map((m) => m.nome))}` : ""}.` },
        ],
        motivos: motivos.slice(0, MOTIVOS),
        sugestao: null,
    }
}
