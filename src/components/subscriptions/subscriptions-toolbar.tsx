"use client"

import * as React from "react"
import { ArrowsUpDownIcon, PlusIcon } from "@heroicons/react/16/solid"

import { usePageChromeFilter } from "@/components/layout/page-chrome-provider"
import { Button } from "@/components/ui/button"
import {
    DialogBody,
    DialogCloseButton,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuHeader,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { FieldLegend, FieldSet } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
    Toolbar,
    ToolbarActions,
    ToolbarButton,
    ToolbarFilters,
    ToolbarSearch,
} from "@/components/ui/toolbar"
import type { Ordem, TipoFiltro } from "@/lib/subscriptions/agenda"

const TIPOS: { value: TipoFiltro; label: string }[] = [
    { value: "todas", label: "Todas" },
    { value: "despesa", label: "Despesas" },
    { value: "receita", label: "Receitas" },
]

const ORDENS: { value: Ordem; label: string }[] = [
    { value: "proxima", label: "Próxima cobrança" },
    { value: "nome", label: "Nome" },
    { value: "valor", label: "Valor" },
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
            className={className}
        >
            <TabsList aria-label="Tipo">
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
    q,
    onQChange,
    tipo,
    onTipoChange,
    ordem,
    onOrdemChange,
    onNewSubscription,
    disabled,
}: {
    q: string
    onQChange: (v: string) => void
    tipo: TipoFiltro
    onTipoChange: (v: TipoFiltro) => void
    ordem: Ordem
    onOrdemChange: (v: Ordem) => void
    onNewSubscription: () => void
    /** Sem assinatura nenhuma: busca, tipo e ordem ficam desligados; "Nova assinatura", não. */
    disabled: boolean
}) {
    const [folhaAberta, setFolhaAberta] = React.useState(false)
    const ativo = tipo !== "todas" || ordem !== "proxima"

    // No telefone o tipo e a ordem moram na folha, aberta pelo filtro do cabeçalho.
    usePageChromeFilter({
        label: ativo ? "Filtros e ordenação — ativos" : "Filtros e ordenação",
        active: ativo,
        disabled,
        onOpen: () => setFolhaAberta(true),
    })

    return (
        <>
            {/* Presa sob a barra do topo enquanto a lista rola; a placa atravessa
                a calha da página, como em Contas a pagar. */}
            <Toolbar
                sticky
                className="[--toolbar-bleed:--spacing(4)] md:[--toolbar-bleed:--spacing(6)]"
            >
                <ToolbarFilters>
                    <ToolbarSearch
                        value={q}
                        onChange={(e) => onQChange(e.target.value)}
                        onClear={() => onQChange("")}
                        placeholder="Buscar assinatura"
                        aria-label="Buscar assinatura"
                        disabled={disabled}
                    />
                    <AbasDeTipo
                        tipo={tipo}
                        onTipoChange={onTipoChange}
                        disabled={disabled}
                        className="shrink-0 max-md:hidden"
                    />
                </ToolbarFilters>

                <ToolbarActions>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                type="button"
                                variant="tertiary"
                                className="max-md:hidden"
                                disabled={disabled}
                            >
                                <ArrowsUpDownIcon aria-hidden />
                                Ordenar
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" size="lg">
                            <DropdownMenuHeader title="Ordenar por" />
                            <DropdownMenuRadioGroup
                                value={ordem}
                                onValueChange={(v) => onOrdemChange(v as Ordem)}
                            >
                                {ORDENS.map((o) => (
                                    <DropdownMenuRadioItem
                                        key={o.value}
                                        value={o.value}
                                        indicator="check"
                                    >
                                        {o.label}
                                    </DropdownMenuRadioItem>
                                ))}
                            </DropdownMenuRadioGroup>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    {/* No desktop "Nova assinatura" mora no cabeçalho da página. */}
                    {/* No telefone, só o ícone (o rótulo segue como nome): a busca fica com a largura. */}
                    <ToolbarButton
                        type="button"
                        variant="secondary"
                        collapse
                        className="md:hidden"
                        icon={<PlusIcon aria-hidden />}
                        label="Nova assinatura"
                        onClick={onNewSubscription}
                    />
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
                        </div>
                    </DialogBody>
                    <DialogCloseButton />
                </SheetContent>
            </Sheet>
        </>
    )
}
