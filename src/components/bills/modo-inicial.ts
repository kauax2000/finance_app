import type { BillsPageMode } from "./bills-toolbar"

/** `/bills?modo=pendentes` abre Contas a pagar já em Pendentes (o resumo do Painel leva até lá). */
export const MODO_PARAM = "modo"

export function modoInicialDasContas(valor: string | null): BillsPageMode {
    return valor === "pendentes" ? "pending" : "bills"
}
