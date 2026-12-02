import { describe, expect, it } from "vitest"

import { lerFonte, semComentarios } from "@/test/fonte"

const lista = semComentarios(lerFonte("src/app/(app)/credit-cards/page-client.tsx"))
const detalhe = semComentarios(lerFonte("src/app/(app)/credit-cards/[cardId]/page-client.tsx"))
const frase = semComentarios(lerFonte("src/components/credit-cards/frase-da-situacao.tsx"))
const esqueleto = semComentarios(lerFonte("src/components/credit-cards/credit-cards-page-skeleton.tsx"))

describe("a lista de cartões em três painéis", () => {
    it("monta os painéis nas duas formas e não usa mais os componentes antigos", () => {
        expect(lista).toContain('<CartoesPaineis')
        expect(lista).toContain('layout={isMobile ? "carrossel" : "grade"}')
        for (const antigo of ["CartoesResumo", "CartoesProximosVencimentos", "CreditCardsHistoryChart", "CartoesTotais"]) {
            expect(lista, antigo).not.toContain(antigo)
        }
    })

    it("os números vêm de um useMemo só, com os cartões ativos", () => {
        expect(lista).toContain("gastoDosCartoes(")
        expect(lista).toContain("serieDasFaturas(")
        expect(lista).toContain("meses: 8")
        expect(lista).toContain("fraseDaSituacao(")
        expect(lista).toContain("cards.filter((c) => c.is_active)")
        expect(lista.match(/new Date\(\)/g)).toHaveLength(1)
    })

    it("a frase: descrição do cabeçalho no desktop, parágrafo no topo do telefone; forte em font-semibold", () => {
        expect(lista).toContain("<PageHeaderDescription")
        expect(frase).toContain("font-semibold text-foreground")
        expect(lista).toMatch(/<Muted>\s*<Frase partes=\{frase\} \/>/)
    })

    it("o convidado não vê frase nem painéis, e a grade não recebe onAdicionar", () => {
        expect(lista).toMatch(/podeEscrever && frase \?/)
        expect(lista).toMatch(/podeEscrever && gasto && serie \? \(\s*<PageSection>[\s\S]*?<CartoesPaineis/)
        // "Seus cartões" só quando há painéis acima para distinguir.
        expect(lista).toMatch(/podeEscrever && gasto && serie \? \(\s*<PageSectionHeader>\s*<PageSectionTitle>Seus cartões/)
        expect(lista).toContain("onAdicionar={podeEscrever ? () => setCreateOpen(true) : undefined}")
    })

    it("os painéis têm o título do total, com a contagem dos ativos", () => {
        expect(lista).toContain("<PageSectionTitle count={contagemDosPaineis}>Todos os cartões</PageSectionTitle>")
    })

    it("pagar invalida os cartões, as faturas e os lançamentos", () => {
        expect(lista).toContain("onPago=")
        expect(lista).toMatch(/domains: \[[^\]]*"credit_cards"[^\]]*"bills"[^\]]*\]/)
    })

    it("o esqueleto não usa mais o gráfico de histórico", () => {
        expect(esqueleto).not.toContain("CreditCardsHistoryChartSkeleton")
    })
})

describe("o detalhe do cartão com ?editar=1", () => {
    it("lê editar, consome uma vez, tira da URL e abre o Editar depois que o cartão carrega", () => {
        expect(detalhe).toContain('get("editar")')
        expect(detalhe).toContain("didConsumeEditarQuery")
        expect(detalhe).toContain("router.replace(")
        expect(detalhe).toMatch(/if \(!isAdulto\) return/)
        expect(detalhe).toContain("openEdit(card)")
    })
})
