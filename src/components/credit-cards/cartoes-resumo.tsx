import { Card } from "@/components/ui/card"
import {
    DescriptionDetails,
    DescriptionHint,
    DescriptionList,
    DescriptionListItem,
    DescriptionTerm,
} from "@/components/ui/description-list"
import { MoneyDisplay } from "@/components/ui/money-display"
import { PageSection, PageSectionHeader, PageSectionTitle } from "@/components/ui/page-section"
import type { resumoDosCartoes } from "@/lib/credit-cards/lista"
import { diaMesCurto } from "@/components/credit-cards/cartoes-proximos-vencimentos"

/** O resumo da lista no telefone: o que pagar (todas as fechadas não pagas, vencidas inclusive) e o limite disponível. Só para quem escreve. */
export function CartoesResumo({ resumo }: { resumo: ReturnType<typeof resumoDosCartoes> }) {
    const faturas =
        resumo.nFaturas === 0
            ? "Nenhuma fatura fechada a pagar"
            : `${resumo.nFaturas} ${resumo.nFaturas === 1 ? "fatura" : "faturas"}${
                  resumo.proximoVencimentoYmd ? ` · a primeira vence ${diaMesCurto(resumo.proximoVencimentoYmd)}` : ""
              }`
    return (
        <PageSection size="sm">
            <PageSectionHeader>
                <PageSectionTitle>Resumo</PageSectionTitle>
            </PageSectionHeader>
            <Card>
                <DescriptionList>
                    <DescriptionListItem>
                        <DescriptionTerm>A pagar</DescriptionTerm>
                        <DescriptionDetails size="xl">
                            <MoneyDisplay value={resumo.aPagar} size="xl" />
                            <DescriptionHint>{faturas}</DescriptionHint>
                        </DescriptionDetails>
                    </DescriptionListItem>
                    {resumo.disponivel != null ? (
                        <DescriptionListItem>
                            <DescriptionTerm>Limite disponível</DescriptionTerm>
                            <DescriptionDetails size="xl">
                                <MoneyDisplay value={resumo.disponivel} size="xl" />
                            </DescriptionDetails>
                        </DescriptionListItem>
                    ) : null}
                </DescriptionList>
            </Card>
        </PageSection>
    )
}
