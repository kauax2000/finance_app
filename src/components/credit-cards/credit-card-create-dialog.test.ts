import { describe, expect, it } from "vitest"
import { lerFonte } from "@/test/fonte"

describe("Novo cartão compartilhado", () => {
  it("a página de Cartões usa o diálogo compartilhado, não uma cópia", () => {
    const src = lerFonte("src/app/(app)/credit-cards/page-client.tsx")
    expect(src).toContain("<CreditCardCreateDialog")
    expect(src).not.toContain("CreditCardFormFields")
    expect(src).not.toContain("handleCreate")
  })

  it("o fit vai no conteúdo (a gaveta mede cada etapa) e fechar com rascunho pergunta", () => {
    const src = lerFonte("src/components/credit-cards/credit-card-create-dialog.tsx")
    expect(src).toContain('<DialogContent layout="fixed" fit>')
    expect(src).toContain("dirty={dirty}")
    expect(src).toContain("confirmDiscard")
  })

  it("na 2ª tela o Voltar toma o lugar do Cancelar (o × já fecha)", () => {
    const src = lerFonte("src/components/credit-cards/credit-card-create-dialog.tsx")
    expect(src).not.toMatch(/<DialogFooter[^>]*start=/)
    expect(src).toMatch(/etapa === 1 \? \([\s\S]*?Voltar[\s\S]*?\) : \([\s\S]*?<FormCancel>Cancelar<\/FormCancel>/)
  })

  it("limpa ao abrir, nunca ao fechar: a saída anima com o cartão que foi salvo", () => {
    const src = lerFonte("src/components/credit-cards/credit-card-create-dialog.tsx")
    const criar = src.slice(src.indexOf("const handleCreate"), src.indexOf("const handleDismiss"))
    const fechar = src.slice(src.indexOf("const handleDismiss"), src.indexOf("if (!user || !workspaceId) return null"))
    expect(criar).not.toContain("resetCreateForm()")
    expect(fechar).not.toContain("resetCreateForm()")
    expect(src).toMatch(/if \(open !== abertoAntes\)[\s\S]{0,200}if \(open\) resetCreateForm\(\)/)
  })
})
