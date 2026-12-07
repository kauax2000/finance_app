import { describe, expect, it } from "vitest"
import { ehImagemPublicaDoSupabase } from "./supabase-image"

const BASE = "https://abc.supabase.co"

describe("ehImagemPublicaDoSupabase", () => {
    it("aceita a foto pública do Storage", () => {
        expect(ehImagemPublicaDoSupabase(`${BASE}/storage/v1/object/public/avatars/u.png`, BASE)).toBe(true)
    })

    it("recusa a URL assinada de anexo privado", () => {
        expect(ehImagemPublicaDoSupabase(`${BASE}/storage/v1/object/sign/anexos/a.png?token=x`, BASE)).toBe(false)
    })

    it("aceita a foto pública com a query de versão do upload", () => {
        expect(ehImagemPublicaDoSupabase(`${BASE}/storage/v1/object/public/avatars/u.png?v=123`, BASE)).toBe(true)
    })

    it("recusa outro domínio, blob: e vazio", () => {
        expect(ehImagemPublicaDoSupabase("https://lh3.googleusercontent.com/a/x", BASE)).toBe(false)
        expect(ehImagemPublicaDoSupabase("blob:https://app/1", BASE)).toBe(false)
        expect(ehImagemPublicaDoSupabase(null, BASE)).toBe(false)
        expect(ehImagemPublicaDoSupabase(`${BASE}/storage/v1/object/public/a.png`, undefined)).toBe(false)
    })
})
