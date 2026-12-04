export type Banco = {
  id: string
  nome: string
  alias: string[]
  c: string[]
  produtos: string[]
  ink?: string
}
export type Tipo = {
  id: "black" | "infinite" | "ultravioleta" | "personnalite" | "platinum" | "gold" | "signature"
  rot: string
}
export type Rede = { id: "visa" | "mc" | "elo" | "amex"; rot: string }
export type Entendido = { banco: Banco | null; tipo: Tipo | null; rede: Rede | null }
/** `well`: nenhum banco foi reconhecido no nome, e o rosto veste a cor do app (o líquido Well Finance). */
export type CoresDoCartao = { c0: string; c1: string; c2: string; c3: string; escuro: boolean; well?: true }
export type Sugestao = { produto: string; banco: Banco }

type TipoDef = Tipo & { kw: string[]; over?: string[]; ink?: string; dark?: number }
type RedeDef = Rede & { kw: string[] }

const BANCOS: Banco[] = [
  { id: "nubank", nome: "Nubank", alias: ["nu", "nubank", "roxinho"], c: ["#9a2bdc", "#6a0dad", "#3e0670"], produtos: ["Nubank", "Nubank Ultravioleta", "Nubank Gold", "Nubank Platinum"] },
  { id: "itau", nome: "Itaú", alias: ["itau", "itaú", "ita", "personnalite", "uniclass", "latam pass"], c: ["#ff8a1f", "#ec7000", "#a84800"], produtos: ["Itaú Click", "Itaú Uniclass Signature", "Itaú Personnalité Black", "Itaú Latam Pass Infinite"] },
  { id: "bradesco", nome: "Bradesco", alias: ["bradesco", "brad", "prime", "neo"], c: ["#e2304a", "#cc092f", "#7a0019"], produtos: ["Bradesco Visa Infinite", "Bradesco Prime Black", "Bradesco Elo Nanquim", "Bradesco Neo Platinum"] },
  { id: "santander", nome: "Santander", alias: ["santander", "sant", "unique", "select"], c: ["#ff3b3b", "#ec0000", "#8a0000"], produtos: ["Santander Unique", "Santander Select Platinum", "Santander SX", "Santander AAdvantage Black"] },
  { id: "bb", nome: "Banco do Brasil", alias: ["bb", "banco do brasil", "ourocard", "brasil"], c: ["#ffe14d", "#f5c400", "#2a3f9e"], ink: "#14224d", produtos: ["Ourocard Visa Infinite", "Ourocard Elo Nanquim", "Ourocard Platinum", "Ourocard Gold"] },
  { id: "caixa", nome: "Caixa", alias: ["caixa", "cef"], c: ["#1f78d1", "#005ca9", "#003a6b"], produtos: ["Caixa Visa Infinite", "Caixa Elo Grafite", "Caixa Mastercard Black"] },
  { id: "inter", nome: "Inter", alias: ["inter", "banco inter"], c: ["#ff9a3c", "#ff7a00", "#b34f00"], produtos: ["Inter Black", "Inter Platinum", "Inter Gold", "Inter Win"] },
  { id: "c6", nome: "C6 Bank", alias: ["c6", "c6 bank", "carbon"], c: ["#3a3a3a", "#1c1c1c", "#050505"], produtos: ["C6 Carbon", "C6 Black", "C6 Platinum"] },
  { id: "btg", nome: "BTG Pactual", alias: ["btg", "pactual"], c: ["#1e3a6e", "#0b2240", "#050f1f"], produtos: ["BTG Black", "BTG Ultrablue"] },
  { id: "xp", nome: "XP", alias: ["xp", "xp investimentos"], c: ["#2b2b2b", "#151515", "#000"], produtos: ["XP Visa Infinite", "XP One"] },
  { id: "picpay", nome: "PicPay", alias: ["picpay", "pic pay"], c: ["#3ee27f", "#21c25e", "#0f7a3a"], ink: "#06301a", produtos: ["PicPay Card", "PicPay Black"] },
  { id: "mp", nome: "Mercado Pago", alias: ["mercado pago", "mercadopago", "mp", "mercado"], c: ["#3cc8f5", "#00b1ea", "#0077a8"], ink: "#00263a", produtos: ["Mercado Pago"] },
  { id: "neon", nome: "Neon", alias: ["neon"], c: ["#33f0ff", "#00c2e0", "#00758a"], ink: "#002a33", produtos: ["Neon"] },
  { id: "will", nome: "Will Bank", alias: ["will", "will bank"], c: ["#ffe94d", "#ffd900", "#c9a800"], ink: "#2a2300", produtos: ["Will Bank"] },
  { id: "pagbank", nome: "PagBank", alias: ["pagbank", "pagseguro"], c: ["#2fd07a", "#1bb35e", "#0b6b37"], produtos: ["PagBank"] },
  { id: "sicredi", nome: "Sicredi", alias: ["sicredi"], c: ["#5cc23a", "#3fa110", "#246600"], produtos: ["Sicredi Black", "Sicredi Gold"] },
  { id: "sicoob", nome: "Sicoob", alias: ["sicoob"], c: ["#18c4b4", "#00ae9d", "#00635a"], produtos: ["Sicoob Mastercard Black", "Sicoob Platinum"] },
  { id: "next", nome: "Next", alias: ["next"], c: ["#3dff8a", "#00e05e", "#007a33"], ink: "#00250f", produtos: ["Next"] },
  { id: "porto", nome: "Porto Bank", alias: ["porto", "porto seguro"], c: ["#2a7fe0", "#0a5fc2", "#063a78"], produtos: ["Porto Visa Infinite", "Porto Mastercard Black"] },
  { id: "banrisul", nome: "Banrisul", alias: ["banrisul"], c: ["#2e6fd1", "#004b9b", "#002a5a"], produtos: ["Banrisul Visa Infinite"] },
  { id: "xpto", nome: "Azul", alias: ["azul itaucard", "tudoazul"], c: ["#2f9bff", "#0073e6", "#003f80"], produtos: ["Azul Itaucard Infinite"] },
]

const TIPOS: TipoDef[] = [
  { id: "black", kw: ["black", "nanquim", "grafite", "carbon", "preto", "ultrablue"], rot: "Black" },
  { id: "infinite", kw: ["infinite", "infinity", "infinit"], rot: "Infinite", dark: 0.55 },
  { id: "ultravioleta", kw: ["ultravioleta"], rot: "Ultravioleta", over: ["#5b2a86", "#2c0b4d", "#13021f"] },
  { id: "personnalite", kw: ["personnalite", "personnalité", "unique", "prime", "select"], rot: "Premium", dark: 0.45 },
  { id: "platinum", kw: ["platinum", "platina"], rot: "Platinum", over: ["#d9dde3", "#a9b0ba", "#6e7682"], ink: "#14171c" },
  { id: "gold", kw: ["gold", "ouro"], rot: "Gold", over: ["#f2d58a", "#c9a24a", "#8a6a1f"], ink: "#2a1e00" },
  { id: "signature", kw: ["signature"], rot: "Signature", dark: 0.25 },
]

const REDES: RedeDef[] = [
  { id: "visa", kw: ["visa"], rot: "Visa" },
  { id: "mc", kw: ["master", "mastercard", "mc"], rot: "Mastercard" },
  { id: "elo", kw: ["elo", "nanquim", "grafite"], rot: "Elo" },
  { id: "amex", kw: ["amex", "american"], rot: "American Express" },
]

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim()
const hasWord = (t: string, k: string) =>
  new RegExp("(^|\\s)" + k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(\\s|$)").test(t)

/*
 * Cores reais por cartão (fotos oficiais e de clientes; o Nubank Ultravioleta foi
 * amostrado do building.nu.com). c0 canto de cima, c1 base, c2 canto de baixo, c3
 * reflexo do meio. `null` = segue a regra do tipo (Select e Neo caem no Platinum, prata).
 */
const CARTOES: Record<string, [string, string, string, string] | null> = {
  "nubank ultravioleta": ["#5a2a8a", "#2a0f45", "#0f0218", "#6b3aa0"],
  nubank: ["#9b3fe0", "#820ad1", "#5b0a96", "#b26cf0"],
  "nubank gold": ["#9b3fe0", "#820ad1", "#5b0a96", "#b26cf0"],
  "nubank platinum": ["#9b3fe0", "#820ad1", "#5b0a96", "#b26cf0"],
  "itau uniclass signature": ["#2a3f7a", "#14234a", "#0a1328", "#3c5aa0"],
  "azul itaucard infinite": ["#1e4f9a", "#0c2a5c", "#061633", "#2f6fc4"],
  "btg ultrablue": ["#1f5fd6", "#0b3a9c", "#06215e", "#3f86ff"],
  "bradesco neo platinum": null,
  "santander select platinum": null,
}

// own-property: um nome como "constructor" não pode cair no protótipo do objeto
const especifico = (chave: string) => (Object.hasOwn(CARTOES, chave) ? CARTOES[chave] : undefined)

// "select" também é palavra-chave de premium; a chave nula do catálogo vence e força Platinum.
export function entender(nome: string): Entendido {
  const t = norm(nome)
  let banco: Banco | null = null
  let best = 0
  for (const b of BANCOS) {
    for (const a of b.alias) {
      const na = norm(a)
      if ((hasWord(t, na) || t.startsWith(na)) && na.length > best) {
        banco = b
        best = na.length
      }
    }
  }
  const forcaPlatinum = especifico(t) === null
  const tipo =
    TIPOS.find((x) => (forcaPlatinum ? x.id === "platinum" : x.kw.some((k) => t.includes(norm(k))))) ?? null
  const rede =
    REDES.find((x) => x.kw.some((k) => hasWord(t, norm(k)))) ??
    (banco && ["nubank", "c6", "inter"].includes(banco.id) ? REDES[1] : null)
  return { banco, tipo, rede }
}

function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16)
  const r = Math.round((n >> 16) * (1 - f))
  const g = Math.round(((n >> 8) & 255) * (1 - f))
  const b = Math.round((n & 255) * (1 - f))
  return "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)
}

function paleta({ banco, tipo }: Entendido) {
  const t = tipo as TipoDef | null
  let c = banco?.c ?? ["#3b3f46", "#24272c", "#111316"]
  if (t?.over) {
    c = t.over
  } else if (t?.dark && banco?.ink) {
    // Banco de fundo claro (tem `ink`): o escuro dele é o preto, não o próprio tom escurecido.
    c = ["#2b2b2b", "#161616", "#060606"]
  } else if (t?.dark) {
    const d = t.dark
    c = c.map((x) => shade(x, d))
  }
  return { c }
}

/* ---------- sugestões ---------- */
const TODOS: Sugestao[] = BANCOS.flatMap((banco) => banco.produtos.map((produto) => ({ produto, banco })))

export function sugerir(busca: string): Sugestao[] {
  const t = norm(busca)
  if (!t) return TODOS.filter((_, i) => i % 3 === 0).slice(0, 8)
  const termos = t.split(/\s+/)
  const pontuados: { x: Sugestao; s: number }[] = []
  for (const x of TODOS) {
    const palavras = norm(x.produto).split(/\s+/)
    const alias = x.banco.alias.map(norm)
    let s = 0
    let casou = true
    for (const w of termos) {
      if (palavras.some((p) => p.startsWith(w))) s += 3
      else if (alias.some((a) => a.startsWith(w))) s += 2
      else {
        casou = false
        break
      }
    }
    if (!casou) continue
    if (alias.some((a) => a.startsWith(termos[0]))) s += 3
    if (norm(x.produto).startsWith(t)) s += 4
    pontuados.push({ x, s })
  }
  return pontuados.sort((a, b) => b.s - a.s).slice(0, 8).map((p) => p.x)
}

/* ---------- cores ---------- */
function toHsl(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const mx = Math.max(r, g, b)
  const mn = Math.min(r, g, b)
  const l = (mx + mn) / 2
  let h = 0
  let s = 0
  if (mx !== mn) {
    const d = mx - mn
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn)
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
    h *= 60
  }
  return [h, s, l]
}
const hsl = (h: number, s: number, l: number) =>
  `hsl(${((h % 360) + 360) % 360} ${Math.round(s * 100)}% ${Math.round(l * 100)}%)`

/* Black, Infinite, Nanquim, Unique, Prime, Personnalité: pretos de verdade, sem cor do banco; só um cinza-grafite frio onde a luz bate */
const PRETOS: Tipo["id"][] = ["black", "infinite", "personnalite", "ultravioleta"]
const PRETO: CoresDoCartao = { c0: "#202124", c1: "#111214", c2: "#08090a", c3: "#26282c", escuro: true }

/* Sem banco no nome, o cartão é Well Finance: as paradas da marca (`--brand-*`), do índigo ao coral.
   O rosto desenha o líquido com elas; a faixa da pilha e a luz leem estas quatro. */
const WELL: CoresDoCartao = {
  c0: "var(--brand-indigo)",
  c1: "var(--brand-violet)",
  c2: "var(--brand-magenta)",
  c3: "var(--brand-coral)",
  escuro: true,
  well: true,
}

export function coresDoCartao(nome: string): CoresDoCartao {
  const e = entender(nome)
  const esp = especifico(norm(nome))
  if (esp) return { c0: esp[0], c1: esp[1], c2: esp[2], c3: esp[3], escuro: toHsl(esp[1])[2] < 0.2 }
  if (e.tipo && PRETOS.includes(e.tipo.id)) return { ...PRETO }
  if (!e.banco) return { ...WELL }
  const p = paleta(e)
  const [h, s, l] = toHsl(p.c[1])
  if (s < 0.12) {
    // grafite, prata: neutros com um toque frio
    const L = Math.max(0.18, Math.min(0.62, l + 0.06))
    return {
      c0: hsl(220, 0.06, L + 0.14),
      c1: hsl(220, 0.05, L),
      c2: hsl(260, 0.08, L - 0.08),
      c3: hsl(200, 0.1, L + 0.24),
      escuro: L < 0.2,
    }
  }
  const S = Math.min(0.9, Math.max(0.55, s))
  const L = Math.min(0.62, Math.max(0.45, l))
  return {
    c0: hsl(h, S, L + 0.06),
    c1: hsl(h + 12, S, L),
    c2: hsl(h + 38, Math.min(0.95, S + 0.05), L + 0.08),
    c3: hsl(h - 28, S * 0.9, Math.min(0.82, L + 0.22)),
    escuro: false, // L fica entre .45 e .62
  }
}

/* A cor da luz atrás do rosto: a do próprio rosto, se viva; o cartão escuro (preto, grafite) sem
   cor própria ganha uma luz fria, que combina com o preto (a do banco aparecia sem estar no
   cartão: o Bradesco preto ficava com luz vermelha); a prata e o cinza claro emprestam a do banco. */
export const LUZ_FRIA = "hsl(215 45% 62% / .6)"

function satLum(c: string): [number, number] | null {
  if (c.startsWith("#")) {
    const [, s, l] = toHsl(c)
    return [s, l]
  }
  const m = /hsl\(\S+ (\d+)% (\d+)%\)/.exec(c)
  return m ? [Number(m[1]) / 100, Number(m[2]) / 100] : null
}

export function corDaLuz(nome: string): string {
  const cores = coresDoCartao(nome)
  if (cores.well) return "color-mix(in oklch, var(--brand-violet) 60%, transparent)"
  const viva = (c: string | undefined) => {
    const sl = c ? satLum(c) : null
    return sl !== null && sl[0] > 0.25 && sl[1] > 0.25
  }
  const propria = [cores.c1, cores.c0].find(viva)
  if (propria) return propria
  if (cores.escuro) return LUZ_FRIA
  const banco = entender(nome).banco?.c ?? []
  return [banco[1], banco[0]].find(viva) ?? LUZ_FRIA
}

/* ---------- bandeira ---------- */
export function bandeiraDoNome(nome: string): string | null {
  return entender(nome).rede?.rot ?? null
}

export function redeDaBandeira(brand: string | null): Rede | null {
  return REDES.find((r) => r.rot === brand) ?? null
}

/* o nome da versão que a bandeira imprime no cartão */
export function versaoDaRede(redeId: Rede["id"] | null, tipo: Tipo | null): string {
  if (!redeId || !tipo) return ""
  const tabela: Partial<Record<Rede["id"], Partial<Record<Tipo["id"], string>>>> = {
    visa: { infinite: "Infinite", signature: "Signature", platinum: "Platinum", gold: "Gold", black: "Infinite", personnalite: "Infinite" },
    mc: { black: "Black", ultravioleta: "Black", infinite: "Black", personnalite: "Black", platinum: "Platinum", gold: "Gold" },
    elo: { black: "Nanquim", infinite: "Nanquim", personnalite: "Nanquim", platinum: "Grafite", gold: "Mais" },
  }
  return tabela[redeId]?.[tipo.id] ?? ""
}
