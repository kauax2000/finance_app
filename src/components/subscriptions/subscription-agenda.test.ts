import { createElement as h, isValidElement, type ReactElement, type ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

import { dataComDia } from "@/lib/subscriptions/agenda"
import { lerFonte, semComentarios } from "@/test/fonte"
import type { CreditCard, WorkspaceSubscriptionListRow } from "@/lib/supabase"
import { SubscriptionAgenda } from "./subscription-agenda"
import { SubscriptionRow } from "./subscription-row"

const HOJE = "2026-11-28"

function sub(over: Partial<WorkspaceSubscriptionListRow> = {}): WorkspaceSubscriptionListRow {
  return {
    id: over.name ?? "s",
    workspace_id: "w",
    user_id: "u",
    name: "Sub",
    amount: 10,
    billing_interval: "monthly",
    currency: "BRL",
    start_date: "2026-01-01",
    next_billing_date: "2026-12-02",
    day_of_month: null,
    category_id: null,
    notes: null,
    payment_method: null,
    payment_credit_card_id: null,
    is_active: true,
    kind: "expense",
    created_at: "",
    updated_at: "",
    ...over,
  } as WorkspaceSubscriptionListRow
}

const nada = () => {}
const agenda = (rows: WorkspaceSubscriptionListRow[]) =>
  renderToStaticMarkup(
    h(SubscriptionAgenda, {
      rows,
      cards: [],
      hojeYmd: HOJE,
      ordem: "proxima",
      onOpen: nada,
      onEdit: nada,
      onToggleActive: nada,
      onDelete: nada,
    })
  )

/** O primeiro elemento da árvore (sem renderizar componentes) que casa com `teste`. */
function achar(no: ReactNode, teste: (e: ReactElement<Record<string, unknown>>) => boolean): ReactElement<Record<string, unknown>> | null {
  if (Array.isArray(no)) {
    for (const filho of no) {
      const achado = achar(filho, teste)
      if (achado) return achado
    }
    return null
  }
  if (!isValidElement<Record<string, unknown>>(no)) return null
  if (teste(no)) return no
  return achar(no.props.children as ReactNode, teste)
}

describe("SubscriptionAgenda", () => {
  it("renderiza os grupos na ordem e com soma", () => {
    const html = agenda([
      sub({ name: "Spotify", amount: 21.9, next_billing_date: "2026-11-30" }),
      sub({ name: "Netflix", amount: 55.9, next_billing_date: "2026-12-02" }),
      sub({ name: "ChatGPT Plus", amount: 110, next_billing_date: "2026-12-10" }),
      sub({ name: "Amazon Prime", amount: 166.8, billing_interval: "yearly", next_billing_date: "2027-03-14" }),
      sub({ name: "Academia", amount: 119.9, is_active: false }),
    ])
    const titulos = ["Próximos 7 dias", "Próximos 30 dias", "Mais tarde", "Pausadas"]
    const posicoes = titulos.map((t) => html.indexOf(`>${t}<`))
    expect(posicoes.every((p) => p >= 0)).toBe(true)
    expect([...posicoes].sort((a, b) => a - b)).toEqual(posicoes)

    const seteDias = html.slice(posicoes[0], posicoes[1])
    expect(seteDias).toMatch(/R\$\s77,80/)
  })

  it("sem folhinha", () => {
    const html = agenda([sub({ name: "Netflix", next_billing_date: "2026-11-26" })])
    expect(html).not.toContain('data-slot="date-tile"')
  })

  it("atrasada em destructive", () => {
    const html = agenda([sub({ name: "Netflix", next_billing_date: "2026-11-26" })])
    // A coluna do desktop e a linha do telefone: as duas no vermelho.
    const spans = [...html.matchAll(/<span class="([^"]*)">atrasada há 2 dias</g)].map((m) => m[1].split(" "))
    expect(spans).toHaveLength(2)
    expect(spans.every((c) => c.includes("text-destructive"))).toBe(true)
    expect(spans.filter((c) => c.includes("md:block"))).toHaveLength(1)
  })

  it("receita mostra o selo \"Receita\"", () => {
    const html = agenda([sub({ name: "Salário", kind: "income", amount: 6500 })])
    expect(html).toMatch(/data-slot="badge"[^>]*>Receita</)
    expect(html).toContain("text-income")
  })

  it("a receita fica fora da soma do grupo, e Pausadas não tem soma", () => {
    const html = agenda([
      sub({ name: "Netflix", amount: 55.9, next_billing_date: "2026-11-30" }),
      sub({ name: "Salário", kind: "income", amount: 6500, next_billing_date: "2026-12-01" }),
      sub({ name: "Academia", amount: 119.9, is_active: false }),
    ])
    const pausadas = html.indexOf(">Pausadas<")
    const seteDias = html.slice(html.indexOf(">Próximos 7 dias<"), pausadas)
    const soma = (trecho: string) => trecho.match(/data-slot="page-section-actions"[^>]*>(.*?)<\/div>/)?.[1] ?? null
    expect(soma(seteDias)).toMatch(/R\$\s55,90/)
    const cabecaPausadas = html.slice(html.lastIndexOf('data-slot="page-section-header"', pausadas), html.indexOf('data-slot="card"', pausadas))
    expect(cabecaPausadas).not.toContain("page-section-actions")
  })

  it("pausada fica esmaecida e sem a distância", () => {
    const html = agenda([sub({ name: "Academia", is_active: false, next_billing_date: "2026-12-02" })])
    expect(html).toContain("data-inactive")
    expect(html).not.toContain("em 4 dias")
  })
})

describe("SubscriptionRow", () => {
  it("toque chama onOpen com a assinatura", () => {
    const s = sub({ name: "Netflix", amount: 55.9 })
    const onOpen = vi.fn()
    // O componente não tem hook: chamá-lo devolve a árvore, e o botão dela é a linha.
    const arvore = SubscriptionRow({ subscription: s, cards: [], hojeYmd: HOJE, onOpen })
    const botao = achar(arvore, (e) => e.type === "button")
    expect(botao).not.toBeNull()
    ;(botao!.props.onClick as (e: { defaultPrevented: boolean }) => void)({ defaultPrevented: false })
    expect(onOpen).toHaveBeenCalledWith(s)
  })

  it("o onClick de fora corre antes, e preventDefault segura o onOpen", () => {
    const s = sub({ name: "Netflix" })
    const onOpen = vi.fn()
    const deFora = vi.fn((e: { preventDefault: () => void }) => e.preventDefault())
    const arvore = SubscriptionRow({ subscription: s, cards: [], hojeYmd: HOJE, onOpen, onClick: deFora as never })
    const botao = achar(arvore, (e) => e.type === "button")
    const evento = { defaultPrevented: false, preventDefault() { this.defaultPrevented = true } }
    ;(botao!.props.onClick as (e: typeof evento) => void)(evento)
    expect(deFora).toHaveBeenCalled()
    expect(onOpen).not.toHaveBeenCalled()
  })

  const linha = (over: Partial<WorkspaceSubscriptionListRow> = {}) =>
    renderToStaticMarkup(
      h(SubscriptionRow, {
        subscription: sub({ name: "Netflix", payment_method: "credit_card", payment_credit_card_id: "c1", ...over }),
        cards: [{ id: "c1", name: "Bradesco Visa Infinity", last_four: "3063" } as CreditCard],
        hojeYmd: HOJE,
        onOpen: nada,
      })
    )

  it("colunas fixas", () => {
    const html = linha()
    expect(html).toContain("md:w-28")
    const classes = [...html.matchAll(/class="([^"]*)"/g)].map((m) => m[1].split(" "))
    const colunas = (w: string) => classes.filter((c) => c.includes(w) && c.includes("hidden") && c.includes("md:block"))
    expect(colunas("w-14")).toHaveLength(1)
    expect(colunas("w-36")).toHaveLength(1)
    // A periodicidade só do `lg`: entre 768 e 1023px, com a barra lateral, o nome não caberia.
    const periodicidade = classes.filter((c) => c.includes("w-24") && c.includes("hidden"))
    expect(periodicidade).toHaveLength(1)
    expect(periodicidade[0]).toContain("lg:block")
    expect(periodicidade[0]).not.toContain("md:block")
  })

  it("a distância atrasada cabe na coluna, numa linha só", () => {
    const html = linha({ next_billing_date: "2026-11-16" })
    const desktop = [...html.matchAll(/<span class="([^"]*)">atrasada há 12 dias</g)]
      .map((m) => m[1].split(" "))
      .find((c) => c.includes("md:block"))
    expect(desktop).toContain("w-36")
    expect(desktop).toContain("whitespace-nowrap")
  })

  it("atrasada no telefone mostra só a distância, sem a data", () => {
    const html = linha({ next_billing_date: "2026-11-25" })
    expect(html).toContain("atrasada há 3 dias")
    expect(html).not.toContain(dataComDia("2026-11-25"))
    expect(html).toContain('md:hidden"><span class="text-destructive">atrasada há 3 dias</span></span>')
  })

  it("pausada: esmaecida e sem distância", () => {
    const html = linha({ is_active: false })
    expect(html).toContain("data-inactive")
    expect(html).not.toMatch(/em \d+ dias|amanhã|hoje|atrasada/)
  })

  it("sem data: não quebra, e a célula da data guarda a largura", () => {
    const html = linha({ next_billing_date: null, start_date: null as never })
    expect(html).toMatch(/<span class="[^"]*\bw-14\b[^"]*md:block[^"]*"><\/span>/)
  })

  it("legenda curta no telefone", () => {
    const html = linha()
    expect(html).toContain("Mensal · ••3063")
    expect(html).toContain("qua, 2 dez")
  })

  it("nome trunca", () => {
    expect(linha()).toMatch(/<[^>]*class="[^"]*\btruncate\b[^"]*"[^>]*>Netflix</)
    // O título não passa do conteúdo: sem o teto, o nome longo invadia a coluna da distância.
    expect(linha()).toMatch(/data-slot="item-title" class="[^"]*\bmax-w-full\b/)
  })

  it("o nome acessível da linha é nome, valor e distância", () => {
    const html = renderToStaticMarkup(
      h(SubscriptionRow, { subscription: sub({ name: "Netflix", amount: 55.9 }), cards: [], hojeYmd: HOJE, onOpen: nada })
    )
    expect(html).toMatch(/<button[^>]*aria-label="Netflix, R\$\s55,90, em 4 dias"/)
  })
})

describe("ordem da agenda", () => {
  it("o Ordenar é o MenuDeOrdem de Categorias, com os sentidos de cada critério", () => {
    const t = semComentarios(lerFonte("src/components/subscriptions/subscriptions-toolbar.tsx"))
    expect(t).toContain("<MenuDeOrdem")
    expect(t).not.toContain("DropdownMenu")
    for (const s of ["Mais perto primeiro", "Mais longe primeiro", "A → Z", "Z → A", "Maior primeiro", "Menor primeiro"]) expect(t).toContain(`"${s}"`)
    expect(t).toContain("<FieldLegend>Sentido</FieldLegend>")
  })
  it("a tela passa o sentido à agenda, e trocar o critério volta ao de partida", () => {
    const p = semComentarios(lerFonte("src/app/(app)/subscriptions/page-client.tsx"))
    expect(p).toContain("invertida={invertida}")
    expect(p).toMatch(/setInvertida\(false\)\s*setEstado\(\{ ordem \}\)/)
  })
})

describe("cabeçalho", () => {
  it("sem Exportar CSV nem ⋯: só Nova assinatura", () => {
    const p = semComentarios(lerFonte("src/app/(app)/subscriptions/page-client.tsx"))
    expect(p).not.toContain("Exportar CSV")
    expect(p).not.toContain("EllipsisHorizontalIcon")
    expect(p).not.toContain("downloadCsv")
  })
})

describe("formulário", () => {
  it("o tipo mora no cabeçalho fixo, como no lançamento, nas duas superfícies", () => {
    const s = semComentarios(lerFonte("src/components/subscriptions/subscription-form-surface.tsx"))
    expect(s.match(/\{segmento\}\s*<\/DialogHeader>/g)).toHaveLength(2)
    const f = semComentarios(lerFonte("src/components/subscriptions/subscription-form-fields.tsx"))
    const corpo = f.slice(0, f.indexOf("export function SubscriptionFormKindSegment"))
    expect(corpo).not.toContain("<TransactionFormTypeSegment")
  })
})

describe("grade de cartões", () => {
  const html = (ordem: "criacao" | "proxima" | "nome" | "valor") =>
    renderToStaticMarkup(
      h(SubscriptionAgenda, {
        rows: [sub({ name: "A" }), sub({ name: "B" }), sub({ name: "C" })],
        cards: [],
        hojeYmd: HOJE,
        ordem,
        onOpen: nada,
        onEdit: nada,
        onToggleActive: nada,
        onDelete: nada,
      })
    )
  it("criação, nome e valor: um cartão por assinatura numa grade, sem linhas", () => {
    for (const o of ["criacao", "nome", "valor"] as const) {
      const out = html(o)
      expect(out).toContain("lg:grid-cols-3")
      expect(out.match(/data-slot="card"/g)).toHaveLength(3)
      expect(out).not.toContain('data-slot="item"')
    }
  })
  it("próxima cobrança segue em grupos de linhas, sem a grade", () => {
    const out = html("proxima")
    expect(out).not.toContain("lg:grid-cols-3")
    expect(out).toContain('data-slot="item"')
    expect(out).toContain("Próximos 7 dias")
  })
  it("o gatilho do menu de contexto do cartão se desliga no telefone", () => {
    const a = semComentarios(lerFonte("src/components/subscriptions/subscription-agenda.tsx"))
    expect(a).toContain("useIsMobile()")
    expect(a).toContain("disabled={desligado}")
    expect(a).toContain("telefone")
  })
  it("o esqueleto mostra a grade", () => {
    expect(lerFonte("src/components/subscriptions/subscriptions-page-skeleton.tsx")).toContain("lg:grid-cols-3")
  })
})
