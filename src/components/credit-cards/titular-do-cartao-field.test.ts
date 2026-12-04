import { describe, expect, it } from "vitest"
import { lerFonte, semComentarios } from "@/test/fonte"

const SRC = semComentarios(lerFonte("src/components/credit-cards/titular-do-cartao-field.tsx"))

describe("Titular do cartão: avatar e grupo", () => {
  it("a casa vem primeiro, com ícone, antes do fio", () => {
    expect(SRC).toContain(">Cartão da casa<")
    expect(SRC).not.toContain("(sem titular)")
    expect(SRC).toContain("HomeIcon")
    expect(SRC).toMatch(/rounded-full bg-muted/)
    expect(SRC).toContain("size-3.5 text-muted-foreground")
    expect(SRC.indexOf("Cartão da casa")).toBeLessThan(SRC.indexOf("<SelectSeparator"))
  })

  it("as pessoas ficam num grupo Pessoas, com respiro de 4px", () => {
    expect(SRC).toMatch(/<SelectGroup[^>]*gap-1/)
    expect(SRC).toMatch(/<SelectLabel[^>]*>Pessoas</)
    expect(SRC.indexOf("<SelectSeparator")).toBeLessThan(SRC.indexOf("<SelectGroup"))
  })

  it("cada pessoa leva o avatar de 24 no tom dela", () => {
    expect(SRC).toContain('size="xs"')
    expect(SRC).toContain("identityToneFor(")
    expect(SRC).toContain("getInitials(")
    expect(SRC).toContain("<AvatarImage")
  })

  it("sem adultos carregados, o fio e o grupo não aparecem vazios", () => {
    expect(SRC).toMatch(/ids\.length > 0|temPessoas/)
  })
})
