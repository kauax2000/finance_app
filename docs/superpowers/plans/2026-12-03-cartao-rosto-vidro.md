# Rosto do cartão em vidro, com a cor de cada cartão — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar o rosto genérico do cartão pelo rosto aprovado no mockup: vidro fosco sobre as cores reais de cada cartão, texto gravado E2+, luz L2 e mola. Junto vêm a lista inteligente no campo Nome e a faixa da pilha nas mesmas cores.

**Architecture:**
- Um catálogo puro em `src/lib/cartoes-catalogo.ts` deduz do `name` o banco, o tipo, a rede e as cores. É uma porta direta do JS do mockup.
- `RegisteredCreditCardFace` é reescrito no lugar, com a mesma API menos `showName`. As camadas são divs com classes CSS próprias em `globals.css`, como o `.theme-reveal` já faz.
- `CreditCardFaceTilt` publica variáveis CSS por `style.setProperty`, numa mola, sem `setState` por quadro.
- O formulário usa o `Combobox variant="input"` que já existe, com uma prop nova para texto livre controlado.

**Tech Stack:** Next.js (app router), React 19, Tailwind v4, cmdk, Vitest (ambiente `node`, arquivos `.ts`, `renderToStaticMarkup` e testes de leitura de fonte com `@/test/fonte`).

**Spec:** `docs/superpowers/specs/2026-12-03-cartao-rosto-vidro-design.md`. Os valores visuais exatos estão no mockup aprovado, `docs/design/cartoes/cartao-glass-opcoes.html`:
- CSS nas linhas 49–182.
- Catálogo nas linhas 219–311.
- Bandeiras nas linhas 312–335.
- Mola nas linhas 364–380.

O mockup só vale com as classes `frost ref lay grav grav-fundo luz-borda` e o layout `marca`. As outras variantes (`hoje`, `mesh`, `glass`, `tex`, `discreto`, `ficha`) estão mortas e não entram.

## Global Constraints

- Nenhuma mudança no banco de dados, na API nem no tipo `RegisteredCreditCardFaceCard`. Banco, tipo e cores saem do `name`.
- O raio fica `rounded-2xl`, o do sistema. Não usar o `clamp(16px,5.2cqw,22px)` do mockup.
- O texto do rosto é sempre branco. O E2+ usa letra `rgba(255,255,255,.86)`, sombra `0 -.6px 0 rgba(0,0,0,var(--sh))` e lábio `0 .6px 0 rgba(255,255,255,var(--hl))`.
  - `--sh = .20 + ty*.06 + lift*.05`
  - `--hl = .44 - ty*.10 + lift*.10`
  - Sem desfoque e sem deslocamento.
- Preto neutro para Black, Infinite, Nanquim, Unique, Prime, Personnalité e Ultravioleta genérico: `#202124 / #111214 / #08090a / #26282c`. Nenhuma cor do banco entra.
- A bandeira salva (`card.brand`) sempre manda. A dedução pelo nome só preenche quando ela está vazia.
- O mesmo rosto vale nos dois temas: nada de `dark:` no rosto.
- Fontes: Sora 600 (banco, `6cqw`, `letter-spacing -.04em`) e Inter Tight 500 (tipo `2.5cqw` maiúsculo `.22em`; final `3.2cqw` tabular).
- Nunca re-renderizar por quadro: a inclinação não chama `setState` dentro do `requestAnimationFrame`.
- Só mouse (`ehCursor`) e respeito a `prefers-reduced-motion`, como hoje.
- A faixa da pilha continua sem `backdrop`/`blur`.
- Sem E2E completo. Rode `npx vitest run <arquivo>` por tarefa e `npm run test:unit` no fim.
- Os commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Nunca commitar `AGENTS.md`, `CLAUDE.md` nem `graphify-out/graph.json`, que são mudanças do dono.

## Review Focus

1. **Nome com acento ou caixa diferente.** "itau personnalite black" e "ITAÚ Personnalité Black" dão o mesmo banco, tipo e cores. Teste na Task 1.
2. **Bandeira salva que contradiz o nome.** "Nubank" salvo com `brand: "Visa"` mostra o Visa. "Bradesco Visa Infinite" com `brand: null` mostra o Visa deduzido. Teste na Task 4.
3. **Texto livre no campo Nome.** Ao digitar um nome que não está na lista e sair do campo, o texto fica e `onNameChange` recebeu o valor. Fechar o painel não pode limpar o campo. Teste na Task 2.
4. **"Santander Select Platinum" e "Bradesco Neo Platinum".** Os dois saem prata, com tipo Platinum, não preto "Premium". O mockup erra isso hoje, porque "select" casa com Personnalité antes. Teste na Task 1.
5. **Nome muito longo no tamanho `sm`.** O painel usa uma largura de 172px. O banco trunca com reticências, o final `•• 1234` e a bandeira não saem do cartão, e o tipo pequeno pode sumir. Teste de fonte na Task 4: a classe do banco tem `truncate` ou `text-overflow`.

---

### Task 1: Catálogo de bancos, tipos, redes e cores

**Files:**
- Create: `src/lib/cartoes-catalogo.ts`
- Test: `src/lib/cartoes-catalogo.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type Banco = { id: string; nome: string; alias: string[]; c: string[]; produtos: string[] }
  export type Tipo = { id: "black"|"infinite"|"ultravioleta"|"personnalite"|"platinum"|"gold"|"signature"; rot: string }
  export type Rede = { id: "visa"|"mc"|"elo"|"amex"; rot: string }
  export type Entendido = { banco: Banco|null; tipo: Tipo|null; rede: Rede|null }
  export type CoresDoCartao = { c0: string; c1: string; c2: string; c3: string; escuro: boolean }
  export type Sugestao = { produto: string; banco: Banco }
  export function entender(nome: string): Entendido
  export function coresDoCartao(nome: string): CoresDoCartao
  export function sugerir(busca: string): Sugestao[]          // até 8
  export function bandeiraDoNome(nome: string): string | null  // "Visa" | "Mastercard" | "Elo" | "American Express" | null
  export function versaoDaRede(redeId: Rede["id"] | null, tipo: Tipo | null): string
  export function redeDaBandeira(brand: string | null): Rede | null // "Visa"→visa, "Mastercard"→mc, "Elo"→elo, "American Express"→amex
  ```

- [ ] **Step 1: Escrever os testes que falham.** Em `cartoes-catalogo.test.ts`:
  ```ts
  it("entende banco, tipo e rede ignorando acento e caixa", () => {
    for (const n of ["Itaú Personnalité Black", "itau personnalite black", "ITAÚ PERSONNALITÉ BLACK"]) {
      const e = entender(n)
      expect(e.banco?.id).toBe("itau"); expect(e.tipo?.id).toBe("black")
    }
    expect(entender("Bradesco Visa Infinite").rede?.id).toBe("visa")
    expect(entender("Nubank").rede?.id).toBe("mc")
    expect(entender("Meu cartão")).toEqual({ banco: null, tipo: null, rede: null })
  })
  it("cor por produto vem antes de tudo", () => {
    expect(coresDoCartao("Nubank Ultravioleta")).toEqual({ c0: "#5a2a8a", c1: "#2a0f45", c2: "#0f0218", c3: "#6b3aa0", escuro: true })
  })
  it("premium é preto neutro, sem cor do banco", () => {
    const preto = { c0: "#202124", c1: "#111214", c2: "#08090a", c3: "#26282c", escuro: true }
    for (const n of ["Bradesco Visa Infinite", "Itaú Personnalité Black", "Santander Unique", "Bradesco Elo Nanquim"]) expect(coresDoCartao(n)).toEqual(preto)
  })
  it("Select Platinum e Neo Platinum são prata, não preto", () => {
    for (const n of ["Santander Select Platinum", "Bradesco Neo Platinum"]) {
      expect(entender(n).tipo?.id).toBe("platinum")
      expect(coresDoCartao(n).c1).not.toBe("#111214")
    }
  })
  it("nome desconhecido é grafite (saturação baixa) e não é preto", () => { /* c1 de "Meu cartão" é hsl(220 5% …) */ })
  it("sugerir acha por palavra do produto e por apelido", () => {
    expect(sugerir("ultra")[0].produto).toBe("Nubank Ultravioleta")
    expect(sugerir("roxinho").every((s) => s.banco.id === "nubank")).toBe(true)
    expect(sugerir("").length).toBe(8)
    expect(sugerir("zzz")).toEqual([])
  })
  it("bandeira deduzida do nome", () => {
    expect(bandeiraDoNome("Bradesco Visa Infinite")).toBe("Visa")
    expect(bandeiraDoNome("Ourocard Elo Nanquim")).toBe("Elo")
    expect(bandeiraDoNome("Meu cartão")).toBeNull()
  })
  it("versão impressa pela rede", () => {
    expect(versaoDaRede("visa", entender("X Infinite").tipo)).toBe("Infinite")
    expect(versaoDaRede("mc", entender("X Black").tipo)).toBe("Black")
  })
  ```

- [ ] **Step 2: Rodar e ver falhar.** Rode `npx vitest run src/lib/cartoes-catalogo.test.ts`. O esperado é FAIL com "Cannot find module".

- [ ] **Step 3: Portar do mockup.** Venha das linhas 219–311 e da função `versaoDaRede`, na linha ~316.
  - Copie `BANCOS`, `TIPOS`, `REDES`, `norm`, `hasWord`, `entender`, `shade`, `paleta`, `TODOS`, `sugerir`, `toHsl`, `hsl`, `CARTOES`, `PRETOS` e `cores` como estão, tipados.
  - Renomeie `cores` para `coresDoCartao`. Ela devolve só `{c0,c1,c2,c3,escuro}`, sem `ink` e sem `glow`.
  - No ramo de paleta, `escuro` é `toHsl(c1)[2] < .2`.
  - **Correção:** as chaves de `CARTOES` com valor `null` forçam `tipo = platinum` em `entender`. Hoje elas são `santander select platinum` e `bradesco neo platinum`.
  - `bandeiraDoNome` mapeia `entender(nome).rede` para a string do preset.
  - `realce` (HTML) não entra.
  - O comentário da tabela diz de onde vêm as cores: fotos oficiais e de clientes, e a amostra do Nubank UV feita no `building.nu.com`.

- [ ] **Step 4: Rodar de novo e ver passar.** O mesmo comando dá PASS.

- [ ] **Step 5: Commit.** Mensagem: `feat(cartoes): catálogo de bancos, produtos e cores por cartão`.

---

### Task 2: Combobox com texto livre controlado

O `variant="input"` guarda o texto num estado interno. O campo Nome precisa receber e devolver texto livre, inclusive um nome que não está na lista.

**Files:**
- Modify: `src/components/ui/combobox.tsx`: o tipo `ComboboxProps` (linhas ~131–148), o estado `inputText` (~167), o reset que limpa o texto ao fechar (~238) e a doc do topo.
- Modify: `src/app/designsystem/docs/combobox.tsx`, na seção "Campo que digita": uma linha sobre a prop nova.
- Test: `src/components/ui/combobox-texto-livre.test.ts`

**Interfaces:**
- Produces: `Combobox` aceita `inputValue?: string` e `onInputValueChange?: (texto: string) => void`, só para `variant="input"`. Controlado quando `inputValue !== undefined`.
  - Com o texto controlado, fechar o painel **não** limpa o texto (a linha ~238 hoje faz `setInputText("")`).
  - Escolher uma linha chama `onInputValueChange(label)`.

- [ ] **Step 1: Teste que falha.** Com `renderToStaticMarkup`, monte `<Combobox variant="input" inputValue="Meu cartão" onInputValueChange={noop}><ComboboxField><ComboboxTextField id="t" /></ComboboxField></Combobox>` e espere `value="Meu cartão"` no HTML. Um segundo teste lê a fonte de `combobox.tsx`: o reset ao fechar só acontece quando o texto não é controlado (espere encontrar `onInputValueChange` e `inputValue`).
- [ ] **Step 2:** Rode `npx vitest run src/components/ui/combobox-texto-livre.test.ts`. O esperado é FAIL.
- [ ] **Step 3: Implementar.** `inputText` passa a ser `props.inputValue ?? estadoInterno`. `setInputText` chama `props.onInputValueChange?.(t)` e só grava no estado interno quando não é controlado. Rode também os testes que já existem do combobox (`npx vitest run src/components/ui`).
- [ ] **Step 4:** PASS.
- [ ] **Step 5: Commit.** Mensagem: `feat(ui): combobox digitável aceita texto livre controlado`.

---

### Task 3: Inclinação na mola, por variáveis CSS

**Files:**
- Modify: `src/components/credit-cards/credit-card-face-tilt.tsx`
- Test: `src/components/credit-cards/credit-card-face-tilt.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type EstadoDaMola = { rx: number; ry: number; vrx: number; vry: number; px: number; py: number; lift: number }
  export type AlvoDaMola = { rx: number; ry: number; px: number; py: number; lift: number }
  export const MOLA = { maxDeg: 10, k: 0.075, amortecimento: 0.8, kLuz: 0.09, kLift: 0.07 } as const
  export function passoDaMola(s: EstadoDaMola, alvo: AlvoDaMola): EstadoDaMola
  export function emRepouso(s: EstadoDaMola, alvo: AlvoDaMola): boolean // soma dos |Δ| < .002, como o mockup
  ```
- `CreditCardFaceTilt` mantém a API (`children`, `className`, `disabled`). No elemento interno, publica:
  - `--tx = ry/maxDeg` e `--ty = rx/maxDeg`;
  - `--lift`, `--px` e `--py`;
  - `transform: rotateX(rx) rotateY(ry) translateZ(lift*10px)`.
- O rosto lê essas variáveis por herança, e elas valem 0 sem o tilt. `--cc-tilt-*` e `--cc-glare-*` deixam de existir.

- [ ] **Step 1: Testes que falham.**
  - `passoDaMola` repetido 400 vezes a partir do repouso, com alvo `{rx:10, ry:-10, px:1, py:0, lift:1}`, converge (|rx−10| < .01) e `emRepouso` fica verdadeiro.
  - Nenhum passo passa de 10° × 1,25 (overshoot limitado).
  - Teste de fonte, com `semComentarios(lerFonte(...))`: não contém `setTilt`, contém `setProperty("--lift"` e contém `prefers-reduced-motion` e `ehCursor`.
- [ ] **Step 2:** Rode `npx vitest run src/components/credit-cards/credit-card-face-tilt.test.ts`. O esperado é FAIL.
- [ ] **Step 3: Implementar.** A física é a do mockup (linhas 364–380), com os valores do `suave`.
  - O `requestAnimationFrame` só roda enquanto não estiver em repouso, e escreve no `ref` com `style.setProperty`.
  - Ao sair, o alvo volta a `{0,0,.5,.3,0}` e a mola leva o cartão ao neutro.
  - Mantenha o comentário da rodada 250 (por que só mouse e sem loop ocioso) e atualize-o.
  - Remova `transition-[transform]`, porque a mola já suaviza.
- [ ] **Step 4:** PASS.
- [ ] **Step 5: Commit.** Mensagem: `feat(cartoes): inclinação do cartão numa mola, sem re-render por quadro`.

---

### Task 4: O rosto novo do cartão

**Files:**
- Modify: `src/components/credit-cards/registered-credit-card-face.tsx`, reescrita inteira.
- Modify: `src/app/globals.css`. Acrescente um bloco `/* Rosto do cartão */` com as classes prefixadas `rosto-*`.
- Modify: `src/app/layout.tsx`. Acrescente Sora (`weight: "600"`, `variable: "--font-cartao-marca"`) e Inter Tight (`weight: "500"`, `variable: "--font-cartao"`) por `next/font/google`, como `Ledger`, e ponha as duas no `className` do `<html>`.
- Modify: `src/components/credit-cards/cartao-da-grade.tsx:105`, para tirar `showName={false}`.
- Test: `src/components/credit-cards/registered-credit-card-face.test.ts`

**Interfaces:**
- Consumes:
  - da Task 1: `entender`, `coresDoCartao`, `bandeiraDoNome`, `versaoDaRede` e `redeDaBandeira`;
  - da Task 3: as variáveis `--tx`, `--ty`, `--lift`, `--px` e `--py`.
- Produces: `RegisteredCreditCardFace({ card, className?, size?: "sm"|"md", showInactiveBadge? })`. A prop `showName` sai.

**Estrutura** (equivale ao `cartao('frostref', nome, fin, 'marca', 'grav grav-fundo luz-borda')` do mockup):
- A raiz é `div.rosto` com `@container relative isolate aspect-[1.586] rounded-2xl`, `aria-hidden` e o style `--c0..--c3`. Ela recebe a classe `rosto-escuro` quando `escuro` for verdadeiro.
- Dentro da raiz, nesta ordem:
  1. aura: base `c1` e três manchas `c0`, `c2` e `c3` com `blur(46px)`;
  2. `.clip`, com o véu, o leite (`milk`), o gelo (`ice`, grão 9%) e o `sweep`;
  3. `.edge`, a aresta L2 de .75px;
  4. o conteúdo.
- Conteúdo de cima: à esquerda o banco (`banco?.nome ?? card.name ?? "Seu cartão"`), em Sora e truncado; à direita o tipo pequeno (`tipo.rot`), que some quando a rede é Visa e `versaoDaRede` devolve algo.
- Conteúdo de baixo: `<span>••</span> {last_four}` à esquerda e a bandeira à direita.
- A bandeira vem de `card.brand ?? bandeiraDoNome(card.name)`:
  - **Visa** é o `LogoVisa variant="mark"` numa cor só, com a regra fina e a versão (`lg-rule`, `lg-v`) quando houver.
  - **Mastercard** fica colorido. Ganha `grayscale` quando o tipo é premium (Black, Infinite, Personnalité ou Ultravioleta).
  - **Elo, American Express, Hipercard, Diners Club e Discover** são as marcas de `credit-card-brand-logos.tsx` numa cor só (`fill: currentColor`), gravadas com o mesmo `drop-shadow` do Visa.
  - Uma bandeira livre (fora dos presets) mostra as iniciais em texto gravado.
  - Sem bandeira, nada.
- O badge "Inativo" continua igual.
- Sai tudo isto: chip, validade, linha `•••• •••• ••••`, `font-mono`, `FinanceAppMark`, `brandToPalette`, `--cc-accent-*` e todos os `dark:`.
- CSS: porte as regras do mockup, linhas 49–182, para as classes de `.frost.ref`, `.lay`, `.grav-fundo`, `.luz-borda` e `.escuro`, com os valores da spec.
  - Use os nomes `rosto-*`.
  - O raio é o do sistema.
  - O `box-shadow` do chão anda contra a luz: é o de `.frost.ref.grav-fundo`, na linha 164.

- [ ] **Step 1: Testes que falham.** Use `renderToStaticMarkup`. O `card` base é `{ id:"1", last_four:"3063", is_active:true }`. Casos:
  - `"Nubank Ultravioleta"`, `brand: null`: tem "Nubank", "Ultravioleta", "3063" e `--c1:#2a0f45`. Não tem "Validade", `font-mono` nem "•••• ••••".
  - `"Bradesco Visa Infinite"`, `brand: null`: tem `--c1:#111214`. A versão INFINITE vem pelo lockup do Visa, e o tipo pequeno não aparece duas vezes (conte as ocorrências de "Infinite" = 1).
  - `"Nubank"`, `brand: "Visa"`: tem a marca do Visa (`aria-label` ou o `data-rede="visa"` que você puser) e não tem a do Mastercard.
  - `"Meu cartão"`, `brand: null`: mostra "Meu cartão" e não tem bandeira.
  - `is_active: false` com `showInactiveBadge`: mostra "Inativo".
  - Teste de fonte de `globals.css` com `blocoCss`:
    - o bloco do rosto tem `rgba(255,255,255,.86)`, `0 -.6px 0` e `blur(48px)`;
    - não tem `backdrop-filter` dentro de `.dark`;
    - a classe do banco tem `text-overflow: ellipsis`.
  - Teste de fonte de `layout.tsx`: tem `Sora` e `Inter_Tight`.
- [ ] **Step 2:** Rode `npx vitest run src/components/credit-cards/registered-credit-card-face.test.ts`. O esperado é FAIL.
- [ ] **Step 3: Implementar.** Siga a estrutura acima.
- [ ] **Step 4: Rodar os testes.** Rode `npx vitest run src/components/credit-cards` e `npx tsc --noEmit`. Os dois passam. Os testes da grade, do detalhe e dos painéis que olhavam o rosto antigo devem ser ajustados só onde testavam o que saiu de propósito (validade, nome no rosto).
- [ ] **Step 5: Conferir no navegador.** Suba o dev server pelo `preview_start` e abra:
  - `/designsystem`, na doc do card-stack;
  - a tela de Cartões;
  - o detalhe de um cartão.

  Compare com o mockup lado a lado: Nubank UV, Bradesco Infinite, Inter Gold e um nome livre. Incline com o mouse e confirme que o texto não borra. Tire um screenshot.
- [ ] **Step 6: Commit.** Mensagem: `feat(cartoes): rosto do cartão em vidro, gravado e com a cor de cada cartão`.

---

### Task 5: A faixa da pilha nas cores do cartão, e a limpeza

**Files:**
- Modify: `src/components/credit-cards/cartoes-pilha.tsx`, em `FaixaDoCartao`.
- Modify: `src/components/credit-cards/cartoes-pilha.test.ts:119-123`.
- Modify: `src/app/designsystem/docs/card-stack.tsx:128`. O texto passa a dizer "a cor do cartão (do catálogo pelo nome)" no lugar de "a paleta da bandeira".
- Modify: `src/components/credit-cards/credit-card-brand-theme.ts`. Remova `brandToPalette`, `CreditCardBrandPalette`, `PRESET_PALETTE`, `FALLBACK_PALETTES` e `hashString` se o `grep` não achar mais nenhum uso. `matchPresetBrand` fica.

**Interfaces:**
- Consumes: `coresDoCartao(nome)`, da Task 1.

- [ ] **Step 1: Teste que falha.** No teste da faixa, troque `toContain("brandToPalette")` por `toContain("coresDoCartao")` e mantenha `not.toMatch(/backdrop|blur/)`. Acrescente um teste de render: um cartão chamado "Nubank Ultravioleta" deixa `#2a0f45` no HTML da pilha.
- [ ] **Step 2:** Rode `npx vitest run src/components/credit-cards/cartoes-pilha.test.ts`. O esperado é FAIL.
- [ ] **Step 3: Implementar.**
  - O fundo da faixa vira `linear-gradient(135deg, c0, c1 55%, c2)`.
  - O texto fica branco, gravado com o par E2+ em repouso: `--sh: .20` e `--hl: .44`, sem inclinação. O que é secundário fica a `.72`.
  - Saem as classes `dark`/`bg-background` da faixa, porque a cor agora é a do cartão.
  - Depois rode `grep -rn brandToPalette src` e, se não sobrar nenhum uso, remova o que listei acima.
- [ ] **Step 4:** Rode `npx vitest run src/components/credit-cards` e `npx tsc --noEmit`. Os dois passam.
- [ ] **Step 5: Commit.** Mensagem: `feat(cartoes): faixa da pilha na cor do cartão; sai a paleta por bandeira`.

---

### Task 6: Lista inteligente no campo Nome

**Files:**
- Modify: `src/components/credit-cards/credit-card-form-fields.tsx:149-158`, onde fica o `FormInput` do nome.
- Test: `src/components/credit-cards/credit-card-form-fields.test.ts`

**Interfaces:**
- Consumes:
  - da Task 1: `sugerir(busca)`, `coresDoCartao` e `bandeiraDoNome`;
  - da Task 2: `inputValue` e `onInputValueChange`.
- As props do componente não mudam. Ele usa `name`, `onNameChange`, `brand` e `onBrandChange`, que já existem.

- [ ] **Step 1: Testes que falham.** O HTML renderizado com `name: "Nubank"`:
  - ainda tem o rótulo "Nome", o `id="t-name"` e `value="Nubank"`;
  - tem `data-slot="combobox-text-field"`;
  - mantém o placeholder "Ex.: Nubank Roxinho".

  Num teste de fonte, o arquivo chama `sugerir(`, e `onBrandChange` só acontece sob a condição de `brand` vazio (procure `brand == null` ou `!brand` perto de `bandeiraDoNome`).
- [ ] **Step 2:** Rode `npx vitest run src/components/credit-cards/credit-card-form-fields.test.ts`. O esperado é FAIL.
- [ ] **Step 3: Implementar.** Troque o `FormInput` por `Field` com `FieldLabel` e use o `Combobox variant="input"` com `inputValue={name}` e `onInputValueChange={onNameChange}`. Siga o exemplo "Campo que digita" de `src/app/designsystem/docs/combobox.tsx:678-692`.
  - Cada linha é um `ComboboxItem` com `value={produto}`, `label={produto}` e `keywords` com os apelidos do banco.
  - A linha mostra uma bolinha com o degradê `c0 → c2`, o produto e, embaixo, o banco.
  - A lista vem de `sugerir(name)`.
  - Ao escolher uma linha, chame `onNameChange(produto)`. Se `brand` estiver vazio e `bandeiraDoNome(produto)` der algo, chame também `onBrandChange` com esse valor.
  - Mantenha `required`.
  - O `ComboboxEmpty` não aparece: o nome livre vale, então a lista vazia só fecha.
- [ ] **Step 4:** Rode `npx vitest run src/components/credit-cards` e depois `npm run test:unit`. Tudo passa.
- [ ] **Step 5: Conferir no navegador.** No formulário de novo cartão:
  - digite "ultra" e escolha "Nubank Ultravioleta": o rosto fica roxo-escuro e a bandeira vira Mastercard;
  - digite "Meu cartão" e clique fora: o texto fica e o rosto fica grafite;
  - escolha a bandeira Visa à mão e depois um produto Elo: a bandeira continua Visa.

  Tire um screenshot.
- [ ] **Step 6: Commit.** Mensagem: `feat(cartoes): lista inteligente de bancos e produtos no nome do cartão`.
