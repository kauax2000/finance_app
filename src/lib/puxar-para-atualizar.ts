import { MAIN_NAVIGATION, MEMBERS_NAV_ITEM } from "@/config/navigation"

/** Quanto o dedo precisa andar (já com a resistência) para a soltura atualizar. */
export const LIMITE_DO_PUXAR = 56
/** Até onde o indicador desce. */
export const TETO_DO_PUXAR = 96

/** A resistência do elástico: o indicador anda metade do que o dedo anda, e para no teto. */
export function resistencia(dy: number): number {
  return Math.min(TETO_DO_PUXAR, Math.max(0, dy) * 0.5)
}

/** O eixo do gesto: só vale puxar para baixo, bem mais vertical que lateral; lateral é de quem a usa. */
export function eixoDoPuxar(dx: number, dy: number): "puxar" | "outro" | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return null
  return dy > 0 && Math.abs(dy) > Math.abs(dx) * 1.5 ? "puxar" : "outro"
}

/** O gesto é do componente sob o dedo (campo, slider, gaveta, diálogo, carrossel, gráfico). */
export const DONO_DO_PUXAR =
  'input, textarea, select, [contenteditable="true"], [role="slider"], [role="dialog"], [data-vaul-drawer], [data-slot="carousel"], [data-slot="chart-container"], [data-no-ptr]'

/**
 * Só a tela que mostra dado do servidor tem o que atualizar: as da navegação (Painel, Previsão,
 * Transações, Categorias e o detalhe, Assinaturas, Contas, Cartões, Projetos) e Membros.
 * Você, Configurações, Planos e o resto são formulário ou atalho: puxar ali não faria nada.
 */
export function telaAtualiza(pathname: string): boolean {
  return [...MAIN_NAVIGATION, MEMBERS_NAV_ITEM].some(
    ({ href }) => pathname === href || pathname.startsWith(`${href}/`)
  )
}

/** A rolagem vertical em curso: qualquer ancestral rolado, ou o documento fora do topo, não é "no topo". */
export function estaNoTopo(alvo: Element): boolean {
  const doc = alvo.ownerDocument
  const janela = doc.defaultView
  for (let el: Element | null = alvo; el && el !== doc.documentElement; el = el.parentElement) {
    if (el.scrollTop > 0 && /(auto|scroll)/.test(janela?.getComputedStyle(el).overflowY ?? "")) return false
  }
  return (doc.scrollingElement?.scrollTop ?? 0) <= 0
}
