import { afterEach, describe, expect, it, vi } from "vitest"

import { tatil } from "./tatil"

afterEach(() => vi.unstubAllGlobals())

describe("tatil", () => {
  it("usa a vibração quando o aparelho a tem", () => {
    const vibrate = vi.fn()
    vi.stubGlobal("navigator", { vibrate })
    tatil("sucesso")
    expect(vibrate).toHaveBeenCalledWith([10, 40, 10])
  })

  it("sem vibração nem documento, não faz nada e não quebra", () => {
    vi.stubGlobal("navigator", {})
    expect(() => tatil()).not.toThrow()
  })
})
