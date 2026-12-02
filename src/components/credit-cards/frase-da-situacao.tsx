import type { ParteDaFrase } from "@/lib/composicao-do-mes"
import { cn } from "@/lib/utils"

/** A frase da situação dos cartões; as partes fortes vão em `font-semibold` na tinta do texto. */
export function FraseDaSituacao({ partes }: { partes: ParteDaFrase[] }) {
    return (
        <>
            {partes.map((p, i) => (
                <span key={i} className={cn(p.forte && "font-semibold text-foreground")}>
                    {p.texto}
                </span>
            ))}
        </>
    )
}
