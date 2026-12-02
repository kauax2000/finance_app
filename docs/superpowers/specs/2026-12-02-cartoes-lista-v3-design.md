# Cartões — a lista em três painéis (v3)

Data: 2 de dezembro de 2026. Escopo: só a **lista** (`/credit-cards`), desktop e telefone. O detalhe do cartão (`/credit-cards/[cardId]`) não muda.

Mockup aprovado: `docs/design/cartoes/lista-v2-opcoes.html`, opção **A** ("Três painéis em cima, cartões embaixo"). As outras opções da página (A2…A4+) ficam só como registro.

## Por que

A lista de hoje (depois das rodadas de 2/dez) incomoda o dono em quatro pontos, nas palavras dele:

1. O cabeçalho é simples demais: "Cartões" e um botão, sem dizer como estão os cartões.
2. Números jogados: "A pagar" e "Faturas abertas" soltos sob o título, sem um lugar próprio.
3. O cartão da grade é feio, com os números jogados embaixo do rosto.
4. O gráfico de faturas está ali sem dizer por que, sem que se entenda se faz sentido.

Quem abre Cartões vem fazer **as três coisas**: pagar o que vence, ver quanto limite sobra e entender quanto está gastando no cartão. A tela tem que responder às três num olhar, cada uma no seu lugar.

## Objetivos

- O cabeçalho diz a situação em uma frase.
- As três perguntas têm três painéis, cada um com o número que importa, o contexto e a ação.
- O gráfico grande sai; o histórico vira a miniatura dos meses no painel Gasto, que diz o que concluir ("27% abaixo da média").
- Cada cartão da grade tem o rosto (com a inclinação 3D de hoje) e, embaixo, uma lista curta e organizada, sem números soltos.

## Não objetivos

- O detalhe do cartão.
- Corrigir os dados antigos (faturas pagas no banco e nunca marcadas no app); essa decisão do dono continua aberta e a tela mostra o que o app sabe.
- Mexer na pilha do telefone além do que está escrito aqui.

## Antiobjetivos (o que faria falhar mesmo funcionando)

- Painel com número que não se explica (o problema 4 voltando em forma de cartão).
- Um painel que fala de todos os cartões ao lado de outro que fala de um só, sem dizer: **os três painéis são sempre de todos os cartões ativos somados** (decisão do dono, 2/dez: perguntado se os painéis falam do cartão selecionado ou de todos somados, escolheu "a A original", a de todos somados). O que é de um cartão mora no cartão da grade.
- Uma ação no painel que grava algo diferente do "Já paguei" do Painel.

## Abordagens consideradas

Mockups lado a lado em `docs/design/cartoes/lista-v2-opcoes.html`.

- **A · Três painéis e grade (escolhida).** Painéis de todos os cartões em cima; o cartão de cada um embaixo. Organizado, cresce com muitos cartões; com um cartão só, a grade tem um item e o "Adicionar cartão".
- **B · Cartão em destaque** e **C · Leitura e linhas** (apagadas a pedido do dono) e **A2 · Palco, A3 · Cartão vivo ao lado, A4 · Carrossel 3D** e as refinadas A2+, A3+, A4+ (o cartão 3D maior, com painéis do cartão selecionado). O dono ficou com a A original: os números de todos os cartões juntos em cima, e não do cartão escolhido.

## O desenho (desktop, do `md` para cima)

```
Cartões                                         [＋ Novo cartão]
Você tem 3 faturas para pagar; a mais antiga venceu há 53 dias.

┌ ! Pagar ───────────┐┌ ◔ Limite ──────────┐┌ ↓ Gasto ───────────┐
│ R$ 28.478,51       ││ R$ —               ││ R$ 6.632,87   ▁▃▅▆█▯│
│ 3 faturas · a mais ││ nenhum cartão com  ││ faturas abertas ·  │
│ antiga venceu 10/10││ limite cadastrado  ││ 27% abaixo da média│
│ [Já paguei a de    ││ [Cadastrar limite] ││                    │
│  outubro] Ver todas││                    ││                    │
└────────────────────┘└────────────────────┘└────────────────────┘

┌ cartão ──────┐ ┌ cartão ──────┐ ┌ ＋ Adicionar ┐
│ [rosto 3D]   │ │ [rosto 3D]   │ │    cartão    │
│ A pagar  ▢ $ │ │ ...          │ └──────────────┘
│ Aberta   ▢ $ │
│ Limite     $ │
└──────────────┘
```

### Cabeçalho

- `PageHeader collapse` como hoje: título "Cartões", "Novo cartão" `secondary` (só para quem escreve).
- Os totais em `PageHeaderMeta` (A pagar, Faturas abertas, Limite disponível) **saem**: eles viram os painéis.
- Uma frase de situação sob o título (`PageHeaderDescription`), escolhida nesta ordem:
  1. Há fatura fechada vencida: "Você tem **N faturas para pagar**; a mais antiga venceu há D dias." (uma: "Você tem **1 fatura para pagar**; ela venceu há D dias.")
  2. Há fatura fechada não vencida: "A próxima fatura vence em D dias (R$ X)." ("hoje", "amanhã")
  3. Nada a pagar: "Nenhuma fatura para pagar. A próxima fecha em D dias."
  4. Sem cartões ativos: sem frase.

### Os três painéis

Uma linha de três `Card` de mesmo tamanho (`grid gap-(--space-block) md:grid-cols-3`), cada um com o ladrilho do assunto e o título em cima (o cabeçalho de cartão do design system, como o `StatCardIcon`/`StatCardLabel` ou `CardHeader media`), o número em `MoneyDisplay` grande, uma linha de contexto e a ação. Todos somam os cartões **ativos**.

**Pagar** (tom de alerta só quando há vencida):
- Número: `resumoDosCartoes(lista).aPagar` (todas as fechadas não pagas, vencidas inclusive).
- Contexto: "N faturas · a mais antiga venceu DD/MM" / "N faturas · a próxima vence DD/MM" / "Nada para pagar".
- Ações: **"Já paguei a de <mês>"** (`primary`) marca a fatura mais antiga pelo mesmo fluxo do Painel (`pagarFaturaDoPainel` → `executePayBillFlow`, `kind: virtual_cc`; offline devolve o erro e nada muda). Com várias faturas, "Ver todas" (`tertiary`) leva a `/bills?modo=pendentes`. Sem fatura, sem ações.
- O ladrilho e o número em tom de perigo só com vencida; com fatura dentro do prazo, aviso nos últimos 4 dias (a mesma régua de `estagioDaFatura`); sem nada, neutro.

**Limite:**
- Número: `resumo.disponivel` (limite livre somado dos cartões com limite) e, embaixo, "livres de R$ <soma dos limites>" com a barra de uso somada (as mesmas partes do `LimitBar`: fechada, aberta, parcelas).
- Sem nenhum cartão com limite: "—", "Nenhum cartão com limite cadastrado" e "Cadastrar limite" (`secondary`), que abre o Editar do cartão. Com um cartão sem limite, abre o dele; com vários sem limite, um menu com os nomes.
- Com alguns cartões sem limite, a linha diz "N cartões sem limite" sob a barra.

**Gasto:**
- Número: a soma das faturas abertas (`resumo.abertas`, o valor real da fatura: compras lançadas mais as parcelas que caem nela), com "faturas abertas · fecham até DD/MM" (o fechamento mais tarde entre os cartões).
- A comparação (decisão do dono, 2/dez): **contra a fatura anterior no mesmo ponto do ciclo**, a conta do detalhe da categoria ("que no mesmo dia de novembro"). Por cartão: o dia do ciclo de hoje (dia 1 = o dia seguinte ao fechamento anterior); a fatura anterior "no mesmo ponto" é o que foi lançado nela até esse mesmo dia do ciclo dela **mais todas as parcelas que caíram nela**. A de agora é o número do painel (lançado até hoje mais todas as parcelas dela). **As parcelas entram inteiras dos dois lados** (o dono recusou deixá-las de fora: o número do painel tem que ser o valor real da fatura). Soma-se cartão a cartão.
- Frase: "N% abaixo/acima de <mês anterior> no mesmo ponto (R$ X)", no tom de dinheiro (abaixo `success`, acima `warning`; dentro de ±5%, "igual a <mês anterior> no mesmo ponto", neutro).
- A miniatura: os últimos 8 meses de fatura (soma dos cartões), a última fechada acesa, a aberta tracejada, com os nomes dos meses. É o `ChartBars` na forma das cobranças da assinatura (sem eixo nem grade, altura fixa), no lugar do gráfico grande, que sai da tela. A média não aparece em número: a miniatura mostra a tendência.
- Sem fatura anterior em nenhum cartão: só o número e "Primeira fatura destes cartões". Um cartão sem fatura anterior entra no número e fica fora da comparação.
- Abordagens consideradas para a comparação: contra a média das fechadas (enganava: a aberta, ainda crescendo, ficava quase sempre "abaixo"), a projeção da aberta (estimativa) e a última fechada (exata, mas do mês passado). O dono escolheu o mesmo ponto da fatura anterior.

### A grade de cartões

- `grid gap-3 md:grid-cols-2 lg:grid-cols-3`, como hoje; o último item é o cartão tracejado **"＋ Adicionar cartão"** (`Card variant="dashed"`), só para quem escreve. O "Novo cartão" do cabeçalho continua.
- Cada cartão: o rosto (`RegisteredCreditCardFace` com `CreditCardFaceTilt`) e, embaixo, uma `DescriptionList` dividida por fios, três linhas:
  - **A pagar**: o selo (`venceu há N dias` / `vence em N dias` / `fechada`) e o valor da fatura fechada mais antiga; sem fatura, "nada a pagar".
  - **Fatura aberta**: "fecha DD/MM" e o valor.
  - **Limite**: "R$ X livres de Y" com a barra fina; sem limite, "não cadastrado".
- O cartão inteiro continua sendo o link para o detalhe, com o nome acessível de hoje.
- Inativos continuam recolhidos em "Cartões inativos · N".

## O telefone (abaixo do `md`)

- Sem título (tela de aba); a frase de situação no topo.
- Os três painéis em **carrossel horizontal** com encaixe (um painel e a ponta do próximo à vista), na ordem Pagar, Limite, Gasto, com os pontos embaixo.
- Abaixo, a pilha estilo Wallet de hoje (`CartoesPilha`). Tocar no cartão abre o detalhe, como hoje.
- Saem o "Resumo" e os "Vencimentos" do telefone: Pagar os cobre.
- "Novo cartão" segue na barra da lista, como hoje.

## Convidado (somente leitura)

Como hoje: sem frase de situação, sem painéis (a RLS só devolve as compras dele) e sem "Adicionar cartão"; a grade e a pilha mostram os cartões sem valor nem limite.

## Restrições

- Design system: tudo em componentes de `src/components/ui/` e tokens; o que faltar entra no design system com registro, página e teste (`AGENTS.md`, invariante 8; autorização permanente de 21/11/2026).
- Jornadas: o "Já paguei" e o "Cadastrar limite" na lista e a saída do Resumo e dos Vencimentos do telefone mudam a jornada de Cartões: `docs/JORNADAS.md` e o template do Atlas na mesma mudança.
- Movimento: a inclinação do rosto segue o `CreditCardFaceTilt`; o carrossel do telefone respeita movimento reduzido.

## Decisões de quem escreveu (depois da leitura do construtor)

Marcadas como decisão minha, não do dono; ele pode corrigir.

- **"Cadastrar limite" leva ao detalhe do cartão já com o Editar aberto** (`/credit-cards/<id>?editar=1`), e não abre um editor na lista: a lista não tem o diálogo de edição, e extraí-lo para a lista seria uma peça nova só para isso. Com vários cartões sem limite, um menu com os nomes leva a cada um. É uma ponte nova de jornada (lista → detalhe com Editar) e entra na `JORNADAS.md`.
- **"Já paguei a de <mês>" grava com um toque, como o "Já paguei" do Painel** (`pagarFaturaDoPainel`), com o toast de sucesso. Um toque errado se desfaz no detalhe ("Desmarcar pagamento"). Com duas faturas no mesmo vencimento mais antigo, paga a do cartão que `montarCartoesDaLista` põe primeiro.
- **As peças antigas saem**: `CartoesResumo`, `CartoesProximosVencimentos`, `CartoesTotais` e `CreditCardsHistoryChart` só servem à lista; saem com os testes delas. A série dos meses (`buildCardInvoiceSeries`) vai para `src/lib/credit-cards/` e é exportada, com teste.
- **Telefone**: o carrossel dos três painéis aparece também com um cartão só (os painéis são de todos os cartões). O convidado vê só a pilha. "Adicionar cartão" no telefone é o botão de hoje, na barra da lista; o tracejado é só da grade do desktop.
- **Frase de situação 2 ("A próxima fatura vence em D dias (R$ X)")**: X é a soma das faturas que vencem nesse dia.

## O que fica com quem constrói

- Os componentes exatos do cabeçalho dos painéis (a peça que existe mais próxima), desde que os três tenham a mesma forma.
- Como somar a série dos 8 meses (reaproveitar `buildCardInvoiceSeries` do histórico).
- O texto exato das linhas de contexto dentro das regras acima.
