import { describe, expect, it } from "vitest"
import { lerFonte, semComentarios } from "@/test/fonte"

import {
  bandeiraDoNome,
  corDaLuz,
  coresDoCartao,
  entender,
  redeDaBandeira,
  sugerir,
  versaoDaRede,
} from "./cartoes-catalogo"

describe("catálogo de cartões", () => {
  it("entende banco, tipo e rede ignorando acento e caixa", () => {
    for (const n of ["Itaú Personnalité Black", "itau personnalite black", "ITAÚ PERSONNALITÉ BLACK"]) {
      const e = entender(n)
      expect(e.banco?.id).toBe("itau")
      expect(e.tipo?.id).toBe("black")
    }
    expect(entender("Bradesco Visa Infinite").rede?.id).toBe("visa")
    expect(entender("Nubank").rede?.id).toBe("mc")
    expect(entender("Meu cartão")).toEqual({ banco: null, tipo: null, rede: null })
  })

  it("cor por produto vem antes de tudo", () => {
    expect(coresDoCartao("Nubank Ultravioleta")).toEqual({
      c0: "#5a2a8a", c1: "#2a0f45", c2: "#0f0218", c3: "#6b3aa0", escuro: true,
    })
  })

  it("premium é preto neutro, sem cor do banco", () => {
    const preto = { c0: "#202124", c1: "#111214", c2: "#08090a", c3: "#26282c", escuro: true }
    for (const n of ["Bradesco Visa Infinite", "Itaú Personnalité Black", "Santander Unique", "Bradesco Elo Nanquim"]) {
      expect(coresDoCartao(n)).toEqual(preto)
    }
  })

  it("Select Platinum e Neo Platinum são prata, não preto", () => {
    for (const n of ["Santander Select Platinum", "Bradesco Neo Platinum"]) {
      expect(entender(n).tipo?.id).toBe("platinum")
      expect(coresDoCartao(n).c1).not.toBe("#111214")
    }
  })

  it("nome sem banco é Well Finance: as paradas da marca, e não um cinza", () => {
    for (const n of ["Meu cartão", "Cartão da viagem", "Platinum"]) {
      const c = coresDoCartao(n)
      expect(c.well).toBe(true)
      expect(c.c0).toBe("var(--brand-indigo)")
      expect(c.escuro).toBe(true)
    }
    expect(coresDoCartao("Nubank").well).toBeUndefined()
    expect(coresDoCartao("Bradesco Visa Infinite").well).toBeUndefined()
    expect(corDaLuz("Meu cartão")).toContain("--brand-violet")
  })

  it("nome igual a propriedade de Object não quebra e vira Well Finance", () => {
    for (const n of ["constructor", "toString"]) {
      expect(entender(n)).toEqual({ banco: null, tipo: null, rede: null })
      expect(coresDoCartao(n).well).toBe(true)
    }
  })

  it("sugerir acha por palavra do produto e por apelido", () => {
    expect(sugerir("ultra")[0].produto).toBe("Nubank Ultravioleta")
    expect(sugerir("roxinho").every((s) => s.banco.id === "nubank")).toBe(true)
    expect(sugerir("").length).toBe(8)
    expect(sugerir("zzz")).toEqual([])
  })

  it("bandeira deduzida do nome", () => {
    expect(bandeiraDoNome("Bradesco Visa Infinite")).toBe("Visa")
    expect(bandeiraDoNome("Ourocard Elo Nanquim")).toBe("Elo")
    expect(bandeiraDoNome("Meu cartão")).toBeNull()
  })

  it("versão impressa pela rede", () => {
    expect(versaoDaRede("visa", entender("X Infinite").tipo)).toBe("Infinite")
    expect(versaoDaRede("mc", entender("X Black").tipo)).toBe("Black")
    expect(versaoDaRede(null, entender("X Black").tipo)).toBe("")
  })

  it("rede pela bandeira salva", () => {
    expect(redeDaBandeira("Visa")?.id).toBe("visa")
    expect(redeDaBandeira("Mastercard")?.id).toBe("mc")
    expect(redeDaBandeira("Elo")?.id).toBe("elo")
    expect(redeDaBandeira("American Express")?.id).toBe("amex")
    expect(redeDaBandeira("Outra")).toBeNull()
    expect(redeDaBandeira(null)).toBeNull()
  })
})

describe("paleta (fonte)", () => {
  it("devolve só as cores: o `ink` do banco é bandeira de entrada, ninguém lê um ink de saída", () => {
    const fonte = semComentarios(lerFonte("src/lib/cartoes-catalogo.ts"))
    const corpo = fonte.slice(fonte.indexOf("function paleta("), fonte.indexOf("const TODOS"))
    expect(corpo).toContain("return { c }")
    expect(corpo).not.toMatch(/\bink\s*=/)
  })
})
