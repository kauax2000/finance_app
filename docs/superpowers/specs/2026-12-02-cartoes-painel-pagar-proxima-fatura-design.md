# Cartões — painel Pagar: a próxima fatura em destaque (opção A)

Data: 2 de dezembro de 2026. Muda só o `PainelPagar` em `src/components/credit-cards/cartoes-paineis.tsx` (e o teste dele). Mockup aprovado: `docs/design/cartoes/painel-pagar-opcoes.html`, opção **A**; as versões de hoje estão em `docs/design/cartoes/painel-pagar-estados.html`.

## Por que

Hoje o número grande é o total de todas as faturas fechadas, e o "Já paguei" ao lado dele marca só a mais antiga, sem dizer de qual cartão nem quanto. Com três faturas, a pessoa pode achar que está quitando o total. O ícone é um triângulo de alerta mesmo com tudo em dia, "Nada para pagar" aparece como R$ 0,00, e os textos falam em "a próxima" e "a mais antiga" com uma fatura só.

## O desenho

O painel continua com três linhas e **a mesma altura dos outros dois em todas as situações**, inclusive com várias faturas.

1. **Cabeçalho:** ladrilho, "Pagar" e o "Já paguei" (`secondary`, `sm`), como hoje.
2. **O valor da fatura que vem primeiro** (`faturaMaisAntiga`: a de vencimento mais antigo entre os cartões ativos — a vencida mais antiga ou, sem vencida, a próxima a vencer). É exatamente o que o "Já paguei" marca. Com 2 ou mais faturas, à direita, na mesma linha, o link **"+N faturas"** (N = as outras), `underline`, para `/bills?modo=pendentes`.
3. **Contexto:** `<nome do cartão> · <prazo>`. O prazo usa `rotuloDoPrazo`: "vence em 8 dias, 10/12", "vence em 3 dias, 05/12", "vence hoje, 02/12", "venceu há 53 dias" (vencida, sem a data).

Por situação:

| Situação | Ladrilho e ícone | Número | Contexto |
| --- | --- | --- | --- |
| Fatura com mais de 4 dias | neutro, `CalendarIcon` | normal | apagado |
| Vence em 4 dias ou menos | aviso, `ClockIcon` | normal | aviso |
| Vencida | perigo, `ExclamationTriangleIcon` | `text-destructive` | perigo |
| Nada para pagar | sucesso, `CheckIcon` | **"Em dia"** no lugar do valor, no mesmo corpo | "Nenhuma fatura fechada para pagar" |

- O "Já paguei" leva o nome acessível completo: "Já paguei a fatura do <cartão> de <mês do fechamento>, <valor>". Sem fatura, não há botão.
- O total de todas as faturas deixa de aparecer no painel (fica na frase do cabeçalho da página e em Contas a pagar). Decisão do dono ao escolher a opção A.

## Abordagens consideradas

Mockup `painel-pagar-opcoes.html`, comparado com a versão de hoje: **A · a próxima fatura em destaque** (escolhida); B · o total, com o "Já paguei ▾" abrindo a lista das faturas (um toque a mais com várias); C · o total sem vermelho, um selo no topo e o botão na linha da fatura (uns 5px mais alta, e o botão sai do canto das ações).

## Fora do escopo

- **Desfazer depois do "Já paguei"**: o fluxo de pagamento (`pagarFaturaDoPainel`, compartilhado com o Painel) não tem volta; fica para outra mudança.
- **Ponto de cor do cartão** no contexto, que o mockup mostra: o cartão não tem cor no banco. Sai.
- Os painéis Limite e Gasto, a página e as contas de `src/lib/credit-cards/` não mudam.

## Decisões de quem escreveu

- Na janela estreita (painel de ~190px), a linha do valor pode quebrar e o "+N faturas" descer; aceito, como a ação do cabeçalho já faz hoje.
- O ladrilho de sucesso usa `--success-muted` / `--success-muted-foreground`, no mesmo mapa `TOM_LADRILHO` dos outros tons.

## Restrições

As do design system (`AGENTS.md`): tokens, Heroicons pelo tamanho (`size-5` → `20/solid`), um `primary` por tela (o "Adicionar" da barra lateral), nada de componente em `src/app/`. Sem mudança de jornada: o botão e o link levam aos mesmos lugares de hoje.
