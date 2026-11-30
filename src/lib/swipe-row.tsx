"use client"

import * as React from "react"
import { animate, useReducedMotion } from "motion/react"

import type { DataTableAction } from "@/components/ui/data-table"
import { assentarDeslize, elastico, larguraDaFaixa, progressoDoDeslize, travarDirecao } from "@/lib/deslize"
import { BALANCO, MOLA } from "@/lib/spring"
import { tatil } from "@/lib/tatil"
import { cn } from "@/lib/utils"

/**
 * `SwipeRow`: a linha que desliza para a esquerda e revela as ações dela, como a lista do iOS. É a do gêmeo do
 * `DataTable` (`mobileSwipe`) e de toda lista do app que tem ações (assinaturas, notificações, convites).
 * Só o dedo (`pointerType === "touch"`), e só depois de a trava de direção dizer "x"; na vertical, a rolagem
 * segue. Passou da metade das ações, abre; menos, volta. Sem deslize total: puxar até o fim não executa nada.
 * Sem `aberta`, a linha guarda o próprio estado; o toque fora ou a rolagem a fecha, então uma lista de linhas
 * soltas já abre uma por vez.
 */
function LinhaQueDesliza<T>({
  row,
  label,
  actions,
  aberta: abertaProp,
  onAbrir,
  onFechar,
  marcando = false,
  inset = false,
  fio = false,
  className,
  frenteClassName,
  children,
}: {
  row: T
  label: string
  actions: DataTableAction<T>[]
  /** Controlada por quem junta as linhas; sem ela, a linha guarda o próprio estado. */
  aberta?: boolean
  onAbrir?: () => void
  onFechar?: () => void
  /** Uma seleção em curso: o toque marca, e o deslize não começa. */
  marcando?: boolean
  inset?: boolean
  /** A linha tem o fio de baixo do `inset` (todas menos a última do cartão). */
  fio?: boolean
  /** O fundo de trás da linha, para quem mora sobre vidro (`bg-transparent`). */
  className?: string
  /** O fundo da linha que anda; deve ser opaco enquanto `data-solta`, senão as ações vazam por ela. */
  frenteClassName?: string
  children: React.ReactNode
}) {
  const [abertaPropria, setAbertaPropria] = React.useState(false)
  const aberta = abertaProp ?? abertaPropria
  const abrirLinha = () => {
    setAbertaPropria(true)
    onAbrir?.()
  }
  const fecharLinha = () => {
    setAbertaPropria(false)
    onFechar?.()
  }
  const caixa = React.useRef<HTMLDivElement>(null)
  const frente = React.useRef<HTMLDivElement>(null)
  const posicao = React.useRef(0)
  const mola = React.useRef<{ stop: () => void } | null>(null)
  const gesto = React.useRef<{ x: number; y: number; base: number; direcao: "x" | "y" | null } | null>(null)
  // O toque que terminou num arraste não é clique.
  const arrastou = React.useRef(false)
  const [armada, setArmada] = React.useState<string | null>(null)
  const reduzido = useReducedMotion()
  const largura = larguraDaFaixa(actions.length)
  // O `mover` é chamado por ouvintes e molas estáveis: lê a largura mais nova por ref.
  const larguraRef = React.useRef(largura)
  React.useLayoutEffect(() => {
    larguraRef.current = largura
  })

  const mover = (x: number) => {
    posicao.current = x
    const linha = frente.current
    if (linha) {
      linha.style.translate = x ? `${x}px 0` : ""
      // Os cantos ficam retos ao soltar: o arredondado do Mail do iOS 26 foi testado e
      // tirado a pedido do dono (18/11/2026), para comparar.
      linha.toggleAttribute("data-solta", x < 0)
    }
    // Em repouso a faixa das ações fica escondida: o vermelho cheio vazava pelo
    // antisserrilhado dos cantos arredondados da linha, como uma borda vermelha.
    const faixa = caixa.current?.querySelector<HTMLElement>("[data-slot=swipe-row-actions]")
    if (faixa) {
      faixa.style.visibility = x < 0 ? "visible" : ""
      // Os círculos crescem e aparecem com o arraste (sem transição própria).
      faixa.style.setProperty("--deslize", String(progressoDoDeslize(x, larguraRef.current)))
    }
  }
  // O alvo da mola em curso: soltar já a dispara, e o efeito de `aberta` que vem depois não a reinicia do zero.
  const alvoDaMola = React.useRef<number | null>(null)
  const parar = () => {
    mola.current?.stop()
    mola.current = null
    alvoDaMola.current = null
  }
  const assentar = React.useCallback(
    (alvo: number) => {
      if (mola.current && alvoDaMola.current === alvo) return
      parar()
      if (reduzido || posicao.current === alvo) return mover(alvo)
      alvoDaMola.current = alvo
      // Abrir assenta no balanço do app (passa um pouco e volta), como as outras molas
      // orgânicas; fechar volta na mola macia, sem passar do zero.
      mola.current = animate(posicao.current, alvo, { ...(alvo ? BALANCO : MOLA), onUpdate: (x) => mover(Math.min(0, x)) })
    },
    [reduzido]
  )
  // Os ouvintes de fora leem o fechar mais novo sem se reinscrever a cada render.
  const fechar = React.useRef(fecharLinha)
  React.useLayoutEffect(() => {
    fechar.current = fecharLinha
  })

  // Quem abre ou fecha por fora (outra linha abriu, um toque fora) também assenta.
  React.useEffect(() => {
    assentar(aberta ? -largura : 0)
    if (!aberta) setArmada(null)
  }, [aberta, largura, assentar])
  React.useEffect(() => () => mola.current?.stop(), [])

  // Aberta, fecha num toque fora dela ou numa rolagem (de qualquer região: o ouvinte é de captura).
  React.useEffect(() => {
    const el = caixa.current
    const janela = el?.ownerDocument.defaultView
    if (!aberta || !el || !janela) return
    const rolou = () => fechar.current()
    const fora = (e: PointerEvent) => {
      const alvo = e.target as Node | null
      if (!alvo || !el.contains(alvo)) fechar.current()
    }
    janela.addEventListener("scroll", rolou, { passive: true, capture: true })
    janela.document.addEventListener("pointerdown", fora, true)
    return () => {
      janela.removeEventListener("scroll", rolou, { capture: true })
      janela.document.removeEventListener("pointerdown", fora, true)
    }
  }, [aberta])

  const soltar = () => {
    const g = gesto.current
    gesto.current = null
    if (g?.direcao !== "x") return
    const alvo = assentarDeslize(posicao.current, largura)
    assentar(alvo)
    if (alvo) {
      // Só o que a pessoa fez: abrir uma linha fechada.
      if (!aberta) tatil()
      abrirLinha()
    } else fecharLinha()
  }

  return (
    <div
      ref={caixa}
      data-slot="swipe-row"
      data-open={aberta ? "" : undefined}
      className={cn(
        // Atrás dos botões fica o fundo da página, e não o do cartão: o cartão não
        // continua por baixo da linha que saiu (o Mail do iOS 26, a Lista VIP).
        // `isolate`: as camadas de dentro (o fio em `z-10`, a linha em `z-20`) ficam
        // locais; sem ele, a linha passava por cima do dia preso (`z-10`) ao rolar.
        "relative isolate overflow-hidden bg-background",
        !inset && "border-b border-border last:border-b-0",
        // O fio não anda com a linha: solta, o dela some e este, parado, fica no
        // lugar, do texto (`--fio-inicio`, medido ao soltar) até a borda.
        fio &&
          "has-data-solta:after:absolute has-data-solta:after:end-0 has-data-solta:after:start-(--fio-inicio,0px) has-data-solta:after:bottom-0 has-data-solta:after:z-10 has-data-solta:after:h-px has-data-solta:after:bg-border has-data-solta:after:content-['']",
        className
      )}
    >
      <div
        data-slot="swipe-row-actions"
        aria-hidden={!aberta}
        className="invisible absolute inset-y-0 end-0 flex items-center gap-2 px-2"
      >
        {actions.map((a) => {
          const destrutiva = a.variant === "destructive"
          const confirmar = armada === a.label
          return (
            <button
              key={a.label}
              type="button"
              tabIndex={aberta ? 0 : -1}
              aria-label={confirmar ? `${typeof a.confirm === "string" ? a.confirm : "Confirmar"} ${label}` : `${a.label} ${label}`}
              className={cn(
                "flex size-11 rounded-full items-center justify-center outline-none focus-visible:inset-ring-3 focus-visible:inset-ring-ring/45",
                // O ícone de 20 vem do `swipeIcon` (`20/solid`); sem ele, o `icon` fica nos 16 dele.
                a.swipeIcon ? "[&_svg]:size-5" : "[&_svg]:size-4",
                destrutiva
                  ? "bg-destructive text-destructive-foreground active:brightness-90"
                  : "bg-secondary text-secondary-foreground active:brightness-90"
              )}
              style={{ transform: "scale(calc(0.4 + 0.6 * var(--deslize, 0)))", opacity: "var(--deslize, 0)" }}
              onClick={(e) => {
                e.stopPropagation()
                // `confirm`: o primeiro toque só arma, como no menu.
                if (a.confirm && !confirmar) return setArmada(a.label)
                void a.onSelect(row)
                fecharLinha()
              }}
            >
              {a.swipeIcon ?? a.icon}
            </button>
          )
        })}
      </div>
      <div
        ref={frente}
        data-slot="swipe-row-row"
        // A vertical é do navegador (a rolagem); a horizontal chega aqui como `pointermove`.
        className={cn(
          "relative z-20 touch-pan-y overflow-hidden bg-card [&>[data-slot=item]]:rounded-none data-solta:[&_[data-slot=item-content]]:after:opacity-0",
          frenteClassName
        )}
        onPointerDown={(e) => {
          arrastou.current = false
          if (e.pointerType !== "touch" || marcando) return
          parar()
          gesto.current = { x: e.clientX, y: e.clientY, base: posicao.current, direcao: null }
          // Onde o fio parado começa: no texto, como o fio da linha.
          const conteudo = e.currentTarget.querySelector<HTMLElement>("[data-slot=item-content]")
          if (fio && conteudo && caixa.current) {
            const inicio = conteudo.getBoundingClientRect().left - caixa.current.getBoundingClientRect().left - posicao.current
            caixa.current.style.setProperty("--fio-inicio", `${inicio}px`)
          }
        }}
        onPointerMove={(e) => {
          const g = gesto.current
          if (!g || e.pointerType !== "touch") return
          const dx = e.clientX - g.x
          if (!g.direcao) {
            g.direcao = travarDirecao(dx, e.clientY - g.y)
            if (g.direcao === "y") return void (gesto.current = null)
            if (g.direcao === "x") {
              arrastou.current = true
              e.currentTarget.setPointerCapture?.(e.pointerId)
            }
          }
          if (g.direcao === "x") mover(elastico(g.base + dx, largura))
        }}
        onPointerUp={soltar}
        onPointerCancel={soltar}
        onClickCapture={(e) => {
          // Um arraste não é clique; e o toque numa linha aberta só a fecha.
          if (arrastou.current) {
            arrastou.current = false
          } else if (aberta) {
            fecharLinha()
          } else return
          e.preventDefault()
          e.stopPropagation()
        }}
      >
        {children}
      </div>
    </div>
  )
}

/** A linha de uma lista: sem ações a mostrar, ela é só os filhos (a linha sem permissão não desliza). */
export function SwipeRow<T>(props: React.ComponentProps<typeof LinhaQueDesliza<T>>) {
  return props.actions.length ? <LinhaQueDesliza {...props} /> : <>{props.children}</>
}
