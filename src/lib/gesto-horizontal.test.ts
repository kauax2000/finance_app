import { describe, expect, it } from "vitest"

import { ehDeslizeLateral } from "./gesto-horizontal"

describe("ehDeslizeLateral", () => {
  it("só vale longo e bem lateral", () => {
    expect(ehDeslizeLateral(80, 10)).toBe(true)
    expect(ehDeslizeLateral(-80, 10)).toBe(true)
    expect(ehDeslizeLateral(40, 0)).toBe(false)
    expect(ehDeslizeLateral(80, 60)).toBe(false)
  })
})
