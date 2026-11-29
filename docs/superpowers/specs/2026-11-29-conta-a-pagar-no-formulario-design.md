# Assinaturas: a dica de conta a pagar no lugar onde se procura (N1)

Data: 29/11/2026 · Mockup: `docs/design/assinaturas/conta-a-pagar-opcoes.html` (N1).

## Intenção

A frase "Paga você mesmo todo mês, por boleto ou Pix? Cadastre como conta a pagar." ficava
no pé do formulário, longe de onde a pessoa procura "Boleto" (as fichas de "Como é
cobrada"), com um link miúdo e um texto que não dizia o que muda.

## O desenho

- A frase do pé sai.
- Logo abaixo das fichas de **"Como é cobrada"**, só na **despesa**, uma linha de ajuda:
  "Boleto ou Pix que você mesmo paga é uma conta a pagar." seguida do link
  **"Criar conta"** com uma seta (`ArrowRightIcon`, 16/solid), que leva a
  `` `${ROUTES.BILLS}?new=1` `` (o mesmo destino de hoje; o diálogo fecha antes, como já faz).
- Na **receita** ("Como é recebida") a linha não aparece.
- A linha usa a voz das ajudas de campo: `text-sm text-muted-foreground`; o link é o
  `Button variant="underline" asChild` na linha do texto (`h-auto px-0 text-sm`), como o
  de hoje.

## Abordagens

- **N1 (escolhida):** a dica onde a pessoa sente falta do boleto, em uma linha.
- N2 (aviso com botão), N3 (linha tocável) e N4 (N3 com a copy do N2): mais peso no pé do
  formulário, longe das fichas.

## Decisões minhas (o dono pode corrigir)

- O link diz "Criar conta" com a seta, como no mockup; o resto da frase já diz que é conta
  a pagar.
- A linha fica dentro do mesmo campo das fichas (logo abaixo delas), para o leitor de tela
  ouvir a dica junto do grupo.

## Fora

Banco, o destino do link, o resto do formulário. JORNADAS §8 e o Atlas ganham o lugar novo
da dica.
