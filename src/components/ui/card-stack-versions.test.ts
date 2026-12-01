import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { lerFonte, semComentarios } from "@/test/fonte"

import { CardStack, CardStackSkeleton } from "./card-stack"

/** A pilha da Carteira: a faixa de cada cartão, o de baixo inteiro. */

const FONTE = semComentarios(lerFonte("src/components/ui/card-stack.tsx"))

const ITENS = [
  { id: "nubank", strip: h("span", null, "Nubank Roxinho"), face: h("span", null, "rosto Nubank") },
  { id: "inter", strip: h("span", null, "Inter Black"), face: h("span", null, "rosto Inter") },
  { id: "c6", strip: h("span", null, "C6 Carbon"), face: h("span", null, "rosto C6") },
]

const html = (selectedId?: string) =>
  renderToStaticMarkup(h(CardStack, { items: ITENS, onSelect: () => {}, selectedId, "aria-label": "Cartões" }))

describe("as versões do CardStack", () => {
  it("todos menos o último mostram só a faixa; o último mostra o rosto inteiro", () => {
    const out = html()
    expect(out).toContain("Nubank Roxinho")
    expect(out).toContain("Inter Black")
    expect(out).not.toContain("rosto Nubank")
    expect(out).not.toContain("rosto Inter")
    expect(out).toContain("rosto C6")
    expect(out.match(/data-slot="card-stack-strip"/g)).toHaveLength(2)
    expect(out.match(/data-slot="card-stack-face"/g)).toHaveLength(1)
  })

  it("cada item é um botão de verdade, a lista tem nome", () => {
    const out = html()
    expect(out.match(/<button type="button"/g)).toHaveLength(3)
    expect(out).toContain('aria-label="Cartões"')
    expect(out).toContain('data-slot="card-stack"')
    expect(out).toContain('data-slot="card-stack-item"')
    // O rosto do cartão é aria-hidden: o label dá o nome ao botão.
    const comNome = renderToStaticMarkup(
      h(CardStack, { items: [{ ...ITENS[0], label: "Nubank Roxinho, A pagar" }], onSelect: () => {}, "aria-label": "Cartões" })
    )
    expect(comNome).toContain('aria-label="Nubank Roxinho, A pagar"')
  })

  it("o botão de baixo sempre tem nome: sem label, a faixa é lida (sr-only) com o rosto aria-hidden", () => {
    const semLabel = renderToStaticMarkup(
      h(CardStack, {
        items: [
          ITENS[0],
          { id: "c6", strip: h("span", null, "C6 Carbon"), face: h("span", { "aria-hidden": true }, "rosto C6") },
        ],
        onSelect: () => {},
        "aria-label": "Cartões",
      })
    )
    const ultimo = semLabel.slice(semLabel.lastIndexOf('<button type="button"'))
    expect(ultimo).toContain('data-slot="card-stack-face"')
    expect(ultimo).toMatch(/<span data-slot="card-stack-name" class="sr-only"><span>C6 Carbon<\/span><\/span>/)
    expect(ultimo).not.toContain("aria-label=")
    // Com label, ele vence como aria-label.
    const comLabel = renderToStaticMarkup(
      h(CardStack, { items: [{ ...ITENS[2], label: "C6 Carbon, Aberta" }], onSelect: () => {}, "aria-label": "Cartões" })
    )
    expect(comLabel).toContain('aria-label="C6 Carbon, Aberta"')
  })

  it("sem onSelect a pilha só se lê: nenhum botão, e o nome do cartão continua lido", () => {
    const semToque = renderToStaticMarkup(h(CardStack, { items: ITENS, "aria-label": "Cartões" }))
    expect(semToque).not.toContain("<button")
    expect(semToque).not.toContain("tabindex")
    expect(semToque.match(/data-slot="card-stack-item"/g)).toHaveLength(3)
    expect(semToque).toContain('data-slot="card-stack-face"')
    // Sem label, a faixa é o texto lido (a do de baixo em sr-only).
    expect(semToque).toMatch(/<span data-slot="card-stack-name" class="sr-only"><span>C6 Carbon<\/span><\/span>/)
    // Com label, ele é texto lido (não aria-label num elemento sem papel), e o visual sai da leitura.
    const comLabel = renderToStaticMarkup(
      h(CardStack, { items: [{ ...ITENS[0], label: "Nubank Roxinho, A pagar" }], "aria-label": "Cartões" })
    )
    expect(comLabel).toContain('<span class="sr-only">Nubank Roxinho, A pagar</span>')
    expect(comLabel).not.toMatch(/aria-label="Nubank/)
    expect(comLabel).toContain('aria-hidden="true"')
  })

  it("o selecionado é dito, não só pintado", () => {
    const out = html("inter")
    expect(out.match(/aria-current="true"/g)).toHaveLength(1)
    expect(out).toMatch(/data-selected[^>]*>[\s\S]*Inter Black/)
  })

  it("a faixa mede 62 à vista e o alvo passa de 44", () => {
    // h-21 (84) menos a sobreposição de 22 (o rounded-surface) = 62 à vista.
    expect(FONTE).toContain("h-21")
    expect(FONTE).toContain("-mt-5.5")
    expect(FONTE).toContain("rounded-surface")
  })

  it("a mola só no reordenar, e nada anda com movimento reduzido", () => {
    expect(FONTE).toContain("MOLA")
    expect(FONTE).toContain("useReducedMotion")
    expect(FONTE).toContain("motion-reduce:transition-none")
  })

  it("o esqueleto anuncia e respeita o grupo de fora", () => {
    expect(renderToStaticMarkup(h(CardStackSkeleton, { count: 3 }))).toContain('role="status"')
    expect(renderToStaticMarkup(h(CardStackSkeleton, { count: 3, group: false }))).not.toContain('role="status"')
  })

  it("proibições: raio fora da escala, cor crua, cor declarada", () => {
    expect(FONTE).not.toMatch(/rounded-(xl|2xl)\b/)
    expect(FONTE).not.toMatch(/rounded-\[/)
    expect(FONTE).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(FONTE).not.toMatch(/\b(rgb|rgba|hsl|oklch)\(/)
    // A faixa e o rosto não declaram cor: vêm do cartão.
    expect(FONTE).not.toMatch(/\b(bg|text)-(card|foreground|muted|primary|white|black)\b/)
  })

  it("o cartão em foco sobe acima do seguinte, para o anel não ficar coberto", () => {
    // Cada item é sobreposto 22px pelo de baixo; sem subir, o anel de foco some sob ele.
    expect(FONTE).toMatch(/"focus-visible:ring-3 focus-visible:ring-ring\/45 focus-visible:z-10"/)
  })

  it("a página de docs e o registry o citam", () => {
    expect(lerFonte("src/app/designsystem/docs/card-stack.tsx")).toContain("<CardStack")
    expect(lerFonte("src/app/designsystem/registry.ts")).toMatch(/entry\("card-stack", "Card Stack"/)
  })
})
