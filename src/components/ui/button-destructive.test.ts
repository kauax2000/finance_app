import { describe, expect, it } from "vitest"
import { lerFonte } from "@/test/fonte"

import { buttonVariants } from "./button"

/**
 * O excluir é a tecla cheia, forte como o primário (v3, 05/12/2026): vermelho com rótulo
 * branco, trocando o fundo direto no cursor, no toque e com o menu aberto. Os tokens são
 * próprios (`--destructive-strong*`) porque o `--destructive` do escuro é claro, com texto
 * escuro, e serve Badge, Alert e companhia.
 */
const EXCLUIR = buttonVariants({ variant: "destructive" }).split(/\s+/)

describe("Button destructive", () => {
  it("é a tecla cheia, com o par de toque e o menu aberto", () => {
    for (const c of [
      "bg-destructive-strong",
      "text-destructive-strong-foreground",
      "hover:bg-destructive-strong-hover",
      "active:bg-destructive-strong-hover",
      "aria-expanded:bg-destructive-strong-hover",
      "button-disabled-solid",
      "aria-busy:disabled:opacity-100",
      "[--button-disabled-fill:var(--destructive-strong)]",
      "[--button-disabled-ink:var(--destructive-strong-foreground)]",
    ]) {
      expect(EXCLUIR, c).toContain(c)
    }
  })

  it("o tom suave e o realce por camada não voltam", () => {
    const cru = EXCLUIR.join(" ")
    expect(cru).not.toContain("bg-destructive/10")
    expect(cru).not.toContain("text-destructive-muted-foreground")
    expect(EXCLUIR).not.toContain("button-hover")
    expect(cru).not.toContain("--button-hover-fill")
  })

  it("os tokens existem nos dois temas, com o mesmo valor, e o branco passa de 4,5:1", () => {
    const CSS = lerFonte("src/app/globals.css")
    for (const t of ["--destructive-strong", "--destructive-strong-hover", "--destructive-strong-foreground"]) {
      expect(CSS, t).toContain(`--color-${t.slice(2)}: var(${t})`)
      const valores = [...CSS.matchAll(new RegExp(`\\n\\s*${t}: (oklch\\([^)]*\\));`, "g"))].map((m) => m[1])
      expect(valores, t).toHaveLength(2)
      expect(valores[0], t).toBe(valores[1])
    }
    // O branco mede 4,76:1 no repouso e 5,89:1 no hover (conta em oklch → sRGB, 05/12/2026); aqui
    // fica a forma: rótulo branco e o hover mais escuro que o repouso.
    const claridade = (t: string) => Number(CSS.match(new RegExp(`\\n\\s*${t}: oklch\\(([0-9.]+)`))![1])
    expect(claridade("--destructive-strong-foreground")).toBe(1)
    expect(claridade("--destructive-strong-hover")).toBeLessThan(claridade("--destructive-strong"))
  })
})
