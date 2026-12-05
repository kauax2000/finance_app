# Botões v3: o de hoje, refinado

**Data:** 05/12/2026 · **Issue:** [WEL-67](https://linear.app/kauax/issue/WEL-67) · **Mockup aprovado:** https://claude.ai/artifact/HWE4FfrP5vSZZD6FWSitoQ (v3)

## O pedido

Excluir com o mesmo peso do primary, e primary e secondary mais refinados, com o Linear **só como
inspiração**. O dono recusou duas direções antes desta: a v1 (borda e brilho fortes) e a v2
(bordas de 5–9% e sombras empilhadas, medidas no site do Linear). As duas puxavam o app para um
produto de fios, e este app separa por preenchimento e espaço: o campo quase não tem contorno, as
tiras de superfície não têm fio, o `--secondary` é o preenchimento translúcido do iOS.

## A decisão (v3)

O botão continua o de hoje: as mesmas cores, a cápsula, os preenchimentos. **Nenhuma borda nova.**
Muda só:

1. **Excluir é tecla cheia.** `destructive` deixa o vermelho translúcido (`bg-destructive/10`, tinta
   `-muted-foreground`) e vira vermelho chapado com rótulo branco, nos dois temas: `oklch(0.58 0.21 27)`,
   hover `oklch(0.53 0.21 27)`. Branco sobre eles: **4,76:1** e **5,89:1**. Os tokens são novos
   (`--destructive-strong*`), porque o `--destructive` do escuro (0,704) carrega texto escuro e serve
   `Badge`, `Alert`, `Item tile`, `Stepper` e o deslize.
2. **Hover mais leve.** `tertiary`, `outline` e `floating`: de 12% para 6% no claro e de 10% para 7%
   no escuro. `secondary`: o realce cai de 60% de `--secondary-hover` para cerca de 25%.
3. **O primary perde o fio branco do hover** (`inset-ring` em `--primary-hover-ring`). O hover
   continua `--primary-hover`, um degrau mais suave: 0,29 no claro (era 0,32) e 0,90 no escuro (0,87).
4. **O clique encolhe** a 97% (`scale`), no lugar do afundar de 1px (`translate`). Vale para o
   `:active` e para a animação `AFUNDAR` do gatilho de menu.
5. **No escuro, o `secondary` ganha um fio de 6%** (`inset-ring` em `--foreground`/6), a única
   linha nova.

Foco, desabilitado, escada de tamanhos, cápsula, peças de marca, `link` e `underline` não mudam.

## Em aberto

- **Excluir suave.** Recomendação: não manter. Tudo que é `destructive` vira forte; a lixeira numa
  linha de lista, se existir, passa a `tertiary` com ícone. A tarefa 6 do plano lista os usos para o
  dono confirmar. Se ele pedir, entra `destructiveSoft` com o desenho de hoje.
