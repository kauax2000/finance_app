import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { lerFonte } from "@/test/fonte"

import { Combobox, ComboboxField, ComboboxTextField } from "./combobox"

/** Texto livre controlado do `Combobox variant="input"` (o campo Nome do cartão). */

const CODIGO = lerFonte("src/components/ui/combobox.tsx")

describe("o texto livre controlado do Combobox variant=input", () => {
  it("mostra o inputValue de quem chama, mesmo sem linha correspondente", () => {
    const html = renderToStaticMarkup(
      h(
        Combobox,
        {
          variant: "input",
          inputValue: "Meu cartão",
          onInputValueChange: () => {},
          children: h(ComboboxField, null, h(ComboboxTextField, { id: "t" })),
        }
      )
    )
    expect(html).toContain('value="Meu cartão"')
  })

  it("o texto controlado nasce de inputValue e sai por onInputValueChange, sem estado interno quando controlado", () => {
    expect(CODIGO).toContain("props.inputValue")
    expect(CODIGO).toContain("onInputValueChange")
    expect(CODIGO).toMatch(/if \(!textoControlado\) setTextoInterno\(/)
  })

  it("o × continua limpando o texto, pelo mesmo setter", () => {
    expect(CODIGO).toMatch(/clear: \(\) => \{\s*commit\(\[\]\)\s*if \(variant === "input"\) setInputText\(""\)/)
  })

  it("shouldFilter chega à raiz do cmdk e o Enter só escolhe depois das setas (opt-in)", () => {
    expect(CODIGO).toContain("shouldFilter={props.shouldFilter}")
    expect(CODIGO).toContain("enterEscolheSoDepoisDeSetas")
    expect(CODIGO).toContain("e.preventDefault()")
    // O destaque do cmdk nasce vazio depois de digitar: a 1ª seta cai na linha 1.
    expect(CODIGO).toContain("nenhuma-")
  })

  it("no diálogo, a lista do variant=input rola: o painel para a roda e o toque antes da trava do documento", () => {
    // O react-remove-scroll do Dialog ouve wheel/touchmove no `document`, na
    // subida (sem capture); o React despacha o portal no `body`, antes dele.
    const painel = CODIGO.slice(CODIGO.indexOf("function ComboboxContent"))
    const doInput = painel.slice(0, painel.indexOf("  return (\n    // Uma placa só"))
    expect(doInput).toContain("onWheel={(e) => e.stopPropagation()}")
    expect(doInput).toContain("onTouchMove={(e) => e.stopPropagation()}")
    // E o painel segue não modal: a trava de foco roubaria o campo.
    expect(CODIGO).toContain('modal={variant === "input" ? false :')
  })

  it("só o ponteiro na lista arma o Enter, e o Enter do IME não fecha o painel", () => {
    const painel = CODIGO.slice(CODIGO.indexOf("function ComboboxContent"))
    expect(painel).toContain("onPointerMoveCapture={dirigiuALista}")
    expect(CODIGO).toMatch(/dirigiuALista: \(\) => \{\s*andouPelaLista\.current = true/)
    // A raiz do cmdk envolve o campo: ali o ponteiro sobre o campo contaria.
    expect(CODIGO.slice(0, CODIGO.indexOf("function ComboboxContent"))).not.toContain("onPointerMoveCapture")
    expect(CODIGO).toContain("if (e.nativeEvent.isComposing) return")
  })
})
