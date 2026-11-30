import { join } from "node:path"
import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { arquivosTsx, lerFonte, semComentarios } from "@/test/fonte"
import { esperarSemClasseMontada } from "@/test/regras"

import { cn } from "@/lib/utils"
import { Item, ItemGroup, ItemGroupLabel, ItemLink, ItemMedia, ItemTitle, itemVariants } from "./item"

/** As versões do `Item`. */

describe("Item", () => {
  it("a linha rente tem o recuo da tira do cartão, e vence o do degrau", () => {
    const classes = cn(itemVariants({ variant: "flush", size: "md" })).split(/\s+/)
    expect(classes).toContain("px-4")
    expect(classes).toContain("py-3")
    expect(classes).not.toContain("px-3")
    expect(classes).toContain("rounded-none")
  })

  it("o título não passa do conteúdo, para o texto longo cortar", () => {
    const html = renderToStaticMarkup(h(ItemTitle, {}, "Plano de saúde Temaki"))
    const classes = html.match(/class="([^"]*)"/)?.[1].split(" ") ?? []
    expect(classes).toContain("max-w-full")
    expect(classes).toContain("w-fit")
  })

  it("a selecionada é aria-current, com o contorno do cartão de escolha", () => {
    const html = renderToStaticMarkup(h(Item, { selected: true }))
    expect(html).toContain('aria-current="true"')
    expect(cn(itemVariants({ variant: "outline", selected: true }))).toContain("border-primary-accent/60")
  })

  it("o tom warning pinta a superfície e o título, sem contorno nem aria-current", () => {
    const html = renderToStaticMarkup(h(Item, { tone: "warning" }))
    expect(html).toContain('data-tone="warning"')
    expect(html).not.toContain("aria-current")
    const classes = cn(itemVariants({ variant: "flush", tone: "warning" }))
    expect(classes).toContain("bg-warning/15")
    expect(classes).toContain("[&_[data-slot=item-title]]:text-warning-muted-foreground")
    expect(classes).toContain("[&_[data-slot=item-title]]:font-semibold")
    expect(classes).not.toContain("border-primary-accent")
    expect(renderToStaticMarkup(h(Item, {}))).not.toContain("data-tone")
  })

  it("a inativa esmaece os filhos, não a linha, e se marca", () => {
    const html = renderToStaticMarkup(h(Item, { inactive: true }))
    expect(html).toContain('data-inactive="true"')
    const classes = cn(itemVariants({ variant: "flush", inactive: true })).split(/\s+/)
    expect(classes).toContain("*:opacity-80")
    expect(classes).not.toContain("opacity-80")
    expect(renderToStaticMarkup(h(Item, {}))).not.toContain("data-inactive")
  })

  it("só quebra com faixa, e alinha à esquerda de fábrica", () => {
    const base = itemVariants({})
    expect(base).toContain("flex-nowrap")
    expect(base).toContain("has-[>[data-slot=item-footer]]:flex-wrap")
    expect(base).toContain("text-start")
  })

  it("nenhuma tela desliga a quebra nem alinha à esquerda à mão", () => {
    const culpados = arquivosTsx(join(process.cwd(), "src"))
      .filter((c) => !c.includes("components/ui/"))
      .filter((c) =>
        [...lerFonte(c).matchAll(/<Item\b[^>]*className=(?:"[^"]*"|\{[^}]*\})/g)].some((m) =>
          /\b(flex-nowrap|text-left)\b/.test(m[0])
        )
      )
    expect(culpados).toEqual([])
  })
})

/** As três peças do painel de notificações (rodada 307). */
describe("Item · ladrilho, link esticado e rótulo de grupo", () => {
  const CODIGO = semComentarios(lerFonte("src/components/ui/item.tsx"))

  it("o ladrilho de tom escreve as classes por extenso", () => {
    expect(CODIGO).toContain("tile:")
    for (const t of [
      "bg-info-muted",
      "bg-warning/15",
      "bg-destructive-muted",
      "text-info-muted-foreground",
      "text-warning-muted-foreground",
      "text-destructive-muted-foreground",
    ])
      expect(CODIGO).toContain(t)
    esperarSemClasseMontada(CODIGO)
  })

  it("o ladrilho é um círculo com o tom pedido, e neutro por padrão", () => {
    const aviso = renderToStaticMarkup(h(ItemMedia, { variant: "tile", tone: "warning" }))
    expect(aviso).toContain('data-variant="tile"')
    expect(aviso).toContain("bg-warning-muted")
    expect(aviso).toContain("rounded-full")
    const neutro = renderToStaticMarkup(h(ItemMedia, { variant: "tile" }))
    expect(neutro).toContain("bg-(--item-tile-surface,var(--color-muted))")
    expect(neutro).not.toContain("bg-warning-muted")
    // O tom é do ladrilho: no ícone solto ele não pinta nada.
    expect(renderToStaticMarkup(h(ItemMedia, { variant: "icon", tone: "warning" }))).not.toContain("bg-warning-muted")
  })

  it("o link esticado é um botão de verdade, e o Item responde a ele", () => {
    const botao = renderToStaticMarkup(h(ItemLink, null, "Fatura fecha amanhã"))
    expect(botao).toContain('data-slot="item-link"')
    expect(botao).toContain('type="button"')
    expect(botao).toContain("after:inset-0")
    const link = renderToStaticMarkup(h(ItemLink, { asChild: true }, h("a", { href: "/x" }, "Ver")))
    expect(link).toContain("<a")
    expect(link).not.toContain("type=")
    const linha = itemVariants({})
    expect(linha).toContain("has-[[data-slot=item-link]]:relative")
    // As ações sobem só dentro da linha: sem `isolate`, o `z-10` delas empatava
    // com o do rótulo preso e passava por cima dele ao rolar.
    expect(linha).toContain("has-[[data-slot=item-link]]:isolate")
    expect(linha).toContain("has-[[data-slot=item-link]:focus-visible]:ring-3")
    expect(linha).toContain("has-[[data-slot=item-link]]:[&_[data-slot=item-actions]]:z-10")
  })

  it("o rótulo de grupo é sobrancelha, e com sticky gruda com o fundo da superfície", () => {
    const solto = renderToStaticMarkup(h(ItemGroupLabel, null, "Hoje"))
    expect(solto).toContain('data-slot="item-group-label"')
    expect(solto).toContain("text-muted-foreground")
    expect(solto).not.toContain("sticky")
    const preso = renderToStaticMarkup(h(ItemGroupLabel, { sticky: true }, "Hoje"))
    expect(preso).toContain("sticky")
    // Grudado é vidro, não faixa chapada: transparente com o borrão da casa.
    expect(preso).toContain("bg-(--item-group-label-surface,transparent) glass-surface")
    expect(preso).not.toContain("var(--color-popover)")
    // Grudado, ele é a borda do rolável: a dissolução de cima se recolhe por ele.
    expect(preso).toContain("data-scroll-fade-head")
    expect(solto).not.toContain("data-scroll-fade-head")
  })
})

/**
 * A escada do `Item`, trancada. O defeito: `size` tinha `default` e `sm` com a mesma string
 * (`gap-2.5 px-3 py-2.5`), dois nomes para uma medida. A asserção que vale (nenhum par de
 * degraus produz a mesma string) mora em `escadas.test.ts`.
 */
const DEGRAUS = ["sm", "md", "lg"] as const

describe("escada do Item", () => {
  it("1. tem exatamente os três degraus do sistema, e `md` é o padrão", () => {
    const padrao = itemVariants({ variant: "plain" })
    expect(padrao).toBe(itemVariants({ size: "md", variant: "plain" }))

    // `default` e `xs` saíram do tipo e quem os pega é o `tsc`; este teste garante que o padrão
    // continua `md`.
    for (const size of DEGRAUS) {
      expect(itemVariants({ size, variant: "plain" })).toBeTruthy()
    }
  })

  it("4. o `Item` não declara altura — uma linha de lista cresce com o conteúdo", () => {
    for (const size of DEGRAUS) {
      const classes = itemVariants({ size, variant: "plain" })
      expect(classes).not.toMatch(/(?:^|\s)h-\d/)
      expect(classes).not.toMatch(/(?:^|\s)h-\[/)
    }
  })

  it("5. `interactive` traz hover, o par de toque e o alvo de dedo", () => {
    const ligado = itemVariants({ interactive: true, variant: "plain" })
    expect(ligado).toContain("hover:bg-muted")
    // O par `active:` é o que faz a resposta existir no telefone: o `hover:`
    // compila dentro de `@media (hover: hover)`.
    expect(ligado).toContain("active:bg-muted")
    expect(ligado).toContain("pointer-coarse:min-h-11")
    expect(ligado).toContain("focus-visible:ring-3")

    const desligado = itemVariants({ interactive: false, variant: "plain" })
    expect(desligado).not.toContain("hover:bg-muted")
  })

  it("6. aceso, o ladrilho de dentro troca de superfície pela variável, e não some no realce", () => {
    const ligado = itemVariants({ interactive: true, variant: "plain" })
    expect(ligado).toContain("hover:[--item-tile-surface:var(--color-card)]")
    expect(ligado).toContain("active:[--item-tile-surface:var(--color-card)]")
    expect(itemVariants({ interactive: false, variant: "plain" })).not.toContain("--item-tile-surface")
  })
})

describe("ItemMedia tile success", () => {
  it("o tom de boa notícia pinta a superfície -muted (soft) e a cor cheia (vivid)", () => {
    const soft = renderToStaticMarkup(h(ItemMedia, { variant: "tile", tone: "success" }))
    expect(soft).toContain("bg-success-muted")
    expect(soft).toContain('data-tone="success"')
    const vivid = renderToStaticMarkup(h(ItemMedia, { variant: "tile", tone: "success", tint: "vivid" }))
    expect(vivid).toContain("bg-success")
    expect(vivid).toContain("text-success-foreground")
  })
})

describe("ItemMedia square", () => {
  it("o quadrado tem 36, rounded-row e bg-muted; o tracejado troca o fundo pelo fio", () => {
    const cheio = renderToStaticMarkup(h(ItemMedia, { variant: "square" }))
    expect(cheio).toContain("size-9")
    expect(cheio).toContain("rounded-row")
    expect(cheio).toContain("bg-(--item-tile-surface,var(--color-muted))")
    expect(cheio).not.toContain("data-dashed")
    const tracejado = renderToStaticMarkup(h(ItemMedia, { variant: "square", dashed: true }))
    expect(tracejado).toContain("border-dashed")
    expect(tracejado).toContain('data-dashed="true"')
    expect(tracejado).not.toContain("bg-(--item-tile-surface")
  })

  it("o quadrado fica no meio da linha de duas linhas de texto, sem o pendurado do ícone pequeno", () => {
    const html = renderToStaticMarkup(h(ItemMedia, { variant: "square" }))
    expect(html).toContain("group-has-data-[slot=item-description]/item:self-center")
    expect(html).toContain("group-has-data-[slot=item-description]/item:translate-y-0")
    expect(html).not.toContain("group-has-data-[slot=item-description]/item:self-start")
    expect(html).not.toContain("group-has-data-[slot=item-description]/item:translate-y-0.5")
  })

  it("dashed não faz nada fora do square", () => {
    const html = renderToStaticMarkup(h(ItemMedia, { variant: "tile", dashed: true }))
    expect(html).not.toContain("border-dashed")
    expect(html).not.toContain("data-dashed")
  })
})

describe("ItemGroup divided: o fio é só o de entre as linhas", () => {
  const html = renderToStaticMarkup(h(ItemGroup, { variant: "divided" })).replaceAll("&amp;", "&").replaceAll("&gt;", ">")
  it("a linha não guarda borda transparente em cima nem dos lados, e a última não tem fio", () => {
    // Com a borda de 1px nos quatro lados, o fio de baixo entrava na caixa e o de cima não:
    // o ladrilho centrado na caixa ficava 1px mais perto do fio de baixo (30/11/2026).
    expect(html).toContain("[&>[data-slot=item]:not([aria-current=true])]:border-x-0")
    expect(html).toContain("[&>[data-slot=item]:not([aria-current=true])]:border-t-0")
    expect(html).toContain("[&>[data-slot=item]:last-child:not([aria-current=true])]:border-b-0")
  })
  it("o realce para antes do fio: os dois fios da linha acesa ficam sobre o cartão", () => {
    // O fundo pintava por baixo do próprio fio (que seguia à vista) e encostava no da linha de
    // cima (que sumia no cinza).
    expect(html).toContain("[&>[data-slot=item]]:bg-clip-padding")
  })
})
