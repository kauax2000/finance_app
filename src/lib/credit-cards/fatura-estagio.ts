export type EstagioDaFatura = "fechada" | "vence_em_breve" | "vencida"

/** Fatura vencida há mais que isso deixa de ser projetada. */
export const ATRASO_MAXIMO_DIAS = 90

/** Dias corridos até o vencimento em UTC, para não mudar com o fuso do navegador. */
function diasAte(ymd: string, de: string): number {
    const [y, m, d] = ymd.slice(0, 10).split("-").map(Number)
    const [y0, m0, d0] = de.slice(0, 10).split("-").map(Number)
    return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y0, m0 - 1, d0)) / 86_400_000)
}

/** `dias` = vencimento − hoje (negativo quando vencida). Âmbar de 0 a 4 dias. */
export function estagioDaFatura(
    dueYmd: string,
    todayYmd: string,
): { estagio: EstagioDaFatura; dias: number } {
    const dias = diasAte(dueYmd, todayYmd)
    if (dias < 0) return { estagio: "vencida", dias }
    return { estagio: dias <= 4 ? "vence_em_breve" : "fechada", dias }
}

export function rotuloDoPrazo(estagio: EstagioDaFatura, dias: number): string {
    if (estagio === "vencida") return dias === -1 ? "venceu ontem" : `venceu há ${-dias} dias`
    if (dias === 0) return "vence hoje"
    return dias === 1 ? "vence amanhã" : `vence em ${dias} dias`
}
