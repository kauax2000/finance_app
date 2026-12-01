"use client"

import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { ArrowDownIcon } from "@heroicons/react/16/solid"

import { usePwaShellOptional } from "@/components/pwa/pwa-shell-context"
import { Spinner } from "@/components/ui/spinner"
import {
  DONO_DO_PUXAR,
  eixoDoPuxar,
  estaNoTopo,
  LIMITE_DO_PUXAR,
  resistencia,
  telaAtualiza,
} from "@/lib/puxar-para-atualizar"
import { tatil } from "@/lib/tatil"

/**
 * Puxar para atualizar, no telefone: com a página no topo, arrastar para baixo e soltar refaz as consultas à vista
 * e sincroniza a fila offline, como a lista do iOS. Vale em toda tela do app (mora na casca), sem tela escrever nada.
 * O gesto é do componente sob o dedo: campo, slider, gaveta, diálogo, carrossel, gráfico e qualquer rolagem em curso
 * ficam com ele (`DONO_DO_PUXAR`, `estaNoTopo`), e a página travada por um diálogo não puxa.
 * Ouvintes passivos: a rolagem e o elástico do iOS seguem do navegador.
 */
export function PuxarParaAtualizar() {
  const qc = useQueryClient()
  const pwa = usePwaShellOptional()
  const sincronizar = pwa?.syncNow
  const caixa = React.useRef<HTMLDivElement>(null)
  const seta = React.useRef<HTMLSpanElement>(null)
  const [atualizando, setAtualizando] = React.useState(false)
  const ocupado = React.useRef(false)

  const mostrar = React.useCallback((y: number, animar = false) => {
    const c = caixa.current
    if (!c) return
    c.style.transition = animar ? "transform var(--duration-spring) var(--ease-spring), opacity var(--duration-fast)" : "none"
    c.style.transform = `translateY(${y - 44}px)`
    c.style.opacity = String(Math.min(1, y / 32))
    if (seta.current) seta.current.style.transform = `rotate(${y >= LIMITE_DO_PUXAR ? 180 : 0}deg)`
  }, [])

  React.useEffect(() => {
    const doc = document
    let inicio: { x: number; y: number } | null = null
    let puxando = false
    let armou = false
    const soltar = () => {
      inicio = null
      puxando = false
      armou = false
    }

    const aoTocar = (e: TouchEvent) => {
      if (ocupado.current || e.touches.length !== 1) return soltar()
      const alvo = e.target instanceof Element ? e.target : null
      if (
        !alvo ||
        !window.matchMedia("(max-width: 767px)").matches ||
        !telaAtualiza(window.location.pathname) ||
        doc.body.hasAttribute("data-scroll-locked") ||
        alvo.closest(DONO_DO_PUXAR) ||
        !estaNoTopo(alvo)
      )
        return soltar()
      inicio = { x: e.touches[0].clientX, y: e.touches[0].clientY }
    }

    const aoMover = (e: TouchEvent) => {
      if (!inicio) return
      const t = e.touches[0]
      const dx = t.clientX - inicio.x
      const dy = t.clientY - inicio.y
      if (!puxando) {
        const eixo = eixoDoPuxar(dx, dy)
        if (!eixo) return
        if (eixo === "outro") return soltar()
        puxando = true
      }
      // A página começou a rolar (o elástico do iOS devolve o topo): o gesto deixou de ser de puxar.
      if ((doc.scrollingElement?.scrollTop ?? 0) > 0) {
        mostrar(0, true)
        return soltar()
      }
      const y = resistencia(dy)
      mostrar(y)
      if (y >= LIMITE_DO_PUXAR && !armou) {
        armou = true
        tatil()
      } else if (y < LIMITE_DO_PUXAR) armou = false
    }

    const aoSoltar = async () => {
      const vai = puxando && armou
      const tinha = puxando
      soltar()
      if (!tinha) return
      if (!vai) return mostrar(0, true)
      ocupado.current = true
      setAtualizando(true)
      mostrar(LIMITE_DO_PUXAR, true)
      // Um piso de 600ms: uma consulta no cache voltaria antes de a pessoa ver que algo aconteceu.
      await Promise.allSettled([
        qc.invalidateQueries(),
        sincronizar?.(),
        new Promise((r) => setTimeout(r, 600)),
      ])
      tatil("sucesso")
      setAtualizando(false)
      mostrar(0, true)
      ocupado.current = false
    }

    doc.addEventListener("touchstart", aoTocar, { passive: true })
    doc.addEventListener("touchmove", aoMover, { passive: true })
    doc.addEventListener("touchend", aoSoltar, { passive: true })
    doc.addEventListener("touchcancel", aoSoltar, { passive: true })
    return () => {
      doc.removeEventListener("touchstart", aoTocar)
      doc.removeEventListener("touchmove", aoMover)
      doc.removeEventListener("touchend", aoSoltar)
      doc.removeEventListener("touchcancel", aoSoltar)
    }
  }, [qc, sincronizar, mostrar])

  return (
    <div
      ref={caixa}
      data-slot="puxar-para-atualizar"
      className="pointer-events-none fixed inset-x-0 z-(--z-banner) flex justify-center opacity-0 md:hidden"
      style={{ top: "calc(var(--top-bar-bottom, 0px) + 8px)", transform: "translateY(-44px)" }}
    >
      <div
        role="status"
        aria-label={atualizando ? "Atualizando" : undefined}
        className="grid size-9 place-items-center rounded-full bg-popover text-muted-foreground shadow-md ring-1 ring-foreground/10"
      >
        {atualizando ? (
          <Spinner size="lg" />
        ) : (
          <span ref={seta} aria-hidden className="transition-transform duration-(--duration-fast)">
            <ArrowDownIcon className="size-4" />
          </span>
        )}
      </div>
    </div>
  )
}
