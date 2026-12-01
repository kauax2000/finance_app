# Cartões: a lista redesenhada e a conta que ela mostra

Data: 01/12/2026 · Mockup aprovado: `docs/design/cartoes/layout-opcoes-6.html` (a versão escolhida; as rodadas anteriores, `layout-opcoes.html` a `layout-opcoes-5.html`, ficam como histórico).

## Intenção

A tela `/credit-cards` é a porta de entrada da fatura, que é o diferencial do produto. Hoje ela
mostra o cartão pequeno e um bloco de números que não respondem ao que a pessoa abre ali para
saber. Duas coisas estão erradas ao mesmo tempo: o **desenho** (muita informação, nenhuma em
destaque, e o cartão, que deveria ser o protagonista, encolhido) e a **conta** (a lista não sabe se
a fatura foi paga, não conta o limite inteiro e compara uma fatura aberta pela metade com uma
fechada inteira).

A pessoa abre Cartões em três momentos, e a tela é medida por eles:

1. **Antes de comprar:** quanto de limite ainda tenho neste cartão?
2. **Perto do vencimento:** quanto vem na fatura, quando vence, e já paguei?
3. **Ao fechar o mês:** quanto vai sair de cartão no total, contando as parcelas?

Conferir a fatura com o banco é um quarto momento, mais raro, e continua na tela do cartão.

## Objetivos, não objetivos, anti-objetivos

**Objetivos**

- O cartão aparece grande e é o protagonista, com a linguagem da Carteira da Apple no telefone e
  uma grade de cartões no desktop, como Assinaturas e Categorias.
- Cada cartão diz **uma coisa principal** pelo estado dele (a pagar com a data, ou a fatura aberta
  com o fechamento) e **quanto de limite sobra**.
- A lista conhece o estado real da fatura: paga, fechada não paga, aberta.
- O resumo do cartão (limite, fatura, lançamentos) mora numa segunda tela, a rota que já existe.

**Não objetivos**

- Nenhuma rota nova, e nenhuma mudança na conta de fechamento e vencimento (`credit-card-billing`).
- O acabamento escolhido pela pessoa para o cartão (prata, aurora, coral, lilás) e o material
  gravado do rosto do cartão ficam para uma segunda fase (ver Fases).
- A conferência de fatura, o painel de análise e o cadastro do cartão não mudam de conteúdo.

**Anti-objetivos (o que seria falha mesmo funcionando)**

- Uma lista bonita que mostra "fatura paga" para uma fatura não paga, ou um limite disponível que a
  pessoa descobre errado na fila do caixa.
- O arco-íris da marca, ou cor sob texto sem contraste medido (o cartão é colorido pela bandeira).
- Mexer na tela de forma que o convidado (somente leitura) veja dado que a RLS não lhe devolve.

## Restrições

- **Design system é a régua** (`AGENTS.md`): mapear cada elemento ao catálogo (`npm run
  ds:catalog`) antes de escrever JSX; nada de componente em `src/app/`; zero literais de cor e
  medida; escala de raio do sistema. Pela autorização permanente do dono (21/11/2026), o que o
  mockup aprovado pedir e o sistema não tiver vira peça em `ui/` na mesma mudança, com
  `registry.ts`, página de docs, `ds:docs-map` e um `<comp>-versions.test.ts`.
- **Telefone é o aparelho:** alvo de 44, área segura, rede ruim. Sem `PageHeader` com título nas telas
  de aba; Cartões é subpágina de Você, então o nome sobe à barra ao rolar.
- **Offline-first:** a lista lê o cache (Dexie). "Marcar como paga" segue o fluxo que o detalhe já usa
  (`pay-bill-flow`), sem criar um caminho novo.
- **Carteira compartilhada:** o convidado (`somenteLeitura`) vê só as compras dele; o uso do limite e
  os totais dependem de dado que ele não tem, então saem. Num cartão com titular, o total do banco e
  a conferência são só do titular e do dono.
- **Jornada muda:** abrir a seção 6 de `docs/JORNADAS.md`, atualizar o fluxograma e as regras
  (a aba Histórico vira seção; a ficha vira grade/pilha), o `docs/atlas/template.html`, rodar
  `python3 docs/atlas/build.py` e republicar o Atlas no mesmo URL.
- Sem E2E inteiro, a menos que o dono peça: testes unitários dirigidos, `tsc`, `lint` e
  `npm run ds:audit` nos arquivos tocados.

## Abordagens consideradas

Cinco rodadas de mockup (16 opções) variaram a forma do cartão, o que organiza a tela (cartão,
calendário, fatura, fechamento do mês) e o "uau" (líquido que mostra o limite, bilhete, mar,
pilha). O dono recusou as opções de efeito (K, L, M) e pediu a linguagem da Carteira.

1. **Grade de fichas** (A da rodada 1): simples, compara tudo, mas o cartão é pequeno.
2. **Carteira viva e variações** (H, I, K): bonitas, mas mostram um cartão por vez.
3. **Agenda, faturas primeiro, fechamento do mês** (C, E, F, G): respondem melhor a um momento só.
4. **Pilha da Carteira no telefone + grade com legenda no desktop + resumo em segunda tela
   (escolhida):** o cartão é o protagonista nos dois aparelhos, o gesto do telefone é conhecido, a
   grade combina com Assinaturas e Categorias, e a segunda tela já existe como rota.

## O desenho

### Telefone: a pilha

- Cartões empilhados, cada um mostrando só a faixa de cima (nome e o valor principal com a data);
  o de baixo aparece inteiro. **Ordem por urgência:** fatura fechada não paga (por vencimento),
  depois abertas (por fechamento), depois em dia; inativos recolhidos no fim.
- Abaixo da pilha: **Resumo** (a pagar, limite disponível) e **Próximos
  vencimentos**, e depois o **Histórico** de 12 meses (hoje uma aba).
- Tocar num cartão abre o resumo dele (a segunda tela). No mockup o cartão sobe no lugar; na
  construção é a rota do detalhe, com a transição de subpágina do telefone e, se couber, o cartão
  subindo como elemento compartilhado (acabamento, não requisito).

### Desktop: a grade

- **Tela 1:** uma linha fina com três totais (a pagar, disponível, abertas) e a
  grade de cartões (três colunas, duas em janela menor, uma no telefone estreito). Cada cartão tem
  uma **legenda**: o rótulo e o selo do estado, o valor principal, a barra do limite e "R$ X
  disponível de R$ Y". O brilho do cartão corre com o mouse (só `(hover: hover)`).
- **Tela 2:** a rota `/credit-cards/[cardId]`. Cartão grande à esquerda (preso ao rolar) e, à direita,
  o que pagar com as ações ("Marcar como paga", "Ver fatura", "Conferir"), o **limite com a
  composição**, a **fatura** (aberta, parcelas futuras, melhor dia de compra) e os **últimos
  lançamentos**. O painel de análise por categoria, a conferência e as parcelas que a tela já tem
  continuam abaixo.

### O número principal, pelo estado

| Estado do ciclo | Rótulo | Valor | Selo |
|---|---|---|---|
| Fechada e não paga | "A pagar · vence DD mmm" | total da fatura fechada | "vence em N dias" (âmbar até 4 dias) |
| Fechada e paga | "Aberta · fecha DD mmm" | fatura aberta | "anterior paga" (verde) |
| Sem fatura fechada com valor | "Aberta · fecha DD mmm" | fatura aberta | nenhum |

O valor de uma fatura fechada é o **total do banco** quando gravado e o calculado quando não
(`totalComBanco`).

### O limite disponível (minha decisão; o dono pode corrigir)

`disponível = limite − faturas fechadas não pagas − committedOpenTotal − parcelas depois do próximo fechamento`

O limite do banco é consumido pela compra parcelada inteira, não só pela parcela do mês, e hoje a
lista só conta a fatura aberta. A barra mostra a composição (fechada a pagar, aberta, parcelas
futuras). Cartão sem limite cadastrado não mostra barra nem "disponível".

Os termos, para a conta não contar duas vezes: **aberta** é `committedOpenTotal` (o lançado mais as
parcelas projetadas que caem na janela aberta); **parcelas futuras** são as cobranças dos planos com
data **depois do `nextClose`**, ainda não lançadas, por data (via `expandAllPlanCharges`), e não por
`total − generated_count`, que pode estar desatualizado.

## Regras fechadas na revisão (minhas decisões)

- **Mais de uma fatura fechada não paga:** o "a pagar" e o limite contam todas as faturas fechadas sem
  pagamento, e a que já venceu ganha o selo vermelho "venceu há N dias". A regra do que está pendente é
  **a mesma do Contas a pagar** (`credit-card-bill-projector`), para as duas telas nunca divergirem; se
  ali só a última fechada conta, aqui também.
- **Adulto que não é o titular do cartão:** vê todos os lançamentos (a RLS só restringe o convidado),
  então o calculado é completo; só o total do banco e a conferência são restritos, e a lista cai no
  calculado, sem aviso de diferença. Confirmar essa premissa na RLS ao construir.
- **Resumo:** o rótulo é **"A pagar"** (sem janela de dias): a soma das faturas fechadas não pagas, a
  vencida inclusive. **"Abertas"** é a soma de `committedOpenTotal`. **"Próximos vencimentos"** lista os
  vencimentos das fechadas não pagas e os fechamentos das abertas dos próximos 30 dias, até 5 linhas.
- **Fatura fechada com total ≤ 0:** não é "a pagar" (a legenda mostra a aberta), e entra como 0 na
  conta do limite.
- **Selo de prazo:** âmbar de 0 a 4 dias até o vencimento, neutro depois, vermelho "venceu há N dias"
  quando vencida e não paga.
- **Cartão sem limite:** sem barra e sem "disponível"; a ordem por urgência não muda.
- **Inativos:** depois de todos os ativos, recolhidos ("Cartões inativos · N") na pilha e na grade.
- **A segunda tela mantém o próprio fetch** (`[cardId]/page-client.tsx` busca direto do Supabase) e
  chama as mesmas funções puras; mover o detalhe para o bundle é refatoração fora desta entrega.

### O que sai

A "Comparação" (aberta contra fechada, enganosa no começo do ciclo), a porcentagem do ciclo, o selo
"Ativo" em todo cartão (só o inativo tem selo) e o "Total registrado + Parcelas previstas" no meio
do cartão. O "melhor dia de compra" (o dia seguinte ao fechamento) entra como dica.

### Estados e bordas

Sem cartão (estado vazio e cadastro como hoje); cartão sem limite; fatura negativa por estorno (o
total pode ser negativo e a legenda não finge que é "a pagar"); cartão inativo (recolhido, esmaecido);
convidado (cartão sem legenda de limite, sem totais, sem ações); carga (esqueleto da grade e da pilha);
erro da tabela ausente (como hoje).

## A conta: o que a revisão achou e como corrigir

1. **O bundle da lista não busca pagamentos nem o total do banco.** `fetchCreditCardsPageBundle` traz
   cartões, lançamentos e parcelamentos. Passa a trazer também as faturas pagas da carteira
   (`credit_card_invoice_payments`, como o `fetch-bills-page-bundle` já faz) e os totais do banco
   (`fetchStatementTotals` / `useStatementTotalsQuery`). O estado "paga" sai de
   `chavesDeFaturasPagas`, e o total do ciclo de `totalComBanco`.
2. **O limite só contava a fatura aberta.** Passa a seguir a regra acima, numa função pura e testada
   (`lib/credit-cards/`), que a lista e o detalhe compartilham, para os dois nunca divergirem.
3. **A ordem é por nome.** Passa a ser por urgência (função pura e testada).
4. **A "Comparação" some.**
5. **Papel do titular:** a leitura do total do banco já respeita a RLS; quando ele não vem (cartão de
   outro titular), vale o calculado, sem aviso de diferença.

## O processo da fatura não paga: do Painel ao "já pagou?"

Pedido do dono em 01/12/2026: a fatura não paga aparece no Painel, avisa um pouco antes de vencer e
continua perguntando, mesmo depois de vencida, se a pessoa já pagou.

**O que já existe e não muda:** os avisos `cc_invoice_closed` (dia seguinte ao fechamento),
`cc_payment_due_soon` (3 dias antes do vencimento) e `cc_payment_due_today`, em
`credit-card-calendar-alerts`, que já pulam a fatura paga (`checkPaid`) e respeitam o titular
(`leitoresDoCartao`); o card "faturas em aberto" e o calendário de pagamentos do Painel; e a fatura
fechada não paga aparecendo em Contas a pagar › Pendentes. **O que falta:** nenhum aviso depois do
vencimento (a conta a pagar comum avisa no 1º dia de atraso e a cada 7 dias; o cartão não), e nada no
Painel que diga "esta fatura está esperando você" com a ação ali mesmo.

### Os estágios da fatura fechada não paga

| Estágio | Quando | Painel | Aviso (push e sino) |
|---|---|---|---|
| Fechada | do dia seguinte ao fechamento até 4 dias antes do vencimento | linha neutra: "Fatura do Nubank fechou · vence 4 dez · R$ 2.184,30" | `cc_invoice_closed` (existe) |
| Vence em breve | de 3 dias antes até o dia do vencimento | tom âmbar: "vence em 3 dias" / "vence hoje" | `cc_payment_due_soon` e `cc_payment_due_today` (existem) |
| Vencida | do dia seguinte ao vencimento até marcar como paga | tom vermelho: "venceu há 2 dias. Você já pagou?" | **novo:** `cc_payment_overdue` no 1º dia depois do vencimento e a cada 7 dias |

A mesma regra de prazo da lista de cartões (âmbar até 4 dias, vermelho vencida) vale aqui, vinda da
**mesma função pura**, para o Painel, a lista e o aviso nunca discordarem.

### O Painel

- Um bloco no topo do Painel, o `Alert` do design system (tom `info`, `warning` ou `destructive` pelo
  estágio, `AlertAction` para as ações), com **uma linha por fatura fechada não paga** (até 2; com mais,
  uma linha de resumo "3 faturas para pagar · Ver todas" que leva a Contas a pagar › Pendentes).
- Cada linha mostra o cartão, o valor (o total do banco quando gravado), o prazo e **duas ações**:
  **"Já paguei"** (marca como paga pelo fluxo que o detalhe já usa, `pay-bill-flow`, e a linha some) e
  **"Ver fatura"** (abre `/credit-cards/[cardId]?fatura=AAAA-MM-DD`).
- Na fatura **vencida**, a pergunta é explícita: "Venceu em 4 dez. Você já pagou?" com **"Sim, já
  paguei"** e **"Ainda não paguei"**. "Ainda não paguei" não grava nada: a linha continua vermelha e o
  próximo aviso segue a cadência do servidor. Sem botão de dispensar (×): lembrete de pagamento não
  some por descuido.
- Só adultos da carteira veem o bloco; o convidado não. Num cartão com titular, o bloco aparece para
  o titular e para os donos, como os avisos (`leitoresDoCartao`).
- Sem peça nova em `ui/`: é `Alert` com ações. A linha de resumo e os estágios saem de uma função pura
  em `lib/credit-cards/` (a mesma da lista).

### O aviso depois do vencimento (`cc_payment_overdue`)

- Em `credit-card-calendar-alerts`, um evento novo para a fatura fechada, **não paga e já vencida**,
  que sai no **1º dia depois do vencimento** e **a cada 7 dias**, com a mesma cadência e a mesma
  deduplicação por janela da conta a pagar (`shouldSendOverdue`, `overdueDedupeBucket`), até a fatura
  ser marcada como paga. Para de avisar depois de 90 dias de atraso, para não cobrar para sempre uma
  fatura que a pessoa nunca marcou.
- Corpo: "A fatura do Nubank venceu em 4 dez (R$ 2.184,30). Você já pagou? Marque como paga ou veja a
  fatura." Leva a `/credit-cards/[cardId]?fatura=AAAA-MM-DD`. O texto leva o total do banco só ao
  titular e aos donos (`usaBanco`).
- Tipo novo em `notification-types` (copy, link, e a linha nas preferências de notificação, ligado por
  padrão como os outros `cc_*`). Hoje `dueCyclesOnOrAfter` só olha para a frente; a Edge precisa de um
  ajudante para as faturas **fechadas, vencidas e sem pagamento** (a mesma regra de pendência do Contas
  a pagar, `credit-card-bill-projector`).
- Marcar como paga em qualquer lugar (Painel, detalhe, Contas a pagar) grava `credit_card_invoice_payments`
  e silencia o aviso da fatura, como `checkPaid` já faz; "Desmarcar pagamento" volta a fatura ao ciclo.

### Jornadas e testes

`docs/JORNADAS.md` e o Atlas mudam em três jornadas: **Painel** (o bloco novo e suas saídas),
**Cartões e faturas** (o `?fatura=` vindo do Painel e do aviso) e **Notificações** (o tipo novo). Testes
unitários da função de estágio e do prazo; teste da Edge (`deno test`) para o evento de atraso, a
cadência, o corte de 90 dias e o silêncio depois do pagamento. Sem E2E inteiro.

## Peças do design system

Mapear primeiro (`ds:catalog`). Candidatas, na ordem de preferência: reaproveitar `Card`, `Badge`,
`Progress`/`ChartSplit`, `MoneyDisplay`, `Item`; a **barra empilhada do limite** só vira peça nova se
`ChartSplit`/`Progress` não servirem; o **cartão de pilha** (a faixa que mostra nome e valor, o de baixo
inteiro, a ordem e o toque) e a **pilha** são peças novas de `ui/` (organismo), com `variant` de
estado, esqueleto, vazio, alvo de 44, movimento reduzido e contraste do texto sobre a cor do cartão
medido por cartão. O rosto do cartão continua o `RegisteredCreditCardFace` (palettes por bandeira).

## Fases

1. **Conta e lista (esta entrega):** bundle, funções puras, ordem, estado da fatura, limite disponível,
   lista (pilha no telefone, grade e legenda no desktop, totais, histórico como seção), a segunda
   tela reorganizada (cartão à esquerda, seções à direita), jornada e atlas.
1b. **O processo da fatura não paga (também nesta entrega, pedido do dono):** o bloco no Painel, o
   aviso `cc_payment_overdue` e a pergunta "Você já pagou?". Vem logo depois das funções puras de
   estágio e prazo, porque as três telas leem a mesma regra.
2. **Material do cartão e acabamento (depois):** o padrão gravado, o brilho e a roseta (inspirados na
   gravação de referência do dono) e a escolha de acabamento por cartão, que pede uma coluna nova
   em `credit_cards` e a decisão sobre a serifa no cartão (a Ledger hoje é restrita a título e marca).

## O que fica para quem constrói

- O nome e a assinatura das funções puras, e onde moram.
- Se o fetch de pagamentos da carteira inteira é uma função nova ou a query do `fetch-bills-page-bundle`
  é extraída e reaproveitada.
- Como somar as parcelas futuras ainda não lançadas (`expandAllPlanCharges` já expande as parcelas).
- A grade de colunas exata, o `gap` e o tamanho do cartão na grade, pelos tokens.
- O desenho da transição do toque no telefone.
- A cópia dos rótulos, seguindo os textos de hoje ("Aberta", "Fechada", "Anterior", "Paga").

## Decisões minhas para o dono conferir

- O limite disponível desconta as parcelas futuras inteiras.
- A ordem por urgência.
- O Histórico vira seção abaixo, não aba.
- O acabamento e o material do cartão ficam para a fase 2.
- No telefone, tocar no cartão abre a rota do detalhe (o mockup expande no lugar).
