import { CREDIT_CARD_BRAND_PRESETS } from "@/components/credit-cards/credit-card-brand-picker"

const PRESET_SET = new Set(
    CREDIT_CARD_BRAND_PRESETS.filter((v) => v !== "") as string[]
)

/** Returns the stored brand string when it matches a picker preset; otherwise `null` (custom or empty). */
export function matchPresetBrand(brand: string | null | undefined): string | null {
    const t = brand?.trim() ?? ""
    if (!t || !PRESET_SET.has(t)) return null
    return t
}
