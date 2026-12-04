import { resolveCreditCardForSave } from "@/lib/credit-card-number"

export function parseExpiryFields(
    monthStr: string,
    yearStr: string
): { ok: true; month: number | null; year: number | null } | { ok: false; message: string } {
    const mTrim = monthStr.trim()
    const yTrim = yearStr.trim()
    if (!mTrim && !yTrim) {
        return { ok: true, month: null, year: null }
    }
    if (!mTrim || !yTrim) {
        return {
            ok: false,
            message: "Informe mês e ano de validade, ou deixe os dois em branco.",
        }
    }
    const m = parseInt(mTrim, 10)
    const y = parseInt(yTrim, 10)
    if (Number.isNaN(m) || m < 1 || m > 12) {
        return { ok: false, message: "Mês de validade deve ser entre 1 e 12." }
    }
    if (Number.isNaN(y) || y < 2000 || y > 2100) {
        return { ok: false, message: "Ano de validade deve ser entre 2000 e 2100." }
    }
    return { ok: true, month: m, year: y }
}

export type EtapaDoCartao = 0 | 1

/** O que o envio do Novo cartão faz em cada etapa: a 1ª só valida o cartão, a 2ª salva. */
export function acaoDoEnvio(
    etapa: EtapaDoCartao,
    dados: { name: string; lastFour: string; brand: string | null; expiryMonth: string; expiryYear: string }
): { acao: "avancar" } | { acao: "salvar" } | { acao: "erro"; message: string } {
    // A validação completa continua no salvar; aqui só o que a etapa 1 mostra.
    if (etapa === 1) return { acao: "salvar" }
    // O `required` nativo deixa passar um nome só de espaços.
    if (!dados.name.trim()) return { acao: "erro", message: "Dê um nome ao cartão." }
    const cartao = resolveCreditCardForSave({ lastFour: dados.lastFour, brand: dados.brand })
    if (!cartao.ok) return { acao: "erro", message: cartao.message }
    const validade = parseExpiryFields(dados.expiryMonth, dados.expiryYear)
    if (!validade.ok) return { acao: "erro", message: validade.message }
    return { acao: "avancar" }
}
