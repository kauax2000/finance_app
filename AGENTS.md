<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Forms and Enter-to-submit

- Use **`Form`** from `@/components/ui/form` for any user-facing flow where fields are saved or confirmed with a primary action.
- **O Enter é a submissão implícita do navegador**: ele aciona o primeiro
  `type="submit"` cujo dono é o formulário. Por isso **todo submit pertence a
  um formulário** — dentro do `<form>` ou ligado por `form=` (o `FormSubmit`
  escreve `form={id}` pelo contexto, que atravessa portal; um rodapé em slot
  irmão, como o `footer=` do assistente de categorias, leva `form="um-id"`
  explícito). Com o submit desabilitado, o Enter não faz nada (a regra
  nativa).
- **Um `<button>` sem `type` é de envio** e, vindo antes, roubaria o Enter: o
  `Button` nasce `type="button"`, e todo `<button>` cru declara o seu.
  `form-submit-owner.test.ts` confere no fonte que o arquivo com submit tem um
  `<form>`/`Form` ou um `form=`, e que nenhum `<button>` cru fica sem `type`.
- O `Form` só acrescenta duas coisas: **⌘/Ctrl+Enter envia de um
  `<textarea>`** pelo mesmo botão padrão (o Enter sozinho quebra a linha) e,
  com `labels="hidden"`, o Enter avança ao campo seguinte.
- **As peças são a forma curta**, e cada uma compõe um átomo: `FormInput` /
  `FormTextarea` (sobre `Field` — rótulo, ajuda e erro já ligados),
  `FormSubmit` (sobre `Button` + `Spinner` — `pending` desabilita, marca
  `aria-busy` e troca o rótulo), `FormCancel` (`tertiary` + `type="button"`, a
  tabela do rodapé embutida), `FormActions` (`inline` ou `sticky`, o rodapé de
  folha; `start` para a ação à esquerda) e `FormError` (o erro que não é de
  campo). **`CustomForm` é `Form` com `layout="none"`** e continua válido.
- `FormField` põe rótulo, ajuda e erro em volta de **qualquer** controle de um
  nó — em `Select` e `Combobox`, que não têm nó na raiz, o `FormControl` vai
  no gatilho. `FormSwitch` é a linha de preferência, inteira clicável.
  `layout="inline"` empilha no telefone.
- **O `FormSubmit` tira o rótulo de espera do verbo** ("Salvar" →
  "Salvando…"): não escreva `pendingLabel` que diga o mesmo, nem um ternário
  "Salvando…". **Um `onSubmit` que devolve `Promise` liga o `pending`
  sozinho.**
- **O formulário valida, e não o balão**: `required`, `type="email"`,
  `minLength`… viram a frase em português no `FormField`, e o foco vai ao
  primeiro `aria-invalid` — também para quem valida à mão com `noValidate`. Um
  controle nativo sem `FormField` volta ao balão do navegador.
- **`Form labels`** é `visible` (o padrão) ou `hidden`: com `hidden` o
  placeholder diz o nome, com "(opcional)", o `<label>` fica para o leitor de
  tela, e **o Enter avança** ao campo seguinte e só envia no último, com o
  `enterkeyhint`. `FormInput icon` e `clearable` (o × que limpa e devolve o
  foco) valem nos dois. Nenhuma tela usa ainda.
- Use **`type="submit"`** only for that primary action. Use **`type="button"`** for cancel, dismiss, toggles, and auxiliary actions.
- Avoid raw **`<form>`** for submit flows unless there is a documented exception.
- Um controle com Enter próprio chama `preventDefault` no `keydown` dele (como
  o cmdk e o `Select` do Radix): com o padrão impedido, nada é enviado.
- **Um popover portalizado não envia o formulário**: o navegador decide pelo
  dono do campo **no DOM**, e a busca de um `FormPickerPopover`, de um
  `Combobox` ou dos editores do `FilterBar` mora no `body`, mesmo que o evento
  suba pela árvore do React até o `Form`.

## Funcionalidade nova entra em wireframe

Decisão do dono (21/10/2026), para os blocos da
[proposta funcional](docs/superpowers/specs/2026-10-20-proposta-funcional-design.md):
toda tela que uma funcionalidade nova pede entra como **wireframe indicativo**,
de propósito **diferente do design system e do app**. A revisão de tela por
tela acha o que é novo e o repagina no design system depois.

- O wireframe mora **só** em `src/components/wireframe/`, um arquivo por
  funcionalidade, e a tela apenas o importa. Ele nunca vai para
  `src/components/ui/`, nunca entra no `registry.ts` e não ganha página no
  `/designsystem`.
- A cara é fixa e inconfundível: borda tracejada, `font-mono`, cinza
  (`border-dashed border-muted-foreground/60`, `bg-muted/40`,
  `text-muted-foreground`) e uma etiqueta no topo, `WIREFRAME · Bloco N ·
  <funcionalidade>`. São tokens, para não sumir no tema escuro, mas nenhuma
  peça do design system (`Button`, `Card`, `Dialog`…).
- **Funciona de verdade.** Ele salva, lista e confirma, com controles
  nativos (`<button type="button">`, `<input>`, `<select>`, `<form>` com um
  submit só). Quem é provisório é o visual, não o comportamento.
- `npm run ds:audit` e os testes do design system ignoram
  `src/components/wireframe/` (exceção nomeada no auditor). Na revisão da tela, o
  wireframe vira componentes do design system, e o arquivo dele é apagado.

## Jornadas do app

[`docs/JORNADAS.md`](docs/JORNADAS.md) é o mapa das jornadas: um fluxograma
por jornada, as regras técnicas que decidem cada caminho e as lacunas
conhecidas. A página publicada, o **Atlas de Jornadas**
(https://claude.ai/artifact/1N43LFYP1YSVsWaRMaNTRL), é gerada a partir dele.

**Antes de mexer numa jornada, leia a seção dela.** O fluxograma diz de onde a
pessoa chega, para onde ela vai e quais outras jornadas dependem daquele
caminho. Mudar um destino sem olhar o mapa quebra a ponte de outra jornada.

**Uma mudança de jornada inclui atualizar o documento na mesma mudança.**
Conta como mudança de jornada:

- criar, remover ou renomear rota em `src/app/`, ou mudar um redirecionamento
  (`next.config.ts`, `AuthGuard`, `router.push`/`replace`, `next`);
- mudar para onde um botão, link, notificação ou "Ver origem" leva, incluindo
  os caminhos de sucesso, erro e cancelar;
- mudar parâmetros de URL que abrem telas ou aplicam filtros;
- abrir ou tirar um diálogo, folha ou passo de um fluxo (assistente, confirmação);
- trocar a RPC, a Edge Function ou o trigger que um passo chama;
- mudar a navegação global (`src/config/navigation.ts`,
  `src/config/mobile-navigation.ts`, "+ Adicionar").

Estilo, texto e componente que não mudam caminho não contam.

**O que atualizar, nesta ordem:**

1. `docs/JORNADAS.md`: o fluxograma, a tabela de regras técnicas, o mapa geral
   se a ponte entre jornadas mudou, e a seção de lacunas se uma lacuna foi corrigida ou
   criada.
2. `docs/atlas/template.html`: a explicação da mesma jornada ("Como funciona",
   resumo, pontos de atenção), as lacunas, os apêndices de rotas e backend, e a
   data e as contagens da capa.
3. `python3 docs/atlas/build.py`, que gera `docs/atlas/atlas-jornadas.html`.
4. Republicar esse arquivo no mesmo URL do Atlas com a ferramenta de Artifact.
   Sem a ferramenta, diga no fim da tarefa que o Atlas ficou desatualizado.

Os diagramas seguem a legenda do topo do `JORNADAS.md` e o tema escuro
(`%%{init}%%` em todo bloco). Ids de nó não podem ser palavras reservadas do
Mermaid (`href` já quebrou um diagrama).

## Design system

O porquê de cada regra (medições, tentativas recusadas) está em
`docs/design/HISTORICO-DESIGN-SYSTEM.md`.

O design system deste projeto tem três partes, e nenhuma delas se presume de
memória:

- **Componentes** em [`src/components/ui/`](src/components/ui) — 83 arquivos
  hoje.
- **Tokens** em [`src/app/globals.css`](src/app/globals.css).
- **Documentação viva** em `/designsystem`, com uma página por componente e por
  padrão. Sempre disponível em desenvolvimento; em produção, atrás de
  `NEXT_PUBLIC_DS_DOCS`.
- **A taxonomia é atomic design canônico**, e mora nos blocos `layer()` do
  `REGISTRY` de [`registry.ts`](src/app/designsystem/registry.ts): Fundações →
  Átomos → Moléculas → Organismos → **Templates**. Ela é **exaustiva**: um
  `entry()` fora de um `layer()` não compila. A regra de cada nível está escrita
  no topo do arquivo, e [`taxonomy.test.ts`](src/app/designsystem/taxonomy.test.ts)
  a tranca. **A régua é a hierarquia que cresce**: átomo é indivisível (anatomia
  interna e especialização não contam), molécula é feita de átomos, organismo
  é feito de moléculas — e quem contém organismo é organismo. O teste tranca a
  parte mecânica (um átomo importa no máximo **um** componente de `ui/`, e ele
  é átomo; uma molécula não importa organismo) e a **ordem alfabética pelo
  nome dentro de cada categoria** — a posição no `REGISTRY` não carrega
  decisão.

**Antes de escrever uma tela, saiba o que já existe:**

```bash
npm run ds:catalog                              # componentes, variants e tokens de hoje
npm run ds:audit -- <arquivo-ou-pasta>          # o que a tela violou
```

Rode os scripts em vez de reler os arquivos do design system a olho — eles são
baratos, não cansam e não erram diferente a cada vez. `ds:catalog` também avisa
quando um token existe em `:root` sem par em `.dark`, que é a origem mais comum
de "isso some no tema escuro".

Não há páginas de "padrão": toda decisão que atravessa telas mora na página de
quem a implementa — o dinheiro em `/designsystem/money-display`, o Enter em
`form`, a paleta de gráfico em `chart` e `colors`, os chips em `badge`, as
datas em `typography`, o toque e a área segura em `touch-safe-area`
(Foundation).

O catálogo fala inglês na navegação: as seções são **Foundations · Atoms ·
Molecules · Organisms · Templates**, e todo nome e toda URL de página
(`/designsystem/colors`, `/designsystem/touch-safe-area`…) está em inglês, como
os componentes. O conteúdo das páginas continua em português.

### Invariantes

1. **Componente não nasce em `src/app/`.** Nada de `function StatCard()` nem
   `cva()` dentro de um arquivo de tela — nenhuma outra rota enxerga isso, e a
   próxima tela reescreve o mesmo componente um pouco diferente. Exceção:
   convenção de rota do Next (`loading.tsx`, `error.tsx`). Todo o resto é
   componente do design system — inclusive o que parece "layout exclusivo
   daquela rota": nesse caso, **pergunte** se vira componente antes de deixar
   markup na tela.
2. **Token-first, zero literais.** Nenhum `#hex`, nenhum `rgb()`, nenhum
   `bg-white` ou `text-gray-600`, nenhum `p-[13px]`. Cor escolhida na tela não
   acompanha o tema escuro nem troca de marca.
3. **`success`/`destructive` não são `income`/`expense`.** Verde de "deu certo" e
   verde de "entrou dinheiro" são coisas diferentes, e os tokens de dinheiro são
   mais saturados de propósito.
4. **A rampa de gráficos é neutra quanto a estado.** `--chart-1` a `--chart-5`
   são cinco matizes que só identificam séries. Quando verde e vermelho
   realmente significam entrada e saída, a série usa `--chart-income` e
   `--chart-expense`.
5. **Registry do shadcn antes de código autoral.** `input`, `card`, `dialog`,
   `table`, `select`, `tabs`, `badge` e companhia já existem no estilo do
   projeto, sobre Radix, consumindo estes tokens.
6. **`src/components/ui/` e `src/app/globals.css` exigem autorização humana.**
   Criar componente, mudar variant, adicionar token, rodar
   `npx shadcn@latest add` — tudo isso atinge todas as telas presentes e futuras.
   Apresente a proposta e espere o ok. Dentro do arquivo da tela, corrija direto.
   **Autorização permanente do dono (21/11/2026):** quando uma tela ou um mockup
   aprovado pedir algo que o design system não tem (variant, prop, token, peça
   nova), altere e melhore o design system sem parar para perguntar, e registre
   a mudança completa (invariante 8: `registry.ts`, página de docs, teste). O
   mockup é livre: a tela real não pode sair mais pobre que ele por falta de
   peça. A passada final compara a tela real com o mockup, lado a lado.
7. **Esperar não é dissolver.** Se um componente já está declarado na tela e a
   extração depende de ok, ele fica onde está (com as cores corrigidas para
   token). Apagar a declaração e espalhar o JSX inline é pior que a violação
   original.
8. **Componente novo entra em três lugares na mesma mudança:** o arquivo em
   `src/components/ui/`, a entrada em `src/app/designsystem/registry.ts` e a
   página em `src/app/designsystem/docs/`. Depois, `npm run ds:docs-map`. E ele
   nasce **completo** — ver "Componente novo nasce completo", abaixo.

### Componente novo nasce completo

Todo componente novo — em qualquer camada — e todo redesenho segue
[`docs/design/COMPONENTE-NOVO.md`](docs/design/COMPONENTE-NOVO.md), que a skill
`design-system-component` aplica:

1. **Levantamento**: o catálogo, o que as telas escrevem à mão no lugar dele, a
   camada, o shadcn, os vizinhos.
2. **As quatro perguntas** ao dono, numa `AskUserQuestion` de múltipla
   escolha: **Redesenho**, **Peças**, **Comportamento** e **App**. O escolhido
   é implementado inteiro.
3. **O checklist da API**: escada, `variant`/`tone`, `data-slot`, os estados
   com `pending`, esqueleto, vazio e erro, telefone (alvo de 44 e o que ele
   vira), área segura por variável, container query, nome acessível, foco,
   movimento visível, tokens com par escuro.
4. **A página na forma fixa**: `Usage` → "Na tela" com `Eixo` e
   `Interruptores` dentro de `Controles` (de `ds-doc.tsx`; nenhuma página os
   redeclara) — **numa linha acima** do mostrador: os eixos do componente em
   pílulas `floating` à esquerda; o cenário e os interruptores (`Toggle`
   fantasmas soltos) à direita, sem o nome da prop à vista → notas → "No
   telefone" no `IphoneFrame` → comportamentos → "Esqueleto" → `PropsTable`s.
   Conteúdo de produto realista, e nenhuma afirmação que não foi medida.
5. **Registro na mesma mudança**: `registry.ts`, `ds:docs-map`, um
   `<comp>-versions.test.ts` novo, o bullet aqui e a rodada no histórico.

`doc-pages.test.ts` tranca a forma das páginas de componente.

### Revisão de tela — o design system é a regra

O design system é a referência máxima na reconstrução das telas. A tela se
adapta ao design system, nunca o contrário: divergência entre os dois, vence o
design system. Tudo na tela é componente dele.

**Ordem fixa em toda revisão de tela:**

1. `npm run ds:catalog` — o que existe hoje, nunca de memória.
2. Mapear cada elemento da tela para um componente do catálogo, antes de
   escrever JSX.
3. `npm run ds:audit -- <arquivo-da-tela>` e corrigir o que for local.
4. `npx tsc --noEmit && npm run lint && npm run test:unit`.

**Antes de propor a tela, leia os estudos de concorrentes.** O
[comparativo de UX](docs/produto/concorrentes/2026-10-28-comparativo-ux.md)
(§11 tem as ações por impacto), o
[estudo de telas](docs/produto/concorrentes/2026-10-28-estudo-telas-mobbin.md)
e os dossiês em `docs/produto/concorrentes/telas-mobbin/`, com as telas
baixadas, dizem o que os concorrentes e as fintechs fazem em cada área. Use-os
para sugerir funcionalidades, jornadas e organização, sempre como proposta
marcada **⚠️ Fora do padrão do DS** quando sair do padrão. Para buscar
referências novas, use o **Mobbin MCP** (`search_screens`, `search_flows`), em
iOS e web e também fora de finanças, quando outra área resolve melhor o mesmo
problema. Cite a tela pelo `mobbin_url`, e não salve nada no Mobbin sem pedido.

**Parar e perguntar (AskUserQuestion), sem exceção:**

- **Componente novo** — elemento sem correspondência no catálogo. A pergunta
  traz: nome proposto, onde aparece, `shadcn` registry ou autoral, e as variants
  com o uso real que justifica cada uma. Nada de markup solto "por enquanto".
- **Alteração em componente ou token existente** — variant, prop, estilo,
  token. A pergunta traz o impacto: quais telas consomem.

Sem ok, vale a invariante 7: esperar não é dissolver.

**Espaço para criatividade.** A revisão não é só conformidade: sugira
melhorias que fujam do padrão atual — nas telas e no próprio design system —
com a `impeccable` e a `frontend-design`. Três condições:

1. **Perguntar antes**, marcando como **⚠️ Fora do padrão do DS**: o que muda,
   o ganho de UX ou visual, e o que o design system diz hoje.
2. **A mudança mora no design system, nunca na tela.** Aprovada, ela vira
   componente, variant ou token em `src/components/ui/` ou `globals.css`
   (com registry e página de docs, invariante 8), e só então a tela consome.
   Nenhum estilo "especial" escrito direto na tela.
3. **Recusada**, a tela segue o design system como está.

`src/components/ui/`, `src/app/globals.css`, `src/app/designsystem/` e
`npx shadcn` estão em `permissions.ask` de `.claude/settings.local.json`: o
harness pede confirmação mesmo que a pergunta tenha sido esquecida.

### O CLI do shadcn sobrescreve o que já existe

`npx shadcn@latest add <x>` reescreve as **dependências** do componente (já
apagou o prop `size` do `Input`). Fotografe `src/components/ui/` antes e
devolva ao estado anterior tudo que já existia — o procedimento está em
`.claude/skills/design-system-guard/SKILL.md`.

### Maiúscula inicial do CTA é do sistema

- O rótulo de um botão não depende de quem o escreve: `Button` embrulha texto
  cru num `<span data-slot="button-label">` e aplica `::first-letter` nele —
  `salvar` sai **Salvar**. O embrulho existe porque `::first-letter` **não vale
  em `inline-flex`**. Com `asChild` o embrulho desce um nível e envolve o texto
  do filho, para `<Button asChild><Link>` continuar coberto.
- **Quem passa um elemento em vez de texto assume a caixa alta** — a saída para
  o rótulo raro que precisa de minúscula (`<Button><span>git push</span></Button>`).
  O catálogo não usa essa saída: escreve os rótulos em minúscula e deixa a
  regra agir.
- **A garantia é do `Button`, não do `buttonVariants()`.** Quem precisa de um
  `<a>` ou de uma primitiva com cara de botão escreve `<Button asChild>`. No
  app resta `not-found-shell.tsx` (dois `<Link>`), que é migração mecânica.

### ButtonGroup cola; trilho segmentado é outra coisa

- `ButtonGroup` junta botões numa peça só — uma ação com seu menu, um par de
  navegação: cantos internos achatados e bordas vizinhas sobrepostas em 1px.
- **Não embrulhe um controle segmentado nele**: um `role="group"` entre um
  `role="tablist"` e suas `role="tab"` quebra a posse ARIA. O trilho segmentado
  do app é o `Tabs` (o `TransactionTypeSegment` é `Tabs` sem `TabsContent`), e
  as abas são filhas diretas do `tablist`.
- O grupo manda no degrau, na orientação, no texto e no campo: `size` desce a
  todos os botões pelo `ButtonSizeContext` (o do próprio botão vence);
  `orientation="vertical"` empilha e deita a emenda; `ButtonGroupText` é o
  segmento que não se clica, na altura da fileira; um `Input` ocupa a sobra,
  separado dos botões por 8px, sem emenda, e o grupo leva os botões aos 40 do
  dedo.
- **A ação de um campo mora dentro dele**: `InputGroup` com o
  `InputGroupButton` na ponta.

### Rodapé de diálogo: uma hierarquia só

Todo rodapé de `Dialog` e de `AlertDialog` tem a mesma forma, e ela não se
escolhe por tela:

| Papel | Variant |
| --- | --- |
| Sair sem fazer nada (`AlertDialogCancel`, `DialogClose`) | `tertiary` |
| A ação que o diálogo veio propor | `primary` |
| A mesma ação, quando não tem volta | `destructive` |

Cancelar vem antes da ação, e leva `type="button"`.

No `AlertDialog` a tabela **já vem aplicada**: `AlertDialogCancel` nasce
`tertiary` e `AlertDialogAction` nasce `destructive`, com `type="button"` nos
dois. Só a terceira linha se escreve — `variant="primary"`, para a confirmação
definitiva que não destrói nada. No `Dialog`, `DialogClose` é um passa-tudo e
recebe `asChild` com um `Button variant="tertiary" type="button"` dentro.

**No telefone, a gaveta com ✕ não repete o Cancelar**: o `FormCancel` dentro do
`DialogFooter` de uma `sheet-content` que tem `dialog-close-button` some abaixo
de 768px (a saída já está no topo). Gaveta sem ✕, desktop e `FormCancel` fora do
rodapé não mudam.

### Duas ações lado a lado: a segunda não preenche

A tabela do rodapé de diálogo é a regra de **par de ações**, e vale onde quer
que duas apareçam juntas: cabeçalho de página, barra, cartão, folha.

| Papel | Variant |
| --- | --- |
| A ação que a tela veio propor | `primary` |
| A que a acompanha | **`tertiary`** |

**Dois preenchimentos lado a lado disputam.** `secondary` continua certo
**sozinho** — o botão único de uma folha, o "Entendi" de um aviso —, e quando
o par é de **duas ações do mesmo peso**, sem `primary` nenhum. O nome é
`tertiary`: `variant="ghost"` saiu do tipo, e o compilador acusa quem o
escrever.

### Ações do cabeçalho da página sem `primary`

Decisão do dono (20/11/2026): no `PageHeaderActions`, quando nenhuma ação é
`primary`, a mais usada mora na **ponta direita** com fundo (`secondary`), e as
outras ficam à esquerda dela, sem fundo (`tertiary`). Ação única é `secondary`.
(Transações: Exportar `tertiary` · Importar `secondary`; Categorias: "Nova
categoria" `secondary`.)

### Três ações juntas: três pesos, sempre

Decisão do dono (07/11/2026): quando três ações aparecem juntas, cada uma
tem um peso — `primary` (preenche), **`secondary` (com fundo)** e `tertiary`
(sem nada). Nunca duas iguais. **Quem garante é o sistema**: o `DialogFooter`
e o `FormActions` com `start` e mais duas ações ligam o `TresAcoesContext`
(`button.tsx`), e o `tertiary` da direita (o Cancelar, `FormCancel`,
`DialogClose`) sobe a `secondary`; a ação do `start` (Remover, Voltar, um
link) fica sem fundo. A tela não escreve `variant="secondary"` à mão para
isso. `tres-acoes.test.ts`.

### Barra e conteúdo: `--space-block`

Decisão do dono (21/11/2026): entre a barra de abas ou filtros de uma tela e o
primeiro conteúdo abaixo dela vão **16px** (`--space-block`), em toda tela —
Categorias, Transações, Contas a pagar, Assinaturas, Cartões e o detalhe da
categoria. A barra e a lista são blocos diferentes: nada de `space-y-3`, nem do
`gap-2` padrão do `Tabs` quando o painel é a tela. Na `TablePanel`, a
`TablePanelToolbar` soma `mb-(--space-inline)` ao `gap` do grupo e dá os 16.

### Par de identidade: sem gap

Nome sobre e-mail, título sobre legenda, rótulo sobre valor — sempre que dois
textos empilhados são **o mesmo dado em duas linhas**, quem os separa é a
entrelinha. Não declare `gap` entre eles, nem `gap-1`. `gap` continua certo
entre coisas **diferentes**: um bloco e o seguinte, um campo e o próximo.

### Tokens e theme

- **Semantic colors** live in [`src/app/globals.css`](src/app/globals.css):
  `success`, `warning`, `info`, `income`, `expense`, e os pares `-muted` de cada
  um. Elas servem `Badge`, `Alert`, `StatCard`, `Timeline`, `EmptyState` e
  `AnnouncementBar`. O dinheiro `-muted` fica mais saturado que o estado, senão
  a invariante 3 se inverte. **Quem remexer numa rampa remede em
  `scripts/tone-contrast.mjs`** (piso 4,5; a folga do pior caso é fina). Mexa
  na superfície `-muted`, não na tinta `-muted-foreground`: é ela que carrega o
  contraste.
- **A marca é preta e branca, e a única cor dela é o arco-íris.** `--primary`
  é a **tecla preta** no claro e branca no escuro, `--primary-accent` coincide
  com `--foreground`, e `--ring` e os `-muted` são neutros. O acento é o token
  de degradê `--brand-rainbow` (sete matizes em oito paradas, cada uma um
  token `--brand-<cor>`, luminosidade por tema) com o grão `--brand-grain`.
  **O verde da marca não é o verde de estado**: a lima fica em 130 e
  `success`/`income`/`chart-1` em 152.
- **O arco-íris mora só na marca**: o wordmark e o símbolo (prop `rainbow`,
  preenchido e **parado**), o campo de marca, `Button variant="brand"`,
  `brandColorful`, `brandOutline` e `brandTertiary`, `Badge variant="brand"`, os controles de
  escolha (`Checkbox`, `Radio` e `Switch variant="brand"`, `RadioGroupItem
  variant="brandCard"`), `Alert variant="brand"`, `AnnouncementBar
  variant="brand"`, `Card variant="brand"`, `ThemeToggle variant="brand"`,
  `SearchInput variant="brand"`, `Progress`/`Slider variant="brand"`,
  `Spinner variant="brand"`, o numeral do `EmptyStateCode`, o anel do
  `OnboardingTour`, o feixe (`command-beam`) da pílula do `CommandDialog` e da
  frase do lançamento inteligente, e a aurora da troca de tema (`ThemeToggle reveal`).
  **Uma peça de marca por tela.**
- **Arco-íris sob texto é proibido** — num gráfico, num fundo de cartão,
  preenchendo um chip: é a invariante 3 violada com sete cores, e sete matizes
  não têm um contraste só. As exceções conscientes, todas com o volume num
  só lugar (um token, ou a constante `AURORA.opacidade` na aurora) e nunca nas
  paradas: o véu da `AnnouncementBar brand`
  (`--brand-flow-alpha` por tema, medido em `scripts/tone-contrast.mjs`) , o
  `brandColorful` (`--button-colorful-opacity`) e o véu do `brandTertiary`
  (`--button-veil-opacity`, 0,4 no claro e 0,3 no escuro; no escuro o rótulo
  mede de 8,7 a 12,5:1 sobre as paradas puras) a aurora do `Card glow="static"` (`@utility brand-aurora`, a Leitura do mês na forma N2: a cor do meio de uma paleta de três paradas por humor — `mood` `warm`, `cool` ou `neutral` — num tom que desce do topo e some aos 70% e numa luz borrada atrás do selo, no canto de cima à esquerda, sob o texto, com o volume em `--brand-aurora-opacity`, 0,7 no claro e 0,6 no escuro; contraste medido na rodada 415 por `scripts/tone-contrast.mjs`: pior 4,88:1 no claro e 4,96:1 no escuro, na tinta apagada) e a aurora da troca de tema
  (passa por cima do texto por ~1s e não é lida; o volume da faixa mora em
  `AURORA.opacidade`, e o aro e o brilho da parada, traços finos que não cobrem texto, ficam fora dela).
- **As famílias de peça de marca**:
  - **Brilho** (`Alert`, `Card`, `Button brand`, `Badge`, `Checkbox`,
    `Radio`, `RadioGroupItem brandCard`, `Switch`, `ThemeToggle`,
    `SearchInput`, `TopBarSearch`): neutro em repouso, e o arco-íris acende num **arco da
    borda** conforme o ponteiro se aproxima. A pintura é a `@utility
    brand-glow` e o ponteiro é `useBrandGlow` (`hooks/use-brand-glow.ts`).
  - **Preenchimento** (`Progress` e `Slider variant="brand"`): o degradê é do
    trilho e a faixa o revela; sem rótulo em cima.
  - **Véu** (`AnnouncementBar variant="brand"`): o arco-íris translúcido
    atrás do texto, mascarado do topo central e deslizando num laço
    (`@utility brand-flow`), no lugar do fio do `sticky`.
  - O **contorno** (degradê em 1px de `border-box`) foi extinto, e
    `brand-contour.test.ts` impede que volte.
- **Regras do brilho** (`brand-contour.test.ts` tranca as que dão para trancar):
  as variáveis dele não são `@property` registradas (quem registrar uma a
  declara `inherits: true`); o pseudo fica em `z` negativo **sob `isolate`**, e
  a **máscara recorta só o anel** (a janela `border-box` menos a `padding-box`,
  `subtract`/`source-out`) — o miolo nunca é pintado, e a peça `brand` não tem
  hover de fundo. **A cor fica parada e a janela é que anda**: um cônico de
  ângulo fixo, com o ângulo no `mask-image` — não mascare o `--brand-rainbow`
  linear nem gire o cônico com o arco. A janela lê `var(--brand-glow-start,
  0)`, com valor inicial declarado. **O volume se mexe em
  `--brand-glow-opacity`, nunca nas paradas**. O ângulo anda pelo `animate` do
  `motion` (o atual lido do DOM, o tween anterior parado, movimento reduzido
  perguntado por `matchMedia`). O listener é o único `pointermove` em
  `document` montado em repouso: só com `variant="brand"` e `(hover: hover)`,
  recalcula na rolagem (`capture: true`) e coalesce num `rAF` por rajada —
  nunca `rAF` em laço. **No telefone e na moldura do iPhone não há brilho**
  (`deDedo`). No `Card` o recorte é `overflow: clip` com
  `overflow-clip-margin: var(--spacing)`. Nos controles de escolha não há halo
  (o `::after` é o alvo de 44px), e o rádio dentro do `brandCard` não veste
  `brand`.
- **`tone` é `never` junto de `brand`** no `Alert`, na `AnnouncementBar` e no
  `Progress`, e quem garante que a superfície neutra vence a tonal é o
  `tailwind-merge` (`cn`): não monte as variantes à mão.
- **O campo não veste marca.** O foco do campo é o anel do sistema (`--ring`,
  por `fieldFocusRingClassName`). Os oito controles de campo não casam
  `--brand-`, `field-brand` nem `brand-rainbow` — `brand-contour.test.ts`
  reprova. As exceções nomeadas são o feixe da pílula do `CommandDialog` e o
  da pílula da frase do lançamento inteligente (rodada 354), e
  `brand-contour.test.ts` tranca que só elas o vestem.
- **O anel de foco do campo é `ring-3` de `--ring` a 30%**, fora dos 3:1 por
  decisão do dono; a borda de 1px fica na cor cheia de `--ring`, e o caminho de
  volta é `/45`. Os outros anéis do sistema ficam a 45% — **medidos contra as
  sete superfícies** (`background`, `card`, `popover`, `muted`, `secondary`,
  `accent`, `sidebar`) nos dois temas, nunca só contra o cartão. Não há script
  que guarde esse número: quem mexer em `--secondary` ou `--accent` remede à
  mão. O anel do campo não transiciona.
- **`view-transition-name` nunca é permanente**: ele faz do elemento uma raiz de fundo, e
  todo `backdrop-filter` de dentro para de enxergar a página. O vidro vira só tinta, com o
  texto passando por ele. O nome vale só durante a troca (`html[data-subpagina]`,
  `.workspace-switch`), e `transicao-de-subpagina.test.ts` reprova outro seletor.
- **CSS novo só conta depois de servido**: o `next dev` pode seguir com o `globals.css`
  velho. Antes de dar por visto, procure a regra em `.next/dev/static/chunks/`; se faltar,
  um `touch src/app/globals.css` recompila. Vidro se confere com conteúdo atrás dele.
- **Pegadinhas de CSS que valem fora da marca**: `<input>`, `<textarea>` e
  `<select>` não pintam pseudo-elemento (e `getComputedStyle` mente sobre
  isso); `@property` novo não registra em aba patchada por HMR; uma transição
  que nasce na mesma mudança de estado não dispara; num contexto de
  empilhamento o fundo pinta antes dos filhos de `z` negativo.
- **`@utility` de marca** (`brand-rainbow`, `brand-field`, `brand-lava`) **moram
  depois de `no-scrollbar`**: `glass.test.ts` fatia o CSS de `@utility
  glass-control` até `@utility no-scrollbar` e reprova utility nova nessa
  faixa (até a palavra `background` num comentário ali dentro). Ver
  `/designsystem/brand`.
- **O degradê não gira, e o giro não volta** (`--brand-angle`,
  `brand-rainbow-live` e companhia saíram). O movimento da marca é a lava
  (`brand-lava`: blobos transitando dentro da caixa, sem pulso). O `beam` do
  `OnboardingCard` é a exceção pedida pelo dono: gira a janela do brilho, não
  o degradê.
- O degradê interpola **`in oklch shorter hue`**, com o sRGB declarado antes e
  o oklch por `@supports` — um `in oklch` não entendido derrubaria o
  `background-image` para `none`. Não mexa no espaçamento das paradas.
- **Os dois tokens do primário existem pelo papel**: `--primary` **preenche**
  (botão, checkbox, switch, faixa do slider) e é medido contra o texto em
  cima; `--primary-accent` é **marca sobre o fundo** — texto, ícone e todo
  traço fino (barra de citação, contorno de chip selecionado, anel do thumb).
  Se a cor vai carregar texto claro por cima, é `--primary`; se ela precisa ser
  enxergada contra a página, é `--primary-accent`. **Traço com alfa é sempre
  acento.** **`text-primary` é proibido** (compila, e por isso a regra existe):
  use `text-primary-accent`.
- **`--secondary` é translúcido** (30/11/2026), o preenchimento do iOS: preto a 9% no
  claro e branco a 12% no escuro, sobre o que estiver atrás. Sólido, medido contra a página
  antiga (0,985), caía a 1,10:1 no vidro da gaveta; translúcido, dá ~1,30:1 no cartão, na
  página e na gaveta. Quem precisa de opaco pinta sobre a superfície: o desabilitado
  (`button-disabled-solid`, com `--background` por baixo) e o selo do avatar.
- **`--secondary-hover`** (21% / 18%) puxa a base na direção do próprio texto (escurece no
  claro, clareia no escuro) e é o total, para quem troca o fundo por ele; o `Button`, que
  pinta o realce por cima do repouso, usa 25% dele (v3). Não use `bg-secondary/80`. **`--primary-hover`**
  clareia no claro e escurece no escuro.
- **Identidade**: `--identity-1..6` distinguem pessoas — seis cores chapadas,
  uma família cada (ember, gold, grove, ocean, iris, bloom), em duas versões: a
  **viva** `--identity-N` (tinta escura) e a **suave** `--identity-N-soft` com a
  letra em `--identity-N-ink`. A classe `identity-N` publica as três, e
  `AvatarFallback tint` escolhe; a tela escreve `bg-identity-N`. **Uma família
  por pessoa** é a exceção deliberada à regra de que ninguém é dono de uma cor.
  Contraste por `scripts/identity-contrast.mjs` (piso 4,5). Um `var()` dentro
  de um token do `:root` é substituído lá, não no elemento que o veste: não
  gire cor pelo ângulo do gradiente.
- **Formas de pagamento**: `--payment-pix` (verde-água), `-credit` (violeta), `-debit` (azul), `-cash` (dourado), `-ted` (rosa) e `-other` (o `--muted-foreground`), com par em `.dark`: uma cor fixa por forma, marca não textual a 3:1 contra `--card` (`scripts/payment-contrast.mjs`). **Não são `income`/`success`** nem estado. A tela pede a cor a `paymentMethodColor` (`lib/payment-methods`); a forma repetida vai a 60% e depois 35% (`color-mix`). Hoje só o "Como foi pago" do detalhe da categoria as usa.
- Os demais tokens: `--skeleton`, `--input-fill`, `--overlay`, a rampa
  `--chart-1..5` mais `--chart-income` / `--chart-expense`, a escala `--z-*`, os
  tokens de movimento `--duration-*` / `--ease-*`, `--scrim` e
  `--scrim-foreground`. Prefira utilitários como `bg-success-muted`,
  `text-expense-muted-foreground`, `z-(--z-sheet)` — **não** adicione classes
  cruas da paleta do Tailwind (`text-green-600`, `bg-rose-100`).
- **O campo de marca**: `@utility brand-field` é o arco-íris ocupando uma
  **região** (o painel das telas de acesso), com grão e vinheta, e ele é um
  **cartão**: cantos arredondados, fio por dentro, margem dada por quem chama.
  **Nenhum texto corrido mora direto sobre ele** — o que se lê vive num `Card`,
  que segue o tema; a exceção é o wordmark branco, por `currentColor`, e a
  pílula do `PresenceCursor` (D2, superfície opaca com tinta medida). **A
  utility não redefine token nenhum** (o override desceria pelo `Card`
  hospedado).
- **O escopo opaco** (`[data-opaque]`, que o `ShowcaseStage` declara): dentro
  dele o vidro vira placa. A variante `reduced-transparency:` ganha o ramo
  `&:is([data-opaque][data-opaque] *)` — a cor sólida de quem veste vale ali,
  como se a pessoa tivesse pedido menos transparência — e a `glass-surface`
  perde o `backdrop-filter`. O atributo repetido sobe a especificidade a
  (0,3,0) e vence a tinta translúcida (`supports-backdrop-filter:bg-popover/60`,
  0,1,0) por construção, e não pela ordem de emissão. É o que o vidro faz
  sobre o arco-íris do campo de marca: nada a borrar, e sete matizes vazando.
- **A seleção de texto** é tingida em `@layer base`: `--primary-muted` atrás,
  `--primary-muted-foreground` na frente, e o par invertido dentro de
  `.brand-field`. É o par **tingido**, nunca `--primary` cheio: a seleção não
  troca a cor do texto que cobre.
- **Camadas**: `--z-base` 0, `--z-raised` 10, `--z-sticky` 20, `--z-banner` 30,
  `--z-header` 40, `--z-modal` 50, `--z-sheet` 70, `--z-popover` 80, `--z-toast`
  100.
  - **Escalar para vencer é sempre sintoma**: se um popover precisa passar de
    `--z-popover`, o que está errado é quem o contém. Empilhamento local
    (`z-0`, `z-10`, `z-[1]` dentro de um componente) não é camada e fica como
    número cru. A exceção consciente é o `OnboardingTour` (`--z-popover` + 1, a
    placa + 2).
  - **Toda superfície ancorada e portalizada vive em `--z-popover`** —
    `Popover`, `DropdownMenu`, `Select`, `Tooltip`, `HoverCard`,
    `ContextMenu`, `Menubar`, e o popover do `DatePicker`. O `NavigationMenu`
    não é portalizado: a raiz fica em `--z-raised`, abaixo do header sticky, e
    o empilhamento interno é `z-10` local.
  - **Superfície não modal fecha ao rolar** a página ou um container ancestral
    (`useCloseOnScroll`); rolar dentro da própria lista não fecha.
- **Raio: a escala mora em Shape & Elevation, e o raio se muda lá.** Todo
  componente veste um degrau desta escala, e só dela:
  - **Cápsula** (`rounded-full`): todo controle, em todo degrau e nos dois
    apontadores — `Button` (sem eixo `shape`; `icon-*` é círculo), o campo de
    uma linha (`fieldSurfaceClassName`: `Input`, `SelectTrigger`,
    `ComboboxTrigger`, `DatePicker`, `InputGroup`, as pontas do `InputOTP`),
    busca, `Toggle`, `ToggleGroup`, `Tabs`, `Menubar`, `NavigationMenu`,
    `Badge`, `TopBar floating`.
  - **Superfície** (`rounded-surface`, 22px): o que contém — `Card`,
    `Accordion contained`, `Alert`, toast, `Table`. E **a placa flutuante** (`menuPanelSurfaceClassName`: `Select`, `DropdownMenu`,
    `ContextMenu`, `Menubar`, `Popover`, `Combobox`, `HoverCard`,
    `NavigationMenu`, também o `DropdownMenu variant="panel"`) e a placa da paleta do `Command`: as listas recuam 8
    (`p-2`; o separador é recuado como no iOS, `mx-2`, sem encostar nas bordas) e a linha mede 36 (`py-2`).
  - **Modal** (`rounded-modal`, 28px): `Dialog`, `AlertDialog`, `Sheet`,
    `Drawer`, `Sidebar floating`, `SplitShell`.
  - **Linha** (`rounded-row`, 12px): a linha de lista selecionável (a linha e
    o subitem da `Sidebar`), o `ColorTile` do `md` ao `2xl` e a amostra do
    `Toggle swatch`, o `Item sm`, o
    item do `Accordion separated`, o `Tooltip md`, o seletor de
    mês e de ano do `Calendar`, e as caixas do app que eram `rounded-lg`.
  - **Linha alta** (`rounded-row-lg`, 16px): a linha selecionável de 44, o
    `Textarea` e o `InputGroup` com bloco ou textarea, o `Item md`/`lg`, o
    cartão do `RadioGroup`, o cartão de escolha do `FieldLabel`, a linha do
    `FormPickerPopover`, o `Collapsible card`, o
    `CardField`, e as caixas do app que eram `rounded-xl`.
  - **Concêntrico** (`@utility concentric`): o que está dentro — o raio do pai
    menos o recuo, com mínimo de 6px. Quem contém publica `--radius-parent` e
    `--radius-inset` (a placa flutuante, o `Card`, o `DialogContent`, o
    `SheetContent`, o `DrawerContent`); nunca junto de um `rounded-*` na mesma
    classe. **Fora de `ui/` e do catálogo ninguém o usa**: a caixa do app veste
    o degrau.
  - **A escada pequena** (`rounded-xs`…`lg`): a forma fixa — `Kbd`
    (`rounded-md`), `Checkbox`, `ColorTile xs`, miniatura, `Tooltip sm`
    (`rounded-lg`). `rounded-tile` (4px, entre o `xs` e o `sm`) é o ladrilho de 12px
    (as casas `segmentShape="tile"` do `Progress`), onde os 6px já leem como bolinha.
  - **Quando o dono pedir outro raio para um componente**, meça o componente
    contra a escala da página `/designsystem/shape-elevation`, mostre como fica
    em cada degrau que serve (lado a lado, medido), e mude **na escala** —
    apontando para outro degrau, ajustando o valor de um degrau (diga quem mais
    o veste) ou propondo um degrau novo. Nunca `rounded-[18px]` nem um token só
    daquele componente. **Sem squircle** (`corner-shape` não existe no
    iPhone).
  - `radius-roles.test.ts` tranca: o bloco `@theme static` tem só `surface`,
    `modal`, `row` e `row-lg`; nenhum arquivo de `ui/` escreve raio em número
    nem `rounded-xl|2xl`; e o `concentric` fica dentro de `ui/` e do catálogo.
  - **O catálogo também veste a escala**: as molduras do `/designsystem`
    (`DocMeta`, `Preview`, `PropsTable`, `Spec`, `SpecimenPanel` e as caixas
    das páginas) compõem o `Card`; o que contém é `rounded-surface`, o que
    representa controle é cápsula. `concentric` só onde a moldura publica o
    próprio raio e recuo, e só perto da borda (a peça a até ~14px da moldura);
    a 17px ou mais fica no próprio degrau. Na escada pequena só o miúdo (chip
    de código, linha de texto falso, miniatura, ladrilho de 36). Nada de
    `rounded-xl` à mão.
- **Shadows**: `shadow-xs` / `shadow-sm` / `shadow-md` / `shadow-lg` /
  `shadow-xl`, todos com valores próprios no tema escuro.
- **Texto**: além da escala do Tailwind, `text-2xs` (0,6875rem, para contagem
  dentro de controle pequeno) e `text-control-sm` (0,8rem, o texto dos controles
  `size="sm"`).
- **Ícones**: **Heroicons, e só.**
  - **O ESLint é o porteiro**: `no-restricted-imports` reprova `lucide-react`,
    `react-icons`, `@radix-ui/react-icons`, `@tabler`, `phosphor`, `feather`,
    `font-awesome`, `@mui/icons-material` e companhia (a lista mora em
    `scripts/lib/forbidden-icon-packages.mjs`, lida pelo ESLint e pela regra
    G). **O auditor é o relatório**: `npm run ds:audit -- --rule G` acha
    `<svg>` colado à mão e conjunto errado para o tamanho.
  - **A exceção é o que não é ícone**: marca (o logo, a marca escrita, as
    bandeiras de cartão) e primitivo desenhado (a roda do `Spinner`). A lista
    vive em `DRAWN_SVG_FILES`, no auditor; para entrar nela, o arquivo desenha
    uma marca ou um movimento. A lista também leva o pictograma que o Heroicons
    não tem, por decisão do dono (a barra lateral e o filtro do iOS).
  - **O conjunto muda com o tamanho**: `size-6`+ usa
    `@heroicons/react/24/outline`; `size-5` usa o mini (`20/solid`); `size-4`
    e abaixo usam o micro (`16/solid`), o que inclui todo ícone sem classe de
    tamanho. Ícone passado como valor (mapa de ícone, config de navegação) fica
    em `24/outline`, porque quem renderiza decide o corpo — mas com a tabela e o
    `.map()` no mesmo arquivo e o corpo cravado ali, vale a régua do tamanho.
    `components.json` declara `heroicons`.
- **Fonts**: [`src/app/layout.tsx`](src/app/layout.tsx) define `--font-sans`
  (Inter), `--font-display` (Ledger, só em `.page-title`, `.wordmark`, na frase do resumo da categoria (`FraseDoResumo`, 21/11/2026), na manchete da leitura do mês do detalhe da categoria (`LeituraDoMes`, 23/11/2026) e no
  numeral do `EmptyStateCode`), `--font-heading` (aponta para a sans),
  `--font-mono` (Geist Mono).
- **Utilitários**: `.nums` (tabular figures) e `.page-title`.

### Contorno de campo: decisão consciente fora da 1.4.11

O fio do campo (`--input`) quase não existe, e quem identifica o controle é o
**preenchimento** (`bg-input-fill/50` em `field-classes`). **A WCAG 1.4.11 pede
3:1 e o conjunto não cumpre, por decisão do dono.** A página
`/designsystem/colors` mantém a régua acesa no ladrilho `--input`, reprovando
de propósito.

**Quem quiser voltar à conformidade** troca `--input` para `oklch(0.62 0 0)` no
claro e `oklch(0.55 0 0)` no escuro, e mede contra **três** vizinhos: página,
cartão e o próprio fill. `--input-fill` não se mexe: serve `Switch`, `Slider`,
`Progress` e `Kbd`.

As outras divergências conscientes da 1.4.11: o anel de foco do campo (30%) e
o `Progress`/`Slider variant="brand"` no tema claro (o caminho de volta é uma
declaração de `background-color` no trilho).

### Touch devices and hover (Tailwind v4)

- Utilitários como `hover:*`, `dark:hover:*` e `group-hover:*` compilam para
  **`@media (hover: hover)`**, então não valem em telefone (`hover: none`). **Não
  remova `hover:` do código para "otimizar para mobile".**
- **Decisão**: manter a variante `hover` **padrão** do Tailwind v4 (e não
  `(pointer: fine)`), para iPad com trackpad continuar tendo hover.
  [`src/lib/tailwind-hover-policy.test.ts`](src/lib/tailwind-hover-policy.test.ts)
  falha se alguém redefinir a variante para `:hover` puro.
- Em superfícies tocáveis, **some** `active:` ou `group-active:` para o toque ter
  a mesma resposta. O auditor sinaliza isso como regra **H**.
- **O que depende de um cursor parado em cima fica desarmado no toque.** Quatro
  mecanismos, cada um com a sua trava (`tailwind-hover-policy.test.ts` tranca
  os quatro):
  - **`:hover` à mão** (`has-[…:hover]`, `[&>a:hover]`, `in-[th:hover]`) não
    ganha a mídia da variante e gruda no toque. Escreva `[&>a]:hover:` quando
    couber, ou o prefixo `[@media(hover:hover)]:`; em CSS, o `:hover` mora
    dentro de `@media (hover: hover)`. Regra **H2** do auditor.
  - **Ouvinte de "passou por cima"** (`onPointerEnter`, `onMouseEnter`,
    `onMouseMove`) pergunta `ehCursor(e)` (`lib/pointer.ts`). Gesto pensado
    para o dedo (o toque do mapa de calor, o do `AvatarGroup`, o toque longo do
    `HoverCard`) pergunta `pointerType` e fica.
  - **Tecla de atalho desenhada** some com `pointer-coarse:hidden` no ponto em
    que a peça a desenha (`menuShortcutClassName`,
    `searchFieldShortcutClassName`, `CommandShortcut`, o `shortcut` dos menus e
    do `Tooltip`), e **não no `Kbd`**: a tecla citada numa frase é conteúdo.
  - **A moldura do iPhone**: `@custom-variant hover` mantém a mídia
    `(hover: hover)` e exclui `[data-pointer="coarse"] *` (`group-hover:` e
    `peer-hover:` compõem com ela); o `Tooltip` não abre por hover lá dentro e
    o brilho de marca não acende (`deDedo`).
- **O anel de foco é do teclado**: `@custom-variant focus-visible` não acende
  sob `[data-modality="pointer"]`, que o `FocusModality` (`app/focus-modality.tsx`,
  no layout raiz) põe no `<html>` no `pointerdown` e tira no `keydown`. O
  Radix devolve o foco ao gatilho ao fechar menu, popover e diálogo, e o
  Chrome herdava o `:focus-visible`: depois de um clique, o gatilho ficava com
  o anel, parecendo ativo. Não troque `focus-visible:` por `focus:` para
  contornar — `tailwind-hover-policy.test.ts` tranca a variante.
- **`pointer-coarse:` também vale abaixo de 48rem de largura** (rodada 335) e
  **sob `[data-pointer="coarse"]`**
  (`@custom-variant` em `globals.css`), para o `IphoneFrame` do catálogo
  mostrar os alvos do aparelho. No app ninguém escreve o atributo. O que
  pergunta ao toque por JavaScript (`matchMedia`) continua lendo o mouse na
  prévia — por isso o JS do toque lê também `deDedo`.
- **Na moldura a gaveta não é modal, mas se comporta como se fosse**: dentro do
  iframe o `Drawer` não é modal (o `RemoveScroll` travaria a página de fora), e
  quando a falta de modal é da moldura — não de um `modal={false}` de quem
  chama — o `DrawerContent` desenha o véu (que, como no telefone, não fecha ao
  toque). No app a gaveta continua modal.
- **Dentro da moldura, os portais vão ao `body` da janela do
  `ViewportWindowProvider`** (`Popover`, `Tooltip`, `Drawer`, `Sheet`). Um
  clique na página de **fora** da moldura não fecha o que está aberto dentro
  dela. No app nada muda.

### Required primitives for new screens

- **A barra do topo da janela**: [`TopBar`](src/components/ui/top-bar.tsx) —
  a do app e a do catálogo são ela. Não escreva `<header className="sticky …">`
  nem `backdrop-blur` numa barra: `position`, `size`, `surface` e `gutter`
  cobrem as duas contagens, e a altura já contém o fio e a área segura.
- **A base da barra do topo** é `--top-bar-bottom`, declarada pelo
  `globals.css` no `:root` de cada documento (uma regra por degrau da `TopBar`,
  com a área segura; 0 sem barra). O `Toaster`, a `Toolbar sticky` e os
  cabeçalhos presos assentam abaixo dela; o JS a lê com `topBarBottom(doc)`
  (`lib/top-bar-bottom.ts`). Não meça a barra à mão.
- **A barra de baixo do telefone**: [`BottomBar`](src/components/ui/bottom-bar.tsx)
  — a do app é ela. Não escreva `fixed bottom-0` nem uma grade de abas à mão:
  as abas são `BottomBarTab` (com `iconActive` para o par sólido, ou `media`, um
  nó que ocupa o lugar do glifo e não tem versão sólida: a aba ativa é a tecla
  do marcador — `icon` ou `media` é obrigatório, rodada 346), o gatilho de
  popover é `BottomBarSlot`, e a ação primária é o `BottomBarAction` (ou
  `bottomBarActionClassName` num `Button`), que lê a altura da barra e **não
  declara cor**. O realce viaja sozinho, e a área segura mora dentro da caixa.
- **A página que existe fora da casca do app**:
  [`SplitShell`](src/components/ui/split-shell.tsx) — campo de um lado, coluna
  de conteúdo do outro, sem cartão, empilhando abaixo de **48rem do próprio
  casco** (container query). O conteúdo do campo entra por **slot**; a
  geometria dele é o `SplitShellAside`. Neste app o casco é **persistente**: o
  `SplitShellRoot` mora no layout de `(auth)`, montado pelo `AuthFrame`
  (`components/layout/`) com o painel de marca, e o painel é **o mesmo nó**
  entre as cinco rotas — troca de cena, não remonta. Cada tela de acesso
  escreve só a coluna, o `AuthShell` (um `SplitShellMain`).
  - **`AuthShell`** recebe `scene` (o id que o painel desenha, publicado por
    `useAuthScene`) e `icon` (`mail` | `done` | `expired` | `invite`: a tela
    de status, com o ícone acima do título e as ações empilhadas). **Todo
    estado de todo formulário devolve um `AuthShell` no mesmo lugar da
    árvore**, e o `step` leva o foco ao título. O `AuthStatus` foi extinto:
    nenhum arquivo o importa (`auth-shell.test.ts`).
  - **O frame nunca lê a query**: sem cena publicada, `defaultSceneFor(pathname)`
    — nada de `useSearchParams` no layout.
  - **As cenas são uma tabela só**, `components/auth/showcase/scenes.ts`, e a
    família decide a forma do aparelho: login no navegador, convite no tablet,
    cadastro e recuperação no celular. O palco é o `Showcase`; nenhum arquivo
    de `components/auth/` importa `motion`.
- **Page chrome**: [`PageHeader`](src/components/ui/page-header.tsx) +
  [`PageSection`](src/components/ui/page-section.tsx) +
  [`Container`](src/components/ui/container.tsx). Os três têm `size` (`sm` |
  **`md`** | `lg`) e a `PageSection` tem `variant` — a régua, **em cima**. O
  cabeçalho **não tem régua**: quem o separa do conteúdo é o respiro. O
  `Container` também tem `full` e **não tem `default`** — a escada dele é 448 ·
  **576** · 672 · 1280 · sem teto, e a calha (`gutter`) é **opt-in**, porque
  quem é dono dela neste app é a casca. `PageHeaderTitleRow` recebe `back`,
  `media` e `endAdornment`; `PageSectionHeader` recebe `actions`. Não existe
  `PageSectionContent`. **No telefone as telas de aba não têm título (15/11/2026: a aba acesa na barra de baixo diz onde se está, e nada sobe à barra ao rolar); a página Você também não, e a subpágina (toda rota com voltar) também não: o nome dela só aparece no centro da barra depois de rolar — menos nas três telas de configuração da Você (`ROTAS_DE_VOCE_EM_SETTINGS`) e em Membros (`ROTAS_COM_TITULO_NA_BARRA`), que já abrem com ele lá e escondem o título da seção (`SecaoSozinha`)**
  (`TituloDaTela`, em `components/layout/`, que só publica na barra o nome da subpágina, o da rota ou o de
  `usePageChromeSlot`; a tela não escreve o seu). A transição de subpágina também é da casca (`TransicaoDeSubpagina`): só de subpágina, só no telefone, e nenhuma tela marca link. Ela segura a tela velha até a nova ficar pronta, sem esqueleto à vista, com teto de 1,2s. No desktop, toda tela revisada abre com o `PageHeader collapse` (ao sair de vista, o
  título sobe para a barra, à direita do botão de recolher), com
  `PageHeaderTitle asChild` e `<p aria-hidden="true">`, porque o `<h1>` da página é o escondido da barra do topo (ela não mostra o nome da tela;
  no telefone o título visível é a carteira, no centro — menos em `/me` e nas telas dela, subrotas incluídas (`isVoceTabActive`), e no detalhe da categoria (`mobileHeaderMenuFor`, 27/11/2026: o topo da tela já diz onde se está), sem seletor —, nas telas de aba ela fica ao rolar, com o sino à esquerda e
  a lupa à direita, e o voltar no lugar do sino nas subpáginas — inclusive as
  telas que a página `/me` ("Você") lista: Assinaturas, Contas a pagar, Cartões,
  Membros, Planos e pagamentos (`/plans`), Política de privacidade, IAs conectadas, Preferências de notificação e Lançar pelo iPhone (`/settings/privacidade`, `/settings/ias`, `/settings/notificacoes`, `/settings/lancar-pelo-iphone`) voltam a ela, e uma aba que saiu da barra
  não ganha o voltar (`defaultMobileBackHref`, rodada 346); a tela com filtro
  o publica por `usePageChromeFilter` e ele cola na lupa, numa cápsula — rodada
  334; a **rota declara** o filtro (`mobileHeaderFilterFor`, em
  `config/mobile-navigation.ts`; `inerte`, que não abre nada e não esmaece —
  só o `disabled` publicado pela tela esmaece) para o cabeçalho ter a forma certa no clique,
  antes dos ~700ms do `AdiarMontagem`, e **a publicação da página vence**
  (`filtroDoCabecalho`, `usePageChromeFilterFor`), rodada 349), as listas abrem na `Toolbar` e as telas de conta num
  `PageSection`; só o `PageHeaderBack` serve o voltar do telefone. O mês das
  telas que o têm (Painel, Categorias, detalhe da categoria) mora no cabeçalho do
  telefone, o calendário colado à lupa que abre a grade de meses
  (`useMonthInHeader`, rodada 334); no desktop fica na barra da tela: o mês é uma pílula só (`MonthNavPicker`), com ‹ e › terciárias dentro dela (o fundo só no cursor) e o nome no centro, sem chevron, que abre a grade (19/11/2026). No detalhe
  da categoria o mês leva o cabeçalho, e os lançamentos não têm filtro (25/11/2026): a barra do bloco é uma linha só, o
  `PageSectionTitle` "Lançamentos" com a contagem em cinza (o `count`, sem `Badge`) e "Ver em Transações"; só o "Ver <grupo>" da leitura filtra, com "Ver todos" para tirar.
- **Cartão e painel**: [`Card`](src/components/ui/card.tsx) e suas peças —
  `CardToolbar`, `CardHeader`, `CardContent`, `CardFooter`, `CardNote`. O
  painel do app é `<Card padding="none">`; nada de `border-b bg-muted/30`
  escrito à mão para fazer uma barra de topo.
- **Typography**: [`H1`…`H4`, `Lead`, `P`, `Muted`, `Small`, `Caption`](src/components/ui/typography.tsx) instead of ad-hoc `text-3xl font-bold` / arbitrary `text-[10px]`.
- **Empty states**: [`EmptyState`](src/components/ui/empty-state.tsx) (+ title / description / actions slots).
- **Money**: [`MoneyDisplay`](src/components/ui/money-display.tsx) e **`<Input money>`** ([`input.tsx`](src/components/ui/input.tsx)), com a forma curta `<FormInput money>`; formatting helpers in [`src/lib/formatters.ts`](src/lib/formatters.ts) (`currencyBRL`, `signedCurrencyBRL`, `percentBR`).
- **Dates**: [`src/lib/transaction-date.ts`](src/lib/transaction-date.ts) — e.g. `formatDatePtBr`, `formatTransactionDmyPtBr`, `formatDateLongPtBr`, `formatRelativeDayPtBr`, e para agrupar por dia **local** `groupByLocalDay` + `formatDayHeadingPtBr`.
- **Status chips / filters**: as constantes `tagChip*`, exportadas de [`badge.tsx`](src/components/ui/badge.tsx) — a mesma superfície que as tintas `soft` do `Badge` leem.
- **Régua compartilhada em `lib/`** (**nada de `cva` nesses arquivos**: a regra
  A2 do auditor o reprova fora de `components/ui/`):
  - [`menu-classes`](src/lib/menu-classes.ts) — a superfície e a linha dos
    menus;
  - [`scroll-fade-classes`](src/lib/scroll-fade-classes.ts) e
    [`scroll-fade-arrows`](src/lib/scroll-fade-arrows.tsx) — a dissolução de
    borda e a seta de "tem mais";
  - [`field-classes`](src/lib/field-classes.ts) — a superfície de campo que
    `Input`, `Textarea`, `NativeSelect`, `SelectTrigger`, `ComboboxTrigger`,
    `DatePicker`, `FormPickerPopoverTrigger` e, pelas variantes `Group`, o
    `InputGroup` vestem, mais a altura com o piso de toque, o recuo e a
    superfície de gatilho (`fieldControlClassName` / `fieldTriggerClassName`);
  - [`disclosure-classes`](src/lib/disclosure-classes.ts) — a linha do
    `Accordion` e do `Collapsible`;
  - [`command-filter`](src/lib/command-filter.ts) — a busca por substring sem
    acento, graduada, da paleta e do `Combobox`;
  - [`search-field-classes`](src/lib/search-field-classes.ts) — a pílula de
    busca;
  - [`glass-classes`](src/lib/glass-classes.ts) — as **três tintas de vidro**,
    cada uma pelo papel: a **barra** (`barSurfaceClassName`), a **flutuante**
    (`menuPanelTintClassName`, `--popover`; sobre um cartão quem a separa é o
    anel e a sombra) e a **modal** (`modalSurfaceClassName`, mais aberta,
    porque pousa sobre um véu). A seta do `HoverCard` é o único espelho manual
    da receita flutuante, e `glass.test.ts` compara os dois;
  - [`liquid-move`](src/lib/liquid-move.ts) (`viajarLiquido`,
    `TRAJETO_MACIO`) com [`marcador`](src/lib/marcador.ts) e
    [`hooks/use-marcador`](src/hooks/use-marcador.ts) — o marcador que viaja do
    `Tabs`, do `ToggleGroup` e da `BottomBar`;
  - [`overflow`](src/lib/overflow.ts) (`quemSai`) e
    [`overflow-menu`](src/lib/overflow-menu.tsx) (`OverflowMenu`) — quem sai
    para o ⋯ quando a fileira não cabe: as abas saem do fim (o ⋯ "Mais abas"),
    as ações do começo; a aba ativa e a última ação ficam;
  - [`hide-on-scroll`](src/lib/hide-on-scroll.ts) (`proximoEscondido`) — o
    "some ao rolar para baixo" da `Toolbar`, da `TopBar` e da `BottomBar`;
  - [`spring`](src/lib/spring.ts) (`MOLA`; e as do palco do `Showcase`:
    `MOLA_PALCO`, mais lenta e sem passar do alvo, para a moldura que muda de
    forma e o raio em px; `MOLA_PALCO_LAYOUT`, a mesma na projeção de layout,
    com repouso aparado para não esperar a cauda subpixel; `SAIDA`, os 150ms
    de `--duration-fast` em `--ease-in-out`), [`pointer`](src/lib/pointer.ts)
    (`ehCursor`, `deDedo`), [`shortcut`](src/lib/shortcut.ts) (o casar de
    atalho), [`char-count`](src/lib/char-count.tsx) (o contador de caracteres e
    a região viva dele), [`budget-bands`](src/lib/budget-bands.ts),
    [`tile-palette`](src/lib/tile-palette.ts) e
    [`top-bar-bottom`](src/lib/top-bar-bottom.ts).
- **Antes de escrever de novo, reuse**: o título que nomeia um menu é
  [`lib/menu-title.tsx`](src/lib/menu-title.tsx); a contagem animada de um
  número é [`hooks/use-count-up.ts`](src/hooks/use-count-up.ts); o pedido de
  fechar com "Descartar alterações?" é o `usePedidoDeFechar` do `dialog.tsx`; o
  véu de `Dialog`, `AlertDialog`, `Sheet` e `Drawer` é o `overlayClassName` do
  `drawer.tsx` (reexportado pelo `dialog.tsx`); o ícone de cada tom é o
  `TONE_ICON` do `alert.tsx`; juntar refs é `composeRefs` / `useComposedRefs` de
  `radix-ui/internal` (nenhum arquivo escreve o seu), e o estado controlado ou
  não é o `useControllableState` de lá; o efeito de layout é
  `React.useLayoutEffect` direto. Nas cascatas do `globals.css`, a escada de
  atrasos é a `@utility stagger-ladder` (`--stagger-base`, `--stagger-step`,
  `--stagger-cap`), e a subida de 4px é o `@keyframes rise`.
- **Num teste**, ler a fonte, tirar comentário e fatiar CSS é
  [`src/test/fonte.ts`](src/test/fonte.ts) (`lerFonte`, `semComentarios`,
  `arquivosTsx`, `blocoCss`), e as regras de escada (distintos, crescente,
  passo de 4px, classe montada) são [`src/test/regras.ts`](src/test/regras.ts).
  Toda escada de tamanho é uma linha de
  [`escadas.test.ts`](src/components/ui/escadas.test.ts); o que é de uma peça
  mora no `<peça>-versions.test.ts` dela. Nos scripts, tirar comentário é
  `scripts/lib/sem-comentarios.mjs` (o `audit.mjs` e o `catalog.mjs` o
  dividem).
- **Exceção legítima do auditor** (geometria real, contexto sem o CSS do
  sistema) entra nomeada, com o motivo, em `RAW_PRIMITIVE_EXCEPTIONS` /
  `ARBITRARY_VALUE_EXCEPTIONS` do `audit.mjs`.
- **Cor escolhida pela pessoa**: [`ColorTile`](src/components/ui/color-tile.tsx)
  para o ladrilho que carrega `categories.color`, `bills.color` ou a marca de um
  workspace. Se a cor vem do tema e não do banco, é o componente errado — use
  `bg-muted` ou um `Badge`.
  - **A claridade e o croma são do sistema; o matiz é da pessoa**: um valor só
    nos dois temas, em duas versões — `tint="vivid"` (o padrão, `@utility
    tile-vivid`, tinta escura) e `tint="soft"` (`tile-soft`). As utilities
    publicam `--tile-surface` e `--tile-ink`, e o componente pinta com
    `bg-(--tile-surface)`. `tint="tonal"` (21/11/2026) é a suave no claro e, no
    escuro, a superfície funda com o ícone aceso (`@utility tile-tonal`), para o
    ladrilho sobre cartão escuro. **A cor não entra crua.** `scripts/tile-contrast.mjs`
    é a guarda (piso 4,5).
  - **A paleta que a pessoa escolhe é a da marca** — `TILE_PALETTE` em
    [`lib/tile-palette.ts`](src/lib/tile-palette.ts), servindo categoria **e**
    carteira. `tileColorFor` dobra na leitura os presets legados, sem escrever
    no banco; o que a pessoa digitou no seletor livre atravessa intacto, e **aparece exato na
    marca da carteira**: a exceção nomeada a "a cor não entra crua" é
    `corExataDaCarteira`, com a tinta pela luminância, só para cor fora da paleta.
  - A escada: `xs` 24 · `md` 32 · `lg` 36 · `xl` 40 · `2xl` 44 (só o `2xl`
    alcança o alvo de toque; `xs` é o de dentro de uma linha). **O degrau manda
    no corpo do ícone** (`[&>svg]:size-4` vence classe no próprio `svg`).
  - Sem verniz, sem `glass`, sem fio: só a viva e a suave, as mesmas do
    `Avatar` e do `Toggle variant="swatch"`.
- **Alerts / tabs / forms**: [`Alert`](src/components/ui/alert.tsx), [`Tabs`](src/components/ui/tabs.tsx), [`Textarea`](src/components/ui/textarea.tsx), [`ScrollArea`](src/components/ui/scroll-area.tsx), [`Toggle` / `ToggleGroup`](src/components/ui/toggle.tsx), [`Slider`](src/components/ui/slider.tsx), [`Radio` / `RadioGroup`](src/components/ui/radio-group.tsx) (a forma curta é `FormRadioGroup`), [`Pagination`](src/components/ui/pagination.tsx), [`Collapsible`](src/components/ui/collapsible.tsx), [`Breadcrumb`](src/components/ui/breadcrumb.tsx), [`ChartContainer` + chart helpers](src/components/ui/chart.tsx) for Recharts.
- **Campos**: [`Field`](src/components/ui/field.tsx) para rótulo + descrição +
  erro **já ligados**: quem escreve `htmlFor`, `id`, `aria-describedby`,
  `aria-invalid` e `data-invalid` é o `FieldControl`, não a tela.
  [`FieldRow`](src/components/ui/field.tsx) para a linha de dois campos;
  [`InputGroup`](src/components/ui/input-group.tsx) para campo com ícone ou
  botão acoplado; [`Combobox`](src/components/ui/combobox.tsx) quando a pessoa
  **procura um nome** (categoria, carteira), e não quando a lista cresce — os
  31 dias do cartão são `Select`, que salta pela digitação. O `NativeSelect`
  mora em `select.tsx`, e a página dele é a do `Select`.
- **Seletor ancorado num campo**: [`FormPickerPopover`](src/components/ui/form.tsx)
  e as suas faixas — `FormPickerPopoverTrigger` (o gatilho **é** o campo: a
  superfície de `field-classes`, `md` na escada, chevron que gira),
  `FormPickerPopoverSearch` (o `SearchInput` na superfície `plate`),
  `FormPickerPopoverList`, `FormPickerPopoverItem`, `FormPickerPopoverEmpty`
  (a lista vazia; o texto é de quem chama) e `FormPickerPopoverFooter` +
  `FormPickerPopoverFooterAction`. As setas andam pela busca e pelas linhas (↓ da busca entra na primeira, ↑ da primeira volta à busca, Home e End nas pontas, uma letra numa linha volta à busca; `proximaLinhaDoSeletor`, em `lib/picker-keys`). Escolha-o quando a lista é longa e pede
  busca; `Select` quando é curta, `Combobox` quando cabe numa palavra. Mora no
  `form.tsx`, e a página dele é a do `Form`; dentro de um `FormField`, o
  `FormControl` vai no gatilho.
- **Tabela de dados**: [`DataTable`](src/components/ui/data-table.tsx) quando
  há **estado** — ordenar, filtrar, marcar, paginar, agrupar, expandir —, e a
  [`Table`](src/components/ui/table.tsx) sozinha para a tabela de leitura.
  **Nenhuma tela escreve** a conta de ordenação, a seleção com indeterminado,
  a barra de seleção, a paginação de uma lista nem o gêmeo do telefone à mão.
- **Listas e detalhe**: [`Item`](src/components/ui/item.tsx) para linha de lista (e para o que a `Table` vira no telefone), [`DescriptionList`](src/components/ui/description-list.tsx) para pares termo/valor (um número sem rótulo é ambíguo: total, mínimo ou o que falta pagar), [`Timeline`](src/components/ui/timeline.tsx) para histórico, [`Toolbar`](src/components/ui/toolbar.tsx) para a linha de filtros e ações.
- **Tema**: [`ThemeToggle`](src/components/ui/theme-toggle.tsx) — o trilho de
  **três** paradas (sistema, claro, escuro), `radiogroup` e não `switch`, e o
  único controle de tema: não escreva outro com `setTheme`. `size`: `sm` 28,
  **`md` 32**, `lg` 36 (trilho = 4 + 3 paradas, alvo de 44 nos três). `labels`
  (ícone e texto, paradas de largura igual), `variant="brand"` (o brilho no
  trilho) e `reveal` (**ligado por padrão**: a troca abre a aurora
  (`lib/aurora-do-tema`): a cortina borrada anda pelo destino: o escuro cai do
  topo em violeta, índigo e azul, o claro sobe do pé em âmbar, coral e magenta (o sistema segue o tema
  que resulta); a cor fica colada à borda e um aro aceso, o traço da mesma onda, anda com ela; a
  borda é de três ondas curtas por tela, que deslizam de lado; o escuro cai em 1,25s e o claro sobe
  em 0,95s, cada um na sua curva; a parada tocada acende por cima (anel e halo na paleta), e tocar a
  de onde se veio no meio da faixa inverte a troca; a página velha fica parada (não escurece nem
  encolhe, recusado pelo dono); pela View Transitions API com `flushSync`; a faixa e o aro ganham
  `view-transition-name` só durante a troca; sem API ou com movimento reduzido,
  troca na hora). O app roda com `enableSystem` e `defaultTheme="system"`.
- **Carregando**: [`Skeleton`](src/components/ui/skeleton.tsx) para uma tela
  esperando dado; [`Spinner`](src/components/ui/spinner.tsx) só para ação curta
  sem fim conhecido. O `Spinner` é uma **roda desenhada**, não o
  `ArrowPathIcon` (a seta é o "tentar novamente" do app). `size` fala a escada
  do ícone (`sm` 14 · **`md` 16** · `lg` 20 · `xl` 24 · `2xl` 32), e dentro de
  um `Button` ele não leva margem. Sozinho, leva `label`; numa região que
  espera, é o `SpinnerBlock`, que anuncia e só aparece depois de 300ms
  (`@starting-style`, sem timer). `variant="brand"` é o anel em arco-íris da
  tela de abertura — uma por tela.
- **A troca de tela é no clique, e a página carrega depois**, menos na subpágina do
  telefone, que anima já pronta (`TransicaoDeSubpagina`). Toda rota do
  app tem um `loading.tsx` com o esqueleto dela (o de `(app)/loading.tsx` é
  vazio, para quem não tem esqueleto), e o `page.tsx` embrulha o cliente em
  `<AdiarMontagem fallback={<Loading />}>` (`components/layout/adiar-montagem`).
  Sem o primeiro, o Next espera o servidor antes de trocar; sem o segundo, o
  React monta a página inteira com os dados do cache antes de trocar (735 ms
  medidos na de transações). A página de uma pasta com subpáginas mora no
  grupo `(raiz)`, para o esqueleto dela não envolver as filhas.
  `adiar-montagem.test.ts` tranca.
- **Borda de região rolável**: a dissolução é uma **primitiva do sistema**, em
  três camadas — as `@utility` `scroll-fade-y` / `scroll-fade-x` em
  [`globals.css`](src/app/globals.css), a gramática em
  [`lib/scroll-fade-classes`](src/lib/scroll-fade-classes.ts) e o mecanismo em
  [`hooks/use-scroll-fade`](src/hooks/use-scroll-fade.ts). O
  [`ScrollArea`](src/components/ui/scroll-area.tsx) a **consome** pelas
  variantes `fade`, `blur` e `material` (a máscara mora no viewport do Radix),
  para o caso em que ninguém é dono da casca. Quem já tem casca própria compõe
  as classes direto, porque um `<div>` interposto quebraria o contexto do Radix
  ou do cmdk. As regras dela estão em "A dissolução", abaixo.
- **Busca**: [`Command`](src/components/ui/command.tsx) — a paleta de comandos.
  A do catálogo ([`ds-search.tsx`](src/app/designsystem/ds-search.tsx)) abre
  pelo gatilho no meio do cabeçalho, por `⌘K` e por `/`, com `filter` próprio
  (o padrão do cmdk é difuso e erra em português). A do **app**
  ([`app-command-palette.tsx`](src/components/layout/app-command-palette.tsx))
  abre pela lupa da barra do topo e por ⌘K em qualquer tela, que acha na raiz
  telas, ações, transações (no banco: descrição, valor, data, categoria e
  cartão), cartões, categorias, parcelas, assinaturas, contas, membros e
  carteiras, com `shouldFilter: false` — cada grupo chega ranqueado por
  `ranquear` (`lib/app-search`) — mudar o que ela abre é mudança de jornada.
  Digitar `/` escolhe onde buscar (`/transacoes`, `/membros`…): o nome entra
  no campo como escopo, só aquele grupo aparece (até 50 linhas; 20
  transações), e dois Backspaces com o campo vazio voltam à busca em tudo.
  - **A paleta do catálogo abre por camadas**: vazia, mostra as cinco camadas
    com ícone (`category-meta.ts`) e, abaixo, as últimas páginas abertas
    (`useCommandRecents("ds:recentes")`). Enter numa camada pinta o nome dela
    na cor da camada no campo (`CommandScope`, no slot `leading` do
    `CommandInput`) e a busca segue só ali. **Sem ×**: com o campo vazio, o
    primeiro Backspace acende o escopo e o segundo o tira; **Esc sempre
    fecha**. **Uma página recente não se repete no grupo da camada** (duas
    linhas com o mesmo `value` acendem juntas no cmdk). A busca casa só o
    **nome**.
  - **O movimento é da casca**: o `CommandDialog` declara `--command-reveal`,
    que a `@utility command-reveal` da lista lê; `0s` por padrão, então o
    `Combobox` não se mexe. Trocar de vista remonta o miolo por `key`, e um
    evento `input` sintético devolve a paleta ao ocioso. **O ponteiro conta
    como navegação** no modo ocioso (`onPointerMoveCapture`).
    `command-reveal.test.ts` tranca.
  - **Campo, placa e legenda são três superfícies**: a pilha é a variante
    `panel` do `Command` (o `CommandDialog` e a paleta solta a montam): a raiz
    não pinta, a **pílula de busca** em cima (o `CommandInput` lê o
    `CommandStackContext`), a **placa** da lista no meio e o **`CommandDock`**
    (`CommandDockItem`), cápsulas de vidro soltas, irmãs da placa — **sem
    sombra própria nem sombra atrás do conjunto**; quem separa a paleta da
    página é o véu com borrão. As legendas do dock somem no toque. Na pilha a
    linha tem 36 e as peças dela são do componente — `CommandItemIcon`,
    `CommandItemMeta` e `CommandItemArrow` —; a tela não escreve nada disso.
  - **O feixe** (`@utility command-beam`) corre pela base da pílula com o
    campo vazio, **só no `CommandDialog`** e na pílula da frase do lançamento
    inteligente — as duas exceções nomeadas ao campo sem marca. Na frase ele
    corre também digitando, encurta as durações enquanto a IA lê (`data-lendo`
    na pílula) e sai quando o campo começa a virar a placa.
  - O campo da paleta é `CommandInput size="lg"` (36); `md` (32) é o padrão.

### Component rules

#### Botões e escada de controle

- **`Button` — a hierarquia é uma escada que desce em peso visual**: `primary`
  preenche de preto (branco no escuro), `secondary` de cinza, `tertiary` não
  preenche nada. **Uma tela tem um `primary` só.**
  - O `primary` é a tecla chapada: no cursor, no toque e em `aria-expanded` vai
    a `--primary-hover` (0,29 no claro, 0,90 no escuro), sem cor e **sem fio**: o
    fio interno branco saiu na v3 (05/12/2026). O fundo é recortado no `padding-box`
    (`bg-clip-padding`), e o vão da borda desenha a emenda no `ButtonGroup`.
  - **O `destructive` é a tecla cheia, forte como o `primary`** (v3, 05/12/2026):
    `--destructive-strong` com rótulo branco (4,76:1; 5,89:1 no hover), troca o
    fundo direto (`hover:`, `active:`, `aria-expanded:`) e veste o desabilitado
    opaco. Os tokens são próprios e iguais nos dois temas, porque o `--destructive`
    do escuro é claro, com texto escuro, e serve `Badge` e `Alert`.
    **Na linha de uma tabela não**: a ação destrutiva da coluna da `Table` e das
    ações da linha do `DataTable` é `tertiary` com `TABLE_ACTION_DESTRUCTIVE_CLASS`,
    o ícone vermelho sem fundo em repouso e o vermelho cheio no cursor e no toque
    (decisão do dono, 05/12/2026).
  - **O clique encolhe a 97% e volta** (`active:scale-97` + `ENCOLHER`, a Web
    Animations API no `pointerdown`, para o gatilho de menu do Radix); era o
    afundar de 1px. Movimento reduzido: nada.
  - `secondary`, `tertiary`, `outline` e `floating` pintam o
    hover **chapado por cima do fundo**, e leve: `tertiary`, `outline` e
    `floating` com a tinta do texto a 6% (7% no escuro), o `secondary` a 25% do
    `--secondary-hover`. No escuro o `secondary` leva um fio interno de 6%
    (`inset-ring-foreground/6`), **a única borda da escada** (`@utility button-hover`, uma camada de
    `background-image` animada pela `@property --button-hover`); cada peso
    declara só `--button-hover-fill`. **Não pode ser pseudo-elemento**: o
    `::after` é o alvo de toque ampliado e o `::before` o divisor do grupo.
  - **Quem muda o realce por fora muda `--button-hover-fill`, não o fundo**
    (`hover:bg-*` pinta por baixo da camada e some). `tertiary` acende no cursor
    e no toque (o par `active:` está na origem).
  - Fora da escada: `outline` (contorno próprio quando nenhum degrau serve),
    `destructive` (o que não tem volta), `floating` (a pílula que paira: placa
    `--popover`, anel de 1px, `shadow-sm`) e `link` — um traço que entra pela
    esquerda (`@utility link-sweep`, um `::after` do `button-label`), **nunca
    `text-decoration`** (o `::first-letter` partiria o sublinhado), e `underline`,
    o link parado no meio de uma frase: o mesmo `::after` na tinta do texto
    (`text-foreground`, `currentColor`), escondido em repouso e inteiro, sem
    animação, no cursor, no toque e no foco (`@utility link-underline`, rodada 375).
  - Marca, **um por tela**: `brand` (o CTA neutro com o brilho; o fundo não muda
    no cursor), `brandColorful` (a tecla que floresce cinco paradas da marca no
    cursor, `@utility button-colorful` + `@property --button-bloom`; cor sob o
    rótulo, então **o volume se mexe em `--button-colorful-opacity`, nunca nas
    paradas**) e `brandOutline` (o arco-íris só na borda de baixo e um brilho
    embaixo, num laço de 2s, `@utility brand-rainbow-button`; sempre aceso) e
    `brandTertiary` (o terciário da IA, o rótulo ✦ do Importar: em repouso só a
    tinta; no cursor, no toque e com o menu aberto o arco-íris borrado acende por
    trás do rótulo **no formato da cápsula**, com as bordas em aurora (o `::after`
    3px para dentro, borrado em 8px, deixa escapar um halo de poucos pixels), e
    desliza num laço de 3s — `@utility button-veil` + `@property --button-veil`; parado com movimento reduzido; o ícone fica na tinta
    do rótulo).
  - `button-primary.test.ts` e `button-touch-response.test.ts` cobram que a
    lava, o brilho do primário e o disco do `button-fill` não voltem; a
    `@utility button-bloom` é só do `Checkbox`.
  - **O desabilitado de `primary` e `secondary` é opaco** (`@utility button-disabled-solid`, rodada 391): a cor da tecla a 50% sobre `--background` e o rótulo a 50% sobre ela, no lugar da `opacity-50` da base, que deixava a lista de uma gaveta aparecer através do botão. Esperando (`aria-busy`), a tecla fica cheia.
  - **Não há eixo `shape`** (cápsula; os `icon-*` são círculo). **Não existem
    `variant="default"`, `"ghost"`, `"success"` nem `"warning"`**: estado é do
    `Badge` e do `Alert`. `iconMotion="spin"` gira o ícone do "tentar
    novamente" meia-volta, por `rotate`. Ação principal segue `type="submit"`
    dentro de `CustomForm`.
- **Uma escada de controle, para todos**: `xs` 24, `sm` 28, `md` 32, **`lg`
  36 (o padrão no desktop)**, `xl` 40, com os mesmos nomes no `Button`,
  `Input`, `SelectTrigger`, `NativeSelect`, `ComboboxTrigger`, `DatePicker`,
  `SearchInput`, `Toggle`, `Toolbar`, `FilterBar` e `TabsList` — botão ao lado
  de campo alinha sem ninguém dizer `size`. O `ToggleGroup` fica em `md`: o
  item de 32 mais o recuo da moldura dá os mesmos 36. Nenhum controle usa um
  nome para outra altura, e **a escada mede o controle, nunca o contêiner**.
- **No dedo a escada de campo colapsa no piso de 44** (`pointer-coarse:h-11`),
  o alvo de toque do iOS (rodada 332; era 40), e o `Button` `md`/`lg`/`xl` (e
  `icon-md`/`icon-lg`/`icon-xl`) sobe a 44 também, pela variável `--button-h` —
  um `h-*`/`size-*` de quem chama vence nos dois apontadores; `xs` e `sm` moram
  dentro de outro controle e ficam no desenho, mas no toque alcançam 44 por um
  `::after` invisível, centrado e só na altura (`alvoDeToque`, 27/11/2026; os
  `icon-xs`/`icon-sm` não, para o × de um campo não roubar o toque dele). O `xl` dos campos e da busca também leva o
  piso. **O que mora numa bandeja** (as abas do `Tabs`, os itens segmentados do
  `ToggleGroup`: 36 dentro de uma moldura de 44) alcança os 44 por um `::after`
  de altura fixa (`h-11`), centrado, que cobre o recuo sem mudar o desenho —
  "aba + recuo" dava 42, porque o `::after` mede por dentro da borda. A pergunta é sobre o
  **apontador e a largura**: `pointer-coarse:` vale com o dedo **e abaixo de 48rem**
  (o `md`), com mouse ou sem — a janela do tamanho de um telefone tem os alvos do
  telefone (rodada 335). Acima de 48rem, no mouse, nada muda. Nos botões
  `icon-md`/`icon-lg`/`icon-xl` o ícone sem tamanho vai a 20 no toque (o círculo
  de 44 com o ícone de 20, como o `TopBarAction`). A escada e o recuo moram em
  `fieldControlHeightClassName` e `fieldControlPaddingClassName`;
  `input-versions.test.ts` **proíbe os oito controles de reescrever a altura à
  mão**, e `escadas.test.ts` tranca a escada.
- **A coluna `icon-*`** espelha a caixa da de texto (`icon-xs` 24 … `icon-xl`
  40), não o tipo: quem põe texto num `icon-*` (só a `Pagination`) declara o
  corpo. Botão de ícone ao lado de botão de texto usa o par. `xs` e `icon-xs`
  são para dentro de outro controle; a `Pagination` é a exceção nomeada, com
  `xs` por padrão.
- **Não existe `size="default"`** (`Button`, `Input`, `SelectTrigger`,
  `NativeSelect`, `Switch`) nem `size="icon"`: os substitutos são `lg` e
  `icon-lg`.

#### Cartão, aviso, estado

- **`Badge`**: `variant` (`soft`, `outline`, `contrast` — a pílula grave, o
  `tone` só no ponto —, `brand`, uma por tela) + `tone` (oito, com `info`) +
  `size` (`xs` | `sm` | `md` | `lg` — 30, no corpo do texto, a pílula de uma frase curta com ponto, nome e valor: os motivos da Leitura do mês, rodada 415). As classes de chip moram no `badge.tsx`. **O
  respiro e o corpo do ícone são do componente** (nada de `gap`, `mr-1` ou
  `size-*` no ícone; sempre `16/solid`). `BadgeDot` é o ponto de estado (`pulse`
  para o que acontece agora, cor em `--badge-dot`), `animate-ping` e **não**
  `animate-pulse`.
- **O fio de uma caixa compõe sobre o que está fora, como a barra lateral**
  (rodada 288): toda caixa com `border` e fundo de cartão leva
  `bg-clip-padding`. No escuro o `--border` é branco a 10%, e com o fundo
  pintando por baixo dele o fio somava ao `--card` (~0,28, claro demais); a
  lateral desenha o anel por fora, sobre a página (~0,23). No claro o fio é
  chapado e nada muda. `card-versions.test.ts` reprova `border` + `bg-card` sem
  o recorte em `src/components`. O `Button outline` segue a mesma régua: o fio é o
  `--border` também no escuro (era o `--input`).
- **`Card`**: `variant` é a superfície (`outline` — o padrão —, `elevated`,
  `muted`, `tinted` — o destaque sutil, um véu de `--muted` que desce do topo
  (a frase do resumo da categoria) —, `plain`, `dashed` — o vazio ou o
  "adicionar" —, `brand`, uma por tela, com `glow="static"` para a aurora parada (`brand-aurora`, a forma N2 da rodada 415: sem borda colorida, a borda neutra nos quatro lados, um tom da cor do humor descendo do topo e uma luz borrada atrás do selo, sem ponteiro; o selo ✦ da Leitura veste a `@utility aurora-orb`, plano: a malha das oito paradas da marca em roda (R3, 23/11/2026; no escuro escurecidas, com o ✦ branco; no claro sobre o branco, com o ✦ escuro, pelos tokens `--aurora-orb-base`, `-l` e `-ink`, 24/11/2026), parte da mesma peça) e `mood` (`warm` | `cool` | **`neutral`**) para a paleta pelo humor da notícia — a Leitura do mês passa o tom da manchete, 23/11/2026); `padding` é o ritmo (`none` | `sm` | **`md`** | `lg`). **`padding="none"`
  é o painel** (sob ele o `CardContent` não precisa de `p-0`). **Não existe
  `size`, e `tone` é só `"info"`: o cartão que pede ação** — só a borda vai ao
  `--info` a 45%, fundo, raio e sombra seguem a `variant`, e sem `tone` nada
  muda (o "a conferir" do detalhe do lançamento, com o `BadgeDot` do selo no
  título; conferido, volta ao neutro — rodada 371). Aviso continua `Alert`, tom
  de número `StatCard`.
  - As tiras `CardToolbar` (`variant` `label` | `title`), `CardFooter` e
    `CardNote` sangram até a borda e o casco recolhe o respiro: não escreva
    `rounded-t-xl`, `pt-0` nem `border-b bg-muted/30`. `CardHeader` não é a
    barra.
  - **A ação da `CardToolbar` não declara `size`**: a tira a dá `sm` (28)
    pelo `ButtonSizeContext`, como a `PageSection` ("Ver os 3", "Ver fatura").
  - **Cartão clicável é o link**: `interactive` + `asChild` com um `<Link>`.
    Com ações dentro, é `CardLink` (o link esticado; o casco ergue os botões a
    `z-10`).
  - `inactive` (não escreva `opacity-[0.82]`), `selected`,
    `orientation="horizontal"` (`CardMedia` + `CardBody`), `CardHeader media`,
    `CardTitle size` (não escreva `text-base`), `CardField`, `CardMessage`
    (`destructive` é `role="alert"`), `CardSkeleton`. `card-versions.test.ts`
    tranca.
- **`StatCard`**: `StatCardHeader` (`StatCardLabel` em sobrancelha,
  `StatCardIcon` num ladrilho tonal), o número, `StatCardFooter`. **O tom mora
  no detalhe, nunca na superfície** (`--stat-tile`, `--stat-tile-ink`,
  `--stat-figure`, `--stat-chart`). `size` `sm` · **`md`** · `lg`;
  `layout="horizontal"`. **`StatCardValue value`** escreve e conta o número
  (com `children`, o `MoneyDisplay` herda o corpo: não escreva `size` nele);
  **`StatCardDelta current previous better`** calcula variação, seta e tom de
  estado (`statCardDelta()`). Peças: `StatCardChart`, `StatCardProgress`,
  `StatCardRange`, `StatCardSplit`, `StatCardGroup` (`separate` | `joined`).
  `StatCardIcon size="lg" color` é o ladrilho de 36 em cima do cartão (filho
  direto), no `ColorTile tint="tonal"` do matiz dado (suave no claro, fundo com o ícone aceso no escuro); `StatCardLabel variant="plain"`
  é o rótulo em frase, sem sobrancelha (21/11/2026).
  **Nenhuma tela declara `KpiCard`, `DeltaBadge` nem a conta de variação.**
- **`Alert`**: `tone` é a cor (`default` | `info` | `success` | `warning` |
  `destructive`) — **não existe `variant` para a cor**; `variant` é a forma
  (`soft`, o padrão, ou `brand`); `size` é o corpo (`sm` | **`md`**). **`brand`
  não aceita `tone` nem `size="sm"`.**
  - **Os dois degraus vestem `rounded-surface` (22px), o do `Card`**: o `sm`
    tinha 12px ao lado dele (rodada 360). O ícone mora num **poço** que o
    `Alert` desenha (`data-slot="alert-icon"`, `rounded-full bg-current/15`,
    24 no `sm` e 32 no `md`, ícone de 14 e 16); sem ícone ou com `icon={false}`
    não há poço. **O tom chega ao texto**: não carimbe `text-foreground`
    nem `text-muted-foreground` em `AlertTitle`/`AlertDescription`.
  - **Nenhuma chamada escreve o `svg` como filho**: cada tom traz o seu
    (`TONE_ICON`), `icon` troca e `icon={false}` tira — `alert-icon.test.ts`.
  - **A ação é o `AlertAction`** (tira tinta e realce de `currentColor`): não
    escreva `border-destructive/40 hover:bg-destructive/10`. `outline={false}` tira o fio (o terciário puro, para a ação secundária do aviso). `AlertActions
    placement="inline"` põe a ação à direita com o alerta a partir de 20rem (os
    filhos leem `--alert-text-col`), centrada na linha do texto; ela só atravessa duas linhas com título e descrição. `onDismiss` é o ×; **`storageKey`** põe o
    × e lembra a dispensa no aparelho (`localStorage`, chave
    `alert-dispensado:<storageKey>`; sem `localStorage` vale até recarregar).
    Entra esmaecendo.
  - **No dedo (`pointer-coarse:`, ou abaixo de 48rem) o × some** e o mesmo
    botão vira o texto "Agora não" (`dismissText`). A ação e ele dividem a linha
    de baixo 50/50, a 8px, com 44 de altura; sozinhos, ocupam a linha. A ação
    `inline` nunca sobe à direita ali, o `sm` veste o corpo do `md` (14, poço
    32, ícone 16) e o recuo é 12 nas quatro bordas.
- **`AnnouncementBar`**: no telefone do app ela não aparece — o aviso de offline
  (`OfflinePill`) é uma pílula de vidro no tom de aviso, no `accessory` da
  `BottomBar` (rodadas 347–348), porque uma faixa presa sob o cabeçalho de borrão
  corta a tela em duas; a faixa (`OfflineBanner`) fica no desktop. `variant` `soft` | `brand` (o véu), `tone` (`never` com
  `brand`), o ícone com a API do `Alert` (sem `svg` filho), `position`
  (`static` | `sticky` | `fixed` — o `fixed` traz camada e fio; o `relative` do
  véu mora no `static`) e `align="center"`. Os botões tiram o realce de
  `currentColor`.
- **`EmptyState` — a forma diz a situação**: primeiro uso é `EmptyStateGhost`
  (fantasmas neutros, **sem arco-íris**, props de **forma**: `leading`,
  `trailing`); filtro ou lista vazia é `EmptyStateIcon variant="stack"` (`tint="vivid"` pinta o leque com coral, azul e violeta da paleta de ladrilhos, e as cartas se abrem ao montar); boa
  notícia é `variant="done"`; não encontrado é `size="page"` + `EmptyStateCode`
  (o numeral na Ledger com o arco-íris, `aria-hidden` — **o arco-íris mora só
  ali**), e o erro é o mesmo com "Ops!". No `page` o título nasce `<h1>` (não o
  passe por `asChild` num server component). `layout="inline"` é o vazio de
  formulário. **`EmptyStateActions` passa o degrau aos botões**: nenhum declara
  `size` (`sm` e `md` passam 32, `lg` e `page` passam 40). Animação em `@utility`, nunca em `animate-[…]`.
- **`Skeleton`**: `shape` (`block`, `text`, `circle`, `tile`, `pill`, `control` — a cápsula na escada de controle, 44 no toque, `aspect-square` no de ícone —, `surface` — o raio do `Card`) e `size`;
  `SkeletonText lines`. **Um movimento só, o pulso** (a `wave` do
  `ChartSkeleton` é a exceção). **O bloco que espera é o `SkeletonGroup`**
  (`role="status"`, `aria-busy`, `label`; `delay` esconde os primeiros 300ms);
  os esqueletos de página o vestem, e o de uma peça dentro deles leva
  `group={false}`.
- **`Separator`**: `tone` (`default` | `soft`), `variant` (`solid`, `dashed`,
  `fade`), `bleed` (atravessa `--card-px`, `--dialog-px` ou
  `--separator-bleed`) e `children` (o rótulo do meio). **Nenhuma tela desenha a
  régua à mão** (`<div role="separator">`), pesa por alfa (`bg-border/60`) nem
  sangra com `-mx-*` e `w-[calc(…)]` — `separator.test.ts`.
- **`Progress` — entregue os cortes, não o tom**: `bands={[aviso, perigo]}`
  deriva a cor e o limiar; `tone` é para o que não tem escada de risco; `size`
  `sm` | `md` | `lg` (12px). `marker` (0–100) é o traço do ritmo: onde o período está. **`tone`, `bands` e `variant="brand"` são excludentes.** Os
  cortes do app moram em [`lib/budget-bands`](src/lib/budget-bands.ts)
  (orçamento `[85, 100]`, limite de cartão `[30, 70]`). **O excesso vira uma
  pastilha fora do trilho**, que vale sempre o total. Peças `ProgressHeader` /
  `ProgressLabel` / `ProgressValue` / `ProgressFooter` (pelas props `header` e
  `footer`), `segments` (com `segmentShape` `pill` | `tile`: o ladrilho de cantos arredondados (`rounded-tile`, 4px), as parcelas do detalhe da categoria em `size="lg"`, 24/11/2026), `zones`, `ProgressRing`. `projected` é o trecho tracejado do previsto, depois do cheio, e o tom e a pastilha contam o total; `projected` não vale com `zones`, `segments` nem `variant="brand"`, e o `ProgressValue` lê só o lançado. `fillColor` é a cor da pessoa no preenchimento (as parcelas na cor da categoria), só no tom padrão. `brand` é para progresso sem
  limiar (o degradê é do trilho). Passos com data são `Timeline`; um total
  dividido, `ChartSplit`.
- **`LimitBar`** (rodada 420, 01/12/2026): o limite do cartão e do que ele é
  feito — `segments` (`fechada`, `aberta`, `parcelas`: o
  `LimiteDoCartao['segmentos']` de `lib/credit-cards/limite`), `limite`,
  `disponivel`. O trilho é o limite (`--input-fill`); a fechada a pagar em
  `--warning`, a aberta na tinta do texto a 60%, as parcelas tracejadas a 135°
  na tinta apagada; o vazio é o disponível, e o texto embaixo diz "R$ X
  disponível de R$ Y" (negativo: "R$ X acima do limite" em `--destructive`, e
  os trechos param no fim do trilho). `size` `sm` (6px, a legenda do cartão na
  grade) | **`md`** (8px, o detalhe); `legend` (os três itens, ligada);
  `aria-label` nomeia a barra (`role="img"`), e o nome soma o disponível e os
  três valores. `LimitBarSkeleton`. Um total dividido sem sobra é `ChartSplit`;
  um preenchimento só, `Progress`. `limit-bar-versions.test.ts`.
- **`Timeline`**: o fim é CSS (`:last-child`; `isLast={false}` é a exceção),
  nada é clonado, **não há vidro**. `state` (`done`, `current`, `upcoming`,
  `skipped`), `layout="split"` + `opposite`, `density="compact"`, `reveal`,
  `live`, `TimelineGroup sticky` (um dia por contêiner; dentro de cartão,
  `[--tl-surface:var(--color-card)]`), `progress="scroll"`, e as peças
  `TimelineHeader`, `TimelineActions`, `TimelineCard`, `TimelineCollapsed`,
  `TimelineDetail`, `TimelineLink`, `TimelineSkeleton`, `TimelineTime`.
  **Nenhuma tela desenha poço, ponto ou fio de histórico à mão.**
- **`Tooltip`**: a confirmação é `confirmation={copiado ? "…" : null}`, ligada
  pelo **resultado** (o Radix fecha a dica no `pointerdown`). Um filho
  `disabled` é embrulhado sozinho num `span` focável. `shortcut`,
  `variant="contrast"`, `size` `sm` (o padrão) | `md`.
- **`Avatar`**: Radix-based with `size` (`2xs` 16 · `xs` 24 · … `xl` 56; o `2xs`, rodada 405, é o avatar do tamanho do texto, com as iniciais em `text-[0.5rem]`, e ignora `badge` e `onEdit`); keep `data-slot` for tests and form
  deferrals. `AvatarImage` ou `AvatarFallback` (`tint` `vivid` | `soft`). Sem
  `variant` de superfície, vidro ou anel, e **só o círculo**. A cor vem de
  `identityToneFor`, nunca de classe montada.
- **`Avatar` com canto** (rodada 362): `badge` põe um ícone no canto de baixo à
  direita, **fora do recorte** (irmão da raiz num invólucro `relative`, que leva
  o `className`), com o anel na cor da superfície (`--avatar-badge-ring`, senão
  `--background`) e o corpo pela escala do avatar. `onEdit` faz da foto inteira
  o botão de editar (`editLabel`, padrão "Editar foto"), com o lápis no canto,
  que vai a `--secondary-hover` no cursor e no toque. A Você edita o perfil
  por ele (`/account` só redireciona; no desktop o item "Editar perfil" do menu do usuário abre o mesmo diálogo). `avatar-badge-versions.test.ts`.
- **`AvatarGroup`**: a escada do `Avatar`, o anel na cor da superfície
  (`--avatar-group-ring`, senão `--avatar-group-surface`), uma dica só que
  viaja (`aria-hidden`). Os filhos são `AvatarGroupItem` — **nenhuma tela monta
  `identityToneFor` + `getInitials` + `AvatarFallback` para uma pilha**. `max`
  (o +N abre a lista), `add`, `summary`, `spread`, `stacking`, `tooltip`,
  `tint`. Uma parada de Tab. `avatar-group-versions.test.ts`.

#### Superfícies modais

- **`Dialog`**: `size` (`sm` 384 | **`md` 448** | `lg` 512 | `xl` 576 |
  `full`) e `layout` (`auto` | `fixed`, com o corpo em `DialogBody`). **Não
  escreva `min-h-0 flex-1 overflow-y-auto` à mão.** No `layout="auto"` o
  `DialogBody` sangra até o recuo da placa (`-mx-(--dialog-px)`): o conteúdo
  alinha com o cabeçalho, em vez de recuar 48px. A rampa do `DialogBody`
  é `--dialog-body-fade-h` (24px; o painel de notificações declara 48), e a de
  baixo pode ser outra, `--dialog-body-fade-end-h` (por padrão, a mesma).
  - **O teto de altura é a janela** (`--dialog-max-h: calc(100dvh - 4rem)`):
    o diálogo mostra tudo o que couber e o corpo só rola com conteúdo maior
    que a tela. A exceção é o diálogo com `DialogSteps`, de altura fixa em
    `min(90dvh, 36rem)` para não pular entre passos.
  - **`<Dialog surface="auto">`** é diálogo no desktop e gaveta abaixo de
    768px. **Não escreva `if (isMobile)` trocando `Dialog` por `Sheet`.**
  - `pending` trava Esc, véu, ×, `DialogClose` e arraste; `dirty` +
    `confirmDiscard` pergunta "Descartar alterações?" (fechar por código não
    pergunta). **Todo pedido de fechar passa por `usePedidoDeFechar`.**
  - **Um link de dentro que abre uma tela fecha antes**: o `DialogContent` e o
    `SheetContent` pegam o clique simples num link interno (também de um
    seletor portalizado dentro deles), fecham o seletor e o diálogo com o
    próprio gesto, passando pelo pedido de fechar (com rascunho, pergunta;
    "Continuar editando" esquece o link), e a tela abre quando o casco sai do
    DOM (`useLinkQueFecha`, `NavegarFechandoContext`; a raiz mais de fora
    responde). Nova aba, modificadoras, `download` e outro domínio seguem o
    navegador. Não escreva `onClick` que fecha o diálogo num link.
  - **Só o corpo que vem logo depois do cabeçalho passa por baixo dele** (17/11/2026): dentro do
    `form` seguinte, o `DialogBody` precisa ser o primeiro filho (`:first-child`). Busca, abas ou
    filtros fixos moram **dentro** do `DialogHeader`, como no Importar e no Pôr categoria. Fora
    dele, o corpo subia por cima dessas peças.
  - **O `DialogHeader` é translúcido em todas as folhas** (`translucent`, ligado; `false` é a
    saída, que o painel de notificações usa): o corpo rola por trás do cabeçalho, a placa a 95%, sem desfoque e a borda descendo num degradê
    de 56px, sem linha reta (`@utility dialog-header-translucent`, 13/11/2026). A placa cheia vai até o fim do
    texto quando ele desce mais que isso (`--dialog-header-solid`, 19/11/2026), e o degradê passa da borda. O vidro de
    24px em todas as folhas (12/11) foi recusado. **O `DialogFooter` é o espelho** (`translucent`,
    ligado; rodada 382, 17/11/2026): o corpo rola por trás do rodapé, a mesma placa a 95% e o
    degradê de 56px subindo; na gaveta de baixo a área segura (24px + a barra de
    gestos) mora no próprio rodapé (`pb-(--drawer-safe)`, não na superfície), e a placa a
    cobre até a borda (30/11/2026: com o rodapé dentro do meio, sobrava uma faixa de vidro
    sob o Salvar) (`@utility dialog-footer-translucent`, `--dialog-footer-h`). **A
    regra geral**: o que fica preso na borda de uma área que rola (cabeçalho, rodapé) deixa o
    conteúdo passar por trás, com a placa a 95% e o degradê de 56px, sem desfoque. **Só
    existem quando o corpo rola** (rodada 386: numa gaveta curta não há placa) e, aí, **ficam
    acesos do começo ao fim** (rodada 385): a faixa não muda de tom ao rolar. A máscara sem placa, com a lista
    apagada por trás (rodada 384), foi recusada: o conteúdo de trás atrapalhava a leitura.
  - **Aberto de dentro de uma folha, o diálogo sobe à camada dela**: o `DialogContent` lê o `DrawerRaizContext` e, dentro de um `SheetContent`, véu e placa vão a `--z-sheet` (em `--z-modal` ficavam atrás da folha). Abrir um arquivo do detalhe é o caso (`VisualizadorDeAnexo`).
  - `DialogSteps`, `DialogMedia`, `DialogFooter start`. **A troca de passo anima**: a `@utility dialog-step`
    (as peças surgem do desfoque, `menu-content-in`, em ondas por
    `--stagger-base`) é o gesto genérico; no Adicionar limite o dono escolheu o
    orgânico (`members/viagem-do-passo.ts`, 07/11): o nome tocado viaja na mola
    até o título, as outras linhas afundam e o campo e os botões brotam da
    linha (`menu-morph`); voltar recolhe (`menu-unmorph`). Os formulários usam
    `FormCancel` e `FormSubmit`. `DialogHeader align="center"`, `DialogMedia
    variant="well" tone` e `DialogSteps variant="dots"` (depois da descrição)
    são o cabeçalho centrado de uma confirmação que pausa (Excluir conta).
  - **Na gaveta, o cabeçalho é a barra das folhas do iOS** (17/11/2026): abaixo de
    768px o título sobe à linha do × do canto (`top-2.5`) e fica **no centro dela**,
    numa linha só (`truncate`), em `font-semibold`; a descrição desce para baixo da
    barra, à esquerda. Com `DialogHeaderRow`, a linha sobe (`-mt-8`), o invólucro dos
    filhos vira `contents` e a grade tem duas reservas iguais de 92px (⋯ + ×); sem
    título (as setas do detalhe), a linha sobe inteira. O título solto no cabeçalho
    sobe com `-mt-8` e reserva 52px de cada lado. **Os botões da barra ficam sem
    fundo**: o círculo cinza foi recusado. Título longo corta com "…": a tela encurta
    o título no telefone (o Importar leva o destino à descrição). O ‹ de uma subtela
    espelha o × no canto esquerdo. No desktop nada muda. Para a linha subir sem ser
    recortada, **o invólucro que embrulha `DialogBody` (formulário ou `div`) não é o
    meio da gaveta**: só repassa a coluna, e quem rola é o corpo (`acharMeio`).
  - O cabeçalho é alinhado à esquerda e sem `gap`; o × não reserva lugar (o
    título desvia dele só quando ele existe). O rodapé sangra por
    `--dialog-bleed` e **empilha ao contrário** (`flex-col-reverse`; quem
    declara `flex-col` o faz de propósito); no dedo os botões dele sobem a 44
    sozinhos. `DialogContent` mantém o `showCloseButton`.
  - Abre como a paleta: fade e `zoom-in-95` na mola, fecha curto em
    `--ease-out` (rodada 293); o conteúdo chega aos poucos, peça a peça, do
    desfoque como as linhas da paleta (`dialog-reveal`: cabeçalho, linhas do
    corpo, rodapé).
    Nascer do ponto do clique saiu (aberto pela barra lateral, surgia da
    esquerda de uma placa centralizada).
    **A caixa anda na mola**: quando o conteúdo ou o `size` muda (trocar
    Despesa, Parcelada e Receita; o Ver todos do Importar, de `xl` a `full`),
    a placa vai da altura e da largura antigas às novas, centrada, recortando o
    que transborda: só a altura anda na mola (`--duration-spring`/`--ease-spring`);
    a troca de degrau, que mexe na largura, vai em `--duration-gentle`/`--ease-emphasized`,
    sem quique (na mola o diálogo inteiro balançava — "brusco, violento", 09/11)
    (`useAlturaAnimada`, `hooks/use-altura-animada.ts`; rodada 327, largura em
    09/11). Durante a viagem o `max-width` do degrau sai, senão o encolher
    saltava. Abaixo de 768px só a altura anda; a gaveta é do `vaul`.
    `dialog-versions.test.ts`.
- **`AlertDialog` fecha ao clicar fora** (no véu), como todo diálogo do app, menos com `pending` (19/11/2026); o aberto mora no `AlertDialog` por `useControllableState`.
- **No telefone, tocar fora não fecha diálogo nenhum** (20/11/2026): abaixo de 768px a saída é o ×, o Cancelar, o Esc ou o arraste da gaveta. Quem decide é `naoFecharPorForaNoTelefone` (`lib/pointer`), no `onInteractOutside` do `Dialog`, do `Sheet`, do `DrawerContent` e da busca do telefone (`command-search`), e no véu do `AlertDialog` e da moldura; a largura é a da janela do alvo. O lançamento inteligente só barra com a revisão aberta (só com o campo não há ×). O `Seal` aberto, sem ×, segue fechando no toque. `fora-no-telefone.test.ts`.
- **`AlertDialog`** mora na camada da folha (`--z-sheet`, véu e placa), para a
  confirmação aberta de dentro de uma folha ficar por cima dela.
- **`AlertDialog`** mede pela régua do `Dialog` e veste a cromagem dele; não
  oferece `layout="fixed"`. `AlertDialogAction` e `AlertDialogCancel` são
  `Button` de verdade: **nunca `className={buttonVariants(...)}` nem botão
  pintado à mão**. `pending` na raiz trava os dois botões, mostra o `Spinner` e
  **segura o Esc** — **nenhuma tela escreve `deleting ? "Excluindo…" : …` nem
  `disabled` nos botões**. `AlertDialogMedia` (o ícone na linha do título),
  `AlertDialogList` (sem `<ul list-disc>` à mão), `AlertDialogError`,
  `AlertDialogConfirmInput`.
- **Superfície ancorada é uma só, e é o `Sheet`**: `side`, `variant`
  (`floating` — o padrão — ou `flush`, que as folhas do app pedem) e `size`
  (`sm` 384 · `md` 448 · `lg` 512 · `full`; topo e base, `none`). O material é
  o vidro modal do `Dialog` (`modalSurfaceClassName`), pela régua — era a placa
  chapada `--popover` até 2026-10-18.
  - **No telefone a folha é o `Drawer`** (a raiz e o `DrawerContent` dele, com
    o `data-slot` `sheet-content`); lá `side`, `variant` e `size` não valem, a
    gaveta alta é `fillMobileViewport` e `snapPoints` são os degraus. A
    superfície é decidida ao abrir. **Não escreva `isMobile` para trocar de
    componente.** `surface="panel"` (o painel sempre) é só da navegação; para
    forçar a gaveta existe o `Drawer`.
  - `pending`, `dirty` e `confirmDiscard` são os do `Dialog`. `modal={false}` é o
    painel ao lado. **Um contexto de aninhamento só**: no desktop a folha de
    baixo recua (`data-coberta`); na gaveta empilha o `vaul`, e `Drawer` e
    `Sheet` se empilham entre si. A cascata `sheet-reveal` é só do painel do
    desktop. `SheetContent resizable` arrasta a largura.
  - **`Sheet` é só a superfície**: não existem `SheetHeader`, `SheetFooter`,
    `SheetTitle` nem `SheetDescription` — a cromagem é a do `Dialog`
    (`Sheet` é `Dialog.Root`), e o `SheetContent` declara o mesmo contrato
    (`--dialog-px` 16, `--dialog-bleed`, `--dialog-close`, `data-layout`).
  - **A folha não injeta o ×** (não há `showCloseButton`): é o
    `DialogCloseButton`, último filho do `SheetContent`, ou `placement="inline"`
    no `endAdornment` de um `DialogHeaderRow`.
  - `Dialog`, `Sheet` e o `vaul` são a mesma primitiva
    (`@radix-ui/react-dialog`), **numa instância só** em `node_modules`: olhe
    isso antes de mexer em dependência.
- **`Drawer`** é a gaveta que não muda com a largura (o gesto é a afordância). **Abre na mola do iOS** (`--duration-sheet` 600ms, `--ease-sheet`: mola criticamente amortecida de resposta 0,5s, em `linear()`; regra fora de camada no fim do `globals.css`, porque o CSS do vaul não tem camada; 27/11/2026), e **fecha na mesma mola** (29/11/2026).
  `direction` só `bottom` | `top`. A superfície é o vidro modal
  (`modalSurfaceClassName`) em `--z-sheet`.
  - **A alça é da superfície** (`DrawerPrimitive.Handle`, o `DragHandle`): uma
    tela nunca a escreve. Com ✕ e sem `snapPoints` a alça fica `invisible` (guarda
    os 26px): o ✕ é a saída e o arraste para fechar é da gaveta inteira; com degraus
    ou sem ✕ ela fica. Não existem `DrawerHeader`, `DrawerTitle`,
    `DrawerDescription` nem `DrawerFooter`.
  - `DrawerContent` `variant` (`flush`, o padrão e **toda gaveta do telefone**;
    `inset`), `size` (`full` | `md` | `lg`) e `fill`.
  - `DrawerActions` + `DrawerAction` + `DrawerCancel` é o action sheet. A conta
    do telefone **não** é gaveta nem menu: a aba "Você" (o avatar no lugar do
    glifo) abre a página `/me`, com as telas da carteira e da conta e o aparelho
    em três seções com título (o `MobileAccountMenu` e o painel que brotava da
    aba "Mais" saíram na rodada 346); o tema mora em Você (Neste celular) e o
    Sair é a última linha do grupo Conta dela, com confirmação, além do menu do usuário do desktop. O "+ Adicionar" não tem menu: abre
    direto o formulário de lançamento (com Despesa), que no telefone é a
    gaveta.
  - **Sem `fill`, a gaveta mede o conteúdo e cresce até a altura alta (`--drawer-h`) antes de o meio rolar** (o teto de 85% saiu: com espaço em cima, nada de rolagem no meio). **Passo a passo de tutorial mede o maior passo** (diálogo de formulário com passos, como Adicionar limite, acompanha a altura de cada passo) (`CaixaDoPasso`, em `components/account/passo-a-passo.tsx`): os outros passos ficam como fantasmas invisíveis e inertes na mesma célula da grade, sem imagem nem animação, e a caixa tem a altura do maior do abrir ao fechar — sem preencher a tela (nada de `layout="fixed"`) e sem mudar de altura a cada passo (a troca animada truncava na gaveta). Só um passo maior que `--drawer-h` faz o meio rolar.
  - **`pending` desliga o `dismissible` e barra o pedido de fechar.** Sem
    `DialogBody`, o filho do meio rola (`data-drawer-meio`). Gaveta dentro de
    gaveta vira `NestedRoot` sozinha, e a de trás encolhe e sobe como no iOS
    (`pai.recuar`, o transform do vaul, porque o vaul não avisa a de trás com o
    `open` controlado); a de cima é 24px mais baixa (`--drawer-recuo`) e o véu dela é metade, sem desfoque. **Com o teclado do iOS aberto, a gaveta
    não muda de tamanho nem de lugar** (`rolarSobOTeclado`): o teclado **com a
    barra de setas e ✓** (medido contra a janela de antes do teclado, e remedido
    até 1s, porque o iOS desconta a barra depois) cobre o pé dela, **e o rodapé
    fica lá, atrás do teclado** (30/11/2026: o Salvar subindo com o teclado comia
    a pouca área livre, e a base da gaveta acabava acima dele, com o fundo
    aparecendo). Quem envia é o Enter (o `Form` com rótulo à vista põe
    `enterkeyhint="done"`, "OK") ou o ✓, que fecha o teclado e mostra o botão. O
    corpo ganha embaixo o pedaço que o teclado cobre e o campo em foco sobe acima
    dele, por trás do cabeçalho parado. A gaveta curta (o editor de um filtro)
    cresce e guarda o lugar do teclado embaixo, com o rodapé acima dele. O foco não deixa o iOS rolar a página (o campo sobe
    2000px por um quadro, a manobra do vaul). O rodapé fica no pé da gaveta
    mesmo com conteúdo curto (o meio é `flex-1`, e um `form` que embrulha
    `DialogBody` e `DialogFooter` vira coluna). Encolher a gaveta até o teclado
    foi recusado (07/11). Com degraus o teclado fica com o vaul, e o `repositionInputs` dele segue
    desligado. `drawer-versions.test.ts`.
  - **Gaveta no app sem `scaleBackground`**: ele encolhe a página com uma
    transformação, e a `BottomBar` (`fixed` dentro dela) sai da tela e
    reaparece com atraso quando a gaveta desce.
- **Overlays**: `Dialog` / `Sheet` / `AlertDialog` / `Drawer` use `bg-overlay`
  pelo `overlayClassName` (not hardcoded `bg-black/10`).

#### Superfícies ancoradas

- **`Popover` é um `role="dialog"` e precisa de nome**: `PopoverTitle` e
  `PopoverDescription` se registram, ou o prop `label` (em desenvolvimento,
  sem nome ele avisa no console). `size` `auto` · `sm` 224 · **`md` 288** ·
  `lg` 352 · `trigger` — **nenhuma tela escreve `w-auto`, `w-max`,
  `w-[min(…)]` nem `w-[var(--radix-popover-trigger-width)]`**; `padding`
  `default` | `none`. `PopoverArrow`, `PopoverHeader closeButton` (sem `gap`),
  `PopoverConfirm` (o que não tem volta é `AlertDialog`), `mobile="sheet"` (no
  lugar de `modal={isMobile}` à mão). O teto e o `collisionPadding` vêm de
  fábrica.
- **A casca não rola; quem rola é o viewport** (`popover-viewport`,
  `hover-card-viewport`). A seta do Radix é um `<span>` absoluto fora da caixa,
  contido pela casca (`relative`, e o `backdrop-filter` da placa a faz bloco de
  contenção mesmo estática): com a casca rolando, a seta caía no próprio recorte
  — invisível, e 6px de rolagem em repouso. O viewport **não pode** ganhar
  `relative`, `transform` nem `filter`, senão volta a conter a seta. O recuo é
  dele (`--popover-pad`) e o `gap` ele herda: um `gap-*` no `className`
  continua valendo, mas um `p-*` vai para a casca, fora do rolável — **recuo
  fora da escada se escreve num filho**. Ninguém mais precisa de
  `overflow-visible` para mostrar a seta (o tour escrevia, e perdia o teto).
- **O seletor devolve o foco ao fechar e não rouba ao abrir**; `modal={isMobile}`
  vem de fábrica na raiz dele. Toda busca é o `SearchInput` (o × do WebKit é
  suprimido).
- **`HoverCard`**: teto, rolagem (no viewport, como o `Popover`) e `collisionPadding` de fábrica; `size` `sm` |
  **`md`** | `lg`, `padding`; faixas `HoverCardHeader` (`media`,
  `endAdornment`), `HoverCardTitle`, `HoverCardDescription`, `HoverCardBody`
  (não rola), `HoverCardFooter`, `HoverCardLink`, `HoverCardArrow`. As tiras
  não levam `shrink-0`. `openDelay` 400, `closeDelay` 200; **o gatilho precisa
  ser focável** (`HoverCardTrigger variant="inline"`). `pending`,
  `HoverCardGroup`, e no toque segurar 500ms abre. **O vocabulário de estado sai
  do produto**: ciclo aberto é **`Aberta`**, verde (`tagChipSuccess`);
  `Fechada` âmbar, `Anterior` vermelho.
- **`DropdownMenu`, `ContextMenu` e `Menubar` são a mesma superfície**
  ([`lib/menu-classes`](src/lib/menu-classes.ts)).
  - A linha **acende esmaecendo** (`menuItemFadeClassName`); **o realce que
    viaja entre linhas e o disco do `button-fill` não voltam** —
    `menu-fade.test.ts`. O realce é **a tinta do texto** nos menus,
    `Command`, `Select`, `NavigationMenu`, folha de ações, seletor de mês e
    notificações: `bg-foreground/9` na passagem (foco, cursor, a linha
    selecionada do `Command`) e `bg-foreground/15` ao pressionar e com o item
    aberto (31/10). Ela clareia o vidro no escuro e o escurece no claro; o
    `--sidebar-accent` da rodada 325, mesmo com alfa, é um cinza escuro e lia
    como faixa sólida. **Nenhum realce de linha sobre vidro é
    `bg-sidebar-accent`.** `Item` e `Toggle` seguem `bg-muted` —
    `lib/row-tint.test.ts`.
  - A linha mede 36 e cresce a 44 no **apontador** grosso
    (`pointer-coarse:min-h-11`) — e no toque o texto vai a 16, o ícone a 20, o
    rótulo de seção a 14, o ladrilho da opção com mídia a 32 e o teto a 384
    (a escala nativa do header, rodada 330), e **duas linhas ficam a 4px** (`MENU_ROW_GAP`, no
    viewport do `DropdownMenu`: entre comandos, grupos e a linha `data-menu-row`). **Rádio é ponto, caixa é tique** — a exceção é
    `DropdownMenuRadioItem indicator="media"`, quando a mídia da linha é a
    identidade da opção (o ladrilho da carteira): a escolhida ganha o halo da
    amostra (`Toggle swatch`: contorno de 2px, afastado 2px) na cor da própria
    opção puxada para a tinta (`color-mix` com `--foreground`: 11:1 no escuro,
    5,6:1 no claro) e a linha acende na tinta (`bg-foreground/15`), como a página
    ativa na barra); a outra em foco mostra a prévia do halo a 45%, e as demais
    esmaecem a tinta. Sem peso nem marcador no fim. **`DropdownMenuRadioItem
    indicator="check"`**: o tique à direita (`CheckIcon`, na tinta do texto) e a
    linha escolhida acesa (`bg-foreground/9`), para o menu de ordem (19/11/2026); `indicatorIcon` troca o tique (a seta do sentido da ordem).
  - Teto vertical
    `max-h-[min(var(--radix-dropdown-menu-content-available-height),var(--menu-max-h))]`
    (288px) e horizontal `max-w-(--radix-dropdown-menu-content-available-width)`, escritos
    por extenso em cada menu. `FormPickerPopoverContent` para em 384px; o
    `panel` devolve o teto (`[--menu-max-h:100dvh]`).
- **`DropdownMenu`**: `size` é largura (`auto`, `sm` 176 … `xl` 224; no toque
  32 a mais em cada degrau, 208 … 256, como o texto que vai a 16 — rodada 345) — não
  escreva `w-44`…`w-56`; `variant="panel"` é o painel de conta.
  `DropdownMenuHeader` sangra e `DropdownMenuSection` devolve o recuo (não
  compense geometria por seletor); o fio entre identidade e comandos é do slot
  `header`. **`mobile="sheet"`** vira a folha do `Drawer`, mas **nenhum ⋯ a usa**: o ⋯
  abre como menu também no telefone, na escala do toque (rodada 336; o chip de status
  da fatura segue como folha), e o **gatilho ⋯ é `icon-md` sem `size-*` nem ícone com
  tamanho** (32 no mouse, 44 com ícone de 20 no toque; as ações da linha do `DataTable`
  também); **o `onClick` da tela
  roda antes do da linha**. Item com `shortcut`, `description`, `confirm` e
  `onSelect` que devolve `Promise`; **a caixa não fecha o menu**; `search`;
  `shortcut` na raiz. Ícone de linha sem `h-4 w-4` nem `mr-2`.
  `dropdown-menu-versions.test.ts`.
- **`ContextMenu`**: `header` + `ContextMenuHeader` nomeiam o menu; `size` como
  o `DropdownMenuContent` (sem `w-52`); `shortcut` (a tecla tem de existir na
  tela) e `description`. Shift+F10 e a tecla Menu abrem.
  `contextMenuTargets(id, selecionados)`: sobre uma linha selecionada, age na
  seleção. **É sempre atalho** de ações que continuam à vista; mudar o que ele
  abre é mudança de jornada. `context-menu-versions.test.ts`.
- **`Menubar`**: `variant` `floating` (o padrão), `outline` (a única de vidro),
  `plain`, `solid`; **`size` mede o gatilho**. O realce viaja **só na fileira**
  (`layoutId`). Gatilho com `icon`, `count`, `chevron`, `mnemonic`; **F10 foca a
  barra**; linhas com `shortcut` (funciona com o menu fechado), `confirm` e
  `Promise`; a caixa não fecha; `search`, `mobile="sheet"`. **Dentro de um
  `MenubarContent` só vão peças do menu** (cada painel monta um índice).
- **`NavigationMenu`**: a pílula e `indicator="highlight"` são o padrão;
  `NavigationMenuPanelHeader`/`Footer`; **`NavigationMenuGroup` aprofunda no
  lugar** (o `Esc` sobe um nível); o ponto no gatilho da página atual; a
  diagonal segura; `NavigationMenuPreview`, `badge`, `mobile="sheet"`. Não é
  portalizado.
- **O movimento do que se sobrepõe é um gesto só**, o do menu da barra de baixo
  (rodada 287): `menu-morph` em 380ms — o menu do iOS 26 medido quadro a quadro,
  nasce a 20% em elipse na origem do Radix, cresce primeiro na altura e passa 8%
  dela — e `menu-unmorph` de volta em 210ms. Vestem `DropdownMenu`, `ContextMenu`,
  `Menubar`, `NavigationMenu`, `Select`, `Combobox`, o seletor do `Form`,
  `Popover`, `HoverCard`, `Tooltip` e `DatePicker`; muda só a origem (o botão,
  o campo, o cursor). **O que é modal e centrado não brota**: a paleta do
  `CommandDialog`, o `Dialog` e o `AlertDialog` abrem na mola (`fade-in-0
  zoom-in-95`, `--duration-spring`) e fecham curto (`--duration-fast`,
  `--ease-out`), a pedido do dono (rodadas 291 e 293). **Na paleta quem se
  move são os vidros** (pílula, placa, cápsulas da legenda), nunca a coluna nem
  a fileira da legenda: transform, opacidade ou `filter` animado num ancestral
  (até o `blur(0)` do `tw-animate`, zerado com `--tw-enter-blur: none`)
  desliga o `backdrop-filter` dos filhos até a animação acabar. A coluna só
  segura o fechamento com `@keyframes presence-hold`, e a pílula entra pela
  primeira animação da lista do feixe (`--command-beam-intro`), porque um
  `animate-in` nela apagava o arco-íris (rodada 323). A pílula, a placa e as
  cápsulas da paleta vestem o fundo do `Dialog` (`modalSurfaceClassName`); a
  paleta solta segue a tinta dos menus (rodada 324). As utilities
  (`menu-sprout`, `context-menu-burst`, `field-bloom`, `popover-sprout`,
  `hover-card-unveil`, `date-picker-bloom`) ficam pelas faixas de dentro de cada
  peça; o raio de chegada é `--morph-radius`. Os keyframes animam `transform`
  (nunca `translate`/`scale` soltos); o estado entra por `&[data-state=…]`; as
  cascatas zeram o atraso com `!important` no movimento reduzido. O `Sheet` e a
  gaveta deslizam da borda. `overlay-motion.test.ts`.

#### Campos e escolha

- **`Select`** (molécula: `SelectSeparator`, a `Caption` na descrição): o
  gatilho não compõe o `Input`; o seletor em que se digita é o `Combobox
  variant="input"`. **A ausência é `variant="none"`** ("Sem categoria"), e campo
  obrigatório vazio é o `placeholder`. **Nenhuma chamada escreve
  `py-*`/`pl-*`/`pr-*` no `SelectItem` nem `p-1` e
  `min-w-[var(--radix-select-trigger-width)]` no `SelectContent`.**
- **`Combobox`**: o gatilho é **um campo, não um botão**. **Dentro de um
  `Dialog` ou `Sheet` o painel é modal sozinho** (a trava do diálogo engolia a
  roda do mouse na lista portalizada). **Categoria é
  `Combobox`, não `Select`.** `multiple` é união discriminada (precisa de
  literal); `ComboboxClear` é irmão do gatilho, no `ComboboxField`; **o tique
  não escreve `aria-selected`**. `ComboboxItem` `media`/`description`/
  `variant="none"`; o ladrilho do gatilho é `ComboboxValue media` (**prop, não
  filho**); `ComboboxChips`, `ComboboxActions` (filtre valores pelo registro do
  contexto com o `commandFilter`), `ComboboxCreate`, `ComboboxGroup recent`,
  `variant="input"` + `ComboboxTextField`. `combobox-versions.test.ts`.
- **A busca é uma pílula só** ([`lib/search-field-classes`](src/lib/search-field-classes.ts)):
  o `SearchInput`, o `CommandInput` (que monta o `SearchInput`) e o gatilho do
  cabeçalho do catálogo. Superfícies `field` | `plate` | `modal` (a do
  `CommandDialog`); `shortcut` (sem
  modificadora, não dispara em campo de texto), `variant="brand"`, `pending`,
  `caret` (o cursor desenhado `type-caret` no lugar do nativo, aceso sem foco:
  o reflexo invisível do `value` e o traço numa célula de grade sobre o campo,
  no mesmo corpo; só para a busca que se digita sozinha numa vitrine).
  **Nenhuma busca é `<Input type="search">` nem pílula escrita à mão.** Uma
  constante não se prefixa (`lg:`). `search-field.test.ts` e
  `search-input-versions.test.ts`.
- **`Command`**: a geometria de `menuItemGeometryClassName`, os estados no
  arquivo dele (a linha ativa é `data-selected`). `variant` `plain` (herda o
  raio) | `panel` (a pilha). O tique é de quem sabe o selecionado. **O
  `CommandDialog` monta o `Command` raiz** (`commandProps`), fixa o topo e
  declara o teto (`--command-list-max-h`); no telefone é a barra: o véu do
  `Dialog`, a pílula de 44 na linha do header com o × à direita (o círculo de 44 no mesmo vidro da pílula) e a
  placa embaixo. **A barra nasce do `origin` e o × se separa do
  `closeOrigin`**: a cápsula `[lupa | filtro]` do header se divide em duas
  bolhas (a da lupa corre até a calha e vira a pílula; a do filtro fica e vira
  o ×, com o ícone dele saindo no desfoque e o X chegando; sem filtro colado, o
  círculo da lupa vira o campo e o × pinga da ponta dele, na mesma mola
  (`quadroDaGota`)). Um progresso só
  (`quadroDasBolhas`, puro; abre na `SEPARACAO` de `lib/spring` de onde o
  gesto estiver, com o relógio esperando os quadros voltarem depois da
  montagem; volta em 320ms na `VOLTA_DA_PILULA`) escreve `transform` e
  `clip-path` nos dois vidros e nos filhos deles, nunca na casca, e zera o raio
  próprio dos dois no voo (o recorte só tira pixels: com o `rounded-full`, a
  emenda reta não aparecia); no fim, nada inline (rodada 338). A placa brota
  com o `menu-morph` (do alto, 60ms atrás), pausada até o vão abrir, e volta
  com o `menu-unmorph` — só ali em 460ms e 260ms (rodada 350), os outros
  menus seguem em 380 e 210; o véu do telefone sai depois das bolhas se
  fundirem, e a casca segura a saída 460ms (`--duration-slow` +
  `--duration-instant` + 60ms). **Coladas (`vao` 0), as duas bolhas são um
  vidro só**: a união (`command-search-union`, `contornoDaUniao`) pinta o
  material e a tinta do voo num `clip-path: path()` com a cintura entre as
  emendas, e a pílula e o × só desenham o conteúdo; com o vão aberto, cada uma
  volta ao seu. **As linhas brotam com a placa**: pausadas com ela
  (`--command-reveal-play`), em 340ms no telefone, e a última (120ms de atraso)
  assenta nos 460ms do `menu-morph` (rodada 353). A camada e o teto da placa medem o viewport visual
  (`--command-search-vh`, de `visualViewport`; `100dvh` de reserva): o teclado
  do iOS só encolhe ele, e a placa termina acima do teclado. O foco vai ao
  campo no `onOpenAutoFocus` (o teclado abre no mesmo toque); ao fechar, o foco
  que ficou sem dono vai ao diálogo que a paleta abriu, ou à origem (rodada
  337). O grupo se
  separa por respiro e rótulo, **nunca por fio**. `CommandPages` /
  `useCommandPages`, `CommandHighlight`, `CommandGroup count`, `CommandItem
  shortcut` (só com o foco na paleta; evite `mod+n/t/w`), `CommandSplit` +
  `CommandPreview`, `CommandInput caret` (repassado ao `SearchInput`; segue o
  texto controlado ou não). `command-versions.test.ts`.
- **`Field`**: `FieldHeader` (link ou contador **fora do `<label>`**),
  `FieldCounter`, `FieldChecklist` (somada ao `aria-describedby`; nenhuma tela
  declara `ReqRow`), `FieldRow stack={false}` só para o par curto.
- **`InputGroup`**: `InputGroupPasswordToggle` — **nenhuma tela escreve
  `? "text" : "password"`**; `maxLength` põe a contagem (`lib/char-count`);
  `pending`; `InputGroupSelect` (o `Select` do app colado no começo do campo,
  com `SelectItem`, e não um `<select>` nativo); `InputGroupInput money` (o
  valor com o modo ao lado, como na compra parcelada).
- **`Textarea` mede em linhas** (`minRows` / `maxRows`; `rows` é ignorado);
  solto, o teto não dissolve. `maxLength` + `showCount`; `resize` `none` |
  `vertical`.
- **`Switch`**: `size` mede o trilho (`sm` · **`md`** · `lg`), alvo de 44 nos
  três; `pending` põe o `Spinner` no polegar (não troque o texto de estado por
  uma roda ao lado); `icons`; `variant="brand"`.
- **`Checkbox` e `Radio`** florescem ao marcar e vestem `variant="brand"`; o
  `::after` deles é o alvo de toque de 44px.
- **`RadioGroup`**: `variant="chip"` (o rádio `sr-only`), `deselectable`,
  `description`, `trailing`, `icon` (`16/solid`), cartões `card` | `brandCard`.
  **Escolha única não é `role="group"` com `aria-pressed`.**
- **`Toggle`**: `variant="swatch"` com `color` é a amostra de cor (a superfície
  do `ColorTile`) — **não pinte amostra com `style={{ backgroundColor: hex
  }}`**; `variant="chip"` (28, e 44 de alvo no dedo pelo `::after`, rodada 374); `size="icon-sm…icon-xl"`; `icon` + `iconOn`. Nenhuma
  chamada escreve `rounded-full px-*`, `size-*` ou borda de seleção num
  `ToggleGroupItem`.
- **`ToggleGroup`**: `variant="segmented"` (um marcador só que viaja, como o
  `Tabs`) e `floating` (a pele do `Tabs`) — escolha de **valor**; quando a
  opção troca o painel, é `Tabs`. `count`, `stretch`. No `single` clicar no
  ativo não desmarca. **Nenhuma escolha única é `Button aria-pressed` à mão.**
- **`Slider`**: `label`, `format` (também no `aria-valuetext`), `marks`,
  `bubble`, `bands`. No `brand` a caixa da faixa é medida
  (`--slider-rainbow-*`, `offsetLeft` relativo ao trilho, nunca
  `getBoundingClientRect`).
- **`HistogramSlider`**: o histograma é o controle; a coluna acende quando cabe
  **inteira** entre as guias; a guia se ancora na grade e o slider é travado
  nela; a leitura é um `DescriptionList`; **o `Slider` de dentro é sempre
  controlado**; `openEnd` termina em `Infinity`.
- **`DatePicker`**: `presets` (`DATE_RANGE_PRESETS`), `showToday`, `markers`,
  `displayStyle="relative"`, `variant="input"`, `mode="month"` e a **`MonthGrid`**
  sozinha; no telefone a grade abre numa gaveta; `confirm` guarda o intervalo
  até Aplicar; o calendário brota do campo (`date-picker-bloom`); a
  `MonthGrid` troca de ano deslizando para o lado com desfoque, e o mês
  escolhido viaja como o marcador das abas (19/11/2026).
  `date-picker-versions.test.ts`.
- **`Calendar`**: `markers`, `variant="agenda"` + `renderDay`, `showToday`,
  `presets`, `stretch`. **O dia só é botão com `mode` ou `onDayClick`.** A
  agenda é uma grade de fios com `CalendarEvents` / `CalendarEvent`, e abaixo
  de 40rem da própria largura vira a lista do mês (`listDays`). O dia escolhido
  fica `muted`, nunca a tecla `primary`. **Nenhuma tela escreve as fichas do dia
  à mão nem troca a agenda por `isMobile`** — `calendar-agenda.test.ts`.
- **`KbdGroup` diz o gesto**: `mode="sequence"` | `"either"`. **Duas pastilhas
  lado a lado sem grupo leem como sequência.** `live`. `joined` põe as opções
  numa pastilha só (↑↓, a legenda das paletas), e o leitor ainda ouve "ou".

#### Listas, tabelas e navegação

- **`Item`**: `variant="flush"`, `selected` (`aria-current`; **destaque de
  passagem não é seleção**), `inactive` (a linha que não corre, como a assinatura pausada: os filhos a 80%, o degrau do `Card inactive`, e o fio do `divided` inteiro), `ItemChevron`, `ItemMedia variant="tile" tone tint`
  (o círculo do tom: `soft`, o padrão, na superfície `-muted`; `vivid`, a cor
  cheia com a tinta `-foreground`, como o `ColorTile` e o `Avatar` — as
  notificações), `ItemLink` (a linha clicável com
  ações dentro, como o `CardLink`; o `tile` tem os tons `neutral`, `success`,
  `info`, `warning` e `destructive`) e `ItemGroupLabel sticky` (grudado é vidro:
  transparente com o `glass-surface`, tingido por `--item-group-label-surface`
  quando quem chama precisa; sem transparência, `--background`). **Nenhuma tela
  escreve `flex-nowrap` nem `text-left` num `Item`.** `ItemMedia variant="square"` é o ladrilho quadrado de 36 (`rounded-row`, ícone de 20, não muda com o degrau) e `dashed` o tira do fundo para o fio tracejado (30/11/2026); com título e descrição ele fica no meio da linha, sem o pendurado de 2px do ícone pequeno. **No `ItemGroup divided` o fio é só o de entre as linhas** (sem borda transparente em cima e dos lados, a última sem fio) **e o realce para no fio** (`bg-clip-padding`): a mídia fica à mesma distância dos dois fios, e a linha acesa mostra os dois; a `selected` guarda o contorno (30/11/2026).
- **`CardStack`** (rodada 419, 01/12/2026): a pilha da Carteira, a lista de
  Cartões abaixo de 768px. `items` (`id`, `strip`, `face`, `label` opcional),
  `onSelect`, `selectedId`, `aria-label` obrigatório. Todos menos o último
  mostram a `strip` (caixa de 84, `h-21`, sobreposta 22 — o `rounded-surface`
  — pelo seguinte: 62 à vista); o último mostra a `face` inteira, com a `strip`
  em `sr-only` para o botão nunca ficar sem nome (o `label` vence). A ordem é
  a de `items`, e trocar anda na `MOLA`; nada anda com movimento reduzido.
  **A pilha não declara cor**: a faixa e o rosto trazem a do cartão, e a faixa
  não usa `backdrop-filter` (os cantos saem retos no Chrome). **`onSelect` é
  opcional**: com ele, cada cartão é um `button` (o `label` é o `aria-label`;
  o escolhido, `aria-current` com o contorno em `--foreground`); sem ele, a
  pilha só se lê (`CardStackStaticItem`) — cada cartão é um `div` sem papel
  nem parada de Tab, o `label` vira texto `sr-only` e o visual sai da leitura;
  é a pilha do convidado. **Nenhuma tela escreve a sobreposição de cartões à
  mão.** `CardStackItem`, `CardStackSkeleton`. `card-stack-versions.test.ts`.
- **`DescriptionList`**: `term="eyebrow"` (**nenhum `DescriptionTerm` escreve
  `uppercase` à mão**), `DescriptionDetails size="xl"`, `DescriptionHint`,
  `columns` (nenhuma lista sobrescreve `grid-cols-*`), `align="end"` —
  `description-list.test.ts`.
- **`Table`**: a escada é a altura da linha (`xs` 32 · `sm` 36 · **`md` 44** ·
  `lg` 52 · `xl` 64); `dividers`, `striped`, `pending`, `fade`; a linha tem
  `state` e `interactive`, a célula `pin`; o `aria-sort` **só na coluna
  ordenada**. Peças `TableGroupRow`, `TableRowDetail`, `TableExpandButton`,
  `TableSkeleton`, `TableError`, `TableCellIdentity`, `TableCellMoney`.
  `TableCellMoney`/`col.money` têm `tone` `sign` (padrão) | `none` | `income`: com `income` só a
  entrada ganha `text-income` e o gasto fica em `text-foreground` (Transações).
- **`DataTable`** (TanStack Table v9, por baixo do `TablePanel`, que se importa
  de `@/components/ui/data-table`) faz ordenação, busca, facetas (`arrHas`),
  seleção e barra flutuante (`selectionSummary` põe a soma na barra, depois de
  "N selecionadas ·", e no anúncio), grupo, detalhe, ações, menu de contexto, **o gêmeo
  do telefone** (`meta.mobile`; abaixo do `md`, sem linhas, o vazio sai do cartão e da tabela; `emptyPhone` troca o conteúdo do telefone; `mobileRow="compact"` tira a caixa e o ⋯ da linha
  até haver seleção, e as ações vão ao toque longo — Transações usa; `mobileRow="flush"` é o `full` raso: sem a caixa de `selected` e no degrau `sm`, para a lista em que marcar é "esta entra" — o Ver todos do Importar; `mobileGroups="inset"` é a lista agrupada do iOS: um cartão por grupo do `groupBy`, com o `label` e o `aside` dele por fora, acima do cartão e preso sob a barra do topo: o dia de cima não sobe, gira no próprio eixo e some de uma vez (transição de 200ms, sem seguir a rolagem) quando o próximo encosta, e o próximo passa por cima (`useTrocaDoDia` marca `data-saindo`; 24px de vão entre os dias), o fio começando no texto e, abaixo do `md`, sem a moldura do `TablePanel`; sem grupo, um cartão só — Transações usa; o padrão `band` é a faixa dentro da lista; `mobileSwipe` (desligado por padrão) faz a linha do gêmeo deslizar para a esquerda e revelar as `rowActions` visíveis atrás, à direita (círculos de 44 só com ícone, 8px entre eles e da borda — `larguraDaFaixa` —, sobre o fundo da página (a linha solta anda com os cantos retos, e o fio fica parado, como no Mail do iOS 26), com elástico além da faixa e o balanço do app ao abrir, o `swipeIcon` de `20/solid` (sem ele, o `icon` nos 16), o nome só no `aria-label`, crescendo e aparecendo com o arraste por `--deslize` (`progressoDoDeslize`); Excluir em `bg-destructive` cheio com `text-destructive-foreground`, as outras em `bg-secondary`): só o dedo (`pointerType === "touch"`), trava de direção de 8px (`travarDirecao`, `lib/deslize`), abre passada a metade das ações (`assentarDeslize`) e assenta na `MOLA`; uma aberta por vez, e o toque fora ou a rolagem fecha; sem deslize total, e o toque e o toque longo seguem — Transações usa; `meta.mobileWhen(row)` tira a célula da legenda do gêmeo naquela linha, com o " · " antes dela — a receita sem forma de pagar, rodada 408; `meta.desktop: false` é a coluna só do gêmeo, que a tabela não desenha nem conta no `colSpan` do grupo — nunca `cellClassName: "hidden"`, rodada 409), teclado, URL, virtualização, CSV e edição
  (`role="grid"`); dados do servidor, `manual`. A barra e o rodapé ficam **fora**
  da moldura (`toolbar`, `footer`). A barra fica **rente dos dois lados** da moldura (`TablePanelToolbar px-0`; o grupo da direita vazio some, para não sobrar o `gap` dele): **botão se alinha pela caixa, não pelo texto** (o terciário também). `revealKey` (a chave dos filtros de quem
  chama) refaz a lista em cascata quando muda depois da montagem e a busca assenta:
  o `<tbody>` remonta com a `table-reveal`, o gêmeo veste a `list-reveal` uma vez
  (rodada 407, `filtro-refaz.test.ts`). Peça de lugar certo entra por prop, nunca
  por `child.type === Peca` — `table-versions.test.ts`.
- **`Resizable`** redimensiona colunas (`useResizableColumns` +
  `ResizableColumnHandle`): uma coluna fica sem largura; o `TableHead` não
  trunca. `resizable-columns.test.ts`.
- **`Pagination`**: `page` + `total` com `getHref` ou `onPageChange`; compacta
  abaixo de `sm`; `PaginationMore`. **Não escreva paginação com
  `ButtonGroup`.**
- **`Breadcrumb`**: `BreadcrumbSwitcher`, `collapse="back"`, `BreadcrumbLink
  icon`, `separator`, `BreadcrumbPage asChild`. A barra do app é ele.
- **`Tabs`**: `variant` `floating` (o padrão, sem sombra), `solid`,
  `underline`, `plain`; **`size` mede o gatilho** e a moldura declara a altura
  (`lg`, bandeja de 36, é o padrão nas quatro: `DEFAULT_TABS_SIZE`);
  `stretch` (não na vertical), `scrollable` (opt-in, vence `stretch`).
  - **Quem pinta é a moldura por fora da `Tabs.List`**; nada fica entre o
    `tablist` e as `tab`; o `p-1` mora na lista.
  - **O marcador é um objeto só que viaja** (`useMarcador`), menos no `plain`;
    nunca `rAF` em laço. Sem JS a aba ativa ainda se pinta.
  - `urlParam`, `swipe`, `shortcuts` (**⌥1–9**), `keepMounted`; `TabsTrigger`
    `icon`/`iconActive`/`count`/`onClose`; `TabsList end` e `overflow="menu"`
    (as do fim saem para o ⋯ "Mais abas"; a ativa nunca sai).
  - **Abas que são rotas são `TabsNav` + `TabsNavLink`** (`aria-current`, sem
    `role="tab"`). `tabs-versions.test.ts`.
- **`Toolbar`** (Template): **a altura chega sem `className`** ao `Button`,
  `SelectTrigger`, `ComboboxTrigger` e `SearchInput` **filhos diretos** dela, de
  `ToolbarFilters`/`ToolbarActions`/`ToolbarRow` ou de um `ButtonGroup`
  (`--toolbar-control`); embrulhado num `<div>`, `toolbarControlClassName`.
  `size` (`sm` 28 · `md` 32 · **`lg` 36**, o padrão; 44 no dedo) desce pelo
  `ButtonSizeContext`. `sticky` prende sob `--top-bar-bottom`
  (`"hide"` some ao rolar, nunca com o foco dentro); `keyboard` é o
  `role="toolbar"`. `ToolbarButton collapse` — **nenhuma tela escreve as duas
  árvores** `md:hidden`/`hidden md:flex`; `ToolbarFilterButton`,
  `ToolbarChips`, `ToolbarSearch`, `ToolbarCount`, `ToolbarActions
  overflow="menu"` (as do começo saem). **No grupo da direita o menor fica por
  fora**, pela ordem do código, nunca por `order`.
- **`FilterBar`**: cada filtro é uma cápsula partida (campo · operador · valor ·
  ×) na superfície de campo; `FilterField` declara os campos; **o operador não segue
  a contagem** ("é" / "não é" com um valor ou vários; com dois operadores, o clique troca direto, sem menu); uma opção `exclusive` (o "Todas" de Compras parceladas) vale sozinha; o Valor tem cinco modos, trocados só no editor e nunca na pílula (até, a partir de, entre, igual a, por volta de: ±10%, `approxRange`), uma frase que diz o que entra e só os campos do modo; **um popover para a barra inteira** (`virtualRef`); **um token
  por campo** e **tudo grava ao vivo** (o incompleto nunca é emitido);
  `serializeFilters`/`parseFilters`, `filterPeriodRange`, `FilterBarSkeleton`; a contagem assenta no pé da linha (`self-end`) (19/11/2026);
  `match`, `urlParam` (`history.pushState(null, …)`), `mobile="scroll" |
  "stack"` abaixo de 28rem da própria barra. `overflow="menu"` é a linha que
  não rola: os tokens numa linha só, em qualquer largura; os que não cabem saem
  do fim (`quemSai`) para o "+N" (`OverflowMenu trigger`), logo depois do último
  visível, e escolher a linha abre o editor dele (o booleano também: a linha
  é lida como o token, e o editor tem o Remover; o menu nunca é lista de
  remover); o do editor aberto não sai e, aberto, digitar não remede; "+ Filtro", "Limpar" e a contagem ficam presos fora — é a
  de Transações. **O Enter de dentro dela e dos
  portais dela para nela** — a exceção documentada do `Form`.
  No `overflow="menu"` o +N leva só o que não cabe: o primeiro que sairia fica encolhido, o valor em reticências, se sobram 7rem (`excessoDaLinha`). A aba Ano do período são três atalhos por id (`este-ano`, `ano-passado`, `ultimos-12-meses`) e a grade de anos em intervalo (`GradeDeAnos`), na régua da `MonthGrid`. O token que nasce com a barra montada brota (`token-sprout`, sobre o `menu-morph`); o que estava ao montar fica parado. O "Limpar tudo" da gaveta do telefone limpa e fecha (rodada 407). `filter-bar-versions.test.ts`.
- **`Sidebar`**: sempre à esquerda; `variant` `floating` (o padrão e a do
  app desde a rodada 261, **sem vidro**), `sidebar` (a rente), `inset`,
  `plain` (a do catálogo, com
  `collapsible="none"`). **A pílula do ativo é uma só, no `SidebarContent`, e
  anda no compositor** (`useMarcador`, a viagem líquida do `Tabs`, só
  `translate`/`scale`), **e só dentro de um menu**: de um `SidebarMenu` a outro
  (a navegação e Membros/Configurações) ela aparece no lugar, esmaecendo em
  `--duration-fast` (`mesmaViagem` do `useMarcador`); a pílula parada de cada linha fica para antes da medida e
  fora da lista. O botão não recorta (`overflow-hidden` saiu). O app marca o
  destino no clique. `peek`. **Nenhuma tela
  escreve** o `h-12` do cabeçalho recolhido, o `overflow-y-auto` do conteúdo
  recolhido nem a espera do botão `lg` (`SidebarMenuSkeleton size="lg"`, com `media="avatar"` quando a peça é o `Avatar`: o osso tem a forma da peça).
  Recolhida, o trilho mede 64 (16 + o botão de 32 + 16; o recuo lateral
  cresce a 16 só no modo ícone, e o topo e a base também: 16 nas quatro bordas), e o degrau `lg` (carteira, conta)
  vira uma caixa de 48 — `size-12` com `-m-2`, um realce de 8px em volta da
  mídia de 32, que fica inteira e no mesmo lugar (a 16 das bordas); o de 4px
  (caixa de 40) virava uma fita fina, difícil de ver (rodada 299). A mídia do
  degrau `lg` balança ao recolher e abrir (`@utility sidebar-media-sway`: 3px na
  direção da placa — esquerda ao recolher, direita ao abrir —, ida em curva de
  saída e volta em mola amortecida, 600ms; sem rotação nem vaivém) — e o botão
  de recolher do `header` balança junto (`@utility sidebar-trigger-sway`, que
  pergunta ao invólucro por `:has` se a placa recolheu) —, só
  durante o gesto (`data-toggled` no invólucro, por 600ms: armado para sempre, tocaria de
  novo a cada remontagem) e nunca com movimento reduzido.
  Na placa flutuante o degrau `lg` é `concentric`: 20 aberta e recolhida (a
  caixa a 8 da borda nos dois; recolhida ela declara o recuo de 8, porque o
  publicado de 16 no modo ícone vale para os itens de 32).
  **O botão de recolher mora num lugar só** (`SidebarProvider toggle`): o do
  componente é `topbar` (no `TopBar`, viajando para a barra recolhida — o
  catálogo o usa); **o app usa `header`** (desde 2026-10-16; antes era `edge`, a
  alça `Button floating icon-xs` na borda direita da placa): a pílula redonda, no
  vidro da busca do cabeçalho, à esquerda do `TopBar`, que **não viaja** nem encosta: no app, 36 como o
  sino e a 16px da placa nos dois estados (a distância do sino até a borda
  direita). O encosto de 8px (`SIDEBAR_TRIGGER_GAP`) é só do `topbar`. No `AppHeader`, do `lg` para cima, a ponta do botão pesa o mesmo
  que a do sino, para a busca seguir no centro. `edge`, `footer` e `footerBar`
  ficam no `/laboratorio/barra`. O gatilho do `header` tem dica ao lado, curta, com o
  atalho ("Recolher ⌘B"), e a lupa do cabeçalho do desktop a dela à esquerda ("Buscar ⌘K", `TopBarAction tooltipSide`) (27/11/2026); o do `topbar`
  não tem; dentro da barra recolhida, a dica abre ao lado.
  A dica do item e a do gatilho na barra abrem a 6px do botão
  (`SIDEBAR_TOOLTIP_OFFSET`), como qualquer dica — somar o recuo da placa as
  afastava do gatilho; um
  menu ancorado num botão de dentro da placa abre a 4px do botão
  (`sideOffset={4}`) e **sobrepõe a borda da placa** (4px aberta, 12 recolhida,
  contra o recuo de 8 e de 16): encostado e alinhado à borda dela, lia como
  parte do fundo.
  **Ao lado do `floating`, o `TopBar` filho do `SidebarInset` passa por trás
  da placa**: o invólucro publica `--sidebar-gap` (aberta, trilho, espiando,
  offcanvas) e o `SidebarInset` é `isolate`; nenhuma tela escreve a margem nem
  o recuo. Sem fio nos dois modos: rolada, ela se separa do conteúdo só pelo
  vidro. No redimensionável não passa (o painel recorta).
- **`TopBar`**: `variant="floating"`, `titleAlign`, `size` (**`sm`** 56 no telefone —
  a régua nativa: `TopBarAction`, a lupa do `TopBarSearch` e o `PageHeaderBack`
  medem 44 com ícone de 20 abaixo do `md`, e a `--mobile-header-offset` acompanha
  (rodada 328) — e 52 do `md` para cima — 8px em volta dos controles de 36, no
  ritmo da placa da barra lateral —, `md` 56, `lg` 64), área
  segura por `--top-bar-safe-area` — no app instalado no iPhone a barra de
  status é translúcida (`statusBarStyle: "black-translucent"`) e o iOS 26+
  borra o topo da página por cima de tudo, botões inclusive; a barra fica na
  área segura mesmo assim, como a nativa (o vão de 30px da rodada 331 saiu na
  333). **A barra do app é `surface="adaptive"`** (14/11): `edge` abaixo do `md` (o borrão só acende quando algo rola por baixo, e em repouso não desfoca o topo da tela, 27/11/2026) e, do `md` para cima, `fade` — a borda das folhas, sem borrão: em repouso não pinta, e rolada acende a placa de `--background` a 95% com o degradê de 56px (`@utility top-bar-fade`). **`surface="edge"`** é a borda
  do iOS: sem tinta chapada nem fio, três camadas de borrão (4, 12 e 24px)
  que crescem em direção à borda e acabam 24px abaixo da barra; a barra em si
  não pode ter `backdrop-filter` nem fundo translúcido (viraria a raiz do
  borrão das camadas). **`TopBarAction`** (`plate`: o vidro da busca do cabeçalho — a tinta
  flutuante e o anel, como o botão de recolher —, com o realce em
  `--sidebar-accent`, sem sombra, em todo tamanho — no telefone a lupa, o sino e
  o voltar são os mesmos círculos de vidro do desktop, rodada 329, mas na tinta e
  no anel da `BottomBar` (`--bottom-bar-surface`, anel a 15%; rodada 352); o
  sino do app a veste). **`TopBarActionSwap`** (`swapKey`) é o vidro que fica e o miolo que
  troca: o sino ↔ voltar do telefone afunda na mola e o ícone de antes sai no
  desfoque enquanto o novo entra (`quadroDaTroca`); o vidro é dele (a
  `TopBarAction` de dentro não pinta o seu, e o realce é o do vidro), montar
  não anima, o miolo que saiu fica inerte e entrega o foco, interromper segue
  sem pular, e movimento reduzido troca na hora (rodada 349); no gesto os dois
  miolos estão montados, e um ref passado ao filho tolera duas instâncias (o
  `filtroRef` do cabeçalho é um ref de função que só zera o próprio nó);
  **`TopBarActionGroup`** (ações `plate` numa cápsula só: um vidro no grupo, com o anel nele, e
  cada ação num círculo, com o realce em círculo nos dois apontadores, no
  telefone e no desktop — 09/11/2026; no telefone a lupa e o filtro da tela
  colam, rodada 334; o grupo vai de um a dois filhos (`[lupa | filtro]`):
  entrar o segundo faz o vidro
  esticar da lupa até a cápsula, como os itens da barra do iOS 26 — um vidro
  só, o do grupo (dois vidros lado a lado mostravam a emenda dos borrões), com
  a lupa e o filtro transparentes por dentro, o anel no `::after`, o calendário
  acendendo do desfoque, na mola `BALANCO` com o balanço à vista nos dois
  sentidos — e `trailingKey` troca o miolo com os dois presentes — rodadas
  349 e 351; **`TopBarActionGroup end`** é a ação parada da ponta direita,
  depois do segundo, no mesmo vidro e fora do esticar, que esmaece ao sair: o
  ⋯ do detalhe da categoria, que a rota declara inerte, `mobileHeaderMenuFor`,
  até a tela o publicar, `usePageChromeMenu`; **a cápsula leva no máximo duas
  ações**: com o ⋯ e o filtro a lupa sai e fica `[filtro | ⋯]`, e a caixa do
  título segue `inset-x-28`: **o que mora no centro da barra fica no centro da barra inteira, nunca no espaço que sobra**, e no hero o valor some quando não cabe ao lado do nome, 27/11/2026) — a busca compacta
  do app, quando a pessoa escolhe "Botão" em Configurações › Aparência
  (`useBuscaDoCabecalho`, neste aparelho, como o tema; "Barra", a pílula do
  centro, é o padrão) — **nenhuma tela escreve
  o `span` da contagem nem embrulha um botão da barra num `Tooltip` à mão**;
  `TopBarSearch` (⌘K e `/`; no app, sem `glow` (o brilho da marca saiu da busca do app; a opção fica na peça) e com `plate` — o vidro do campo do `CommandDialog`, a superfície `plate` da busca — e `collapse="lg"`; abaixo do `lg` o app esconde a pílula e mostra a mesma lupa colada ao sino do modo "Botão", nunca uma lupa solta; centrada numa coluna `max-w-xs` (320 até 1279px; `xl:max-w-sm`, 384 a partir de 1280) entre pontas de peso igual), `TopBarProgress`, `TopBarSkeleton`. **Uma árvore
  só**: as pontas aceitam `phone` — **nenhuma barra escreve duas árvores com
  `md:hidden` e `hidden md:contents`**. `hideOnScroll`.
- **`BottomBar`**: a forma do `Tabs floating`, no tom próprio (rodada 340): a
  pílula em `--bottom-bar-surface` (a receita translúcida dos menus,
  `bottomBarTintClassName`), um degrau fora do `--card` — o `--popover` empata
  com ele nos dois temas e a barra sumia sobre um cartão —, com o anel a 15% e a
  `shadow-lg` do botão de ação; a tecla em `--bottom-bar-marker`, um degrau além
  na direção do `--muted`, com `shadow-xs`; nome e ícone na tinta cheia
  (`text-foreground`) em todas as abas — a ativa muda só a tecla por trás e o
  ícone sólido (rodada 343); 64 de altura com ou sem
  rótulo e 20 de lateral e de pé, a tab bar do iOS 26 (rodada 341); com `labels` cada aba parte da coluna igual e nunca fica menor que o
  nome; o marcador viaja (`useMarcador`); `labels="active"`;
  `BottomBarAction` (nome obrigatório), `BottomBarSkeleton`,
  `count`/`countLabel`; aba sem `href` é `<button aria-pressed>`; arraste pela
  pílula; `accessory` é o `bottomAccessory` do iOS 26 — centrado a 8px acima da
  barra, some vazio (`empty:hidden`) e afunda junto (rodada 348); tocar na ativa sobe ao topo **só na própria rota** (o `aria-current`
  também é só dela) — ativa numa tela da pilha, o link volta à raiz da aba;
  `hideOnScroll`. **No app instalado do iOS a
  barra se ancora no topo com `100lvh`** (rodada 344): lá o `bottom: 0` de um `fixed`
  segue o documento, e com a página sem rolagem (carregando) caía no pé do `<html>`,
  62pt acima do pé da tela. **A aba que não cabe com
  folga sai para a página Você** (rodada 342, no `MobileBottomNav`): cada aba pede o
  nome + 16 (medido no canvas, nunca guardado do DOM: no app instalado do iOS
  a primeira medida vem antes do CSS), nunca menos de 44; sai do fim pelo `quemSai`, a primeira e a "Você"
  ficam, e quem saiu entra no topo do grupo "Carteira" da página `/me`: a barra
  publica os `href` num armazém de módulo (`layout/abas-fora.ts`,
  `publicarAbasFora` / `useAbasFora` sobre `useSyncExternalStore`; no desktop, com a
  barra em `md:hidden` e largura 0, nada é publicado, e ao desmontar ela publica
  `[]`) e a página os lê. **A quarta aba é `BottomBarTab href="/me"
  label="Você"`** com `media={<VoceAvatar size="xs" />}` (`layout/voce-avatar.tsx`:
  a foto ou as iniciais no tom de `identityToneFor`; com o perfil a caminho, o
  círculo neutro `bg-muted`, **nunca esqueleto**). Ela fica ativa em `/me` e em
  toda tela que a página lista, subrotas incluídas (`isVoceTabActive`, em
  `config/mobile-navigation.ts`, onde também moram `getVoceGroups` e
  `voceBackHref`). **A página `/me`** é a identidade centrada (avatar 56 com o lápis, que abre o Editar perfil; nome, e-mail
  e o `SeloDeMembro` com "Membro desde") e três seções com título (`PageSection`), cada uma num `Card
  padding="none"` de `ItemGroup variant="divided"`: **Carteira** (as abas que saíram
  da barra, depois Cartões, Contas a pagar, Assinaturas, Projetos, Membros e
  convidados), **Neste celular** (`NesteCelularGrupo`, `#no-celular`: tema, lançamento
  inteligente, instalar o app; no telefone isso não existe em Configurações; com aparelho vira a linha "Lançar pelo iPhone"; sem aparelho, o cartão "Lançar pelo iPhone" e, no navegador do iPhone, o convite "Instale o app" (no lugar da linha "Instalar o app") formam uma seção própria abaixo, com os subtítulos "Lançar pelo iPhone" e "App no iPhone"; `lancarNaVoce`) e **Conta**
  (Planos e pagamentos, IAs conectadas — até a primeira IA o cartão de conectar é a seção própria "Inteligência artificial", acima de Conta, e depois vira a linha; `iaNaVoce` —, Preferências de notificação e, por último, Política de privacidade — `/settings/privacidade`, dentro do app; o Cofre aberto saiu, e exportar os dados mora só em Excluir conta; **Configurações não existe no telefone**: abaixo de 768px `/settings` faz `replace` para `/me`, e as quatro rotas `/settings/lancar-pelo-iphone`, `/settings/privacidade`, `/settings/ias` e `/settings/notificacoes` mostram cada seção sozinha, com voltar a Você e a aba Você acesa — `ROTAS_DE_VOCE_EM_SETTINGS`). As linhas dos grupos Carteira e Conta são `Item variant="flush" interactive asChild`
  iguais (ícone de 20, texto 16 no toque, mínimo de 48, `Badge` Beta, `ItemChevron`);
  as de Neste celular não são links: Tema e Sincronização são `Item` sem `asChild`, e
  Lançamento inteligente leva o ícone solto, como o Tema, e só Instalar o app fica com o ícone do app em 36.
  O **Sair** fica abaixo do cartão de Conta, sem moldura (não é linha da lista), em vermelho, com o `AlertDialog` "Sair da conta?",
  porque sair limpa a fila offline; o `signOut` só limpa quando o Supabase saiu de
  verdade (sem rede, o diálogo fica aberto com o erro); o Sair do menu do usuário do desktop continua,
  sem confirmação (erro em toast). No desktop nada
  leva a `/me`, mas aberta a 768px ou mais ela mostra os grupos com título e o Sair, sem
  Neste celular.
- **`PageHeader`** (cliente, **sem régua**): no telefone as ações com ícone
  viram quadradas; a linha do título é o eixo. Com `collapse` é o título grande do
  iOS: 34 no telefone, qualquer que seja o degrau, 8px mais perto da barra, e
  entra nela subindo 6px, do desfoque (rodada 357). `PageHeaderMedia`,
  `PageHeaderStat` (**nenhuma tela escreve `dt`/`dd` à mão**), `PageHeaderNav`,
  `PageHeaderSkeleton` (`back`, `media` e `actions` por forma: `icon`, `sm` 112, `md` 160, `lg` 216 — o osso tem a largura do botão real, 25/11/2026); `collapse`, `PageHeaderActions overflow="menu"`, o
  voltar pelo histórico (`history={false}`; ligá-lo no `app-header` é mudança
  de jornada), `PageHeaderTitle truncate`. No desktop, o `back` e a `media` do `PageHeaderTitleRow` sobem com o título para a barra (`[‹] [mídia a 24] nome`; o voltar inerte até subir), e no telefone não. O telefone dele é um primeiro
  desenho. **`phone="hero"`** (rodada 416, 26/11/2026): abaixo do `md` o topo centrado da gaveta do
  lançamento — a `media` no degrau `2xl` (44, a peça força o tamanho pelo `page-header-media`) sobre o
  nome, que veste o título da folha (`font-heading` 16, `font-medium`, e não a serifa do `collapse`), e
  a **`PageHeaderHero`** embaixo (`md:hidden`, o `MoneyDisplay` e a legenda que a tela passa;
  `trailing` é o valor curto); o `back` e o `PageHeaderActions` somem no telefone (moram na barra), e
  o `<header>` leva `data-phone="hero"`. O hero sobe à barra mesmo sem `collapse`, publicando
  `form: "hero"` e o `trailing` na loja do `PageTitleDock`: o `TopBarPageTitle` mostra então
  `[mídia 24] nome [valor]` **também no telefone**, com o nome cortando em "…" e a mídia e o valor
  inteiros; do `md` para cima o valor não sobe (o dado mora na faixa da tela). É a exceção nomeada à
  subpágina sem título no telefone.
- **`PageSection`**: **a ação não declara `size`** (nenhuma tela escreve `h-8
  text-xs pointer-coarse:h-10` num botão de seção). `reveal` (desligado por
  padrão), `PageSectionTitle icon count`, `PageSectionLink`,
  `PageSectionMeta`, `PageSectionFooter`, `PageSectionSkeleton`. A seção é uma
  região nomeada pelo título, e **o nível é da profundidade** (sem `asChild`).
  `collapsible`, `sticky` (`useStickyBar`).
- **`SplitShell`**: container query de 48rem (`@3xl/split-shell:`,
  `@max-3xl/split-shell:`); `side`, `ratio`, `back`, `footer`;
  `SplitShellAside` — **nenhuma tela escreve `brand-field rounded-2xl m-4` nem
  o `env(safe-area-inset-top)` do campo**; `SplitShellFooter`,
  `SplitShellBack`, `SplitShellSkeleton`; `asideMobile`, `step`, `media` (o
  ícone de status acima do título). **`SplitShellRoot` + `SplitShellMain`**
  são as duas metades: o Root (contexto, grade, áreas seguras, o campo) mora
  no layout de rota e segura o campo montado (no app, o `AuthFrame` do layout
  de `(auth)`); cada página escreve só a Main (a
  coluna, dona do foco do `step`, que lê o `asideMobile` do Root). O
  `SplitShell` é a Main dentro do Root, com a mesma API.
- **`Stepper`**: com `value` + `onValueChange` o item deriva o estado —
  **nenhuma tela escreve `estadoDe(i, atual)`** —; no modo interativo todo item
  é `button`. `variant="bar"`, `orientation="responsive"`, `StepperContent`,
  `StepperActions`, `StepperPrevious`, `StepperNext` (`onNext` com `Promise`;
  `false` não avança). O `DialogSteps` é à parte.

#### Divulgação

- **`Accordion` e `Collapsible` dividem a régua**
  [`lib/disclosure-classes`](src/lib/disclosure-classes.ts). A linha tem piso 32
  (`md` 32, `lg` 36, `xl` 40) em `min-h`, nunca `h`; **um marcador que gira**;
  **o realce não troca o fundo** — o rótulo sublinha (nunca a linha) e o
  marcador se desloca por `--disclosure-nudge`; o anel de foco é interno
  (`inset-ring-3`). Abre numa mola (`disclosure-reveal`) e **fecha em curva**.
  Nenhum envelope declara como altura a medida que ele produz.
  `accordion-versions.test.ts` e `escadas.test.ts`.
- **`Accordion`**: `variant` `plain` | `contained` | `separated` (**não entra
  num `Card`**), `size`, `markerSide`; `AccordionTrigger` `trailing` (prop),
  `icon`, `description`; `AccordionContent findable`; `AccordionToggleAll`.
- **`Collapsible`**: `CollapsibleRow` — **nenhuma tela escreve a linha à mão**; `underline={false}` tira o sublinhado do rótulo (o "Limite do mês" do formulário de categoria);
  `variant="card"`; `CollapsibleLabel`; `findable`; `peek` (a espiada; a altura
  é inline, por `useEspiada`).

#### A dissolução

- Recebem: `Command`, `ScrollArea`, `FormPickerPopover`, `Sidebar`, `Table`
  (eixo X), os menus, o `Select`, o `DialogBody` e o meio da gaveta. Fora: o
  `DropdownMenu variant="panel"` e o `PopoverContent` (componha um `ScrollArea`
  dentro).
- **As tiras de superfície não têm fio nem tinta** (`CardToolbar`, `CardFooter`,
  `CardNote`, `PopoverHeader`, `PopoverFooter`, `DropdownMenuHeader`, as do
  `Dialog` e da folha); separa o respiro (`--card-strip-py`). Têm fio só os
  separadores de itens repetidos, as molduras, `TableHeader`/`TableFooter` e o
  slot `header` do painel do `DropdownMenu`. **A regra `J` do auditor** acusa fio
  mais tinta numa tira (exceção nomeada: o `PreviewCode`).
- Nos dropdowns, **a seta de "tem mais"** (`ScrollFadeArrows` com
  `useScrollFade({ arrows: true })`): indicação, sem altura nem clique,
  `aria-hidden`.
- **Uma cabeça que gruda dentro do rolável** (`data-scroll-fade-head`; o
  `ItemGroupLabel sticky` a declara) recolhe só a dissolução de cima
  (`--scroll-fade-top-max: 0px`, por `:has`): ela já é a borda, e a máscara a
  apagaria. A de baixo continua. Não é a faixa (`--scroll-fade-band-h`), que mora
  fora do rolável.
- **Invariantes da primitiva**: `data-scroll-fade` não alimenta layout; **o
  elemento mascarado não desenha nada**; **todo `-` binário num `calc()`
  arbitrário se escreve `_-_`**; nenhuma faixa pinta (quem esconde é a rampa);
  `--scroll-fade-h` (44px) por ponta, curva sigmoide, piso 0,06, zona que cresce
  com a rolagem; `--scroll-fade-foot-h` depende da presença da faixa, **nunca da
  rolagem**; o `scroll-pb` conta a zona inteira; `--scroll-fade-bottom-y` guarda
  o cruzamento; **a rampa é um gradiente só, nunca duas máscaras compostas**;
  **um filho de rolável com dissolução não se desloca ao abrir** — transformado,
  ele conta como transbordo (o `rise` de 4px acendia a seta e a dissolução no
  painel da conta, que não rola). Toda faixa que nasce dentro de um rolável
  surge do desfoque no lugar (`menu-content-in`, preenchimento `backwards`): a
  `overlay-cascade`, a `command-reveal`, a `menubar-reveal`, as faixas do
  `popover-sprout` e do `hover-card-unveil` e o rodapé do `DatePicker`. Recuo
  do fim maior que a subida não é garantia: some quando alguém troca o recuo.
  `overlay-motion.test.ts`.

#### Gráficos

- **`Chart` — a marca não entra no dado**: área, linha, barras, rosca, faísca,
  `ChartSplit`, `ChartRadial`, `ChartHeatmap` (intensidade é dinheiro, em
  `oklab`), `ChartRadar`, `ChartWaterfall`, `ChartBarList` (`role="figure"`).
  **Arco-íris sob série é proibido**; a marca encosta pelo `Card
  variant="brand"`. O cabeçalho é composição de `Card`.
- **Gráfico que recebe ação é `role="group"`** (`interactive`), nunca `img`. O
  ponto da linha tem `fill`. **Nenhuma tela monta tooltip à mão nem usa
  `ResponsiveContainer` cru**; `ChartTooltipContent` sem `format` escreve
  número. `chart-versions.test.ts`.
- **`ChartSparkline reference`** é a linha tracejada da média, em `--color-muted-foreground`, atrás da série (zero ou ausente não desenha; `bars` ignora). A faísca de Categorias pinta na cor da categoria — **a cor que o ladrilho desenha**, `tileVividColor(tileColorFor(cor))`, e nunca a parada crua da paleta (decisão do dono, 21/11/2026; vale para todo gráfico da categoria e para o `Progress fillColor` das parcelas), a exceção do dono à cor da pessoa só no ladrilho: só traço, área, **o destaque de barra** (`ChartBars selectedColor`, com as outras em `--muted`; o resumo da categoria, 21/11/2026) **e a célula de calor** (`ChartHeatStrip color`, o "Dias da semana" do resumo, 21/11/2026), nunca sob texto. `bleed` zera a margem interna, para a faísca encostar nas bordas (o pé do cartão de categoria, 19/11/2026). Sem `tooltip`, a faísca não acende o ponto sob o cursor (`activeDot`), 20/11/2026. `band` limita a linha à faixa de cima (a fração da altura), e a área cheia fica embaixo (o pé do cartão de categoria, 20/11/2026).
- **`ChartHeatStrip`** (21/11/2026) é a fileira de calor: N células iguais (`aspect-square` até 48px, `rounded-lg`: no cartão estreito a célula desce a ~18px, e o `rounded-row` a deixava redonda) na `color` com a intensidade do valor sobre o maior (`color-mix(in oklab, <color> <pct>%, transparent)`, piso de 12%, o maior a 100%), o zerado só tracejado em `--border`, o nome embaixo e fora da célula; a dica é a enxuta (`variant="single"`, com o `share` virando "N% do total"), só no cursor (no telefone o toque não abre), e o nome acessível lista as células. O "Dias da semana" do resumo da categoria a usa, sob os dois números (dias úteis × fim de semana, `diasUteisEFimDeSemana`). O calendário de semanas continua o `ChartHeatmap`.
- **`ChartStrip`** (21/11/2026) é a fileira de concentração: um bloco por item, na ordem dada (da maior para a menor), 28px de altura, 2px de vão, `rounded-sm` e a largura do valor (`flex-grow`, piso de 2px); as `highlight` primeiras na `color` (a da categoria) e as outras em `--muted`; a dica enxuta por bloco (`labelText` recebe o `nameKey`), só no cursor (no telefone o toque não abre), dentro da largura da fileira; o nome acessível é o `label` inteiro, sem a lista. O "Tamanho das compras" do resumo da categoria a usa (`concentracaoDasCompras`: "N de M compras fizeram 80% do mês", e acima de 40 as menores viram "outras M compras"); as barras por faixa de valor saíram.
- **`ChartSplitCompare`** (22/11/2026) são as barras comparadas: várias linhas divididas na mesma escala (a maior soma a 100%, as outras proporcionais), o "seu normal × este mês" do detalhe da categoria. Cada linha tem `label`, `variant` (`solid` | `ghost`) e `segments` (`key`, `value`, `text`, `shortText`, `color`, `ink`). O `solid` pinta cada pedaço na cor do `config` ou na `color` (a da categoria), com a tinta `--identity-foreground` do ladrilho vivo (`ink` troca; sobre `--muted-foreground`, `var(--card)`); o `ghost` é a referência listrada em `--muted` (`repeating-linear-gradient` a 135°), com o texto em `--muted-foreground`. Pedaço de 32px (`size="md"`), 48px (`size="lg"`, o cartão ao lado de um gráfico mais alto) ou 56px (`size="xl"`), `rounded-row` no `md` e `rounded-row-lg` no `lg` e no `xl` (24/11/2026), 2px de vão. O `text` de dentro cai para o `shortText`, ou some, quando não cabe: quem mede é um `ResizeObserver` por pedaço (`chartSplitCompareFit`), porque container query não mede texto. O rótulo mora numa coluna `auto` dividida pelas linhas (subgrid) e sobe acima da barra abaixo de 18rem da peça (`@container/chart-split-compare`); `labelPosition="top"` (24/11/2026) o põe sempre acima. Pedaço de valor 0 não se desenha; o nome acessível lista cada linha com a soma e os pedaços. **Sem arco-íris**: a barra leva texto.
- **Média, maior mês e mês parcial** (21/11/2026): `ChartReferenceLine label` escreve o nome da linha logo acima dela, à esquerda, sem caixa; `ChartReferenceDot` é o ponto vazado de 4px (`tone` `neutral` | `series`, `color`) com o rótulo 10px acima, na tinta do texto (a `ChartArea` sem eixo Y abre 20px no topo para ele caber), que termina no ponto a menos de 60px da borda direita; `ChartBars valueLabels="selected"` escreve só o valor da barra `selected`; `ChartBars partial` desenha os `x` da lista só com o contorno tracejado (`4 3`) em `--muted-foreground`, ainda no tooltip e no foco; `ChartBars barMax` limita a largura da barra (o "Mês a mês" usa 56), e o rótulo do `"selected"` sai por extenso, com margem lateral para não cortar na borda.
- **A dica de uma série é enxuta, sozinha** (`ChartTooltipContent variant="single"`, 21/11/2026): área, linha e barras com uma série só mostram o rótulo miúdo em cima e o valor em `text-base` embaixo, sem marcador nem nome; embaixo, a comparação, com as partes juntas por " · ": `tooltipReference` ("+21% vs média", no tom do veredito por `better`, `-muted-foreground` de `warning`/`success`; referência zero não compara) e `delta` ("+10% vs agosto", neutro). `tooltipLabel` troca o rótulo do eixo (o cabeçalho sai com a inicial maiúscula). Em área e linha a dica fica presa no topo (`position={{ y: 0 }}`). Duas séries seguem a dica de sempre. O resumo da categoria usa nos meses.
- **O ritmo no `ChartLine`** (21/11/2026): `band` (`{ dataKey, color }`, pares `[baixo, alto]` ou `null`) é a faixa entre séries, atrás das linhas a 14%; `ghost` é o previsto, tracejado `3 4` a 60%; os dois ficam fora da dica e da legenda, e a dica de duas séries ou mais lista só as chaves do `config`. `xTicks` (linha, área, barras verticais) escolhe os valores do eixo X. `ChartReferenceDot` ganha `labelPosition` (`top` | `bottom`, 16px abaixo), `labelAlign` (`middle` | `end`) e `hollow` (`false` é o ponto cheio com o anel da superfície) e `labelTone` (`foreground` | `series`, o rótulo na cor do ponto: o "previsto"); `ChartAnnotation labelPosition="bottom"` escreve no pé da área. A linha sem eixo Y abre 20px no topo e recua o X, como a área.
- **A dica de várias séries** (21/11/2026): a padrão tem o respiro da enxuta (`gap-2 px-3.5 py-2.5`, linhas a 8px), o valor da primeira série em `text-foreground` e o das outras em `text-muted-foreground`. No `ChartLine` com duas séries ou mais a amostra é o **traço** (`indicator="stroke"`: 14px por 2px na cor da série, tracejado `4 3` na série `dashed`). `tooltipDifference` (`{ better, label }`) soma o rodapé "diferença" (a primeira menos a segunda, `currencyBRL` com sinal, no tom de `tomDaReferencia`; zero é "igual", e sem os dois números ou com os dois zero não aparece) e prende a dica no topo (`position={{ y: 0 }}`). Onde a primeira série é vazia, o `ghost` (com `label`, "previsto") entra no lugar dela na dica, com o traço pontilhado `2 3` e o valor a 75%, e a diferença sai dele (`filterNull={!ghost}`). O Ritmo do mês usa.
- **`yAxis={false}`** (área, linha, barras) tira a régua de valor no cartão pequeno; o valor fica no tooltip. Na área e na linha sem régua, no telefone o teto é o maior valor (`[0, "dataMax"]`), e não a dezena redonda do `auto`: a curva usa a altura toda do cartão (27/11/2026). **`grid={false}`** (área, linha, barras) tira as linhas pontilhadas do fundo; o resumo da categoria usa nos seus gráficos (21/11/2026). Na linha, o `marker="last"` pula a série tracejada. A `legend="list"` da rosca vai ao lado do anel pela largura do cartão (`@2xs/chart-donut`), não da janela, e abaixo de 20rem tira o valor da linha.
- **A rosca da forma de pagamento** (21/11/2026): `legendDetail` (só com `legend="list"`) escreve, embaixo do nome, a linha de detalhe em `text-muted-foreground` ("R$ 1.360 · +312"), e a coluna do valor sai (o % fica); nome e detalhe são par de identidade, sem `gap`. `rounded` é a rosca de pontas arredondadas: `paddingAngle` 3 (0 com uma fatia só, senão o anel abre), `cornerRadius` 4 e sem o traço de superfície. A rosca segue no "Como foi pago" de uma forma só.
- **A barra dividida do "Como foi pago"** (21/11/2026): `ChartSplit labels="none"` é só a barra (sem rótulos nem legenda; o nome acessível segue com o resumo), para quem lista as partes logo abaixo; a lista marca cada parte com `ChartSwatch` (o ponto de 8px da legenda, que a `ChartLegendContent` também usa) e tira o % de `splitPercents`, o arredondamento da barra. O cartão de duas formas ou mais do detalhe da categoria usa.
- **No telefone o gráfico não responde ao toque** (decisão do dono, 27/11/2026): abaixo de 768px (`useIsMobile`) nenhum gráfico abre dica, acende ponto nem apaga as outras barras — o dedo que rolava a página passava pelo gráfico e o acendia. Os sete do Recharts fazem `tooltip = tooltip && !noTelefone`; o `ChartHeatStrip`, o `ChartStrip` e o `ChartHeatmap` ignoram o toque. As camadas `tabindex="-1"` do Recharts 3 não desenham o retângulo de foco do navegador ao clique (`[&_g[tabindex='-1']]:outline-none`). O teclado e o cursor seguem iguais. `chart-design.test.ts`.
- **O desenho**: a ponta da barra é 8px (`CHART_BAR_TIP`); o hover apaga as
  outras a 45% (`CHART_HOVER_DIM_OPACITY`), sem retângulo atrás.
  `chart-design.test.ts`.
- **O movimento é o do Recharts, ao montar** (`isAnimationActive` `"auto"`) —
  **sem `IntersectionObserver` nem fases**: entrada em `CHART_ENTER_MS`
  (`--duration-spring`), troca em `CHART_UPDATE_MS` (`--duration-slow`), curva
  `--ease-out` no dado. As peças HTML (mapa de calor, listas, divisão) entram
  por `@starting-style`. `chart-motion.test.ts`.
  - **Exceção nomeada: no `Showcase`, o gráfico monta só com o palco visível**
    (`useShowcase().active`), para não nascer com largura 0 no telefone, onde o
    aside é `display: none`; até lá o `ChartSkeleton` parado guarda o lugar. O
    movimento continua o do Recharts.

#### Carrossel e apresentação

- **`Carousel` — um motor só**: cada versão é prop ou peça (`effect`,
  `autoplay`, `loop`, `bleed`, `layout="accordion"`, `until`, `snap="free"`,
  `selectOnClick`, `wheel`, e as peças `CarouselToolbar`, `CarouselCaption`,
  `CarouselPlayPause`, `CarouselSteps`, `CarouselThumbs`, `CarouselMore`,
  `CarouselSkeleton`, `CarouselStatus`, `CarouselFullscreen`). Os efeitos só
  leem variável. **Autoplay só em conteúdo editorial, nunca sobre dado da
  pessoa**, com `CarouselPlayPause` obrigatório. Tinta sobre foto é
  `--scrim-foreground`. **Dê `aria-label` a todo carrossel.** **No toque os pontos (`CarouselDots`) só indicam** (27/11/2026): sem toque e sem alvo de 44, a 8px um do outro; quem troca de item é o arraste e as setas.
  `carousel-versions.test.ts`.
- **`Onboarding`**: `OnboardingDialog` (um índice só, o do `Carousel`),
  `OnboardingChecklist` (o `done` é da tela), `OnboardingCard` (`brand` |
  `beam` | `contrast`), `OnboardingTour` (o clique cai no botão real; um passo
  `advanceOn: "target"` **não se pula**; camada `--z-popover` + 1) e
  `OnboardingHotspot`; `storageKey` guarda o progresso.
  `onboarding-versions.test.ts`.
- **`DeviceFrame`** (Átomo, rodada 255): navegador, tablet ou celular
  desenhado só com tokens (`form`), com a mini UI de verdade dentro — sem
  `<img>`. **Uma moldura só, que muda de forma**: a projeção do `motion` anima
  a caixa na `MOLA_PALCO_LAYOUT` (nunca `scale()`), a barra de endereço (`url`, breadcrumb e nunca
  domínio) vira a ilha, o trilho (`nav`) vira a barra de abas e a moldura gira
  0 → ∓6° → 0 numa curva de 0,65s (`turn`; o `motion` 13 recusa mola de três
  quadros). O raio sai de sondas (`rounded-surface`, `rounded-modal`,
  `concentric`) lidas por `getComputedStyle` e vai a `style.borderRadius` em
  px, animado na `MOLA_PALCO` — com o raio só na classe o canto vira elipse no
  voo. Dentro de
  `[data-slot=showcase-hero]` preenche o herói (a `@utility showcase-stage`
  mede); fora, tem caixa própria por forma. `notification` (a ilha vira cartão
  no celular), `onSettled`, `useDeviceFrame()`, `DeviceFrameSkeleton`.
  **Bolinhas neutras** (`bg-foreground/15`), tinta declarada em toda superfície
  (`text-foreground`), `--device-bezel`/`--device-bezel-edge` na moldura,
  `transition-none` nas caixas projetadas (o bloco global de movimento reduzido
  transicionaria o `aspect-ratio`). `device-frame-versions.test.ts`.
- **`PresenceCursor`** (Átomo, rodada 256): o ponteiro de outra pessoa — a
  seta **desenhada** (exceção em `DRAWN_SVG_FILES`, D9: a ponta é a posição)
  e a pílula do nome, `rounded-full rounded-tl-xs`, com o anel
  `ring-1 ring-identity-foreground/15` (a forma no ponto claro do campo, a
  mesma tinta da seta nos dois temas) e o teto
  `max-w-40 truncate`. `tone` 1–6 veste a
  `@utility identity-N` (tabela por extenso): a pílula pinta
  `--identity-surface` com `text-identity-foreground` e a seta, a mesma
  superfície contornada na tinta — **nenhuma cor crua**. `at` é a ponta em px
  no pai posicionado e anda pela projeção (`layout="position"`, `MOLA`);
  `from` entra da borda do pai ao montar (trocá-lo refaz a entrada; `end` e
  `start` são físicos); `pressed` encolhe a 85% e volta na
  mola. `aria-hidden` e `pointer-events-none`: é decorativo, sem esqueleto.
  Movimento reduzido: aparece já pousado e troca de ponto sem deslocamento.
  **Exceção D2: a pílula do `PresenceCursor` pode pousar sobre o
  `brand-field` porque é superfície opaca com tinta medida** (7,44 a 8,95:1,
  `scripts/identity-contrast.mjs`). `presence-cursor-versions.test.ts`.
- **`Showcase`** (Organismo, rodada 258): o palco decorativo onde o app se
  apresenta sozinho. `ShowcaseStage` é **`inert` e `aria-hidden`**, declara
  `data-opaque` (o vidro de dentro vira placa), é o container `showcase`
  (`size`, pela `@utility showcase-stage`), `perspective-distant`, e embrulha
  `MotionConfig reducedMotion="user"` e `LayoutGroup`; `useShowcase()` dá
  `active` (`useInView`: falso com o aside `display: none` no telefone),
  `settled` e `anchorRect(id)`. As peças: `ShowcaseHero form` (o
  `DeviceFrame` a 52% da altura, centrado por layout; com a legenda, no meio da
  faixa entre 14% e 5,75rem do pé, e o celular deslocado à esquerda por
  `margin-inline-end`), `ShowcaseScatter clear`
  + `ShowcaseScatterItem slot itemKey` (os **12 lugares de `SHOWCASE_SLOTS`**,
  com `edge` publicado em `data-edge` e `delay`; **um pouso por forma** (`at`):
  o cartão anda por `left`/`top` até onde a forma deixa espaço, ou sai pela
  borda com `data-away` — a tabela é medida nos campos de 1024×700 a
  1920×1080: nada cobre a legenda nem a zona da marca, cruzamento ≤12%, os de
  perto ≤8% do herói, selo e nome do autor inteiros, legenda a ≥16px; **só a
  borda direita corta um cartão** — no celular a colagem é uma coluna à
  direita; a inclinação e o respiro no de dentro),
  `ShowcaseFloat anchor` (com `hero-top` e `hero-bottom`; um chip nunca pousa
  sobre texto da mini UI),
  `ShowcaseFlight layoutId active` (o fantasma opaco e **sem texto**; o
  conteúdo aparece aos 450ms; ele e o `ShowcasePiece` andam na
  `MOLA_PALCO_LAYOUT`, a da moldura), `ShowcasePiece`, `ShowcaseSwap`,
  `ShowcaseCursor` (mede a âncora pelo lugar de layout, `offsetParent`, depois
  do repouso e a cada `ResizeObserver`; `open` é a presença, sai em 150ms — quem
  o usa não importa `motion`), `ShowcaseDots`, `ShowcaseCaption`
  (`Card elevated` no pé, sans) e `ShowcaseSkeleton`. **Os níveis são do
  palco**: XS < 28rem 3 cartões, S 6, M 9, L ≥ 48rem 12; `showcase-short`
  esconde s5, s6 e s9. **O palco estreito** (< 24rem, as janelas de 768–880px
  com o aside à vista): o navegador vai a 6/5, o tablet a 2/3 (`135cqw`), o
  celular centra (só com 56rem de altura ou mais), e o lugar de borda `start`
  tem piso de 6,5rem à esquerda. **Profundidade é sombra e ordem — nunca
  `blur`, `opacity-` nem `scale-` nos itens.** **A paralaxe (`parallax`) mora só no
  aside**: o ouvinte é do pai não inerte do palco, só `ehCursor` com
  `(hover: hover)`, desligado sob `deDedo`, movimento reduzido ou `active`
  falso, congelado em 0 fora do repouso, sem rAF nem `setState` por evento —
  **um `pointermove` em `document` continua exclusivo do brilho da marca**.
  `showcase-versions.test.ts`.
- **`Seal`** (Átomo, rodada 361): o selo de metal holográfico de um marco da
  pessoa — o anel gravado (`ring`, uma volta, por `textPath`), os fios
  concêntricos e um `icon` no miolo, em `currentColor` da tinta `--seal-ink`.
  **40px na linha** (botão, alvo de 48 pelo `::after` no toque) e **abre
  grande** num diálogo do Radix sobre o `--scrim`, com o `label` como título:
  ele é o nome acessível e a única leitura (o anel é textura). `tone` `silver`
  (padrão) | `gold`. **O metal é físico, não tema**: as paradas moram nas
  `@utility seal-silver`/`seal-gold`, iguais nos dois temas. **Exceção nomeada
  ao arco-íris sob texto**: o holográfico (`@utility seal-holo`) usa as paradas
  da marca, com o volume em `--seal-holo-opacity` e só sob o ponteiro; o selo
  conta como **a peça de marca da tela**. Inclina até 18° com o cursor
  (`ehCursor`, variáveis no nó, sem render por evento), balança parado
  (`seal-sway`), e aberto inclina com o giroscópio (permissão pedida no toque
  que abre) e dá uma volta por toque. Movimento reduzido: sem balanço nem
  volta. `SealSkeleton` é o círculo de 40. A Você o usa no lugar de
  "Membro desde" (só nela: a página Minha conta acabou). `seal-versions.test.ts`.
- **`QrCode`** (Molécula, rodada 355): o código que leva de uma tela a outro
  aparelho, desenhado em SVG com tokens (`uqr`, correção `M`, sem borda; os
  módulos escuros são **um `<path>` por diagonal**). **A placa é clara nos dois
  temas** (`bg-background` no claro, `bg-foreground` no escuro, a tinta do
  módulo no par oposto por `currentColor`): decisão do dono e a polaridade do
  padrão do código; o `BarcodeDetector` do Chromium decodificou o caminho do
  código desenhado num canvas, e a câmera de telefone não foi medida. **A margem
  é a placa**, `p-3.5` (14px, 100px de área: 3,03px por módulo no link de 33
  módulos da demo, 4,6 módulos de margem; 4,06 com 29) — não reduza.
  **`label` é obrigatório**: nomeia o link para o leitor de tela. **O link só
  abre no toque**: no cursor o `<a>` é `pointer-events-none`
  (`pointer-coarse:pointer-events-auto`), e `Tab` e Enter ainda o alcançam.
  **`link={false}`** (padrão `true`) desenha a mesma figura como `role="img"`,
  sem o `<a>`: é o que Configurações usa, onde o link apontaria para a própria
  tela. O anel de foco do link é `ring-current/45` (o `--ring` tem a cor da
  placa no escuro). 128px, **sem escada**.
  `QrCodeCopy` é a peça solta que copia o link: **confirma no próprio botão**
  (tique, "Copiado", largura em `MOLA`), inclusive a recusa ("Não deu para
  copiar"), sem dica. `onCopied` só corre com a cópia feita, e a tela soma 1 ao
  `wave` do `QrCode`, que toca **a onda** (cada diagonal esmaece a 12% e volta
  em 300ms, 13ms depois da anterior, do canto de baixo à esquerda; rodada
  356). A troca de ícone ou rótulo no lugar é `TrocaSuave`
  (`lib/troca-suave.tsx`), e o pai dela é `relative`. `QrCodeSkeleton` é o osso; sem `value`, ou com um que não
  cabe no maior QR, `QrCode` cai no esqueleto. Fora: escada de tamanho,
  módulos arredondados, símbolo central e legenda. `qr-code-versions.test.ts`.
- **`DateTile`** (Átomo, rodada 370): a folhinha de calendário — o mês
  abreviado (`text-2xs`, negrito, maiúsculo), o dia grande e uma legenda curta
  (`caption`, "vence"), em `bg-muted` com `rounded-row-lg`. `date` é `YYYY-MM-DD`
  ou `Date`; o mês sai de `formatMonthShortPtBr`. `size` `md` (56) | `lg` (64);
  `tone="overdue"` pinta **só o mês** em `text-destructive` (no padrão ele fica
  no `muted-foreground`). O nó é um `<time role="img">` com a data por extenso no
  nome ("vence em 10 de dezembro") e o desenho `aria-hidden`; data inválida não
  desenha nada. Numa linha `Item interactive` acesa, a superfície
  vem de `--item-tile-surface` (o `--card`, que o `Item` publica no `hover:` e no
  `active:`), para a folhinha não sumir no `bg-muted` da linha; o `ItemMedia tile`
  neutro lê a mesma variável. `DateTileSkeleton` (`size`, `group`). O card da fatura do detalhe
  do lançamento (G8) é quem usa. `date-tile-versions.test.ts`.
- **`Toast`**: a placa flutuante; o tipo pinta só o poço do ícone; **sem barra
  de tempo**. **Nenhuma tela importa o `toast` do sonner**: use `@/lib/toast`
  (`description`, `id` como assunto, `action`, `cancel`, `toastPill`,
  `toastProgress`, `toastUndo`). A pilha nasce abaixo de `--top-bar-bottom` +
  12px. JSX em `lib/toast-parts.tsx`; `lib/toast.ts` continua `.ts`.

#### Pegadinhas do Tailwind

- **Variante empilhada é seletor de descendente**: apontando para o mesmo
  elemento não casa. Com dois estados, **o estado mora em variável na raiz e o
  hover troca qual variável o filho lê** (`--disclosure-nudge`,
  `--item-nudge`).
- **`hover:` e `dark:` empatam, e o `dark:` vem depois**: fundo diferente no
  escuro precisa do par `dark:hover:`.
- **Classe montada em tempo de execução não existe** (`esperarSemClasseMontada`
  cobra).
- `in-*` e `group-*` compilam com `:where()` e perdem para a classe base:
  prefira variável.
- **`instanceof` falha atravessando o iframe do catálogo** (`IphoneFrame`): o
  `HTMLElement` é da janela de fora. Use `nodeType`, `elementFromPoint` ou
  duck typing.

## Histórico e backlog

O diário das rodadas do design system (o que foi medido, errado e decidido por
trás de cada regra acima) e o backlog de migração das telas estão em
[`docs/design/HISTORICO-DESIGN-SYSTEM.md`](docs/design/HISTORICO-DESIGN-SYSTEM.md);
o texto completo que este arquivo tinha até a rodada 252 está na seção
"Retirado do AGENTS.md (rodada 252)". Quando um comentário no código disser que
"o `AGENTS.md` registra" algo que não está aqui, é lá que está. Leia a seção do
componente antes de mudá-lo.
