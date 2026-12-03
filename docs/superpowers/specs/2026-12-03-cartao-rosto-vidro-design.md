# Cartões: o rosto do cartão em vidro, com a cor de cada cartão

Data: 03/12/2026 · Mockup aprovado: `docs/design/cartoes/cartao-glass-opcoes.html` (a página
mostra só a versão aprovada; as rodadas anteriores estão no histórico do git desse arquivo).

## Intenção

O rosto do cartão (`RegisteredCreditCardFace`) é o protagonista da tela de Cartões, do formulário
e do painel. Hoje ele é um degradê radial azul-escuro igual para todo mundo, com chip, número em
fonte mono e validade: parece um cartão genérico de interface. A pessoa quer reconhecer **o
cartão dela** de relance (o Bradesco Visa Infinite preto, o Nubank Ultravioleta roxo-escuro) e
sentir que ele é um objeto: vidro fosco, texto gravado, luz que pega na borda quando inclina.

Junto vem a **lista inteligente**: ao digitar o nome do cartão no formulário, o app sugere
bancos e produtos (Nubank Ultravioleta, Itaú Personnalité Black…) e o rosto já se pinta na cor
daquele cartão.

## Objetivos, não objetivos, anti-objetivos

**Objetivos**

- Rosto em vidro fosco sobre uma "aurora" com as cores do cartão.
- Texto mínimo, cada coisa uma vez (layout T1, como a Wise).
- Texto gravado em baixo relevo (E2+), nítido parado e em movimento.
- Luz fixa no ambiente: só a aresta de vidro acende do lado virado para a luz (L2).
- Cor real por produto quando conhecida; senão regra por tipo; senão cor do banco.
- Lista inteligente de bancos e produtos no campo Nome do formulário.

**Não objetivos**

- Nenhuma mudança no banco de dados nem na API: o cartão continua com `name`, `last_four`,
  `brand`, validade e `is_active`. Banco, tipo e cores são deduzidos do `name`.
- Não mexer no layout das telas que usam o rosto (grade, pilha, detalhe, painel), além do
  necessário para o nome que sai do rosto (ver "Nome fora do rosto").
- Não trocar o arredondado: o cartão segue o raio do sistema (`rounded-2xl`), por decisão do dono.

**Anti-objetivos** (seria fracasso mesmo funcionando)

- Texto que borra ou treme quando o cartão inclina.
- Brilho forte ou "ponto de luz" que segue o ponteiro (cara de cartão antigo).
- Cartão preto com tom da cor do banco (o Bradesco Infinite ficou vinho e foi rejeitado).
- Fonte mono de "número de cartão" ou cara de cartão falso.
- Re-render por quadro em listas de cartões (a rodada 250 já tirou isso; não pode voltar).

## Abordagens

1. **Reescrever `RegisteredCreditCardFace` no lugar, mesma API** (escolhida, decisão minha). Todos
   os 8 lugares que usam o rosto mudam juntos, sem flag e sem duas versões convivendo; as props
   (`card`, `size`, `showInactiveBadge`, `className`) ficam iguais.
2. Componente novo ao lado e migrar tela a tela. Mais seguro em teoria, mas deixa dois cartões
   diferentes no app durante a migração e duplica código; o dono quer o cartão novo em todo lugar.
3. Só trocar as cores (paleta por banco) no rosto atual. Barato, mas não entrega o vidro, o texto
   nem a luz, que foram o centro das rodadas.

## O que foi decidido (como o dono aprovou no mockup)

### Material (G2 "frost ref")

- Fundo: três manchas borradas (`blur ~46px`) com as cores `c0` (canto de cima à esquerda),
  `c2` (canto de baixo à direita) e `c3` (meio), sobre a base `c1`.
- Vidro: `backdrop-filter: blur(48px) saturate(1.15) brightness(1.06)`; véu leitoso
  `linear-gradient(170deg, white .22 → .12 → .08)`; leite (radial em cima) com opacidade .5.
- Grão fino: ruído fractal 1px, `mix-blend-mode: overlay`, opacidade **9%** (7% sumia, 12% virava areia).
- Contorno: fio de .5px, sem bisel e sem risco de brilho no topo.
- **Cartões escuros** (base com luminosidade < 0,2): véu leitoso bem mais fino
  (white .07 → .035 → .02, sem `brightness`) e leite a .22, senão o preto vira cinza.
- Valores exatos: classes `.frost.ref`, `.frost.ref.escuro` no mockup.

### Texto (T1 "Marca") e fonte

- Banco grande no canto de cima à esquerda: **Sora 600**, `6cqw`, `letter-spacing -.04em`.
- Tipo pequeno no canto de cima à direita (Black, Ultravioleta…): Inter Tight 500, `2.5cqw`,
  maiúsculas, `letter-spacing .22em`. Some quando a bandeira já imprime a versão (o lockup do
  Visa escreve INFINITE).
- Embaixo: `•• 3063` (Inter Tight 500, `3.2cqw`, números tabulares) e a bandeira à direita.
- Fora do rosto: sem validade, sem chip, sem nome completo, sem fonte mono.
- Mastercard fica colorido; no Black, cinza. Visa é de uma cor só e grava junto com o texto.

### Gravado (E2+)

- Letra sólida `rgba(255,255,255,.86)`.
- Duas bordas nítidas, **sem desfoque e sem deslocamento**: escura em cima
  `0 -.6px 0 rgba(0,0,0,var(--sh))` e lábio claro embaixo `0 .6px 0 rgba(255,255,255,var(--hl))`.
- Só a intensidade muda com a inclinação: `--sh = .20 + ty*.06 + lift*.05`,
  `--hl = .44 - ty*.10 + lift*.10`. O Visa leva o mesmo par como `drop-shadow`.

### Luz (L2) e movimento

- A luz é fixa no ambiente. A aresta de vidro é um gradiente linear de ângulo
  `140deg + tx*50deg - ty*35deg`. O lado da luz fica com `.30 + lift*.40` e o oposto com
  `.10 + lift*.14`. Fio de .75px.
- Reflexo diagonal muito fraco: pico `.012 + lift*.035` e, em cartão escuro, `.008 + lift*.022`.
  Largo, de 18% a 82%.
- Movimento:
  - Inclinação máxima 10°, numa mola (`k .075`, amortecimento `.8`).
  - `lift` sobe a 1 sob o cursor (`k .07`) e o cartão avança `translateZ(lift*10px)`.
  - A sombra no chão anda ao contrário da luz.
- Variáveis que a inclinação publica no elemento: `--tx`/`--ty` (inclinação de -1 a 1) e `--lift`.

### Cor por cartão

Ordem de decisão:

1. Tabela por produto (cor real; ex.: Nubank Ultravioleta).
2. Tipos premium (Black, Infinite, Nanquim, Unique, Prime, Personnalité) são **preto neutro**, sem
   cor do banco: `#202124 / #111214 / #08090a / #26282c`.
3. Platinum é prata; Gold é dourado.
4. Senão, a cor do banco (21 bancos).
5. Nome desconhecido fica grafite.

Os dados completos (bancos, apelidos, produtos, tipos, redes, a tabela `CARTOES`) estão no
mockup e passam para o app como estão.

### Lista inteligente

No campo Nome do formulário, sugestões de produtos enquanto digita: por palavra do produto e por
apelido do banco, como `sugerir()` do mockup.

Ao escolher uma sugestão:

- O nome é preenchido.
- Se a bandeira estiver vazia e o produto a deduzir, a bandeira também é preenchida.
- O rosto ao lado já se pinta.

Nome livre continua valendo, e o cartão fica grafite.

### Detalhes acertados na revisão

- **Texto sempre branco.** No mockup aprovado o vidro força texto branco em todos os cartões,
  inclusive Gold, Platinum, Banco do Brasil e PicPay. O `ink` escuro da paleta antiga não entra.
  `coresDoCartao` devolve `{ c0, c1, c2, c3, escuro }`.
- **Bandeira** (decisão minha):
  - `card.brand` salvo manda sempre.
  - Mastercard fica colorido; no Black, cinza.
  - Visa, Elo, American Express, Hipercard, Diners Club e Discover usam as marcas de
    `credit-card-brand-logos.tsx` numa cor só e gravam junto com o texto, como o Visa.
  - `entender` só preenche a bandeira quando ela está vazia: na hora de escolher a sugestão no
    formulário e no desenho de um cartão salvo sem bandeira. Uma bandeira escolhida à mão nunca é
    sobrescrita.
- **Mesmo rosto nos dois temas** (decisão minha): o cartão é um objeto, não muda com o tema. As cores
  do catálogo são dados em `src/lib/`, não tokens do sistema.
- **Testes** (decisão minha): seguir o padrão do repositório, que é Vitest em ambiente `node`, com
  arquivos `.ts`.
  - O catálogo leva testes de funções puras.
  - O rosto leva teste de render por `renderToStaticMarkup` se ele já roda nesse ambiente. Senão,
    leva o mesmo tipo de teste por leitura do código-fonte que `cartoes-pilha.test.ts` usa.

## Onde mexe

- **Novo `src/lib/cartoes-catalogo.ts`:** dados e funções puras (`entender`, `sugerir`,
  `coresDoCartao`), com testes.
- **`registered-credit-card-face.tsx`:** o rosto novo.
  - Lê banco, tipo e cores de `coresDoCartao(card.name)`.
  - A bandeira vem de `card.brand`. Se ela estiver vazia, vem do que `entender` deduzir.
  - O badge de inativo continua.
- **`credit-card-face-tilt.tsx`:** a física nova.
  - Mola, 10°, `lift`, e publica `--tx`, `--ty`, `--lift` por variáveis CSS no elemento, sem
    `setState` por quadro.
  - Continua só com mouse e respeitando `prefers-reduced-motion`.
- **`cartoes-pilha.tsx` (`FaixaDoCartao`), decisão do dono:** a faixa de cada cartão acima da pilha
  passa a usar `coresDoCartao(item.card.name)`, para combinar com o rosto (o Nubank roxo não pode
  ter faixa azul genérica).
  - Continua **sem vidro**: o `backdrop-filter` deixa os cantos retos no Chrome. A faixa é um
    degradê das cores do cartão (`c0` → `c1` → `c2`), com o texto branco gravado (E2+ parado,
    sem inclinação).
  - Cartão preto fica preto neutro na faixa também.
  - `cartoes-pilha.test.ts:121` hoje exige `brandToPalette` no código; passa a exigir
    `coresDoCartao`. A regra de "sem backdrop/blur" fica.
- **`credit-card-brand-theme.ts`:** `brandToPalette` deixa de pintar o rosto e a faixa. Deve ser
  removido se nada mais o usar.
- **`credit-card-form-fields.tsx`:** o campo Nome vira um combobox com a lista. Ele espelha o
  `ui/combobox.tsx` que já existe.
- **`src/app/layout.tsx`:** carregar Sora (600) e Inter Tight (500) por `next/font/google`, como
  Inter, Geist Mono e Ledger já são.

### Nome fora do rosto

O rosto deixa de escrever o nome completo.

- A grade (`cartao-da-grade.tsx`) já passa `showName={false}` e escreve o nome acima do cartão.
- Os outros usos devem continuar mostrando o nome perto do cartão onde ele era a única
  identificação (pilha, detalhe, painel). Cada um deve ser conferido.
- A prop `showName` vira desnecessária e pode sair.

## O que fica para quem constrói

- Estrutura interna do componente (camadas como divs ou pseudo-elementos, Tailwind ou CSS
  module), desde que o resultado bata com o mockup lado a lado.
- O tamanho `sm` mantém as proporções por `cqw`. Abaixo de ~120px de largura, o tipo pequeno pode
  sumir, se não couber.
- Testes: catálogo (dedução de banco, tipo e rede, ordem das cores, sugestões) e um teste de
  render do rosto para nome conhecido, premium e desconhecido. Sem E2E completo.
