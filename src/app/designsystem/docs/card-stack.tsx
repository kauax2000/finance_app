"use client"

import * as React from "react"

import { RegisteredCreditCardFace } from "@/components/credit-cards/registered-credit-card-face"
import { CardStack, CardStackSkeleton, type CardStackEntry } from "@/components/ui/card-stack"
import { Caption } from "@/components/ui/typography"
import { Controles, DocNote, DocSection, Eixo, Interruptor, Interruptores, PropsTable, Usage } from "../ds-doc"
import { IphoneFrame } from "../ds-frame"

/** Os cartões da carteira "Casa" em 1 de dezembro, na ordem de urgência. */
const CARTOES = [
  { id: "nubank", name: "Nubank Roxinho", brand: "Mastercard", last_four: "4821", rotulo: "A pagar · vence 4 dez", valor: "R$ 2.184,30" },
  { id: "itau", name: "Itaú Click", brand: "Visa", last_four: "0937", rotulo: "A pagar · vence 10 dez", valor: "R$ 846,12" },
  { id: "inter", name: "Inter Gold", brand: "Elo", last_four: "5562", rotulo: "Aberta · fecha 18 dez", valor: "R$ 1.392,75" },
  { id: "amex", name: "Amex Green", brand: "American Express", last_four: "1004", rotulo: "Aberta · fecha 26 dez", valor: "R$ 318,40" },
] as const

type Cartao = (typeof CARTOES)[number]

/** A faixa: o topo do próprio cartão sob um véu, com nome, rótulo e valor (o chip e a bandeira do rosto ficam atrás do véu). O `dark` faz os tokens lerem sobre o cartão escuro. */
function Faixa({ c }: { c: Cartao }) {
  return (
    <div className="dark relative text-foreground">
      <RegisteredCreditCardFace card={{ ...c, is_active: true }} />
      <div className="absolute inset-x-0 top-0 flex h-15.5 items-start justify-between gap-3 bg-background/70 px-4 pt-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{c.name}</p>
          <p className="truncate text-xs text-muted-foreground">{c.rotulo}</p>
        </div>
        <p className="nums shrink-0 text-sm font-semibold">{c.valor}</p>
      </div>
    </div>
  )
}

const itens = (lista: readonly Cartao[]): CardStackEntry[] =>
  lista.map((c) => ({
    id: c.id,
    label: `${c.name}, ${c.rotulo}, ${c.valor}`,
    strip: <Faixa c={c} />,
    face: <RegisteredCreditCardFace card={{ ...c, is_active: true }} size="md" />,
  }))

const QUANTOS = ["2", "3", "4"] as const
const ORDENS = ["urgência", "nome"] as const

function DemoNaTela() {
  const [quantos, setQuantos] = React.useState<(typeof QUANTOS)[number]>("4")
  const [ordem, setOrdem] = React.useState<(typeof ORDENS)[number]>("urgência")
  const [selecionado, setSelecionado] = React.useState(false)
  const [tocado, setTocado] = React.useState<string | null>(null)
  const [toque, setToque] = React.useState(true)

  const lista = React.useMemo(() => {
    const base = CARTOES.slice(0, Number(quantos))
    return ordem === "nome" ? [...base].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")) : base
  }, [quantos, ordem])

  return (
    <div className="flex w-full flex-col gap-3">
      <Controles
        inicio={<Eixo rotulo="items" valores={QUANTOS} valor={quantos} onChange={setQuantos} />}
        fim={
          <>
            <Eixo rotulo="ordem" valores={ORDENS} valor={ordem} onChange={setOrdem} />
            <Interruptores>
              <Interruptor id="cs-selected" rotulo="selectedId" valor={selecionado} onChange={setSelecionado} />
              <Interruptor id="cs-onselect" rotulo="onSelect" valor={toque} onChange={setToque} />
            </Interruptores>
          </>
        }
      />
      <div className="mx-auto w-full max-w-sm">
        <CardStack
          aria-label="Cartões da carteira Casa"
          items={itens(lista)}
          selectedId={selecionado ? "itau" : undefined}
          onSelect={toque ? (id) => setTocado(CARTOES.find((c) => c.id === id)?.name ?? id) : undefined}
        />
      </div>
      <Caption aria-live="polite">{!toque ? "Só leitura: nenhum cartão é botão." : tocado ? `Abrir o resumo do ${tocado}` : "Toque num cartão, ou troque a ordem."}</Caption>
    </div>
  )
}

function NoTelefone() {
  return (
    <IphoneFrame title="A pilha num iPhone">
      <div className="flex h-full flex-col gap-3 px-4 pt-16">
        <CardStack aria-label="Cartões da carteira Casa" items={itens(CARTOES)} onSelect={() => {}} />
        <Caption>4 cartões · a pagar nos próximos 10 dias R$ 3.030,42</Caption>
      </div>
    </IphoneFrame>
  )
}

export default function CardStackDoc() {
  return (
    <>
      <Usage>
        A lista de cartões de crédito no telefone, como a Carteira do iOS: cada cartão mostra só a faixa de cima, com o nome e o que importa dele (a fatura a pagar ou a aberta, com a data), e o de baixo aparece inteiro. Tocar num cartão abre o resumo dele. Uma lista em que o cartão não é o objeto é o <code>Item</code>; cartões lado a lado, no desktop, são uma grade de <code>Card</code>. A lista de Cartões do app a usa abaixo de 768px.
      </Usage>

      <DocSection
        title="Na tela"
        description="A ordem é a de items: quem chama decide (na lista de Cartões, a urgência). Trocar a ordem leva cada cartão ao lugar novo na mola; com movimento reduzido, ele aparece lá. O último da lista é o que aparece inteiro."
        code={`<CardStack
  aria-label="Cartões da carteira Casa"
  items={cartoes.map((c) => ({
    id: c.id,
    label: \`\${c.nome}, \${c.rotulo}\`,
    strip: <FaixaDoCartao cartao={c} />,
    face: <RegisteredCreditCardFace card={c} size="md" />,
  }))}
  onSelect={(id) => router.push(\`/credit-cards/\${id}\`)}
/>`}
        previewClassName="items-stretch"
      >
        <DemoNaTela />
      </DocSection>

      <DocNote title="62 à vista, e o alvo é a parte à vista">
        Cada cartão depois do primeiro sobe 22px (o <code>rounded-surface</code>) sobre o de trás, para os cantos de cima pousarem no corpo dele. A caixa da faixa mede 84, e sobram 62 à vista — a medida do mockup aprovado. O alvo de toque é o que se vê: 62 na faixa e o cartão inteiro no de baixo, os dois acima dos 44.
      </DocNote>

      <DocNote title="A pilha não declara cor">
        A faixa e o rosto trazem a cor do cartão (do catálogo pelo nome), e o texto da faixa vem do nó passado, por isso a pilha vale nos dois temas sem mudar nada. A faixa ocupa a caixa inteira: alinhe o conteúdo ao topo, porque só os 62 de cima ficam à vista. Aqui a faixa é o topo do próprio <code>RegisteredCreditCardFace</code> com o texto por cima, em branco gravado, porque a cor do cartão é escura nos dois temas.
      </DocNote>

      <DocNote title="Cada cartão é um botão">
        Um <code>button</code> por cartão, numa lista com nome (<code>aria-label</code>, obrigatório): Tab anda entre eles, Enter e espaço abrem, e o nome acessível é o texto da faixa. O rosto do cartão é <code>aria-hidden</code>, então o de baixo lê a própria faixa, escondida da vista (<code>sr-only</code>): nenhum botão fica sem nome. <code>label</code>, quando passado, vence como <code>aria-label</code>. O selecionado (<code>selectedId</code>) é dito por <code>aria-current</code> e desenhado por um contorno afastado 2px, que não disputa com o anel de foco.
      </DocNote>

      <DocNote title="Sem onSelect, só leitura">
        Sem <code>onSelect</code> nenhum cartão é botão: cada um é um bloco sem papel, sem parada de Tab, e o <code>label</code> vira o texto lido (<code>sr-only</code>), com a faixa e o rosto fora da leitura. É a pilha do convidado na lista de Cartões, que vê os cartões mas não abre o detalhe: um botão que não faz nada seria anunciado e ganharia uma parada de Tab por cartão.
      </DocNote>

      <DocSection
        title="No telefone"
        description="O lugar dela: a lista de Cartões abaixo de 768px. No cursor o cartão sobe 4px; no toque, 2px."
      >
        <NoTelefone />
      </DocSection>

      <DocSection
        title="Esqueleto"
        description="As faixas e o cartão de baixo, na mesma sobreposição, separados por um anel da cor da página. group={false} dentro de um esqueleto de página."
        code={`<CardStackSkeleton count={3} />`}
        previewClassName="items-stretch"
      >
        <div className="mx-auto w-full max-w-sm">
          <CardStackSkeleton count={3} />
        </div>
      </DocSection>

      <PropsTable
        title="Props de CardStack"
        rows={[
          { prop: "items", type: "Array<{ id: string; strip: ReactNode; face: ReactNode; label?: string }>", description: "Os cartões, na ordem em que empilham. Todos menos o último mostram a strip (62 à vista); o último mostra a face inteira. label é o nome do botão quando o nó não tem texto lido (sem onSelect, o texto lido do cartão)." },
          { prop: "onSelect", type: "(id: string) => void", description: "O toque num cartão. Sem ele a pilha só se lê: nenhum cartão é botão, e o label vira texto lido." },
          { prop: "selectedId", type: "string", description: "O cartão escolhido: aria-current e o contorno." },
          { prop: "aria-label", type: "string", description: "O nome da lista. Obrigatório." },
        ]}
      />

      <PropsTable
        title="Props de CardStackItem e CardStackSkeleton"
        rows={[
          { prop: "strip · face", type: "ReactNode · ReactNode", description: "CardStackItem: a faixa e o rosto. Não declaram cor." },
          { prop: "expanded", type: "boolean", default: "false", description: "CardStackItem: mostra a face inteira em vez da faixa (o de baixo)." },
          { prop: "selected", type: "boolean", default: "false", description: "CardStackItem: aria-current e o contorno." },
          { prop: "count · group", type: "number · boolean", default: "3 · true", description: "CardStackSkeleton: quantos cartões, e o SkeletonGroup em volta." },
        ]}
      />
    </>
  )
}
