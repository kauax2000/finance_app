"use client"

import { useRef, useState, type FormEvent, type RefObject } from "react"
import { CheckIcon, ChevronRightIcon } from "@heroicons/react/16/solid"

import { CartaoLadrilho } from "./cartao-ladrilho"
import { Caption } from "@/components/ui/typography"
import { useWorkspace } from "@/components/workspace-provider"
import {
    Dialog,
    DialogBody,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogMedia,
    DialogTitle,
} from "@/components/ui/dialog"
import { Form, FormCancel, FormError, FormInput, FormSubmit } from "@/components/ui/form"
import { updateCreditCard } from "@/lib/credit-cards/mutations"
import { parseMoneyBrl } from "@/lib/money-brl"
import type { CreditCard } from "@/lib/supabase"
import { toastError, toastSuccess } from "@/lib/toast"

/** O limite digitado, ou `null` se vazio, inválido ou não positivo. */
export function valorDoLimite(texto: string): number | null {
    const v = parseMoneyBrl(texto)
    return v !== null && v > 0 ? v : null
}

/** Grava só o `credit_limit`; na fila offline conta como salvo. */
export async function salvarLimite(input: {
    workspaceId: string
    cardId: string
    valor: number
}): Promise<{ ok: true } | { ok: false; errorMessage: string }> {
    const r = await updateCreditCard({
        workspaceId: input.workspaceId,
        cardId: input.cardId,
        patch: { credit_limit: input.valor },
    })
    return r.ok ? { ok: true } : { ok: false, errorMessage: r.errorMessage }
}

export function LimiteDialog({
    card,
    open,
    onOpenChange,
    retornoFoco,
}: {
    card: CreditCard
    open: boolean
    onOpenChange: (open: boolean) => void
    /** Quem recebe o foco ao fechar (o gatilho; o menu que o abriu já foi embora). */
    retornoFoco?: RefObject<HTMLElement | null>
}) {
    const [salvando, setSalvando] = useState(false)

    return (
        <Dialog surface="auto" open={open} onOpenChange={onOpenChange} pending={salvando}>
            <DialogContent
                size="sm"
                onCloseAutoFocus={(e) => {
                    if (!retornoFoco?.current) return
                    e.preventDefault()
                    retornoFoco.current.focus()
                }}
            >
                <FormDoLimite key={card.id} card={card} onOpenChange={onOpenChange} onSalvando={setSalvando} />
            </DialogContent>
        </Dialog>
    )
}

function FormDoLimite({
    card,
    onOpenChange,
    onSalvando,
}: {
    card: CreditCard
    onOpenChange: (open: boolean) => void
    onSalvando: (salvando: boolean) => void
}) {
    const { currentWorkspaceId } = useWorkspace()
    const [texto, setTexto] = useState("")
    const [erro, setErro] = useState<string | null>(null)
    const valor = valorDoLimite(texto)

    // O `Form` não impede o envio nativo: sem o `preventDefault`, o Enter recarregava a página.
    const enviar = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        if (valor === null || !currentWorkspaceId) return
        setErro(null)
        onSalvando(true)
        let r
        try {
            r = await salvarLimite({ workspaceId: currentWorkspaceId, cardId: card.id, valor })
        } finally {
            onSalvando(false)
        }
        if (!r.ok) {
            setErro(r.errorMessage)
            return
        }
        toastSuccess(`Limite do ${card.name} salvo`, { id: "salvar-limite" })
        onOpenChange(false)
    }

    return (
        <Form onSubmit={enviar}>
            <DialogHeader>
                <DialogMedia>
                    <CartaoLadrilho nome={card.name} size="xs" />
                </DialogMedia>
                <DialogTitle>{`Limite do ${card.name}`}</DialogTitle>
                <DialogDescription>{`${card.name} · final ${card.last_four}`}</DialogDescription>
            </DialogHeader>
            <DialogBody>
                <FormInput
                    money
                    autoFocus
                    size="xl"
                    label="Limite total"
                    value={texto}
                    onValueChange={setTexto}
                />
                <FormError>{erro}</FormError>
            </DialogBody>
            <DialogFooter>
                <FormCancel onClick={() => onOpenChange(false)}>Cancelar</FormCancel>
                <FormSubmit disabled={valor === null}>Salvar</FormSubmit>
            </DialogFooter>
        </Form>
    )
}

export function Marca({ feito }: { feito?: boolean }) {
    return feito ? (
        <span className="grid size-5.5 shrink-0 place-items-center rounded-full bg-foreground text-background">
            <CheckIcon className="size-3.5" />
        </span>
    ) : (
        <span className="size-5.5 shrink-0 rounded-full border-[1.5px] border-dashed border-muted-foreground" />
    )
}

export function Texto({ titulo, sub, feito }: { titulo: string; sub?: string; feito?: boolean }) {
    return (
        <span className="flex min-w-0 flex-1 flex-col">
            <span className={feito ? "text-sm font-medium text-muted-foreground line-through" : "text-sm font-medium"}>
                {titulo}
            </span>
            {sub ? <Caption>{sub}</Caption> : null}
        </span>
    )
}

/** O passo "Cadastrar o limite" do cartão sem compras: fechado é uma linha; aberto, o campo no lugar. */
export function PassoDoLimite({ card, className }: { card: CreditCard; className: string }) {
    const { currentWorkspaceId } = useWorkspace()
    const [aberto, setAberto] = useState(false)
    const [texto, setTexto] = useState("")
    const valor = valorDoLimite(texto)
    const enviando = useRef(false)

    const enviar = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        if (valor === null || !currentWorkspaceId || enviando.current) return
        enviando.current = true
        let r
        try {
            r = await salvarLimite({ workspaceId: currentWorkspaceId, cardId: card.id, valor })
        } finally {
            enviando.current = false
        }
        if (!r.ok) {
            toastError(r.errorMessage, { id: "salvar-limite" })
            return
        }
        toastSuccess(`Limite do ${card.name} salvo`, { id: "salvar-limite" })
        setTexto("")
        setAberto(false)
    }

    if (!aberto) {
        return (
            <button
                type="button"
                className={className}
                onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setAberto(true)
                }}
            >
                <Marca />
                <Texto titulo="Cadastrar o limite" sub="Para ver quanto ainda dá para gastar" />
                <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" />
            </button>
        )
    }

    // O cartão todo é um link esticado: nada do que se faz aqui dentro chega a ele.
    return (
        <div
            className="relative z-10 flex w-full items-center gap-3 px-3 py-2.5"
            onPointerDown={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget) && texto.trim() === "") setAberto(false)
            }}
        >
            <Marca />
            <Form
                layout="none"
                labels="hidden"
                onSubmit={enviar}
                onClick={(e) => e.stopPropagation()}
                className="flex min-w-0 flex-1 items-center gap-2"
            >
                <FormInput
                    money
                    autoFocus
                    label={`Limite do ${card.name}`}
                    aria-label={`Limite do ${card.name}`}
                    fieldClassName="min-w-0 flex-1"
                    value={texto}
                    onValueChange={setTexto}
                    onKeyDown={(e) => {
                        if (e.key === "Escape") {
                            e.stopPropagation()
                            setAberto(false)
                        }
                    }}
                />
                <FormSubmit size="icon-sm" aria-label="Salvar limite" disabled={valor === null}>
                    <CheckIcon />
                </FormSubmit>
            </Form>
        </div>
    )
}
