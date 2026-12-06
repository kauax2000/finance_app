# "Todos os cartões" no telefone — Destaque e par: plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** no telefone, trocar o carrossel de três painéis por uma pilha: a fatura a pagar larga em cima e Limite e Gasto lado a lado embaixo.

**Architecture:** as regras de cada painel (estado da fatura, soma do limite, frase do gasto, cadastrar limite) saem de dentro dos componentes de `cartoes-paineis.tsx` para funções e um componente exportados no mesmo arquivo. O desktop continua usando os painéis de hoje; um arquivo novo, `cartoes-resumo-telefone.tsx`, monta a versão do telefone com as mesmas regras.

**Tech Stack:** Next 16, React 19, Tailwind v4, Vitest (`renderToStaticMarkup`), design system em `src/components/ui/`.

**Spec:** `docs/superpowers/specs/2026-12-06-todos-os-cartoes-mobile-design.md`

## Global Constraints

- Desktop (`layout="grade"`) não muda: mesmo HTML de hoje (os testes atuais de `PainelPagar`, `PainelLimite`, `PainelGasto` e da grade passam sem edição).
- A pilha "Seus cartões" não muda.
- Nenhuma ação de hoje se perde no telefone: "Já paguei", "+N faturas", "Cadastrar limite" (1 cartão: direto o `LimiteDialog`; 2+: menu "Qual cartão?").
- Textos exatos: "Fatura a pagar", "Já paguei", "Ver fatura", "Em dia", "Limite livre", "Em aberto", "cadastrar", título da seção no telefone "Resumo" (sem contagem); no desktop segue "Todos os cartões" com a contagem.
- Botões do card largo: 44px de altura (`size="lg"` do `Button`, confirmar que dá 44px; se não, a classe `h-11`). "Já paguei" é `secondary`; "Ver fatura" é `tertiary` (três pesos diferentes na tela, regra do projeto).
- Valores do par sem centavos: `MoneyDisplay` com `minimumFractionDigits={0} maximumFractionDigits={0}`; o `aria-label` do card leva o valor com centavos.
- Raios e cores só do design system (`rounded-tile`, `StatCardIcon`, `Badge` `variant="soft"`, tokens de estado). Nada de cor literal.
- Não tocar nos arquivos WIP do dono: `src/components/ui/top-bar.tsx`, `src/components/ui/chart.tsx`, `AGENTS.md`, `CLAUDE.md`, `graphify-out/graph.json`, `docs/design/assinaturas/*`, `docs/design/painel/*`, `src/components/subscriptions/subscription-charges-chart*`.
- Git: `git add` só por caminho explícito; sem `git stash`; sem push. Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Sem testes E2E.

## Review Focus

1. Fatura vencida no card largo: chip e valor no tom de perigo, ladrilho vermelho, texto "vencida há N dias" (o mesmo `rotuloDoPrazo`). Teste na Task 2.
2. Nenhum cartão com limite: o par mostra "—" (o `MoneyDisplay value={null}`) e "Nenhum com limite · cadastrar", sem barra. Teste na Task 2.
3. Gasto sem meses na série: sem barrinhas, o card não quebra a altura do par. Teste na Task 2.
4. Valores longos (R$ 123.456) em meia largura de 375px: o valor não vaza do card (`min-w-0` + `truncate` ou `text-wrap`). Teste de classe na Task 2; conferência visual na Task 3.
5. Convidado: continua sem painéis (a página já esconde; não mexer nessa condição). Conferido no review da Task 3.

---

### Task 1: extrair as regras dos painéis

**Files:**
- Modify: `src/components/credit-cards/cartoes-paineis.tsx`
- Test: `src/components/credit-cards/cartoes-paineis.test.ts`

**Interfaces:**
- Produces (todos exportados de `cartoes-paineis.tsx`):
  - `type CorDoLadrilho` e `Ladrilho({ cor, children, size? }: { cor: CorDoLadrilho; children: ReactNode; size?: "md" | "lg" })` (default `"lg"`, o de hoje).
  - `corDaPaleta(nome: CorDoLadrilho): string`
  - `estadoDoPagar(lista: CartaoDaLista[], hojeYmd: string): { maisAntiga: ReturnType<typeof faturaMaisAntiga>; vencida: boolean; cor: CorDoLadrilho; tom: string; icone: "ok" | "calendario" | "relogio" | "alerta"; prazo: string | null; contexto: string; outras: number }` — `prazo` é só o `rotuloDoPrazo(...)` (ex.: "vence em 5 dias"); `contexto` é a linha de hoje ("Nubank · vence em 5 dias, 10/12" / "Nenhuma fatura fechada para pagar"); `outras` = `resumo.nFaturas - 1` com fatura, senão 0.
  - `usePagarFatura(lista: CartaoDaLista[], onPago: () => void | Promise<void>): { pagar: () => Promise<void>; pagando: boolean }`
  - `limiteDosCartoes(lista: CartaoDaLista[], resumo: Resumo): { comLimite: CartaoDaLista[]; semLimite: CartaoDaLista[]; soma: number; segmentos: { fechada: number; aberta: number; parcelas: number }; disponivel: number; cor: CorDoLadrilho }`
  - `CadastrarLimite({ semLimite, children }: { semLimite: CartaoDaLista[]; children: ReactElement })` — `children` é o gatilho (um `Button` ou botão de texto); com 1 cartão abre o `LimiteDialog` direto, com 2+ envolve num `DropdownMenu` "Qual cartão?". Leva junto o estado do diálogo e o `retornoFoco`.
  - `fraseDaComparacao(gasto: GastoDosCartoes)` (a de hoje, agora exportada) e `corDoGasto(gasto: GastoDosCartoes): CorDoLadrilho`.

- [ ] **Step 1: testes das funções puras** em `cartoes-paineis.test.ts`, novo `describe("regras dos painéis")`:
  - `estadoDoPagar([vencida], hoje)` → `{ vencida: true, cor: "vermelho", icone: "alerta" }` e `prazo` igual ao `rotuloDoPrazo` do caso.
  - `estadoDoPagar([], hoje)` → `{ maisAntiga: null, cor: "verde", icone: "ok", prazo: null, outras: 0, contexto: "Nenhuma fatura fechada para pagar" }`.
  - `limiteDosCartoes([base, semLimite("b","Bradesco")], resumo)` → `soma: 8000`, `semLimite.length: 1`, `cor: "azul"`.
  - `corDoGasto({ variacao: 0.31, ... })` → `"coral"`; `variacao: -0.12` → `"verde"`; `null` → `"violeta"`.
- [ ] **Step 2:** `npx vitest run src/components/credit-cards/cartoes-paineis.test.ts` → FALHA (funções não exportadas).
- [ ] **Step 3:** extrair as funções e o `CadastrarLimite` do corpo de `PainelPagar`, `PainelLimite` e `PainelGasto`; os três painéis passam a usá-los, sem mudar o HTML.
- [ ] **Step 4:** a mesma linha do Step 2 → tudo PASSA, inclusive os testes antigos sem edição. `npx tsc --noEmit` limpo.
- [ ] **Step 5: commit**
```bash
git add src/components/credit-cards/cartoes-paineis.tsx src/components/credit-cards/cartoes-paineis.test.ts
git commit -m "refactor(cartoes): regras dos painéis em funções exportadas"
```

### Task 2: a pilha do telefone

**Files:**
- Create: `src/components/credit-cards/cartoes-resumo-telefone.tsx`
- Create: `src/components/credit-cards/cartoes-resumo-telefone.test.ts`
- Modify: `src/components/credit-cards/cartoes-paineis.tsx` (`CartoesPaineis`)
- Modify: `src/components/credit-cards/cartoes-paineis.test.ts` (o teste "grade e carrossel")

**Interfaces:**
- Consumes: tudo o que a Task 1 exporta.
- Produces: `CartoesResumoTelefone({ lista, gasto, serie, onPago }: { lista: CartaoDaLista[]; gasto: GastoDosCartoes; serie: MesDaSerie[]; onPago: () => void | Promise<void> })`. `CartoesPaineis` passa a aceitar `layout: "grade" | "telefone"` (o valor `"carrossel"` sai) e, com `"telefone"`, devolve `<CartoesResumoTelefone .../>`. O import de `Carousel` sai de `cartoes-paineis.tsx`.

Forma (do spec e do mockup A): raiz `flex flex-col gap-(--space-block)`.
- Card largo: ladrilho `lg` + "Fatura a pagar" e, embaixo, o nome do cartão em `text-sm text-muted-foreground`; à direita `Badge variant="soft"` com `prazo`, tom `warning` (âmbar/coral) ou `destructive` (vencida). Valor `MoneyDisplay size="2xl"` (perigo quando vencida) e "+N faturas" como hoje. Linha de botões `flex gap-2`: "Já paguei" (`flex-1`) e "Ver fatura" (`Link` para `creditCardDetailPath(maisAntiga.card.id)`). Sem fatura: "Em dia", ladrilho verde, sem botões e sem badge.
- Par: `grid grid-cols-2 gap-(--space-block)`; cada card `min-w-0`, ladrilho `md` + rótulo `text-sm text-muted-foreground`, valor `MoneyDisplay size="xl"` sem centavos com `truncate`.
  - Limite livre: `disponivel` + `LimitBar size="sm" legend={false}`; linha `text-xs`: com sem-limite, "N cartão sem limite · " + `CadastrarLimite` com gatilho `Button variant="underline"` "cadastrar"; sem nenhum com limite: valor `null` e "Nenhum com limite · cadastrar", sem barra.
  - Em aberto: `gasto.atual` + `ChartBars` (mesmos props do `PainelGasto`, `className="h-7 w-full"`) quando há meses; linha `text-xs` com `fraseDaComparacao` (o tom dela) ou, sem frase, "fecham até DD/MM".

- [ ] **Step 1: testes** em `cartoes-resumo-telefone.test.ts` (mesmos mocks do `cartoes-paineis.test.ts`; `renderToStaticMarkup`):
  - `"sem carrossel"`: HTML não contém `data-slot="carousel"`; contém "Fatura a pagar", "Limite livre", "Em aberto".
  - `"fatura vence em breve: badge com o prazo, Já paguei e Ver fatura"`: contém "vence em", `>Já paguei<`, `>Ver fatura<` e `href="/credit-cards/nu"`.
  - `"vencida: badge e valor de perigo"`: contém "vencida" e a classe `text-destructive` no valor.
  - `"sem fatura: Em dia, sem botões e sem badge"`: contém "Em dia"; não contém "Já paguei", "Ver fatura" nem `data-slot="badge"`.
  - `"par sem centavos"`: com `disponivel` 5000 e `gasto.atual` 7443.37 contém "R$ 5.000" e "R$ 7.443", e não contém "7.443,37" fora de `aria-label`/`title`.
  - `"um cartão sem limite: cadastrar abre o diálogo"` e `"dois sem limite: cadastrar é gatilho de menu"` (o atributo `aria-haspopup="menu"` só no segundo).
  - `"nenhum com limite: traço, sem barra"`: contém "Nenhum com limite"; não contém `data-slot="limit-bar"`.
  - `"gasto sem meses: sem barrinhas"`: com `serie: []` não contém `data-slot="chart"`.
  - `"valores do par não vazam"`: os dois cards do par têm `min-w-0`.
  - Em `cartoes-paineis.test.ts`, o teste `"grade e carrossel trazem os três painéis"` vira `"grade traz os três painéis; telefone traz a pilha"` (`layout: "telefone"` contém "Fatura a pagar").
- [ ] **Step 2:** `npx vitest run src/components/credit-cards/` → FALHA.
- [ ] **Step 3:** implementar `CartoesResumoTelefone` e trocar o ramo do carrossel em `CartoesPaineis`.
- [ ] **Step 4:** a linha do Step 2 → PASSA. `npx tsc --noEmit` e `npx eslint src/components/credit-cards/` limpos (rodar um por vez).
- [ ] **Step 5: commit**
```bash
git add src/components/credit-cards/cartoes-resumo-telefone.tsx src/components/credit-cards/cartoes-resumo-telefone.test.ts src/components/credit-cards/cartoes-paineis.tsx src/components/credit-cards/cartoes-paineis.test.ts
git commit -m "feat(cartoes): no telefone, fatura em destaque e limite e gasto lado a lado"
```

### Task 3: página, documentação e conferência

**Files:**
- Modify: `src/app/(app)/credit-cards/page-client.tsx` (linhas ~287–297)
- Modify: `docs/JORNADAS.md` (linha do diagrama `paineis` e a linha "Lista: painéis e cartões" da tabela; parágrafo de histórico no topo, uma frase de 06/12/2026)
- Modify: `docs/atlas/template.html` (o mesmo texto da jornada, se citar o carrossel)

- [ ] **Step 1:** em `page-client.tsx`, `layout={isMobile ? "telefone" : "grade"}` e o título: `isMobile ? <PageSectionTitle>Resumo</PageSectionTitle> : <PageSectionTitle count={contagemDosPaineis}>Todos os cartões</PageSectionTitle>`. Nada mais muda (a condição `podeEscrever && gasto && serie` fica).
- [ ] **Step 2:** `npx tsc --noEmit` limpo; `npx vitest run src/components/credit-cards/ "src/app/(app)/credit-cards/"` passa.
- [ ] **Step 3:** JORNADAS: trocar "no telefone, um carrossel com pontos" por "no telefone, a fatura a pagar larga em cima e Limite livre e Em aberto lado a lado"; na tabela, a frase do carrossel vira a mesma coisa, e o título "Resumo". Atlas: o mesmo texto. Rodar `python3 docs/atlas/build.py` → sem erro. (A republicação do Atlas fica com o controlador.)
- [ ] **Step 4: conferência visual** no preview (`localhost:3000/credit-cards`, 375×812, escuro e claro): card largo, par lado a lado sem vazar, "cadastrar" abre o diálogo. Print de cada tema no relatório.
- [ ] **Step 5: commit**
```bash
git add "src/app/(app)/credit-cards/page-client.tsx" docs/JORNADAS.md docs/atlas/template.html
git commit -m "feat(cartoes): título Resumo no telefone e jornada atualizada"
```
