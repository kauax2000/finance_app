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
})
