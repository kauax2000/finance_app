# Cadastrar o limite sem sair da tela — design

Pedido do dono (05/12/2026): melhorar o cadastro do limite de um cartão que ainda
não tem limite (o Nubank), pelo painel Limite de cima e pelo passo da lista.
Mockups: `docs/design/cartoes/limite-cadastro-opcoes.html`.

## Por quê

Hoje os dois pontos de entrada (`PainelLimite`, em `cartoes-paineis.tsx`, e o passo
"Cadastrar o limite" de `PrimeirosPassos`, em `cartao-da-grade.tsx`) levam a
`/credit-cards/<id>?editar=1`: a pessoa sai de Cartões e cai no diálogo "Editar cartão"
inteiro, com o limite no meio de nome, bandeira, fechamento e vencimento. Só o limite
interessa ali. Depois de salvar, ela está em outra tela.

## Abordagens consideradas

- **A · Diálogo curto, só o limite.** Um diálogo pequeno no lugar: o cartão no topo e um
  campo de valor. Escolhida para o painel de cima.
- **B · No próprio lugar.** O botão vira um campo ali mesmo. Escolhida para o passo da
  lista (cartão sem lançamento).
- **C · Uma folha para todos os cartões.** Pesada com um cartão só. Recusada.

O dono recusou, em A, as pílulas de escolha de cartão no topo do diálogo: o menu
"Qual cartão?" fica, e cada cartão escolhido abre o seu diálogo.

## O que se constrói

### Painel Limite (A)

- **Um cartão sem limite**: "Cadastrar limite" abre o diálogo dele (sem `Link`).
- **Dois ou mais**: o `DropdownMenu` "Qual cartão?" de hoje continua igual (ladrilho, nome,
  final); escolher uma linha fecha o menu e abre o diálogo daquele cartão.
- **O diálogo** (`Dialog surface="auto"`, `size="sm"`): cabeçalho com o `CartaoLadrilho`, o
  título "Limite do <nome>" e a descrição "<nome> · final NNNN"; o corpo é um
  `FormInput money` grande, com foco ao abrir; rodapé `FormCancel` + `FormSubmit`
  "Salvar". No telefone vira gaveta, com o teclado numérico (`inputMode="decimal"` do
  `Input money`).
- Valor vazio ou zero não salva (o submit fica desabilitado).
- Salvo: `toastSuccess("Limite do <nome> salvo")`, o diálogo fecha e o painel mostra o
  limite (o `updateCreditCard` já avisa o cache por `dispatchFinanceCreditCardsMutated`).
- Erro: o `FormError` dentro do diálogo, que fica aberto com o valor.

### Passo da lista (B)

- O passo "Cadastrar o limite" de `PrimeirosPassos` (aparece com `item.semCompras`) deixa de
  ser `Link`: tocar nele troca a linha por um campo no mesmo lugar — `Input money` com foco,
  e um botão ✓ (`Button size="icon-sm"`, `aria-label="Salvar limite"`) dentro de um `Form`.
- Enter ou ✓ salva; Esc ou sair do campo vazio volta ao passo.
- Salvo: o passo vira o feito (riscado, com a marca) e sai o toast igual ao de A.
- Os cliques dentro do passo não chegam ao link esticado do cartão (`stopPropagation`, como o
  botão "Lançar a primeira compra" já faz).

### Peças compartilhadas

- Uma função só que salva o limite: `salvarLimite({ workspaceId, cardId, valor })` sobre
  `updateCreditCard` com `patch: { credit_limit }`, usada por A e por B.
- Sem mudança de banco, RPC nem rota.

## Restrições

- Só o dono do cartão (ou quem hoje pode editar o cartão) vê os dois caminhos; o convidado
  (`somenteLeitura`) já não vê o passo nem a ação do painel, e isso não muda.
- O `?editar=1` do detalhe continua existindo (outros caminhos o usam); só estes dois deixam
  de apontar para ele.
- Mudança de jornada: atualizar `docs/JORNADAS.md` (jornada de Cartões: os dois destinos
  passam a ser diálogo e campo no lugar) e o Atlas.
- Nada em `src/components/ui/` a priori: tudo é composição de `Dialog`, `Form`, `Input money`,
  `DropdownMenu`, `CartaoLadrilho`.

## Decisões minhas (o dono pode corrigir)

- Sem os chips de valor (R$ 5/10/12/20 mil) da mockup: não foram pedidos, e o valor do
  limite é de cada banco.
- Sem a linha "Em aberto hoje · sobra" no diálogo: era da versão com pílulas, recusada.
- O diálogo e o passo moram em `src/components/credit-cards/` (um arquivo novo,
  `limite-rapido.tsx`, com o diálogo, o passo e `salvarLimite`).
