"use client"

import { corDaCategoria } from "@/lib/tile-palette"
import { useState } from "react"
import { EllipsisHorizontalIcon, PencilIcon, StopCircleIcon, TrashIcon } from "@heroicons/react/16/solid"
import { CategoryIconPreview, normalizeCategoryIcon } from "@/components/categories/category-appearance-fields"
import type { InstallmentSummary } from "@/components/transactions/installment-purchase-section"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ColorTile } from "@/components/ui/color-tile"
import {
  DescriptionDetails,
  DescriptionList,
  DescriptionListItem,
  DescriptionTerm,
} from "@/components/ui/description-list"
import {
  DialogBody,
  DialogCloseButton,
  DialogDescription,
  DialogHeader,
  DialogHeaderRow,
  DialogTitle,
} from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Item, ItemActions, ItemContent, ItemGroup, ItemLink, ItemTitle } from "@/components/ui/item"
import { MoneyDisplay } from "@/components/ui/money-display"
import { Progress } from "@/components/ui/progress"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import { SkeletonGroup, SkeletonText } from "@/components/ui/skeleton"
import { Caption, Muted } from "@/components/ui/typography"
import { estadoDoPlano, fimDoPlano, linhasDoPlano, slotDoLancamento, type LinhaDoPlano } from "@/lib/detalhe/plano"
import { currencyBRL } from "@/lib/formatters"
import { paymentMethodLabel } from "@/lib/payment-methods"
import type { Transaction, TransactionInstallmentPlanRef } from "@/lib/supabase"
import { formatMonthShortPtBr, parseYmdLocal } from "@/lib/transaction-date"
import { toastSuccess } from "@/lib/toast"
import { encerrarNasListas } from "@/lib/transactions/otimista"
import { useQueryClient } from "@tanstack/react-query"
import { useWorkspace } from "@/components/workspace-provider"
import { cn } from "@/lib/utils"

const ESTADO: Record<LinhaDoPlano["estado"], { rotulo: string; badge: Parameters<typeof Badge>[0] }> = {
  lancada: { rotulo: "lançada", badge: { tone: "info" } },
  prevista: { rotulo: "prevista", badge: { tone: "warning" } },
  "nao-sera-lancada": { rotulo: "não será lançada", badge: { variant: "outline" } },
}

/** "2026-11-11" → "11 nov"; com `ano`, "nov 2026". */
function dataCurta(ymd: string, ano = false): string {
  const d = parseYmdLocal(ymd.slice(0, 10))
  if (!d) return ymd
  return ano ? `${formatMonthShortPtBr(d)} ${d.getFullYear()}` : `${d.getDate()} ${formatMonthShortPtBr(d)}`
}

/**
 * A folha do plano parcelado, aberta pelo "ver parcelas" do detalhe, por cima
 * dele (o `Sheet` empilha; no telefone vira a gaveta). Lê o plano e o resumo
 * que o detalhe já carregou: nada de consulta nova para a lista.
 */
/** O ladrilho de cada par (parcela, próxima, termina em): a superfície, o fio e o canto (rounded-surface) dos cartões do detalhe, que lê sobre o vidro; rótulo sobre valor. */
const TILE = "rounded-surface border border-border bg-card bg-clip-padding px-3 py-2"
const VALOR_DO_TILE = "font-medium whitespace-nowrap"

export function FolhaDoPlano({
  open,
  onOpenChange,
  transaction: t,
  plano,
  resumo,
  kn,
  onEditar,
  editarDesabilitado,
  onExcluir,
  onAbrirParcela,
  onEncerrado,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  transaction: Transaction
  plano: TransactionInstallmentPlanRef
  resumo: InstallmentSummary
  kn: { k: number; n: number } | null
  onEditar: () => void
  /** A releitura do plano ainda não voltou: editar agora zeraria o que for digitado. */
  editarDesabilitado?: boolean
  onExcluir: () => void
  /** Sem ela, as parcelas lançadas não são clicáveis. */
  onAbrirParcela?: (transactionId: string) => void
  onEncerrado: () => void
}) {
  const [confirmar, setConfirmar] = useState(false)
  const [encerrando, setEncerrando] = useState(false)
  const queryClient = useQueryClient()
  const { currentWorkspaceId } = useWorkspace()

  const n = plano.total_installments
  const estado = estadoDoPlano(plano)
  const linhas = resumo.scheduleRows ? linhasDoPlano(plano, resumo.scheduleRows) : null
  const lancadas = linhas?.filter((l) => l.estado === "lancada").length ?? 0
  const slotAberto = slotDoLancamento(resumo.scheduleRows, t.id, kn)
  const fim = linhas ? fimDoPlano(linhas) : null

  const descricao = (plano.description?.trim() || t.description?.trim() || "Compra parcelada").replace(/ \(\d+\/\d+\)$/, "")
  const cartao = t.payment_method === "credit_card" ? t.payment_card?.name : null
  const meio = [t.category?.name ?? "Sem categoria", cartao ?? paymentMethodLabel(plano.payment_method ?? t.payment_method)]
    .filter(Boolean)
    .join(" · ")

  const encerrar = async () => {
    const ws = currentWorkspaceId ?? t.workspace_id
    if (!ws) return
    setEncerrando(true)
    // Otimista: o plano já aparece encerrado; o erro volta e vira toast (como antes).
    const ok = await encerrarNasListas({ queryClient, workspaceId: ws, planId: plano.id })
    setEncerrando(false)
    if (!ok) return
    setConfirmar(false)
    toastSuccess("Parcelamento encerrado")
    onEncerrado()
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" size="md" className="flex w-full flex-col gap-0 overflow-hidden p-0">
        <DialogHeader>
          <DialogHeaderRow
            endAdornment={
              <>
                {/* As ações moram no ⋯, como no detalhe do lançamento: o rodapé de três botões tomava a folha. */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button type="button" variant="tertiary" size="icon-md" aria-label="Mais opções do plano">
                      <EllipsisHorizontalIcon aria-hidden />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" size="xl">
                    <DropdownMenuItem onClick={onEditar} disabled={editarDesabilitado}>
                      <PencilIcon aria-hidden />
                      Editar plano
                    </DropdownMenuItem>
                    {estado === "ativo" ? (
                      <DropdownMenuItem onClick={() => setConfirmar(true)}>
                        <StopCircleIcon aria-hidden />
                        Encerrar parcelamento
                      </DropdownMenuItem>
                    ) : null}
                    <DropdownMenuItem variant="destructive" onClick={onExcluir}>
                      <TrashIcon aria-hidden />
                      Excluir compra
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <DialogCloseButton placement="inline" />
              </>
            }
          >
            <DialogTitle>Compra parcelada</DialogTitle>
          </DialogHeaderRow>
        </DialogHeader>
        <DialogDescription className="sr-only">
          {descricao}, {n} parcelas de {currencyBRL(Number(plano.installment_amount))}.
        </DialogDescription>

        <DialogBody className="flex flex-col gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <ColorTile size="xl" color={corDaCategoria(t.category, t.type)}>
              <CategoryIconPreview name={normalizeCategoryIcon(t.category?.icon)} />
            </ColorTile>
            <div className="min-w-0">
              <p className="truncate font-medium">{descricao}</p>
              <Muted className="truncate">{meio}</Muted>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            {/* O número grande é o que ainda vai sair do bolso, e leva o nome em cima: sem rótulo, lia como o já pago. */}
            {estado === "ativo" ? (
              <>
                <div className="flex flex-col">
                  <Caption>falta pagar</Caption>
                  <MoneyDisplay size="2xl" value={resumo.remaining ?? resumo.totalPurchase} />
                </div>
                <Caption>
                  já pago {currencyBRL(resumo.posted ?? 0)} de{" "}
                  {currencyBRL(resumo.totalPurchase)}
                </Caption>
              </>
            ) : (
              <div className="flex flex-col">
                <Caption>{estado === "quitado" ? "total pago" : "pago até encerrar"}</Caption>
                <div className="flex items-center gap-2">
                  <MoneyDisplay
                    size="2xl"
                    value={estado === "quitado" ? resumo.totalPurchase : (resumo.posted ?? 0)}
                  />
                  <Badge tone={estado === "quitado" ? "success" : "neutral"}>{estado}</Badge>
                </div>
              </div>
            )}
          </div>

          <Progress
            className="[--progress-highlight:var(--color-warning)]"
            value={lancadas}
            max={n}
            segments={n}
            highlight={slotAberto != null ? { from: slotAberto - 1, to: slotAberto } : undefined}
            aria-label={`${lancadas} de ${n} parcelas lançadas`}
          />

          <DescriptionList columns={3} className="gap-2">
            <DescriptionListItem className={TILE}>
              <DescriptionTerm>parcela</DescriptionTerm>
              <DescriptionDetails className={VALOR_DO_TILE}>
                <MoneyDisplay value={Number(plano.installment_amount)} />
              </DescriptionDetails>
            </DescriptionListItem>
            {estado === "ativo" && plano.next_billing_date ? (
              <DescriptionListItem className={TILE}>
                <DescriptionTerm>próxima</DescriptionTerm>
                <DescriptionDetails className={VALOR_DO_TILE}>{dataCurta(plano.next_billing_date)}</DescriptionDetails>
              </DescriptionListItem>
            ) : null}
            <DescriptionListItem className={TILE}>
              <DescriptionTerm>termina em</DescriptionTerm>
              {/* Ativo sem próxima data: o fim não se sabe, e o "—" não finge que acabou. */}
              <DescriptionDetails className={VALOR_DO_TILE}>{fim ? dataCurta(fim, true) : "—"}</DescriptionDetails>
            </DescriptionListItem>
          </DescriptionList>

          {linhas == null ? (
            <SkeletonGroup label="Carregando parcelas">
              <SkeletonText lines={4} />
            </SkeletonGroup>
          ) : (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <Caption className="font-semibold">Parcelas</Caption>
                <Caption className="nums font-semibold">{n}</Caption>
              </div>
              <Card padding="none" className="overflow-hidden">
                <ItemGroup variant="divided">
                  {linhas.map((l) => {
                    const clicavel = l.estado === "lancada" && l.transactionId != null && onAbrirParcela != null
                    const rotulo = `${l.slot}/${n}`
                    const aberta = l.slot === slotAberto
                    return (
                      // A lançada abre o detalhe dela: o `ItemLink` estica o botão sobre a linha (sem bloco dentro de botão).
                      <Item
                        key={l.slot}
                        variant="flush"
                        size="sm"
                        interactive={clicavel}
                        aria-current={aberta ? "true" : undefined}
                      >
                        <ItemTitle
                          className={cn(
                            "nums w-10 shrink-0",
                            aberta ? "font-semibold text-warning" : "font-normal text-muted-foreground"
                          )}
                        >
                          {clicavel ? (
                            <ItemLink onClick={() => onAbrirParcela(l.transactionId!)}>{rotulo}</ItemLink>
                          ) : (
                            rotulo
                          )}
                        </ItemTitle>
                        <ItemContent className={cn("nums truncate", aberta && "font-medium text-warning")}>{l.data ? dataCurta(l.data) : "—"}</ItemContent>
                        <ItemActions>
                          <Badge size="sm" {...ESTADO[l.estado].badge}>
                            {ESTADO[l.estado].rotulo}
                          </Badge>
                          <MoneyDisplay value={l.valor} className="font-medium whitespace-nowrap" />
                        </ItemActions>
                      </Item>
                    )
                  })}
                </ItemGroup>
              </Card>
            </div>
          )}
        </DialogBody>

        {/* A folha mede 448: as três ações não cabem lado a lado, e empilham como no telefone. */}
        <AlertDialog pending={encerrando} open={confirmar} onOpenChange={setConfirmar}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Encerrar o parcelamento?</AlertDialogTitle>
              <AlertDialogDescription>
                {lancadas === 1 ? "A parcela lançada fica." : `As ${lancadas} parcelas lançadas ficam.`} As próximas não serão lançadas.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault()
                  void encerrar()
                }}
              >
                encerrar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SheetContent>
    </Sheet>
  )
}
