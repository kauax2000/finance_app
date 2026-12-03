"use client"

import * as React from "react"
import { motion, useReducedMotion } from "motion/react"

import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton"
import { MOLA } from "@/lib/spring"
import { cn } from "@/lib/utils"

/**
 * A pilha da Carteira: cartões empilhados, cada um mostrando só a faixa de
 * cima (nome e o valor que importa), e o de baixo inteiro. É a lista de
 * cartões do telefone (`docs/design/cartoes/layout-opcoes-6.html`).
 *
 * A geometria: todo item depois do primeiro sobe 22px (`-mt-5.5`, o
 * `rounded-surface`) sobre o anterior, então os cantos de cima de um cartão
 * pousam no corpo do de trás, como na Carteira do iOS. A caixa da faixa mede
 * 84 (`h-21`), e 84 menos os 22 cobertos dá os 62 à vista. O alvo de toque é
 * a parte à vista: 62 na faixa, o cartão inteiro no de baixo — os dois
 * passam dos 44.
 *
 * A pilha não declara cor: a faixa e o rosto trazem a do próprio cartão
 * (`coresDoCartao`, pelo nome), e o texto da faixa vem do nó passado, nos dois temas.
 */

const INSTANTE = { duration: 0 } as const

export type CardStackEntry = {
  id: string
  /** O que se vê de um cartão atrás: nome e valor, alinhados ao topo (só os 62 de cima ficam à vista). Ocupa a caixa inteira. */
  strip: React.ReactNode
  /** O cartão inteiro, para o de baixo da pilha. */
  face: React.ReactNode
  /** O nome do botão quando o nó não tem texto lido (o `RegisteredCreditCardFace` é `aria-hidden`). */
  label?: string
}

type CardStackItemProps = Omit<React.ComponentProps<"button">, "onSelect"> & {
  /** O último da pilha: mostra o rosto inteiro em vez da faixa. */
  expanded?: boolean
  strip: React.ReactNode
  face: React.ReactNode
  selected?: boolean
}

/** O que o cartão mostra: a faixa ou, sendo o de baixo, o rosto inteiro com a faixa lida (sr-only). */
function ConteudoDoItem({ expanded, strip, face }: { expanded: boolean; strip: React.ReactNode; face: React.ReactNode }) {
  return expanded ? (
    <>
      {/* O nome do de baixo: o rosto costuma ser aria-hidden, e a faixa, lida e não vista, garante que o botão nunca fica sem nome. O `label` vence como aria-label. */}
      <span data-slot="card-stack-name" className="sr-only">
        {strip}
      </span>
      <span data-slot="card-stack-face" className="block w-full *:w-full">
        {face}
      </span>
    </>
  ) : (
    <span data-slot="card-stack-strip" className="block size-full *:size-full">
      {strip}
    </span>
  )
}

const ITEM_BASE = "relative block w-full overflow-hidden rounded-surface text-left"

/** Um cartão da pilha: um botão, com a faixa ou, sendo o de baixo, o rosto inteiro. */
function CardStackItem({ expanded = false, strip, face, selected = false, className, ...props }: CardStackItemProps) {
  return (
    <button
      type="button"
      data-slot="card-stack-item"
      data-expanded={expanded ? "" : undefined}
      data-selected={selected ? "true" : undefined}
      aria-current={selected ? true : undefined}
      className={cn(
        ITEM_BASE,
        "cursor-pointer outline-none",
        "transition-transform duration-(--duration-fast) ease-(--ease-out) motion-reduce:transition-none",
        "hover:-translate-y-1 active:-translate-y-0.5 motion-reduce:hover:translate-y-0 motion-reduce:active:translate-y-0",
        "focus-visible:ring-3 focus-visible:ring-ring/45 focus-visible:z-10",
        "data-selected:outline-2 data-selected:outline-offset-2 data-selected:outline-foreground data-selected:outline-solid",
        !expanded && "h-21",
        className
      )}
      {...props}
    >
      <ConteudoDoItem expanded={expanded} strip={strip} face={face} />
    </button>
  )
}

/**
 * O cartão que só se lê (a pilha sem `onSelect`, o convidado): nem botão nem
 * parada de Tab. O `label` vira o texto lido, e a faixa e o rosto ficam só à vista.
 */
function CardStackStaticItem({
  expanded,
  strip,
  face,
  label,
}: {
  expanded: boolean
  strip: React.ReactNode
  face: React.ReactNode
  label?: string
}) {
  return (
    <div data-slot="card-stack-item" data-static="" data-expanded={expanded ? "" : undefined} className={cn(ITEM_BASE, !expanded && "h-21")}>
      {label ? <span className="sr-only">{label}</span> : null}
      <span aria-hidden={label ? true : undefined} className="block size-full">
        <ConteudoDoItem expanded={expanded} strip={strip} face={face} />
      </span>
    </div>
  )
}

type CardStackProps = Omit<React.ComponentProps<"ul">, "onSelect" | "children"> & {
  items: CardStackEntry[]
  /** O toque num cartão. Sem ele a pilha só se lê: nenhum cartão é botão. */
  onSelect?: (id: string) => void
  selectedId?: string
  "aria-label": string
}

/** A pilha. A ordem é a de `items` (a urgência é de quem chama); trocar a ordem anda na `MOLA`. */
function CardStack({ items, onSelect, selectedId, className, ...props }: CardStackProps) {
  const reduzido = useReducedMotion() ?? false
  return (
    <ul data-slot="card-stack" role="list" className={cn("flex w-full flex-col", className)} {...props}>
      {items.map((item, i) => (
        <motion.li
          key={item.id}
          layout="position"
          transition={reduzido ? INSTANTE : MOLA}
          className={cn("relative", i > 0 && "-mt-5.5")}
        >
          {onSelect ? (
            <CardStackItem
              strip={item.strip}
              face={item.face}
              expanded={i === items.length - 1}
              selected={item.id === selectedId}
              aria-label={item.label}
              onClick={() => onSelect(item.id)}
            />
          ) : (
            <CardStackStaticItem strip={item.strip} face={item.face} expanded={i === items.length - 1} label={item.label} />
          )}
        </motion.li>
      ))}
    </ul>
  )
}

/** A pilha esperando: as faixas e o cartão de baixo, na mesma sobreposição. `group={false}` dentro de um esqueleto de página. */
function CardStackSkeleton({
  count = 3,
  group = true,
  className,
}: {
  count?: number
  group?: boolean
  className?: string
}) {
  const ossos = (
    <div data-slot="card-stack-skeleton" aria-hidden className={cn("flex w-full flex-col", className)}>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton
          key={i}
          shape="surface"
          className={cn(
            "w-full ring-2 ring-background",
            i > 0 && "-mt-5.5",
            // 1,586: a proporção ISO/IEC 7810 ID-1, a do RegisteredCreditCardFace.
            i === count - 1 ? "aspect-[1.586]" : "h-21"
          )}
        />
      ))}
    </div>
  )
  return group ? <SkeletonGroup label="Carregando os cartões…">{ossos}</SkeletonGroup> : ossos
}

export { CardStack, CardStackItem, CardStackSkeleton }
