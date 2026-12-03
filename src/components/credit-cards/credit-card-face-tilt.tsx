"use client"

import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type ReactNode,
    type PointerEvent,
} from "react"
import { ehCursor } from "@/lib/pointer"
import { cn } from "@/lib/utils"

/** A física do `suave` do mockup (`cartao-glass-opcoes.html`, `ligar()`). */
export const MOLA = { maxDeg: 10, k: 0.075, amortecimento: 0.8, kLuz: 0.09, kLift: 0.07 } as const

export type EstadoDaMola = { rx: number; ry: number; vrx: number; vry: number; px: number; py: number; lift: number }
export type AlvoDaMola = { rx: number; ry: number; px: number; py: number; lift: number }

const NEUTRO: AlvoDaMola = { rx: 0, ry: 0, px: 0.5, py: 0.3, lift: 0 }
const PARADO: EstadoDaMola = { ...NEUTRO, vrx: 0, vry: 0 }

export function passoDaMola(s: EstadoDaMola, alvo: AlvoDaMola): EstadoDaMola {
    const vrx = (s.vrx + (alvo.rx - s.rx) * MOLA.k) * MOLA.amortecimento
    const vry = (s.vry + (alvo.ry - s.ry) * MOLA.k) * MOLA.amortecimento
    return {
        rx: s.rx + vrx,
        ry: s.ry + vry,
        vrx,
        vry,
        px: s.px + (alvo.px - s.px) * MOLA.kLuz,
        py: s.py + (alvo.py - s.py) * MOLA.kLuz,
        lift: s.lift + (alvo.lift - s.lift) * MOLA.kLift,
    }
}

export function emRepouso(s: EstadoDaMola, alvo: AlvoDaMola): boolean {
    return (
        Math.abs(alvo.rx - s.rx) +
            Math.abs(alvo.ry - s.ry) +
            Math.abs(s.vrx) +
            Math.abs(s.vry) +
            Math.abs(alvo.px - s.px) +
            Math.abs(alvo.py - s.py) +
            Math.abs(alvo.lift - s.lift) <
        0.002
    )
}

export type CreditCardFaceTiltProps = {
    children: ReactNode
    className?: string
    disabled?: boolean
}

/**
 * Inclinação 3D por posição do ponteiro, numa mola. Sem tilt com
 * `prefers-reduced-motion: reduce`.
 *
 * Só com mouse (rodada 250): eram eventos de mouse, que o telefone também
 * dispara depois de um toque, e o cartão inclinava para o dedo e ficava torto
 * até o toque seguinte.
 *
 * Sem loop ocioso e sem setState por quadro: o requestAnimationFrame só roda
 * enquanto a mola não repousou e escreve variáveis CSS direto no elemento
 * (`--tx`, `--ty`, `--lift`, `--px`, `--py`), que o rosto lê por herança. Uma
 * lista de cartões não re-renderiza nem anima parada. Ao sair, o alvo volta ao
 * neutro e a mola leva o cartão até lá.
 */
export function CreditCardFaceTilt({
    children,
    className,
    disabled = false,
}: CreditCardFaceTiltProps) {
    const rootRef = useRef<HTMLDivElement>(null)
    const innerRef = useRef<HTMLDivElement>(null)
    const [reduceMotion, setReduceMotion] = useState(false)
    const rafRef = useRef<number | null>(null)
    const estadoRef = useRef<EstadoDaMola>(PARADO)
    const alvoRef = useRef<AlvoDaMola>(NEUTRO)

    useEffect(() => {
        const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
        const sync = () => setReduceMotion(mq.matches)
        sync()
        mq.addEventListener("change", sync)
        return () => mq.removeEventListener("change", sync)
    }, [])

    // `transform` só se escreve pelo ref; não ponha no `style` do React, que o sobrescreveria.
    const escrever = useCallback((s: EstadoDaMola) => {
        const el = innerRef.current
        if (!el) return
        el.style.setProperty("--tx", (s.ry / MOLA.maxDeg).toFixed(3))
        el.style.setProperty("--ty", (s.rx / MOLA.maxDeg).toFixed(3))
        el.style.setProperty("--px", s.px.toFixed(3))
        el.style.setProperty("--py", s.py.toFixed(3))
        el.style.setProperty("--lift", s.lift.toFixed(3))
        el.style.setProperty(
            "transform",
            `rotateX(${s.rx.toFixed(2)}deg) rotateY(${s.ry.toFixed(2)}deg) translateZ(${(s.lift * 10).toFixed(2)}px)`
        )
    }, [])

    // O laço vive num ref para o rAF poder chamá-lo sem a função citar a si mesma.
    const loopRef = useRef<() => void>(() => {})
    useEffect(() => {
        loopRef.current = () => {
            rafRef.current = null
            const s = passoDaMola(estadoRef.current, alvoRef.current)
            estadoRef.current = s
            escrever(s)
            if (!emRepouso(s, alvoRef.current)) rafRef.current = requestAnimationFrame(() => loopRef.current())
        }
    }, [escrever])

    const acordar = useCallback(() => {
        if (rafRef.current == null) rafRef.current = requestAnimationFrame(() => loopRef.current())
    }, [])

    useEffect(
        () => () => {
            if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
            rafRef.current = null
        },
        []
    )

    const ativo = !disabled && !reduceMotion

    // Movimento reduzido e `disabled` não animam nada: o cartão cai no neutro de uma vez.
    useEffect(() => {
        if (ativo) return
        if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
        rafRef.current = null
        alvoRef.current = NEUTRO
        estadoRef.current = PARADO
        escrever(PARADO)
    }, [ativo, escrever])

    const onMove = useCallback(
        (e: PointerEvent<HTMLDivElement>) => {
            if (!ativo || !ehCursor(e)) return
            const el = rootRef.current
            if (!el) return
            const r = el.getBoundingClientRect()
            const nx = (e.clientX - r.left) / r.width
            const ny = (e.clientY - r.top) / r.height
            alvoRef.current = {
                ry: (nx - 0.5) * 2 * MOLA.maxDeg,
                rx: -(ny - 0.5) * 2 * MOLA.maxDeg,
                px: Math.min(1, Math.max(0, nx)),
                py: Math.min(1, Math.max(0, ny)),
                lift: 1,
            }
            acordar()
        },
        [ativo, acordar]
    )

    const onLeave = useCallback(() => {
        alvoRef.current = NEUTRO
        acordar()
    }, [acordar])

    return (
        <div
            ref={rootRef}
            className={cn("[perspective:1200px]", className)}
            onPointerMove={onMove}
            onPointerLeave={onLeave}
        >
            <div
                ref={innerRef}
                className="origin-center will-change-transform [transform-style:preserve-3d]"
                style={
                    {
                        "--tx": 0,
                        "--ty": 0,
                        "--lift": 0,
                        "--px": 0.5,
                        "--py": 0.3,
                    } as React.CSSProperties
                }
            >
                {children}
            </div>
        </div>
    )
}
