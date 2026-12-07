type ConexaoComEconomia = { connection?: { saveData?: boolean } }

function economizandoDados(): boolean {
    if (typeof navigator === "undefined") return false
    return Boolean((navigator as Navigator & ConexaoComEconomia).connection?.saveData)
}

/**
 * Pré-carrega cada `href` uma vez só, e nunca sob economia de dados. Separado do
 * hook para o teste não precisar montar os provedores.
 */
export function criarPreCargaAoTocar(
    /** Devolve `false` quando não pôde buscar (sem carteira ainda): o href não fica marcado. */
    preCarregar: (href: string) => unknown,
    economizando: () => boolean = economizandoDados,
): (href: string) => void {
    const feitos = new Set<string>()
    return (href) => {
        if (feitos.has(href) || economizando()) return
        if (preCarregar(href) !== false) feitos.add(href)
    }
}
