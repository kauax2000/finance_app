"use client"

import type { ComponentType } from "react"
import { CreditCardIcon } from "@heroicons/react/16/solid"
import {
    brandLogoFrameClass,
    LogoAmericanExpress,
    LogoDinersClub,
    LogoDiscover,
    LogoElo,
    LogoHipercard,
    LogoJcb,
    LogoMastercard,
    LogoUnionPay,
    LogoVisa,
} from "@/components/credit-cards/credit-card-brand-logos"
import { matchPresetBrand } from "@/components/credit-cards/credit-card-brand-theme"
import { cn } from "@/lib/utils"

const LOGO: Record<string, ComponentType<{ className?: string }>> = {
    "American Express": LogoAmericanExpress,
    Elo: LogoElo,
    Mastercard: LogoMastercard,
    Visa: LogoVisa,
    Hipercard: LogoHipercard,
    "Diners Club": LogoDinersClub,
    Discover: LogoDiscover,
    JCB: LogoJcb,
    UnionPay: LogoUnionPay,
}

/**
 * A bandeira do cartão numa ficha pequena, para linha de lista e gatilho de campo.
 */
export function CreditCardBrandChip({
    brand,
    className,
}: {
    brand: string | null
    className?: string
}) {
    const preset = matchPresetBrand(brand)
    const Logo = preset ? LOGO[preset] : undefined
    // A moldura dos logos mede 28 × 54; aqui ela desce a 20 × 32, o corpo de um
    // ícone de linha, e o logo de dentro encolhe junto (`[&>svg]`).
    const compacta = "h-5 w-8 p-0.5 shadow-none [&>svg]:h-4"
    if (Logo) return <Logo className={cn(compacta, className)} />
    return (
        <span
            className={cn(brandLogoFrameClass, compacta, "text-muted-foreground", className)}
            aria-hidden
        >
            <CreditCardIcon className="size-3.5" />
        </span>
    )
}
