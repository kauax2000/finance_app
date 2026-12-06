import { describe, expect, it } from "vitest"

import { lerFonte, semComentarios } from "@/test/fonte"

const lista = semComentarios(lerFonte("src/app/(app)/credit-cards/page-client.tsx"))
const detalhe = semComentarios(lerFonte("src/app/(app)/credit-cards/[cardId]/page-client.tsx"))
const esqueleto = semComentarios(lerFonte("src/components/credit-cards/credit-cards-page-skeleton.tsx"))

describe("a lista de cartões em três painéis", () => {
    it("monta os painéis nas duas formas e não usa mais os componentes antigos", () => {
        expect(lista).toContain('<CartoesPaineis')
        expect(lista).toContain("<CartoesResumoTelefone")
        expect(lista).toContain("<PageSectionTitle>Resumo</PageSectionTitle>")
        for (const antigo of ["CartoesResumo", "CartoesProximosVencimentos", "CreditCardsHistoryChart", "CartoesTotais"]) {
            expect(lista, antigo).not.toMatch(new RegExp(`${antigo}(?!Telefone)`))
        }
    })

    it("os números vêm de um useMemo só, com os cartões ativos", () => {
        expect(lista).toContain("gastoDosCartoes(")
        expect(lista).toContain("serieDasFaturas(")
        expect(lista).toContain("meses: 8")
        expect(lista).toContain("cards.filter((c) => c.is_active)")
        expect(lista.match(/new Date\(\)/g)).toHaveLength(1)
    })

    it("sem a frase de situação no topo: o painel Pagar já diz o valor e o vencimento (05/12/2026)", () => {
        expect(lista).not.toContain("PageHeaderDescription")
        expect(lista).not.toMatch(/fraseDaSituacao|FraseDaSituacao/)
    })

    it("o convidado não vê painéis, e a grade não tem o tracejado", () => {
        expect(lista).toMatch(/podeEscrever && gasto && serie \? \(\s*<PageSection>[\s\S]*?<CartoesPaineis/)
        // "Seus cartões" só quando há painéis acima para distinguir.
        expect(lista).toMatch(/podeEscrever && gasto && serie \? \(\s*<PageSectionHeader>\s*<PageSectionTitle>Seus cartões/)
        expect(lista).not.toContain("onAdicionar")
    })

    it("os painéis têm o título do total, com a contagem dos ativos", () => {
        expect(lista).toContain("<PageSectionTitle count={contagemDosPaineis}>Todos os cartões</PageSectionTitle>")
    })

    it("o + mora na cápsula do topo", () => {
        expect(lista).toContain("usePageChromeMenu(novoNoTopo, isMobile && !authLoading && !workspaceLoading)")
        expect(lista).toMatch(/const novoNoTopo = useMemo\(\s*\(\) =>\s*podeEscrever \? \(\s*<TopBarAction[\s\S]*?label="Novo cartão"[\s\S]*?\) : null,\s*\[podeEscrever, canCreateCard\]/)
    })

    it("a linha do + saiu do corpo", () => {
        expect(lista).not.toContain("<Toolbar>")
        expect(lista).not.toContain("@/components/ui/toolbar")
        expect(lista).toMatch(/<PageHeaderActions>[\s\S]*?Novo cartão/)
    })

    it("pagar invalida os cartões, as faturas e os lançamentos", () => {
        expect(lista).toContain("onPago=")
        expect(lista).toMatch(/domains: \[[^\]]*"credit_cards"[^\]]*"bills"[^\]]*\]/)
    })

    it("o esqueleto não usa mais o gráfico de histórico", () => {
        expect(esqueleto).not.toContain("CreditCardsHistoryChartSkeleton")
    })
})

describe("o + do Novo cartão na cápsula", () => {
    it("fica desligado quando o pacote falha ao carregar", () => {
        expect(lista).toMatch(/const canCreateCard =[^]*?!\(bundleQuery\.isError && !bundle\)/)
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
