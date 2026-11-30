# Assinaturas: a observação se escreve na própria ficha

Data: 30/11/2026 · Mockup: `docs/design/assinaturas/observacao-na-ficha.html` (opção A).
Código: `src/components/subscriptions/subscription-detail-body.tsx`.

## Intenção

Hoje "Adicionar observação", em Detalhes da folha da assinatura, troca a folha inteira pelo
Editar: a pessoa queria escrever uma linha e se perde no formulário todo. O dono quer o campo
ali mesmo, no lugar da linha.

## O desenho (opção A)

- Tocar em "Adicionar observação" troca a linha pelo campo (`Textarea`, foco já dentro) com
  **Cancelar** (`tertiary`) e **Salvar** (`primary`) embaixo, à direita, dentro do mesmo cartão.
  Os outros dados de Detalhes não se mexem.
- A nota que já existe também abre: a linha "Observação" vira um botão que abre o mesmo campo
  com o texto, para editar ou apagar.
- Salvar grava **só** `notes` (`updateSubscription` com `{ notes }`, o jeito do Pausar). Texto
  vazio (só espaços) salva `null`: a nota some e a linha volta a "Adicionar observação". Salvar
  sem mudar nada só fecha.
- ⌘/Ctrl+Enter salva (o `Form` já faz); Esc cancela. Enquanto grava, o Salvar espera
  (`FormSubmit pending`); com erro, o toast do app e o campo continua aberto com o texto.
- Com texto não salvo, fechar a folha pergunta "Descartar alterações?" (`dirty` +
  `confirmDiscard` do `Sheet`).
- "Adicionar categoria" continua abrindo o Editar.

## Abordagens

| Opção | O que era | Por que ficou de fora |
| --- | --- | --- |
| A | A linha vira o campo, Cancelar e Salvar embaixo | **Escolhida** |
| B | Campo na linha com ✓ na ponta | Sem Cancelar à vista; desistir some no telefone |
| C | Salva ao sair do campo | Tocar fora sem querer grava, sem desistir |

## Decisões minhas (o dono pode corrigir)

- A página ganha `handleSaveSubscriptionNotes(id, notes) => Promise<boolean>`, no molde de
  `handleToggleSubscriptionActive` (toast no erro, `refreshBundle` no acerto), e a folha a repassa
  ao corpo como `onNotasChange`.
- Limite de tamanho: nenhum novo (o Editar também não tem).

## Jornada

"Adicionar observação" deixa de abrir o Editar: `docs/JORNADAS.md` §8 tira a aresta `sheet -->
editInline` dela, e a tabela e o Atlas dizem que o campo abre na própria ficha.

## Fora

O Editar, a categoria, o banco.
