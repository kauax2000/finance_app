/**
 * O tátil leve do iPhone. `navigator.vibrate` não existe no iOS; ali o toque sai de um
 * `<input type="checkbox" switch>` acionado pelo rótulo (iOS 17.4+, só dentro de um gesto da pessoa).
 * Onde nada disso existe, não faz nada: o tátil é um acréscimo, nunca o único aviso.
 */
const PADROES = { leve: 10, sucesso: [10, 40, 10], erro: [30, 60, 30] } as const

let rotulo: HTMLLabelElement | null = null

function montar(): HTMLLabelElement {
  const l = document.createElement("label")
  l.setAttribute("aria-hidden", "true")
  l.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none"
  const i = document.createElement("input")
  i.type = "checkbox"
  i.setAttribute("switch", "")
  i.tabIndex = -1
  l.append(i)
  document.body.append(l)
  return l
}

export function tatil(tipo: keyof typeof PADROES = "leve") {
  if (typeof navigator === "undefined") return
  if (typeof navigator.vibrate === "function") {
    navigator.vibrate(PADROES[tipo] as number | number[])
    return
  }
  if (typeof document === "undefined") return
  try {
    rotulo ??= montar()
    rotulo.click()
  } catch {
    // Sem o truque, sem tátil.
  }
}
