"use client"

import * as React from "react"
import {
    LogoAmericanExpress,
    LogoDinersClub,
    LogoDiscover,
    LogoElo,
    LogoHipercard,
    LogoJcb,
    LogoMastercard,
    LogoUnionPay,
} from "@/components/credit-cards/credit-card-brand-logos"
import { matchPresetBrand } from "@/components/credit-cards/credit-card-brand-theme"
import { Badge } from "@/components/ui/badge"
import {
    bandeiraDoNome,
    coresDoCartao,
    entender,
    redeDaBandeira,
    versaoDaRede,
} from "@/lib/cartoes-catalogo"
import { CREDIT_CARD_BRAND_UNIDENTIFIED } from "@/lib/credit-card-number"
import { cn } from "@/lib/utils"

export type RegisteredCreditCardFaceCard = {
    id: string
    name: string
    last_four: string
    brand: string | null
    expiry_month?: number | null
    expiry_year?: number | null
    is_active: boolean
}

// O logo oficial de cada bandeira, na cor dela. O Visa e o Mastercard têm o desenho próprio abaixo.
const LOGO_NO_ROSTO: Record<string, React.ComponentType<{ variant?: "chip" | "mark" }>> = {
    "American Express": LogoAmericanExpress,
    Elo: LogoElo,
    "Diners Club": LogoDinersClub,
    Discover: LogoDiscover,
    Hipercard: LogoHipercard,
    JCB: LogoJcb,
    UnionPay: LogoUnionPay,
}

// O Visa do mockup: o `LogoVisa` tem viewBox quadrado (24×24) com folga em cima e embaixo,
// e a regra e a versão do lockup ficariam longe da palavra. Este recorta só a palavra.
function VisaMarca() {
    return (
        <svg viewBox="0 8.2 24 7.8" aria-label="Visa" role="img">
            <path
                fill="currentColor"
                d="M9.112 8.262L5.97 15.758H3.92L2.374 9.775c-.094-.368-.175-.503-.461-.658C1.447 8.864.677 8.627 0 8.479l.046-.217h3.3a.904.904 0 01.894.764l.817 4.338 2.018-5.102zm8.033 5.049c.008-1.979-2.736-2.088-2.717-2.972.006-.269.262-.555.822-.628a3.66 3.66 0 011.913.336l.34-1.59a5.207 5.207 0 00-1.814-.333c-1.917 0-3.266 1.02-3.278 2.479-.012 1.079.963 1.68 1.698 2.04.756.367 1.01.603 1.006.931-.005.504-.602.725-1.16.734-.975.015-1.54-.263-1.992-.473l-.351 1.642c.453.208 1.289.39 2.156.398 2.037 0 3.37-1.006 3.377-2.564m5.061 2.447H24l-1.565-7.496h-1.656a.883.883 0 00-.826.55l-2.909 6.946h2.036l.405-1.12h2.488zm-2.163-2.656l1.02-2.815.588 2.815zm-8.16-4.84l-1.603 7.496H8.34l1.605-7.496z"
            />
        </svg>
    )
}

/* O líquido Well Finance (o cartão sem banco reconhecido): faixas concêntricas das paradas da marca,
   do núcleo claro na borda direita ao índigo, deformadas por um ruído parado. A receita veio do
   Wrapped 2026 (docs/design/marca/liquido-neon.md): um campo de brilho lido numa rampa em faixas,
   com grão. Parado de propósito; o movimento fica para a marca. O ruído muda com o nome, para dois
   cartões Well Finance não saírem iguais. */
const FAIXAS: [number, string][] = [
    [0, "var(--brand-green)"], [0.06, "var(--brand-green)"],
    [0.17, "var(--brand-amber)"], [0.29, "var(--brand-coral)"],
    [0.41, "var(--brand-magenta)"], [0.53, "var(--brand-violet)"],
    [0.65, "var(--brand-indigo)"],
    // O índigo desce ao fundo em dois passos, sem a borda da última faixa.
    [0.78, "color-mix(in oklch, var(--brand-indigo) 40%, oklch(0.16 0.06 275))"],
]

function semente(nome: string): number {
    let h = 7
    for (const ch of nome) h = (h * 31 + ch.charCodeAt(0)) % 997
    return h
}

function RostoLiquido({ nome }: { nome: string }) {
    const id = React.useId().replace(/:/g, "")
    return (
        <div className="rosto-liquido">
            <svg viewBox="0 0 317 200" preserveAspectRatio="xMidYMid slice">
                <defs>
                    <radialGradient id={`${id}-g`} gradientUnits="userSpaceOnUse" cx="320" cy="112" r="300">
                        {FAIXAS.map(([o, cor]) => (
                            <stop key={o} offset={o} style={{ stopColor: cor }} />
                        ))}
                        <stop offset={0.92} className="rosto-liquido-fundo" />
                    </radialGradient>
                    <filter id={`${id}-f`} x="-20%" y="-20%" width="140%" height="140%">
                        <feTurbulence type="fractalNoise" baseFrequency="0.007" numOctaves={2} seed={semente(nome)} />
                        <feDisplacementMap in="SourceGraphic" scale={90} xChannelSelector="R" yChannelSelector="G" />
                    </filter>
                </defs>
                <rect x={-50} y={-50} width={417} height={300} fill={`url(#${id}-g)`} filter={`url(#${id}-f)`} />
            </svg>
        </div>
    )
}

function iniciais(bandeira: string): string {
    const partes = bandeira.split(/\s+/).filter(Boolean)
    const ini = partes.slice(0, 2).map((p) => p[0]!.toUpperCase()).join("")
    return ini.length < 2 ? bandeira.slice(0, 2).toUpperCase() : ini
}

export type RegisteredCreditCardFaceProps = {
    card: RegisteredCreditCardFaceCard
    className?: string
    /** Fica pela API dos chamadores: o rosto escala sozinho, em `cqw`. */
    size?: "sm" | "md"
    showInactiveBadge?: boolean
}

export function RegisteredCreditCardFace({
    card,
    className,
    showInactiveBadge = true,
}: RegisteredCreditCardFaceProps) {
    const { banco, tipo } = entender(card.name)
    const cores = coresDoCartao(card.name)
    // A bandeira salva manda; só sem ela o nome a deduz.
    const salva = card.brand?.trim()
    const bandeira =
        salva && salva !== CREDIT_CARD_BRAND_UNIDENTIFIED ? salva : bandeiraDoNome(card.name)
    const rede = redeDaBandeira(bandeira)
    const versao = versaoDaRede(rede?.id ?? null, tipo)
    // O lockup do Visa já escreve a versão (INFINITE): o tipo pequeno não a repete.
    const tipoPequeno = tipo && !(rede?.id === "visa" && versao) ? tipo.rot : ""
    const preset = matchPresetBrand(bandeira)
    const Logo = preset ? LOGO_NO_ROSTO[preset] : undefined
    const comSelo = showInactiveBadge && !card.is_active

    let marca: React.ReactNode = null
    if (rede?.id === "visa") {
        marca = (
            <span className="rosto-lockup" data-versao={versao ? "" : undefined}>
                <VisaMarca />
                {versao ? (
                    <>
                        <span className="rosto-regra" />
                        <span className="rosto-versao">{versao}</span>
                    </>
                ) : null}
            </span>
        )
    } else if (rede?.id === "mc") {
        // O Mastercard não escreve a versão: o Black dele é o logo em cinza.
        marca = <LogoMastercard variant="mark" />
    } else if (Logo) {
        marca = (
            <span className="rosto-lockup" data-versao={versao ? "" : undefined}>
                <Logo variant="mark" />
                {versao ? <span className="rosto-versao">{versao}</span> : null}
            </span>
        )
    } else if (bandeira) {
        marca = <span className="rosto-iniciais">{iniciais(bandeira)}</span>
    }

    return (
        <div
            className={cn(
                "rosto @container relative isolate aspect-[1.586] w-full rounded-2xl",
                cores.escuro && "rosto-escuro",
                cores.well && "rosto-well",
                className
            )}
            style={
                {
                    "--c0": cores.c0,
                    "--c1": cores.c1,
                    "--c2": cores.c2,
                    "--c3": cores.c3,
                } as React.CSSProperties
            }
            aria-hidden
        >
            {cores.well ? (
                <RostoLiquido nome={card.name} />
            ) : (
                <div className="rosto-aura">
                    <span>
                        <i />
                        <i />
                        <i />
                    </span>
                </div>
            )}
            <div className="rosto-vidro">
                <div className="rosto-leite" />
                <div className="rosto-gelo" />
                <div className="rosto-reflexo" />
            </div>
            <div className="rosto-aresta" />

            {comSelo ? (
                <div className="pointer-events-none absolute left-3 top-2.5 z-10 @3xs:left-3.5 @3xs:top-3">
                    <Badge
                        tone="neutral"
                        className="text-2xs @3xs:text-2xs @xs:text-xs"
                    >
                        Inativo
                    </Badge>
                </div>
            ) : null}

            <div className={cn("rosto-conteudo", comSelo && "rosto-com-selo")}>
                <div className="rosto-topo">
                    <div className="rosto-banco">
                        {banco?.nome || card.name || "Seu cartão"}
                    </div>
                    {tipoPequeno ? <span className="rosto-tipo">{tipoPequeno}</span> : null}
                </div>
                <div className="rosto-base">
                    <span className="rosto-final">
                        <span>••</span>
                        {card.last_four}
                    </span>
                    {marca ? (
                        <div
                            className="rosto-rede"
                            data-rede={rede?.id ?? (Logo ? "outra" : "livre")}
                            data-logo={Logo ? "" : undefined}
                            data-cinza={rede?.id === "mc" && versao === "Black" ? "" : undefined}
                        >
                            {marca}
                        </div>
                    ) : null}
                </div>
            </div>
        </div>
    )
}
