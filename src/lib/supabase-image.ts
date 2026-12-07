/**
 * O otimizador do `next/image` só serve a foto pública do Supabase Storage
 * (`/storage/v1/object/public/…`, sem query). A URL assinada de anexo privado
 * (`/object/sign/…?token=…`) e a foto de outro provedor (Google) ficam fora:
 * a primeira não pode ir para o cache do otimizador, a segunda não está na
 * lista do `next.config.ts`.
 */
export const PREFIXO_PUBLICO_DO_STORAGE = "/storage/v1/object/public/"

export function ehImagemPublicaDoSupabase(
    src: string | null | undefined,
    base: string | undefined = process.env.NEXT_PUBLIC_SUPABASE_URL,
): boolean {
    if (!src || !base?.trim()) return false
    try {
        const origem = new URL(base.trim())
        const alvo = new URL(src)
        return (
            alvo.origin === origem.origin &&
            alvo.pathname.startsWith(PREFIXO_PUBLICO_DO_STORAGE) &&
            alvo.search === ""
        )
    } catch {
        return false
    }
}
