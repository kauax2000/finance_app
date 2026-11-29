"use client"

import * as React from "react"
import { BanknotesIcon, CalendarIcon, ClockIcon, LanguageIcon, PlusIcon } from "@heroicons/react/16/solid"

import { MenuDeOrdem, type OpcaoDeOrdem } from "@/components/layout/menu-de-ordem"
import { usePageChromeFilter } from "@/components/layout/page-chrome-provider"
import {
    DialogBody,
    DialogCloseButton,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { FieldLegend, FieldSet } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Toolbar, ToolbarActions } from "@/components/ui/toolbar"
import { TopBarAction, TopBarActionGroup } from "@/components/ui/top-bar"
import { cn } from "@/lib/utils"
import type { Ordem, TipoFiltro } from "@/lib/subscriptions/agenda"

const TIPOS: { value: TipoFiltro; label: string }[] = [
    { value: "todas", label: "Todas" },
    { value: "despesa", label: "Despesas" },
    { value: "receita", label: "Receitas" },
]

const ORDENS: OpcaoDeOrdem<Ordem>[] = [
    { value: "criacao", label: "Ordem de criação", icon: ClockIcon, sentidos: ["Mais antigas primeiro", "Mais novas primeiro"] },
    { value: "proxima", label: "Próxima cobrança", icon: CalendarIcon, sentidos: ["Mais perto primeiro", "Mais longe primeiro"] },
    { value: "nome", label: "Nome", icon: LanguageIcon, sentidos: ["A → Z", "Z → A"] },
    { value: "valor", label: "Valor", icon: BanknotesIcon, sentidos: ["Maior primeiro", "Menor primeiro"] },
]

function AbasDeTipo({
    tipo,
    onTipoChange,
    disabled,
    className,
}: {
    tipo: TipoFiltro
    onTipoChange: (v: TipoFiltro) => void
    disabled: boolean
    className?: string
}) {
    return (
        <Tabs
            value={tipo}
            onValueChange={(v) => onTipoChange(v as TipoFiltro)}
            className={cn("w-full md:w-auto", className)}
        >
            <TabsList aria-label="Tipo" className="w-full md:w-auto">
                {TIPOS.map((t) => (
                    <TabsTrigger key={t.value} value={t.value} disabled={disabled}>
                        {t.label}
                    </TabsTrigger>
                ))}
            </TabsList>
        </Tabs>
    )
}

export function SubscriptionsToolbar({
    tipo,
    onTipoChange,
    ordem,
    onOrdemChange,
    invertida,
    onInvertidaChange,
    onNewSubscription,
    disabled,
}: {
    tipo: TipoFiltro
    onTipoChange: (v: TipoFiltro) => void
    ordem: Ordem
    onOrdemChange: (v: Ordem) => void
    invertida: boolean
    onInvertidaChange: (invertida: boolean) => void
    onNewSubscription: () => void
    /** Sem assinatura nenhuma: tipo e ordem ficam desligados; "Nova assinatura", não. */
    disabled: boolean
}) {
    const [folhaAberta, setFolhaAberta] = React.useState(false)
    const ativo = tipo !== "todas" || ordem !== "criacao" || invertida
    const sentidos = (ORDENS.find((o) => o.value === ordem) ?? ORDENS[0]).sentidos

    // No telefone o tipo e a ordem moram na folha, aberta pelo filtro do cabeçalho.
    usePageChromeFilter({
        label: ativo ? "Filtros e ordenação — ativos" : "Filtros e ordenação",
        active: ativo,
        disabled,
        onOpen: () => setFolhaAberta(true),
    })

    return (
        <>
            {/* Rola com a lista, como em Transações e Categorias: não fica presa no topo. */}
            <Toolbar>
                {/* No telefone as abas ocupam a linha e o "+" fica à direita, como em Categorias. */}
                <AbasDeTipo
                    tipo={tipo}
                    onTipoChange={onTipoChange}
                    disabled={disabled}
                    className="min-w-0 flex-1 md:max-w-full md:flex-none"
                />

                <ToolbarActions>
                    <MenuDeOrdem
                        assunto="assinaturas"
                        opcoes={ORDENS}
                        criterio={ordem}
                        onCriterioChange={onOrdemChange}
                        invertida={invertida}
                        onInvertidaChange={onInvertidaChange}
                        disabled={disabled}
                        className="max-md:hidden"
                    />
                    {/* No desktop "Nova assinatura" mora no cabeçalho da página. */}
                    <TopBarActionGroup className="md:hidden">
                        <TopBarAction type="button" label="Nova assinatura" plate tooltip={false} onClick={onNewSubscription}>
                            <PlusIcon className="size-4" aria-hidden />
                        </TopBarAction>
                    </TopBarActionGroup>
                </ToolbarActions>
            </Toolbar>

            <Sheet open={folhaAberta} onOpenChange={setFolhaAberta}>
                <SheetContent side="bottom" variant="flush">
                    <DialogHeader>
                        <DialogTitle>Filtros e ordenação</DialogTitle>
                        <DialogDescription>
                            O que aparece na lista e em que ordem.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogBody>
                        <div className="flex flex-col gap-6 pb-2">
                            <FieldSet>
                                <FieldLegend>Tipo</FieldLegend>
                                <AbasDeTipo
                                    tipo={tipo}
                                    onTipoChange={onTipoChange}
                                    disabled={disabled}
                                />
                            </FieldSet>
                            <FieldSet>
                                <FieldLegend>Ordenar por</FieldLegend>
                                <RadioGroup
                                    value={ordem}
                                    onValueChange={(v) => onOrdemChange(v as Ordem)}
                                >
                                    {ORDENS.map((o) => (
                                        <RadioGroupItem key={o.value} value={o.value}>
                                            {o.label}
                                        </RadioGroupItem>
                                    ))}
                                </RadioGroup>
                            </FieldSet>
                            <FieldSet>
                                <FieldLegend>Sentido</FieldLegend>
                                <RadioGroup
                                    value={invertida ? "invertida" : "partida"}
                                    onValueChange={(v) => onInvertidaChange(v === "invertida")}
                                >
                                    <RadioGroupItem value="partida">{sentidos[0]}</RadioGroupItem>
                                    <RadioGroupItem value="invertida">{sentidos[1]}</RadioGroupItem>
                                </RadioGroup>
                            </FieldSet>
                        </div>
                    </DialogBody>
                    <DialogCloseButton />
                </SheetContent>
            </Sheet>
        </>
    )
}
