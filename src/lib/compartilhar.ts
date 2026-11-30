/** A folha de compartilhar do sistema (`navigator.share`), onde existir; quem chama esconde o botão onde não. */
export function podeCompartilhar(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.share === "function"
}

/** `true` se a pessoa compartilhou; `false` se cancelou a folha ou ela falhou (cancelar não é erro). */
export async function compartilhar(dados: ShareData): Promise<boolean> {
  if (!podeCompartilhar()) return false
  try {
    await navigator.share(dados)
    return true
  } catch {
    return false
  }
}
