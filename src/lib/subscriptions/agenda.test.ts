import { describe, expect, it } from "vitest"
import { currencyBRL } from "@/lib/formatters"
import { paymentMethodLabel } from "@/lib/payment-methods"
import type { CreditCard, WorkspaceSubscriptionListRow } from "@/lib/supabase"
import {
  agruparAssinaturas,
  dataComDia,
  dataCurta,
  dataDaCobranca,
  faltasDaAssinatura,
  fraseDaFalta,
  distanciaDaCobranca,
  escreverEstadoDaTela,
  filtrarAssinaturas,
  legendaCurta,
  lerEstadoDaTela,
  mudancaDePreco,
  resumoDoPago,
  rotulosDasBarras,
  subValido,
  sufixoDaPeriodicidade,
  textoDaData,
  textoDaPeriodicidade,
  resumoDaRecorrencia,
} from "./agenda"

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

function card(over: Partial<CreditCard>): CreditCard {
  return { name: "Cartão", last_four: "0000", ...over } as CreditCard
}

describe("dataDaCobranca", () => {
  it("usa next_billing_date", () => expect(dataDaCobranca(sub({ next_billing_date: "2026-12-02" }))).toBe("2026-12-02"))
  it("cai para start_date", () => expect(dataDaCobranca(sub({ next_billing_date: null, start_date: "2026-12-05" }))).toBe("2026-12-05"))
  it("ilegível é null", () => expect(dataDaCobranca(sub({ next_billing_date: null, start_date: "" }))).toBeNull())
})

describe("distanciaDaCobranca", () => {
  it.each([
    ["2026-11-28", "hoje", "perto"],
    ["2026-11-29", "amanhã", "perto"],
    ["2026-12-02", "em 4 dias", "perto"],
    ["2026-12-03", "em 5 dias", "neutro"],
    ["2027-03-14", "em 3 meses", "neutro"],
    ["2026-11-27", "atrasada há 1 dia", "atrasada"],
    ["2026-11-26", "atrasada há 2 dias", "atrasada"],
    ["2027-01-05", "em 1 mês", "neutro"],
  ])("%s → %s", (ymd, texto, tom) => expect(distanciaDaCobranca(ymd, HOJE)).toEqual({ texto, tom }))
  it("sem data", () => expect(distanciaDaCobranca(null, HOJE)).toEqual({ texto: "", tom: "neutro" }))
})

describe("textoDaPeriodicidade", () => {
  it("mensal", () => expect(textoDaPeriodicidade(sub({ billing_interval: "monthly", next_billing_date: "2026-12-02" }))).toBe("Mensal, todo dia 2"))
  it("bimestral", () => expect(textoDaPeriodicidade(sub({ billing_interval: "bimonthly", next_billing_date: "2026-12-15" }))).toBe("Bimestral, todo dia 15"))
  it("semanal", () => expect(textoDaPeriodicidade(sub({ billing_interval: "weekly", next_billing_date: "2026-12-02" }))).toBe("Semanal, toda quarta"))
  it("anual", () => expect(textoDaPeriodicidade(sub({ billing_interval: "yearly", next_billing_date: "2027-03-14" }))).toBe("Anual, todo 14 de março"))
})

describe("filtrarAssinaturas", () => {
  const rows = [sub({ name: "Netflix" }), sub({ name: "Academia" }), sub({ name: "Salário", kind: "income" })]
  const nomes = (tipo: "todas" | "despesa" | "receita") => filtrarAssinaturas(rows, { tipo }).map((r) => r.name)
  it("tipo receita só income; despesa só expense; todas tudo", () => {
    expect(nomes("receita")).toEqual(["Salário"])
    expect(nomes("despesa")).toEqual(["Netflix", "Academia"])
    expect(nomes("todas")).toHaveLength(3)
  })
})

describe("agruparAssinaturas", () => {
  const ids = (g: ReturnType<typeof agruparAssinaturas>) => g.map((x) => [x.id, x.itens.map((i) => i.name)])
  const base = [
    sub({ name: "atrasada", next_billing_date: "2026-11-26" }),
    sub({ name: "d7", next_billing_date: "2026-12-05" }),
    sub({ name: "d8", next_billing_date: "2026-12-06" }),
    sub({ name: "d30", next_billing_date: "2026-12-28" }),
    sub({ name: "d31", next_billing_date: "2026-12-29" }),
    sub({ name: "pausada", next_billing_date: "2026-12-01", is_active: false }),
  ]
  it("cortes de 7 e 30 dias, atrasada no topo, pausadas no fim", () => {
    expect(ids(agruparAssinaturas(base, HOJE, "proxima"))).toEqual([
      ["7dias", ["atrasada", "d7"]],
      ["30dias", ["d8", "d30"]],
      ["depois", ["d31"]],
      ["pausadas", ["pausada"]],
    ])
  })
  it("grupo vazio some", () => {
    const g = agruparAssinaturas([sub({ name: "a", next_billing_date: "2026-12-29" })], HOJE, "proxima")
    expect(g.map((x) => x.id)).toEqual(["depois"])
  })
  it("empate de data ordena por nome pt-BR", () => {
    const g = agruparAssinaturas([sub({ name: "Zeta" }), sub({ name: "Água" })], HOJE, "proxima")
    expect(g[0].itens.map((i) => i.name)).toEqual(["Água", "Zeta"])
  })
  it("soma conta só despesa; pausadas sem soma", () => {
    const g = agruparAssinaturas(
      [
        sub({ name: "a", amount: 21.9 }),
        sub({ name: "b", amount: 55.9 }),
        sub({ name: "c", amount: 6500, kind: "income" }),
        sub({ name: "p", amount: 9, is_active: false }),
      ],
      HOJE,
      "proxima"
    )
    expect(g.find((x) => x.id === "7dias")?.soma).toBe(77.8)
    expect(g.find((x) => x.id === "pausadas")?.soma).toBeNull()
  })
  it("ordem nome: um grupo 'todas' A–Z com pausadas no fim, soma null", () => {
    const g = agruparAssinaturas(
      [sub({ name: "Zeta" }), sub({ name: "Beta", is_active: false }), sub({ name: "Água" })],
      HOJE,
      "nome"
    )
    expect(g).toHaveLength(1)
    expect(g[0]).toMatchObject({ id: "todas", titulo: "Assinaturas", soma: null })
    expect(g[0].itens.map((i) => i.name)).toEqual(["Água", "Zeta", "Beta"])
  })
  it("ordem valor: maior primeiro, pausadas no fim, soma null", () => {
    const g = agruparAssinaturas(
      [sub({ name: "a", amount: 10 }), sub({ name: "b", amount: 99, is_active: false }), sub({ name: "c", amount: 50 })],
      HOJE,
      "valor"
    )
    expect(g[0].soma).toBeNull()
    expect(g[0].itens.map((i) => i.name)).toEqual(["c", "a", "b"])
  })
  it("invertida: próxima cobrança mais longe primeiro, sem data no fim, pausadas no fim", () => {
    const g = agruparAssinaturas(
      [...base, sub({ name: "sem", next_billing_date: null, start_date: "" })],
      HOJE,
      "proxima",
      true
    )
    expect(ids(g)).toEqual([
      ["depois", ["d31", "sem"]],
      ["30dias", ["d30", "d8"]],
      ["7dias", ["d7", "atrasada"]],
      ["pausadas", ["pausada"]],
    ])
  })
  it("invertida: nome Z–A e valor menor primeiro, pausadas no fim", () => {
    const rows = [sub({ name: "Zeta", amount: 50 }), sub({ name: "Beta", amount: 99, is_active: false }), sub({ name: "Água", amount: 10 })]
    expect(agruparAssinaturas(rows, HOJE, "nome", true)[0].itens.map((i) => i.name)).toEqual(["Zeta", "Água", "Beta"])
    expect(agruparAssinaturas(rows, HOJE, "valor", true)[0].itens.map((i) => i.name)).toEqual(["Água", "Zeta", "Beta"])
  })
  it("criação: um grupo só, da mais antiga à mais nova, pausadas no fim", () => {
    const rows = [
      sub({ name: "b", created_at: "2026-03-01T00:00:00Z" }),
      sub({ name: "p", created_at: "2026-01-01T00:00:00Z", is_active: false }),
      sub({ name: "a", created_at: "2026-01-15T00:00:00Z" }),
    ]
    const g = agruparAssinaturas(rows, HOJE, "criacao")
    expect(g).toHaveLength(1)
    expect(g[0]).toMatchObject({ id: "todas", soma: null })
    expect(g[0].itens.map((i) => i.name)).toEqual(["a", "b", "p"])
    expect(agruparAssinaturas(rows, HOJE, "criacao", true)[0].itens.map((i) => i.name)).toEqual(["b", "a", "p"])
  })
  it("sem data vai para 'depois'", () => {
    const g = agruparAssinaturas([sub({ name: "x", next_billing_date: null, start_date: "" })], HOJE, "proxima")
    expect(ids(g)).toEqual([["depois", ["x"]]])
  })
})

describe("mudancaDePreco", () => {
  const subiu = `Subiu ${currencyBRL(6)} em setembro`
  const caiu = `Caiu ${currencyBRL(6)} em setembro`
  it("acha a mudança mais recente", () => expect(mudancaDePreco([{ amount: 55.9, date: "2026-11-02" }, { amount: 55.9, date: "2026-09-02" }, { amount: 49.9, date: "2026-08-02" }])).toBe(subiu))
  it("preço sempre igual é null", () => expect(mudancaDePreco([{ amount: 55.9, date: "2026-11-02" }, { amount: 55.9, date: "2026-10-02" }])).toBeNull())
  it("subiu na última", () => expect(mudancaDePreco([{ amount: 49.9, date: "2026-08-02" }, { amount: 55.9, date: "2026-09-02" }])).toBe(subiu))
  it("caiu na última", () => expect(mudancaDePreco([{ amount: 55.9, date: "2026-08-02" }, { amount: 49.9, date: "2026-09-02" }])).toBe(caiu))
  it("vazio ou uma cobrança", () => {
    expect(mudancaDePreco([])).toBeNull()
    expect(mudancaDePreco([{ amount: 1, date: "2026-08-02" }])).toBeNull()
  })
})

describe("resumoDoPago", () => {
  it("soma e conta", () => expect(resumoDoPago([{ amount: 55.9, date: "2026-11-02" }, { amount: 49.9, date: "2026-10-02" }])).toEqual({ total: 105.8, quantidade: 2 }))
  it("vazio é null", () => expect(resumoDoPago([])).toBeNull())
})

describe("estado da tela na URL", () => {
  it("lê padrões: a ordem de criação", () => expect(lerEstadoDaTela(new URLSearchParams(""))).toEqual({ tipo: "todas", ordem: "criacao", sub: null }))
  it("lê a próxima cobrança pela URL", () => expect(lerEstadoDaTela(new URLSearchParams("ordem=proxima")).ordem).toBe("proxima"))
  it("escreve a próxima cobrança, que não é mais o padrão", () => expect(escreverEstadoDaTela(new URLSearchParams(""), { ordem: "proxima" }).toString()).toBe("ordem=proxima"))
  it("criação é o padrão e sai da URL", () => expect(escreverEstadoDaTela(new URLSearchParams("ordem=nome"), { ordem: "criacao" }).toString()).toBe(""))
  it("lê valores", () => expect(lerEstadoDaTela(new URLSearchParams("tipo=receita&ordem=valor&sub=abc"))).toEqual({ tipo: "receita", ordem: "valor", sub: "abc" }))
  it("valor inválido cai no padrão", () => expect(lerEstadoDaTela(new URLSearchParams("tipo=x&ordem=y"))).toMatchObject({ tipo: "todas", ordem: "criacao" }))
  it("escreve e limpa padrão, mantém new", () => expect(escreverEstadoDaTela(new URLSearchParams("new=1&tipo=receita"), { tipo: "todas", ordem: "nome" }).toString()).toBe("new=1&ordem=nome"))
  it("sub inexistente é null", () => expect(subValido("zzz", [sub({ id: "a" })])).toBeNull())
  it("sub existente passa", () => expect(subValido("a", [sub({ id: "a" })])).toBe("a"))
})

describe("detalhe", () => {
  it("textoDaData: dia da semana, dia e mês curto", () => expect(textoDaData("2026-12-02")).toBe("quarta, 2 dez"))
  it("sufixoDaPeriodicidade", () => {
    expect(sufixoDaPeriodicidade("monthly")).toBe("/mês")
    expect(sufixoDaPeriodicidade("bimonthly")).toBe("/bimestre")
    expect(sufixoDaPeriodicidade("yearly")).toBe("/ano")
    expect(sufixoDaPeriodicidade("weekly")).toBe("/semana")
  })
  it("rotulosDasBarras: mês; com mês repetido, mês/ano; depois dia/mês", () => {
    expect(rotulosDasBarras(["2026-10-02", "2026-11-02"])).toEqual(["out", "nov"])
    expect(rotulosDasBarras(["2024-12-02", "2025-12-02"])).toEqual(["dez/24", "dez/25"])
    expect(rotulosDasBarras(["2026-11-18", "2026-11-25"])).toEqual(["18/11", "25/11"])
  })
  it("rotulosDasBarras: duas cobranças no mesmo dia dão chaves distintas com o mesmo texto", () => {
    const r = rotulosDasBarras(["2026-10-02", "2026-11-02", "2026-11-02"])
    expect(new Set(r).size).toBe(3)
    expect(r.map((x) => x.replace(/\u200b/g, ""))).toEqual(["02/10", "02/11", "02/11"])
  })
})

describe("textos curtos da linha", () => {
  it("dataCurta", () => { expect(dataCurta("2026-12-02")).toBe("2 dez"); expect(dataCurta(null)).toBe(""); expect(dataCurta("x")).toBe("") })
  it("dataComDia", () => { expect(dataComDia("2026-12-02")).toBe("qua, 2 dez"); expect(dataComDia("2026-11-29")).toBe("dom, 29 nov"); expect(dataComDia(null)).toBe("") })
  it("legendaCurta com cartão", () => expect(legendaCurta(sub({ billing_interval: "monthly", payment_method: "credit_card", payment_credit_card_id: "c1" }), [card({ id: "c1", name: "Bradesco Visa Infinity", last_four: "3063" })])).toBe("Mensal · ••3063"))
  it("legendaCurta sem cartão", () => expect(legendaCurta(sub({ billing_interval: "monthly", payment_method: "pix" }), [])).toBe(`Mensal · ${paymentMethodLabel("pix")}`))
  it("legendaCurta ignora cartão velho fora do crédito", () => expect(legendaCurta(sub({ billing_interval: "monthly", payment_method: "pix", payment_credit_card_id: "c1" }), [card({ id: "c1", last_four: "3063" })])).toBe(`Mensal · ${paymentMethodLabel("pix")}`))
  it("legendaCurta sem forma", () => expect(legendaCurta(sub({ billing_interval: "yearly", payment_method: null }), [])).toBe("Anual"))
})

describe("resumoDaRecorrencia", () => {
  it("mensal: o dia e as três primeiras datas", () => {
    expect(resumoDaRecorrencia("monthly", "2026-12-02", "expense")).toEqual({
      frase: "Cobra todo dia 2",
      datas: ["2 dez", "2 jan", "2 fev"],
    })
  })
  it("trimestral, com o verbo da receita", () => {
    expect(resumoDaRecorrencia("quarterly", "2026-12-02", "income")).toEqual({
      frase: "Entra todo dia 2, a cada 3 meses",
      datas: ["2 dez", "2 mar", "2 jun"],
    })
  })
  it("dia 31 fica no último dia do mês curto e volta ao 31", () => {
    expect(resumoDaRecorrencia("monthly", "2027-01-31", "expense")?.datas).toEqual(["31 jan", "28 fev", "31 mar"])
  })
  it("bimestral, semestral e anual", () => {
    expect(resumoDaRecorrencia("bimonthly", "2026-12-02", "expense")?.frase).toBe("Cobra todo dia 2, a cada 2 meses")
    expect(resumoDaRecorrencia("semiannual", "2026-12-02", "expense")?.datas).toEqual(["2 dez", "2 jun", "2 dez"])
    expect(resumoDaRecorrencia("yearly", "2026-12-02", "expense")).toEqual({
      frase: "Cobra todo 2 de dezembro",
      datas: ["2 dez 2026", "2 dez 2027", "2 dez 2028"],
    })
  })
  it("semanal e quinzenal pelo dia da semana", () => {
    expect(resumoDaRecorrencia("weekly", "2026-12-02", "expense")).toEqual({
      frase: "Cobra toda quarta",
      datas: ["2 dez", "9 dez", "16 dez"],
    })
    expect(resumoDaRecorrencia("biweekly", "2026-12-05", "expense")?.frase).toBe("Cobra a cada 2 semanas, aos sábados")
  })
  it("sem data, nada", () => {
    expect(resumoDaRecorrencia("monthly", "", "expense")).toBeNull()
  })
})

describe("faltasDaAssinatura", () => {
  const c = (...d: string[]) => d.map((date) => ({ amount: 10, date }))
  const mensal = sub({ next_billing_date: "2026-12-02" })
  it("acha o mês que faltou", () =>
    expect(faltasDaAssinatura(mensal, c("2026-06-02", "2026-07-02", "2026-09-02", "2026-10-02", "2026-11-02"), HOJE)).toEqual(["2026-08-02"]))
  it("sem cobranças ou pausada é vazio", () => {
    expect(faltasDaAssinatura(mensal, [], HOJE)).toEqual([])
    expect(faltasDaAssinatura(sub({ is_active: false }), c("2026-06-02"), HOJE)).toEqual([])
  })
  it("nada antes da primeira cobrança", () =>
    expect(faltasDaAssinatura(mensal, c("2026-10-02", "2026-11-02"), HOJE)).toEqual([]))
  it("cobrança fora do dia cobre o mês", () =>
    expect(faltasDaAssinatura(mensal, c("2026-07-02", "2026-08-05", "2026-09-02", "2026-10-02", "2026-11-02"), HOJE)).toEqual([]))
  it("tolerância de 5 dias", () => {
    const cobrancas = c("2026-09-02", "2026-10-02")
    expect(faltasDaAssinatura(mensal, cobrancas, "2026-11-05")).toEqual([])
    expect(faltasDaAssinatura(mensal, cobrancas, "2026-11-08")).toEqual(["2026-11-02"])
  })
  it("próxima vencida há mais de 5 dias, ainda não cobrada, não é falta", () =>
    expect(faltasDaAssinatura(sub({ next_billing_date: "2026-11-02" }), c("2026-09-02", "2026-10-02"), "2026-11-28")).toEqual([]))
  it("semanal: cobrança 3 dias fora cobre a data", () =>
    expect(
      faltasDaAssinatura(sub({ billing_interval: "weekly", next_billing_date: "2026-11-30" }), c("2026-11-02", "2026-11-12", "2026-11-16", "2026-11-23"), "2026-11-28")
    ).toEqual([]))
  it("quinzenal: cobrança 7 dias fora cobre a data", () =>
    expect(
      faltasDaAssinatura(sub({ billing_interval: "biweekly", next_billing_date: "2026-12-05" }), c("2026-10-10", "2026-10-31", "2026-11-14"), "2026-11-28")
    ).toEqual([]))
  it("anual em dia", () =>
    expect(faltasDaAssinatura(sub({ billing_interval: "yearly", next_billing_date: "2027-03-02" }), c("2025-03-02", "2026-03-02"), HOJE)).toEqual([]))
})

describe("fraseDaFalta", () => {
  it("diz quantas", () => {
    expect(fraseDaFalta([])).toBeNull()
    expect(fraseDaFalta(["2026-08-02"])).toBe("2 ago sem cobrança")
    expect(fraseDaFalta(["2026-08-02", "2026-09-02"])).toBe("2 ago e 2 set sem cobrança")
    expect(fraseDaFalta(["2026-08-02", "2026-09-02", "2026-10-02"])).toBe("3 cobranças não caíram")
  })
})
