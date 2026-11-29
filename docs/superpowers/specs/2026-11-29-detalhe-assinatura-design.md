# Assinaturas: a folha de detalhe, seção por seção

Data: 29/11/2026 · Mockups em `docs/design/assinaturas/`: `detalhe-topo.html` (T1),
`detalhe-proxima.html` (P3), `detalhe-cobrancas-4.html` (B2), `detalhe-detalhes.html` (D2),
`detalhe-acoes.html` (ações no ⋯). Código: `subscription-detail-body.tsx`,
`subscription-charges-chart.tsx`, `src/lib/subscriptions/agenda.ts`.

## Intenção

A folha repetia quase tudo duas vezes: o interruptor "Ativa" e o Pausar, o Editar do ⋯ e o do
rodapé, o cartão na faixa e em Detalhes, a frequência no "/mês" e em Detalhes. As barras
tinham a mesma altura e não diziam nada. A faixa âmbar pesava para um "em 3 dias" normal.
O dono revisou a folha uma seção por vez e escolheu uma versão para cada.

## O desenho

1. **Topo (T1), como na folha do lançamento** (`transaction-detail-sheet.tsx`, ~l.476-540):
   - O ladrilho `2xl`, e o nome no `DialogTitle` sem a serifa `page-title`.
   - O valor `MoneyDisplay 3xl` com o sufixo da periodicidade. Receita fica em `income`, com sinal.
   - Uma legenda `Caption` com a frase da frequência e "desde <mês de ano>". Exemplo: "Mensal,
     todo dia 2 · desde junho de 2026".
   - Uma fileira de chips `Badge size="md" tone="neutral"`:
     - O da forma de pagar. No cartão, `CreditCardIcon` + "Bradesco •• 3063". Nas outras
       formas, o rótulo da forma.
     - O da categoria, com o `BadgeDot` na cor do ladrilho, como na folha do lançamento.
       Sem categoria, o chip diz "Sem categoria", sem ponto.
2. **Próxima cobrança (P3):**
   - Uma caixa com contorno e sem preenchimento, a mesma borda dos cartões de baixo, com a
     `DateTile` à esquerda.
   - O título é a data por extenso ("Quarta, 2 dez").
   - A legenda diz "<distância> · próxima cobrança", com só a distância na cor: âmbar perto,
     vermelho atrasada.
   - A frase do cartão sai (ele está no chip).
   - Pausada: "Pausada", com a legenda "Não há próxima cobrança". Ativa sem data: "Sem data
     da próxima cobrança".
3. **Últimas cobranças (B2), as mesmas barras (`ChartBars`) do insight de Categorias:**
   - A última cobrança fica na cor da categoria, com o valor escrito em cima
     (`valueLabels="selected"`).
   - As outras pagas ficam na cor da categoria, mais clara.
   - O **mês em que a cobrança devia cair e não caiu** fica tracejado.
   - **Sai a barra tracejada da próxima** (a próxima cobrança já está logo acima).
   - Embaixo, dentro do cartão e com recuo, a frase do que aconteceu.
     - Exemplo: "Agosto sem cobrança · subiu R$ 3,00 em julho".
     - A falta vai em âmbar; a mudança de preço vai em cinza.
     - Sem falta e sem mudança, não há frase.
   - O "Já pago" (receita: "Já recebido") vira o pé do mesmo cartão: "Já pago · 6 cobranças"
     à esquerda e o total à direita. O cartão solto de uma linha sai.
   - "Ver em Transações" continua no cabeçalho da seção.
4. **Detalhes (D2), só o que leva a algum lugar:**
   - **Categoria:** ladrilho `xs` + nome, com `›`. Abre `/categories/<id>`. Sem categoria, a
     linha não aparece.
   - **Cartão:** nome •• final, com `›`. Abre `/credit-cards/<id>`. Só existe quando a forma
     é cartão de crédito. Com o cartão apagado, "Cartão não encontrado" leva à lista de cartões
     (como hoje).
   - **Observação:** o texto, quando houver (sai a seção Observações separada).
   - Sem nenhuma dessas linhas, a seção some.
   - Saem as linhas Ativa, Periodicidade, Forma de cobrança e Desde.
5. **Ações:**
   - O rodapé sai.
   - O ⋯ do cabeçalho leva **Editar, Pausar (ou Reativar) e Excluir**, a mesma lista do ⋯ do
     cartão (`acoesDaAssinatura`), lida com o ativo otimista da folha.
   - A folha do lançamento também não tem rodapé.

## Abordagens

Cada seção teve de três a quatro versões nos mockups. As recusadas e o motivo:

- **Topo:** a T2, com o custo do ano na legenda, ficou de fora; o "desde" ficou.
- **Próxima cobrança:** P1 (faixa cinza) e P2 (a distância em destaque) ficaram de fora.
- **Últimas cobranças:**
  - U1-U3 e V1-V4 (lista, fileira de meses, linha de preço, números) foram recusadas: o
    dono quis manter o padrão de Categorias.
  - O W1, a área do "Últimos 6 meses", também: com preço fixo a curva fica reta.
  - A B1 é a B2 sem a cor e sem o mês que faltou.
- **Detalhes:** D1 (sem Detalhes) e D3 (lista enxuta) ficaram de fora.
- **Ações:** R1 (⋯ só com Excluir), R2 (três ações no rodapé) e R3 (Excluir no fim da folha)
  ficaram de fora. O dono pediu tudo no ⋯.

## Decisões minhas (o dono pode corrigir)

- **A legenda do topo usa a frase de hoje** (`textoDaPeriodicidade`, "Mensal, todo dia 2"),
  e não só "Todo dia 2" como no mockup. A frase vale para todas as frequências (trimestral,
  anual…).
- **O mês que faltou:**
  - Entre a primeira cobrança vista e hoje, cada data esperada pela agenda da assinatura
    (dia, frequência) que não tem cobrança no mesmo período conta como falta.
  - Só conta dentro da janela das barras. Antes da primeira cobrança não conta, e a data
    esperada ainda não vencida também não.
  - A falta aparece só como contorno tracejado e nunca mostra valor. O gráfico fica sem dica
    (o valor da última já está escrito na barra, e o preço é fixo); o nome acessível lista
    cada mês, o que faltou como "sem cobrança".
  - A frase usa a data curta, que vale para qualquer frequência: "2 ago sem cobrança"; duas,
    "2 ago e 2 set sem cobrança"; três ou mais, "3 cobranças não caíram".
  - Uma data esperada só vira falta 5 dias depois de passar (a cobrança pode cair atrasada).
- **A cor mais clara das pagas** sai da `config` do gráfico (`color-mix` da cor da categoria),
  sem prop nova no `ChartBars`, se der. Se o `ChartBars` não deixar, ganha a prop (registro no
  design system, invariante 8).
- **Com o ⋯ fechado, "Pausar" some da vista.** É o que o dono pediu. O interruptor também sai.

## Jornada

- Os links novos (detalhe da categoria e do cartão a partir da folha) mudam a jornada §8.
- Também mudam a jornada: sair o rodapé e passar Editar e Pausar para o ⋯.
- Atualizar `docs/JORNADAS.md`, `docs/atlas/template.html`, rodar `python3 docs/atlas/build.py`
  e republicar o Atlas.

## Fora

O banco, o formulário de edição, a lista e os cartões da página, o telefone além do que a
folha já faz (a gaveta continua gaveta).
