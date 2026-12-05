"use client"

import { ArrowPathIcon, PlusIcon, SparklesIcon, TrashIcon } from "@heroicons/react/16/solid"
import { Button } from "@/components/ui/button"
import { FormSubmit } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { DocNote, DocSection, PropsTable, Usage } from "../ds-doc"

const TAMANHOS = [
  { size: "xs", px: 24 },
  { size: "sm", px: 28 },
  { size: "md", px: 32 },
  { size: "lg", px: 36 },
  { size: "xl", px: 40 },
] as const

const ICONES = ["icon-xs", "icon-sm", "icon-md", "icon-lg", "icon-xl"] as const

const PESOS = ["primary", "secondary", "tertiary", "outline", "destructive", "brand"] as const

export default function ButtonDoc() {
  return (
    <>
      <Usage>
        Toda ação clicável. Se navega, é um link dentro de <code>asChild</code>. Nunca um <code>&lt;div onClick&gt;</code>: ele não recebe foco, não responde ao Enter e não é anunciado como controle.
      </Usage>

      <DocSection
        title="Hierarquia"
        description="Três degraus que descem em peso: primary preenche de preto (branco no escuro), secondary de cinza, tertiary não preenche. Uma tela tem um primary só."
        code={`<Button>primary</Button>
<Button variant="secondary">secondary</Button>
<Button variant="tertiary">tertiary</Button>`}
      >
        <Button>primary</Button>
        <Button variant="secondary">secondary</Button>
        <Button variant="tertiary">tertiary</Button>
      </DocSection>

      <DocSection
        title="O primário é a tecla chapada"
        description="A tecla preta (branca no escuro), que muda um tom no cursor, no toque e com o menu aberto (clareia no claro, escurece no escuro), sem cor nenhuma. Enviando, a opacidade fica cheia, para salvando não ler como desabilitado."
        code={`<Button size="xl" className="w-64">continuar</Button>
<Button>salvar</Button>
<Button disabled>desabilitado</Button>
<FormSubmit pending pendingLabel="salvando">salvar</FormSubmit>`}
        previewClassName="flex-wrap"
      >
        <Button size="xl" className="w-64">
          continuar
        </Button>
        <Button>salvar</Button>
        <Button disabled>desabilitado</Button>
        <FormSubmit pending pendingLabel="salvando">
          salvar
        </FormSubmit>
      </DocSection>

      <DocSection
        title="Fora da escada"
        description="outline quando o controle precisa de contorno próprio e nenhum degrau serve, floating para a ação que paira sobre o conteúdo — a placa flutuante da casa, com anel e sombra —, destructive para o que não tem volta — a tecla vermelha cheia, forte como o primary, com rótulo branco e os tokens próprios --destructive-strong, iguais nos dois temas —, link para a ação que se comporta como texto — sem traço em repouso, ele entra pela esquerda no cursor —, e underline para o link no meio de uma frase: na tinta do texto, com o traço que aparece inteiro, sem andar, no cursor e no toque."
        code={`<Button variant="outline">outline</Button>
<Button variant="floating">floating</Button>
<Button variant="destructive">destructive</Button>
<Button variant="link">link</Button>
<Button variant="underline">underline</Button>`}
      >
        <Button variant="outline">outline</Button>
        <Button variant="floating">floating</Button>
        <Button variant="destructive">destructive</Button>
        <Button variant="link">link</Button>
        <Button variant="underline">underline</Button>
      </DocSection>

      <DocSection
        title="A marca"
        description="brand é o CTA de marca: neutro em repouso, com a borda que acende em arco-íris conforme o ponteiro se aproxima — o brilho do Alert, do Card e do Badge. Passe o mouse perto. brandColorful é a tecla preta em que, no cursor e no toque, cinco paradas do arco-íris florescem do centro, comprimidas e borradas, abrindo até as bordas na mola da casa — o Button Colorful da Kokonut UI, que foi o primário até a rodada 240. brandOutline é a tecla preta com o arco-íris deslizando na borda de baixo e brilhando embaixo dela — o Rainbow Button da Magic UI —, sempre aceso, para quando a marca não pode depender do ponteiro. brandTertiary é o terciário da IA: em repouso só a tinta, e no cursor e no toque um arco-íris borrado acende atrás do rótulo no formato da cápsula, com as bordas em aurora (um halo de poucos pixels escapa), deslizando num laço. Os quatro: um por tela."
        code={`<Button variant="brand" size="xl">entrar</Button>
<Button variant="brandColorful" size="xl">continuar</Button>
<Button variant="brandOutline" size="xl">começar</Button>
<Button variant="brandTertiary" size="xl"><SparklesIcon data-icon="inline-start" />IA categorizou 4</Button>`}
        previewClassName="gap-6 py-10"
      >
        <Button variant="brand" size="xl">
          entrar
        </Button>
        <Button variant="brandColorful" size="xl">
          continuar
        </Button>
        <Button variant="brandOutline" size="xl">
          começar
        </Button>
        <Button variant="brandTertiary" size="xl">
          <SparklesIcon data-icon="inline-start" />IA categorizou 4
        </Button>
      </DocSection>

      <DocNote title="Cada peso responde ao cursor de um jeito">
        <code>primary</code> e <code>destructive</code> mudam a tecla um tom; <code>secondary</code>, <code>tertiary</code>, <code>outline</code> e <code>floating</code> pintam a cor de hover do peso <strong>por cima do fundo, chapada</strong> e leve (a tinta do texto a 6%, 7% no escuro; o <code>secondary</code> a 25% do <code>--secondary-hover</code>), esmaecendo no ritmo da casa, e no toque também — sem florescer; <code>brandColorful</code> floresce o degradê da marca do centro; <code>brand</code> acende o arco da borda e <strong>não troca o fundo</strong> — o anel pinta por cima dele, e a troca sumiria na fatia virada para o ponteiro; <code>brandOutline</code> muda a tecla um tom; e o <code>link</code> desenha o traço. A mecânica está comentada em <code>button.tsx</code> e nas utilities <code>button-hover</code>, <code>button-colorful</code>, <code>brand-glow</code> e <code>link-sweep</code> de <code>globals.css</code>. No toque não há brilho: ele precisa de ponteiro fino, e ali o <code>brand</code> é o botão neutro. Todo peso encolhe a 97% no clique, e volta; com movimento reduzido, não. No escuro o <code>secondary</code> leva um fio interno de 6%, a única borda da escada.
      </DocNote>

      <DocNote title="Duas ações lado a lado: a segunda não preenche">
        A ação que a tela propõe é <code>primary</code>, e a que a acompanha é <code>tertiary</code>. Dois preenchimentos lado a lado disputam, e o olho tem de comparar as duas caixas para achar a principal. <code>secondary</code> continua certo sozinho, ou num par de duas ações do mesmo peso.
      </DocNote>

      <DocSection
        title="Tamanhos"
        description="De 24 a 40 em degraus de 4, a escada de controle do sistema. O padrão é lg (36), a altura do campo ao lado; no dedo md, lg e xl sobem a 44. xs e sm são para dentro de outro controle: ficam no desenho, e no toque um alvo invisível de 44 cobre a altura."
        code={TAMANHOS.map((t) => `<Button size="${t.size}">${t.size}</Button>`).join("\n")}
        previewClassName="flex-wrap items-end gap-4"
      >
        {TAMANHOS.map((t) => (
          <div key={t.size} className="flex flex-col items-center gap-2">
            <Button size={t.size}>{t.size}</Button>
            <span className="nums text-2xs text-muted-foreground">{t.px}px</span>
          </div>
        ))}
      </DocSection>

      <DocSection
        title="Só ícone"
        description="icon-xs a icon-xl espelham a escada de texto degrau a degrau. Ao lado de um botão de texto, use o par (md com icon-md), e o aria-label é obrigatório."
        code={ICONES.map((s) => `<Button size="${s}" aria-label="Adicionar"><PlusIcon aria-hidden /></Button>`).join("\n")}
        previewClassName="flex-wrap items-end gap-4"
      >
        {ICONES.map((s, i) => (
          <div key={s} className="flex flex-col items-center gap-2">
            <Button size={s} aria-label="Adicionar">
              <PlusIcon aria-hidden />
            </Button>
            <span className="nums text-2xs text-muted-foreground">{TAMANHOS[i].px}px</span>
          </div>
        ))}
      </DocSection>

      <DocSection
        title="A forma: cápsula"
        description="Todo botão é cápsula, em todo peso e todo degrau, e nos icon-* a cápsula é um círculo — o controle do iOS 26. O recuo lateral é meio degrau maior que o de um retângulo, porque a curva come o canto. Não há eixo de forma: o shape=&quot;pill&quot; de antes virou o padrão (rodada 240)."
        code={`<Button>continuar</Button>
<Button variant="secondary">secondary</Button>
<Button size="icon-md" aria-label="Adicionar"><PlusIcon aria-hidden /></Button>`}
        previewClassName="flex-wrap items-center gap-3"
      >
        {PESOS.map((v) => (
          <Button key={v} variant={v}>
            {v}
          </Button>
        ))}
        <Button size="icon-md" variant="secondary" aria-label="Adicionar">
          <PlusIcon aria-hidden />
        </Button>
      </DocSection>

      <DocSection
        title="Colado a um campo"
        description="Input, SelectTrigger, NativeSelect e ComboboxTrigger falam a mesma escada, então alinham sem declarar size."
        code={`<Input placeholder="Input · md" />
<Button>Button · md</Button>`}
      >
        <div className="flex w-full max-w-sm items-center gap-2">
          <Input placeholder="Input · md" aria-label="Exemplo de campo" />
          <Button>Button · md</Button>
        </div>
      </DocSection>

      <DocSection
        title="Com ícone e desabilitado"
        description="O ícone é micro (16/solid) e o componente dá o corpo e o respiro. Desabilitado cai a 50%; enviando (aria-busy, pelo FormSubmit) fica cheio, para salvando não ler como desabilitado."
        code={`<Button><PlusIcon aria-hidden />com ícone</Button>
<Button variant="destructive"><TrashIcon aria-hidden />excluir</Button>
<Button disabled>desabilitado</Button>`}
      >
        <Button>
          <PlusIcon aria-hidden />
          com ícone
        </Button>
        <Button variant="destructive">
          <TrashIcon aria-hidden />
          excluir
        </Button>
        <Button disabled>desabilitado</Button>
      </DocSection>

      <DocSection
        title="O ícone que gira"
        description="iconMotion=&quot;spin&quot; gira o ícone meia-volta no cursor e no toque, na mola da casa, e ele volta ao sair. É o do tentar novamente: o ArrowPathIcon é simétrico a 180°, e a meia-volta lê como uma volta inteira. Com movimento reduzido, não gira."
        code={`<Button iconMotion="spin"><ArrowPathIcon aria-hidden />tentar novamente</Button>`}
      >
        <Button iconMotion="spin">
          <ArrowPathIcon aria-hidden />
          tentar novamente
        </Button>
        <Button variant="tertiary" iconMotion="spin">
          <ArrowPathIcon aria-hidden />
          atualizar
        </Button>
      </DocSection>

      <DocNote title="A maiúscula inicial é do sistema">
        O botão embrulha texto cru num <code>span</code> com <code>::first-letter</code>: <code>salvar</code> sai <strong>Salvar</strong>. Para manter minúscula, passe um elemento — <code>&lt;Button&gt;&lt;span&gt;git push&lt;/span&gt;&lt;/Button&gt;</code> sai intacto. Com <code>asChild</code> o embrulho desce um nível e cobre o texto do <code>Link</code>.
      </DocNote>

      <DocNote title="Rodapé de diálogo: uma hierarquia só">
        Vale para todo <code>Dialog</code> e <code>AlertDialog</code>: cancelar vem antes e é <code>tertiary</code>; a ação é <code>primary</code>, ou <code>destructive</code> quando não tem volta.
      </DocNote>

      <DocNote title="type=&quot;submit&quot; é só da ação principal">
        Dentro de um <code>Form</code> o Enter aciona o submit. Cancelar, dispensar e alternar levam <code>type=&quot;button&quot;</code> — sem isso, cancelar vira o alvo do Enter e o formulário fecha em vez de salvar.
      </DocNote>

      <DocNote title="Não existe size=&quot;default&quot; nem variant=&quot;ghost&quot;">
        O nome dizia &ldquo;o padrão&rdquo; e apontava para 36, que deixou de ser o padrão. Use <code>lg</code> e <code>icon-lg</code>; nos variants, <code>default</code> virou <code>primary</code> e <code>ghost</code> virou <code>tertiary</code>, para o nome dizer o degrau. Os dois saíram do tipo, então o compilador acusa quem os escrever.
      </DocNote>

      <PropsTable
        rows={[
          {
            prop: "variant",
            type: '"primary" | "secondary" | "tertiary" | "outline" | "floating" | "destructive" | "link" | "underline" | "brand" | "brandColorful" | "brandOutline" | "brandTertiary"',
            default: '"primary"',
            description: "O degrau da hierarquia; outline, floating, destructive, link e os dois de marca ficam fora da escada.",
          },
          {
            prop: "size",
            type: '"xs" | "sm" | "md" | "lg" | "xl" | "icon-xs" | "icon-sm" | "icon-md" | "icon-lg" | "icon-xl"',
            default: '"lg"',
            description: "Altura de 24 a 40; icon-* é quadrado. No dedo md, lg, icon-md e icon-lg medem 40.",
          },
          {
            prop: "iconMotion",
            type: '"none" | "spin"',
            default: '"none"',
            description: "spin: o ícone gira meia-volta no cursor e no toque — o do tentar novamente.",
          },
          {
            prop: "asChild",
            type: "boolean",
            default: "false",
            description: "Passa o estilo para o filho. Use com <Link>.",
          },
        ]}
      />
    </>
  )
}
