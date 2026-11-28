"use client"

import { ArrowDownIcon, ArrowsUpDownIcon } from "@heroicons/react/16/solid"
import { useRef, useState, type ComponentType, type SVGProps } from "react"
import { Button } from "@/components/ui/button"
import { TopBarAction } from "@/components/ui/top-bar"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuHeader,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

export type OpcaoDeOrdem<T extends string> = {
    value: T
    label: string
    icon: ComponentType<SVGProps<SVGSVGElement>>
    /** O sentido de partida e o invertido, por extenso ("Maior primeiro", "Menor primeiro"). */
    sentidos: [string, string]
}

/**
 * O "Ordenar" de uma lista: um menu com o título "Ordenar por" e o critério (rádio). A escolhida
 * mostra a seta do sentido no lugar do tique e o sentido por extenso sob o nome; tocar nela de
 * novo inverte e mantém o menu aberto. No desktop o gatilho é só o ícone, sem fundo, com a dica
 * "Ordenar"; no telefone (`compacta`), um `TopBarAction` de vidro.
 */
export function MenuDeOrdem<T extends string>({
    assunto,
    opcoes,
    criterio,
    onCriterioChange,
    invertida,
    onInvertidaChange,
    compacta,
    disabled,
    className,
}: {
    /** O que se ordena, no nome acessível: "Ordenar <assunto>: nome, a → z". */
    assunto: string
    opcoes: OpcaoDeOrdem<T>[]
    criterio: T
    onCriterioChange: (c: T) => void
    invertida: boolean
    onInvertidaChange: (invertida: boolean) => void
    compacta?: boolean
    disabled?: boolean
    className?: string
}) {
    const atual = opcoes.find((o) => o.value === criterio) ?? opcoes[0]
    const sentido = atual.sentidos[invertida ? 1 : 0]
    const nome = `Ordenar ${assunto}: ${atual.label.toLocaleLowerCase("pt-BR")}, ${sentido.toLocaleLowerCase("pt-BR")}`
    // A dica fica calada com o menu aberto e depois de fechar: o Radix devolve o foco ao gatilho, e
    // o foco abriria o "Ordenar" de novo. Ela volta quando o cursor ou o foco saem do botão.
    const [menuAberto, setMenuAberto] = useState(false)
    const [dica, setDica] = useState(false)
    const calada = useRef(false)
    return (
        <DropdownMenu
            open={menuAberto}
            onOpenChange={(aberto) => {
                setMenuAberto(aberto)
                setDica(false)
                if (!aberto) calada.current = true
            }}
        >
            {compacta ? (
                <DropdownMenuTrigger asChild>
                    <TopBarAction type="button" label={nome} plate tooltip={false} disabled={disabled} className={className}>
                        <ArrowsUpDownIcon className="size-4" aria-hidden />
                    </TopBarAction>
                </DropdownMenuTrigger>
            ) : (
                <Tooltip
                    open={dica}
                    onOpenChange={(aberta) => {
                        if (aberta && (menuAberto || calada.current)) return
                        setDica(aberta)
                    }}
                >
                    <TooltipTrigger asChild>
                        <DropdownMenuTrigger asChild>
                            <Button
                                type="button"
                                variant="tertiary"
                                size="icon-lg"
                                aria-label={nome}
                                disabled={disabled}
                                className={className}
                                onPointerLeave={() => (calada.current = false)}
                                onBlur={() => (calada.current = false)}
                            >
                                <ArrowsUpDownIcon aria-hidden />
                            </Button>
                        </DropdownMenuTrigger>
                    </TooltipTrigger>
                    <TooltipContent>Ordenar</TooltipContent>
                </Tooltip>
            )}
            <DropdownMenuContent align="end" size="lg">
                <DropdownMenuHeader title="Ordenar por" />
                {/* O Radix chama o onValueChange também ao tocar na já escolhida; só outra troca o critério. */}
                <DropdownMenuRadioGroup value={criterio} onValueChange={(v) => v !== criterio && onCriterioChange(v as T)}>
                    {opcoes.map((o) => (
                        <DropdownMenuRadioItem
                            key={o.value}
                            value={o.value}
                            indicator="check"
                            indicatorIcon={
                                <ArrowDownIcon
                                    aria-hidden
                                    className={cn("text-foreground transition-transform duration-(--duration-fast)", invertida && "rotate-180")}
                                />
                            }
                            onSelect={(e) => {
                                if (o.value !== criterio) return
                                e.preventDefault()
                                onInvertidaChange(!invertida)
                            }}
                        >
                            <o.icon aria-hidden />
                            <span className="flex min-w-0 flex-col">
                                {o.label}
                                {/* Sempre à vista: a escolhida diz o sentido atual; as outras, o sentido em que começam. */}
                                <span className="text-xs text-muted-foreground">
                                    {o.value === criterio ? sentido : o.sentidos[0]}
                                </span>
                            </span>
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
