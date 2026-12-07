"use client"

import * as React from "react"
import Image from "next/image"
import { Skeleton } from "@/components/ui/skeleton"
import { ehImagemPublicaDoSupabase } from "@/lib/supabase-image"
import { cn } from "@/lib/utils"

/**
 * A foto de perfil dentro de um círculo que já existe (quem chama dá o tamanho,
 * o recorte e o `relative`). Enquanto carrega, o `Skeleton` fica por baixo e a
 * foto entra esmaecendo. A foto pública do Supabase Storage passa pelo
 * `next/image`; a de outro provedor (o avatar do Google) segue `<img>`, porque
 * o domínio não está em `images.remotePatterns`.
 */
export function FotoDePerfil({
    src,
    alt,
    sizes,
    lazy = false,
}: {
    src: string
    alt: string
    /** A largura renderizada, para o otimizador escolher o arquivo. */
    sizes: string
    lazy?: boolean
}) {
    const [carregada, setCarregada] = React.useState<string | null>(null)
    const pronta = carregada === src

    // A foto vinda do cache pode terminar antes da hidratação, sem `load`.
    const conferir = React.useCallback(
        (no: HTMLImageElement | null) => {
            if (no?.complete && no.naturalWidth > 0) setCarregada(src)
        },
        [src],
    )

    const classe = cn(
        "size-full object-cover transition-opacity duration-(--duration-fast) motion-reduce:transition-none",
        pronta ? "opacity-100" : "opacity-0",
    )

    return (
        <>
            {pronta ? null : <Skeleton aria-hidden className="absolute inset-0 size-full rounded-full" />}
            {ehImagemPublicaDoSupabase(src) ? (
                <Image
                    ref={conferir}
                    src={src}
                    alt={alt}
                    fill
                    sizes={sizes}
                    loading={lazy ? "lazy" : undefined}
                    className={classe}
                    onLoad={() => setCarregada(src)}
                />
            ) : (
                // eslint-disable-next-line @next/next/no-img-element -- avatar de outro provedor (Google), fora do `remotePatterns`
                <img
                    ref={conferir}
                    src={src}
                    alt={alt}
                    loading={lazy ? "lazy" : undefined}
                    decoding="async"
                    className={cn("absolute inset-0", classe)}
                    onLoad={() => setCarregada(src)}
                />
            )}
        </>
    )
}
