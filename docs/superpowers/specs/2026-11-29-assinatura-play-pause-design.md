# Assinaturas: play e pause no cartão da próxima cobrança

Data: 29/11/2026 · Mockup: `docs/design/assinaturas/detalhe-play-pause.html` (opção B).
Código: `src/components/subscriptions/subscription-detail-body.tsx`.

## Intenção

Na folha de detalhe, pausar e reativar só existem dentro do ⋯ (decisão de 29/11). O dono
quer o controle à vista. Ele escolheu pôr o controle no cartão da próxima cobrança: pausar
é parar a próxima cobrança, e o cartão já mostra o estado pausado.

## O desenho

- Um botão redondo na ponta direita do cartão da próxima cobrança (`ml-auto`), com `Button
  size="icon-md"`: 32 no mouse, 44 no toque.
- **Ativa:** `variant="secondary"` com `PauseIcon`.
  - Nome acessível "Pausar assinatura".
  - Dica "Pausar".
- **Pausada:** `variant="primary"` com `PlayIcon`, porque reativar é a ação que a folha pede.
  - Nome acessível "Reativar assinatura".
  - Dica "Reativar".
  - O cartão segue como hoje: "Pausada" e "Não há próxima cobrança".
- O botão aparece também na ativa sem data ("Sem data da próxima cobrança").
- O clique chama o mesmo `onAtivaChange(!ativa)` do ⋯ e usa o ativo otimista da folha.
- Enquanto `activeToggleSaving` estiver ligado, o botão fica desabilitado e esperando (o
  `pending` do `Button`, se existir).
- **O ⋯ continua com Editar, Pausar ou Reativar e Excluir.** O botão é um atalho à vista,
  não substitui o menu.

## Abordagens

O dono viu quatro opções no mockup e escolheu a B:

| Opção | Onde fica | Por que ficou de fora |
| --- | --- | --- |
| A | Círculo na barra, ao lado do ⋯ | Ícone longe do que muda |
| B | No cartão da próxima cobrança | Escolhida |
| C | Pílula "Pausar" no topo | Deixa o topo mais alto e disputa com o valor |
| D | Trilho Ativa \| Pausada | Parece navegar, não agir |

## Decisões minhas (o dono pode corrigir)

- **Ícones:** `PauseIcon` e `PlayIcon` do Heroicons. O conjunto segue a régua do tamanho:
  `16/solid` no botão sem tamanho de ícone.
- **Pesos:** o `primary` na pausada vale porque a folha não tem outro `primary`.
- **Tamanho:** sem texto no botão, como no mockup. A dica e o nome acessível dizem a ação.

## Jornada

O botão abre um caminho novo de pausar e reativar a partir da folha. A mudança atualiza o
`docs/JORNADAS.md` §8 e o Atlas.

## Fora

A lista, os cartões da página, o ⋯ e o banco (a reativação já não cobra a pausa, commit
32943279).
