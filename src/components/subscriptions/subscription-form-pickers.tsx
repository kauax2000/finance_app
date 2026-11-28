"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import {
    FormPickerPopoverContent,
    FormPickerPopoverFooter,
    FormPickerPopoverFooterAction,
    FormPickerPopoverItem,
    FormPickerPopoverList,
    FormPickerPopoverSearch,
    FormPickerPopoverTrigger,
} from "@/components/ui/form"
import { Popover } from "@/components/ui/popover"
import { ColorTile } from "@/components/ui/color-tile"
import {
    CategoryIconPreview,
    normalizeCategoryIcon,
} from "@/components/categories/category-appearance-fields"
import { corDaCategoria } from "@/lib/tile-palette"
import { useIsMobile } from "@/hooks/use-mobile"
import {
    SUBSCRIPTION_SELECT_NONE,
    type ExpenseCategoryOption,
} from "@/components/subscriptions/subscription-form-shared"
function CategoryRows({
    categories,
    search,
    value,
    onPick,
}: {
    categories: ExpenseCategoryOption[]
    search: string
    value: string
    onPick: (id: string) => void
}) {
    const q = search.trim().toLowerCase()
    const filtered = useMemo(
        () =>
            q
                ? categories.filter((c) => c.name.toLowerCase().includes(q))
                : categories,
        [categories, q]
    )

    if (filtered.length === 0) {
        return (
            <p className="px-1 py-6 text-center text-sm text-muted-foreground">
                Nenhuma categoria encontrada.
            </p>
        )
    }

    return (
        <ul className="flex flex-col gap-0.5 pr-1">
            {filtered.map((c) => {
                const selected = c.id === value
                return (
                    <li key={c.id}>
                        <FormPickerPopoverItem
                            selected={selected}
                            onClick={() => onPick(c.id)}
                        >
                            <ColorTile size="xs" color={corDaCategoria(c)} className="shrink-0">
                                <CategoryIconPreview name={normalizeCategoryIcon(c.icon)} />
                            </ColorTile>
                            <span className="min-w-0 truncate">{c.name}</span>
                        </FormPickerPopoverItem>
                    </li>
                )
            })}
        </ul>
    )
}

export function SubscriptionCategoryPicker({
    value,
    onChange,
    categories,
    categoriesHref,
    disabled,
    label = "Categoria de despesa",
}: {
    value: string
    onChange: (id: string) => void
    categories: ExpenseCategoryOption[]
    categoriesHref: string
    disabled?: boolean
    label?: string
}) {
    const isMobile = useIsMobile()
    const [open, setOpen] = useState(false)
    const [search, setSearch] = useState("")

    const handleOpenChange = (next: boolean) => {
        setOpen(next)
        if (next) {
            setSearch("")
            requestAnimationFrame(() => {
                document
                    .getElementById("subscription-category-picker")
                    ?.scrollIntoView({ block: "nearest", behavior: "smooth" })
            })
        }
    }

    const selected = useMemo(
        () =>
            value === SUBSCRIPTION_SELECT_NONE
                ? null
                : categories.find((c) => c.id === value),
        [value, categories]
    )

    return (
        <Popover modal={isMobile} open={open} onOpenChange={handleOpenChange}>
            <FormPickerPopoverTrigger
                id="subscription-category-picker"
                disabled={disabled}
                aria-label={label}
            >
                {selected ? (
                    <>
                        <ColorTile size="xs" color={corDaCategoria(selected)} className="shrink-0">
                            <CategoryIconPreview name={normalizeCategoryIcon(selected.icon)} />
                        </ColorTile>
                        <span className="truncate">{selected.name}</span>
                    </>
                ) : (
                    <span className="text-muted-foreground">Nenhuma</span>
                )}
            </FormPickerPopoverTrigger>
            <FormPickerPopoverContent>
                <FormPickerPopoverSearch
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onClear={() => setSearch("")}
                    placeholder="Buscar categoria…"
                />
                <FormPickerPopoverList>
                    <ul className="flex flex-col gap-0.5 pr-1">
                        <li>
                            <FormPickerPopoverItem
                                selected={value === SUBSCRIPTION_SELECT_NONE}
                                onClick={() => {
                                    onChange(SUBSCRIPTION_SELECT_NONE)
                                    setOpen(false)
                                }}
                            >
                                <span className="text-muted-foreground">
                                    Nenhuma
                                </span>
                            </FormPickerPopoverItem>
                        </li>
                    </ul>
                    <CategoryRows
                        categories={categories}
                        search={search}
                        value={value}
                        onPick={(id) => {
                            onChange(id)
                            setOpen(false)
                        }}
                    />
                </FormPickerPopoverList>
                <FormPickerPopoverFooter>
                    <FormPickerPopoverFooterAction className="text-xs">
                        <Link href={categoriesHref}>Gerenciar categorias</Link>
                    </FormPickerPopoverFooterAction>
                </FormPickerPopoverFooter>
            </FormPickerPopoverContent>
        </Popover>
    )
}
