/** Quem é dono do gesto horizontal: o que arrasta, rola ou digita por conta própria. */
export const DONO_DO_GESTO =
  'input, textarea, select, [contenteditable="true"], [role="slider"], [role="scrollbar"], [data-slot="carousel"], [data-slot="swipe-row"], [data-slot="slider"], [data-slot="histogram-slider"], [data-slot="chart-container"], [data-no-tab-swipe]'

/**
 * O dedo começou sobre um componente que usa o gesto horizontal (ou numa rolagem lateral): um gesto de página
 * (trocar de aba, de mês) não toma. Sobe do alvo até `limite` (exclusive); sem limite, até a raiz.
 */
export function gestoEhDeComponente(alvo: EventTarget | null, limite?: Element | null) {
  for (let el = alvo instanceof Element ? alvo : null; el && el !== limite; el = el.parentElement) {
    if (el.matches(DONO_DO_GESTO)) return true
    const janela = el.ownerDocument.defaultView
    if (el.scrollWidth > el.clientWidth + 1 && /(auto|scroll)/.test(janela?.getComputedStyle(el).overflowX ?? "")) return true
  }
  return false
}

/** Um arraste de página de verdade: `minimo`px e bem mais lateral que vertical (a rolagem não troca nada). */
export function ehDeslizeLateral(dx: number, dy: number, minimo = 72) {
  return Math.abs(dx) >= minimo && Math.abs(dx) > Math.abs(dy) * 2
}
