import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { SidebarToggleIcon } from "@/components/icons/sidebar-toggle-icon"
import { lerFonte, semComentarios } from "@/test/fonte"

describe("SidebarToggleIcon", () => {
  it("a barrinha é um retângulo só, larga aberta e estreita recolhida", () => {
    const aberta = renderToStaticMarkup(h(SidebarToggleIcon))
    const recolhida = renderToStaticMarkup(h(SidebarToggleIcon, { aberta: false }))
    expect(aberta.match(/<rect/g)).toHaveLength(1)
    expect(aberta).toContain("width:3.5")
    expect(recolhida).toContain("width:2")
    expect(recolhida).toContain('data-state="closed"')
  })

  it("anda na mola da casa e para com movimento reduzido", () => {
    const fonte = lerFonte("src/components/icons/sidebar-toggle-icon.tsx")
    expect(fonte).toContain("duration-(--duration-spring) ease-(--ease-spring)")
    expect(fonte).toContain("motion-reduce:transition-none")
  })

  it("o gatilho da barra lateral passa o estado", () => {
    const fonte = semComentarios(lerFonte("src/components/ui/sidebar.tsx"))
    expect(fonte).toContain("<SidebarToggleIcon aberta={aberta} />")
    expect(fonte.match(/<SidebarToggleIcon aberta=\{state === "expanded"\} \/>/g)).toHaveLength(2)
  })
})
