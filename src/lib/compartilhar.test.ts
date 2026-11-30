import { afterEach, describe, expect, it, vi } from "vitest"

import { compartilhar, podeCompartilhar } from "./compartilhar"

afterEach(() => vi.unstubAllGlobals())

describe("compartilhar", () => {
  it("sem navigator.share, não pode e devolve false", async () => {
    vi.stubGlobal("navigator", {})
    expect(podeCompartilhar()).toBe(false)
    expect(await compartilhar({ url: "https://x.test" })).toBe(false)
  })

  it("devolve true ao compartilhar e false ao cancelar a folha", async () => {
    vi.stubGlobal("navigator", { share: vi.fn().mockResolvedValue(undefined) })
    expect(await compartilhar({ url: "https://x.test" })).toBe(true)
    vi.stubGlobal("navigator", { share: vi.fn().mockRejectedValue(new DOMException("x", "AbortError")) })
    expect(await compartilhar({ url: "https://x.test" })).toBe(false)
  })
})
