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

/**
 * A linha de excluir dos menus "acende cheio" (05/12/2026): em repouso só a tinta, e no
 * foco, no toque e armada a tecla vermelha forte com tudo em branco. Vale para os menus
 * (`menuItemClassName`), o `Select` e a folha de ações do telefone.
 */
describe("a linha de excluir dos menus", () => {
  it("acende na tecla forte, com o branco, e o véu apagado não volta", async () => {
    const { menuItemClassName, menuItemDestructiveClassName } = await import("@/lib/menu-classes")
    expect(menuItemClassName).toContain(menuItemDestructiveClassName)
    for (const c of [
      "data-[variant=destructive]:text-destructive-strong-ink",
      "data-[variant=destructive]:focus:bg-destructive-strong",
      "data-[variant=destructive]:active:bg-destructive-strong-hover",
      "data-[variant=destructive]:focus:**:text-destructive-strong-foreground",
      "data-[variant=destructive]:data-armed:bg-destructive-strong",
    ]) {
      expect(menuItemDestructiveClassName, c).toContain(c)
    }
    expect(lerFonte("src/components/ui/select.tsx")).toContain("menuItemDestructiveClassName")
    const folha = lerFonte("src/components/ui/drawer.tsx")
    expect(folha).toContain("data-[variant=destructive]:hover:bg-destructive-strong")
    expect(folha).toContain("data-[variant=destructive]:active:bg-destructive-strong-hover")
    for (const f of ["src/lib/menu-classes.ts", "src/components/ui/select.tsx", "src/components/ui/drawer.tsx"]) {
      expect(lerFonte(f), f).not.toMatch(/focus:bg-destructive\/(10|20)/)
    }
  })

  it("a tinta do texto existe nos dois temas: a tecla no claro, mais clara no escuro", () => {
    const CSS = lerFonte("src/app/globals.css")
    expect(CSS).toContain("--color-destructive-strong-ink: var(--destructive-strong-ink)")
    const valores = [...CSS.matchAll(/\n\s*--destructive-strong-ink: oklch\(([0-9.]+) 0\.21 27\);/g)].map((m) =>
      Number(m[1])
    )
    // Claro 0,58 (4,76:1 sobre o branco); escuro 0,64 (4,82:1 sobre o --popover; 0,58 dava 3,76:1).
    expect(valores).toEqual([0.58, 0.64])
  })
})
