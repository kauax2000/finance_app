"use client"

import * as React from "react"

import { LimitBar, LimitBarSkeleton } from "@/components/ui/limit-bar"
import { Caption } from "@/components/ui/typography"
import { Controles, DocNote, DocSection, Eixo, Interruptor, Interruptores, PropsTable, Usage } from "../ds-doc"
import { IphoneFrame } from "../ds-frame"

/** Os três cartões da carteira "Casa" em 1 de dezembro, os do mockup aprovado. */
const CARTOES = {
  nubank: { nome: "Nubank Roxinho", limite: 8000, disponivel: 3905.7, segments: { fechada: 2184.3, aberta: 1150, parcelas: 760 } },
  itau: { nome: "Itaú Azul", limite: 5000, disponivel: 3280, segments: { fechada: 0, aberta: 1240, parcelas: 480 } },
  inter: { nome: "Inter Gold", limite: 3000, disponivel: -312.4, segments: { fechada: 1840, aberta: 960.4, parcelas: 512 } },
} as const

const TAMANHOS = ["md", "sm"] as const
const QUAIS = ["nubank", "itau", "inter"] as const
const ROTULOS_QUAIS = { nubank: "Nubank", itau: "Itaú", inter: "Inter (passou)" } as const

function DemoNaTela() {
  const [size, setSize] = React.useState<(typeof TAMANHOS)[number]>("md")
  const [qual, setQual] = React.useState<(typeof QUAIS)[number]>("nubank")
  const [legenda, setLegenda] = React.useState(true)
  const c = CARTOES[qual]

  return (
    <div className="flex w-full flex-col gap-3">
      <Controles
        inicio={<Eixo rotulo="size" valores={TAMANHOS} valor={size} onChange={setSize} />}
        fim={
          <>
            <Eixo rotulo="cartão" valores={QUAIS} valor={qual} onChange={setQual} rotulos={ROTULOS_QUAIS} />
            <Interruptores>
              <Interruptor id="lb-legend" rotulo="legend" valor={legenda} onChange={setLegenda} />
            </Interruptores>
          </>
        }
      />
      <div className="mx-auto w-full max-w-sm">
        <LimitBar
          aria-label={`Limite do ${c.nome}`}
          size={size}
          legend={legenda}
          segments={c.segments}
          limite={c.limite}
          disponivel={c.disponivel}
        />
      </div>
    </div>
  )
}

function NoTelefone() {
  const c = CARTOES.nubank
  return (
    <IphoneFrame title="O limite no detalhe do cartão">
      <div className="flex h-full flex-col gap-2 px-4 pt-16">
        <Caption>Limite</Caption>
        <LimitBar aria-label={`Limite do ${c.nome}`} segments={c.segments} limite={c.limite} disponivel={c.disponivel} />
      </div>
    </IphoneFrame>
  )
}

export default function LimitBarDoc() {
  return (
    <>
      <Usage>
        O limite de um cartão de crédito e do que ele é feito: a fatura fechada que ainda não foi paga, a aberta e as parcelas que ainda vão cair, sobre o limite inteiro; o que fica vazio é o disponível. Um progresso de uma parte só é o <code>Progress</code>; um total dividido entre partes, sem sobra, é o <code>ChartSplit</code>. Nenhuma tela do app usa a barra ainda: a grade e o detalhe de Cartões migram a seguir.
      </Usage>

      <DocSection
        title="Na tela"
        description="O trilho é o limite. Cada trecho mede o valor dele sobre o limite; acima do limite os trechos param no fim do trilho, e o texto diz quanto passou, em vermelho."
        code={`<LimitBar
  aria-label="Limite do Nubank Roxinho"
  segments={limite.segmentos}
  limite={limite.limite}
  disponivel={limite.disponivel}
/>`}
        previewClassName="items-stretch"
      >
        <DemoNaTela />
      </DocSection>

      <DocSection
        title="Sem limite"
        description="Um cartão sem limite cadastrado: limite={null}. O trilho é a soma dos trechos, o texto diz quanto está em aberto e o disponível é ignorado. Sem nada em aberto, o trilho fica vazio e o texto diz Nada em aberto."
        code={`<LimitBar
  aria-label="Limite do Nubank Roxinho"
  segments={{ fechada: 10816.28, aberta: 6646.27, parcelas: 0 }}
  limite={null}
  disponivel={0}
/>`}
        previewClassName="items-stretch"
      >
        <div className="mx-auto w-full max-w-sm">
          <LimitBar aria-label="Limite do Nubank Roxinho" segments={{ fechada: 10816.28, aberta: 6646.27, parcelas: 0 }} limite={null} disponivel={0} />
        </div>
      </DocSection>

      <DocSection
        title="Legenda com valores"
        description='legend="values": uma linha por trecho não zerado, com o rótulo à esquerda e o valor à direita. labels troca o rótulo de um trecho.'
        code={`<LimitBar
  aria-label="Limite do Nubank Roxinho"
  legend="values"
  labels={{ fechada: "A pagar · vence em 7 dias" }}
  segments={limite.segmentos}
  limite={limite.limite}
  disponivel={limite.disponivel}
/>`}
        previewClassName="items-stretch"
      >
        <div className="mx-auto w-full max-w-sm">
          <LimitBar
            aria-label="Limite do Nubank Roxinho"
            legend="values"
            labels={{ fechada: "A pagar · vence em 7 dias" }}
            segments={CARTOES.nubank.segments}
            limite={CARTOES.nubank.limite}
            disponivel={CARTOES.nubank.disponivel}
          />
        </div>
      </DocSection>

      <DocNote title="As larguras do mockup">
        No Nubank do mockup (limite de R$ 8.000; fechada R$ 2.184,30, aberta R$ 1.150, parcelas R$ 760) os trechos medem 27,3%, 14,4% e 9,5% do trilho, com uma casa: <code>larguraDosTrechos</code>, exportada e testada.
      </DocNote>

      <DocNote title="Três tintas, uma por papel">
        A fechada a pagar é o âmbar do aviso (<code>--warning</code>): é dinheiro com data. A aberta é a tinta do texto a 60%, e as parcelas são a tinta apagada tracejada a 135°, como a referência do <code>ChartSplitCompare</code>: ainda não cobradas. O trilho é o <code>--input-fill</code>, o do <code>Progress</code>. Tudo token, nos dois temas.
      </DocNote>

      <DocNote title="O que o leitor de tela ouve">
        A barra é uma imagem (<code>role=&quot;img&quot;</code>) cujo nome soma o <code>aria-label</code> ao disponível e aos três valores: &quot;Limite do Nubank Roxinho: R$ 3.905,70 disponível de R$ 8.000,00. Fechada a pagar R$ 2.184,30, aberta R$ 1.150,00, parcelas R$ 760,00&quot;. O texto e a legenda de baixo são <code>aria-hidden</code>, para não serem lidos duas vezes.
      </DocNote>

      <DocSection
        title="No telefone"
        description="No detalhe do cartão, sob o rótulo Limite, com a legenda. Na legenda de um cartão da grade, size=&quot;sm&quot; e sem legenda."
      >
        <NoTelefone />
      </DocSection>

      <DocSection
        title="Esqueleto"
        description="O trilho, a linha do texto e a da legenda. group={false} dentro de um esqueleto de página."
        code={`<LimitBarSkeleton />`}
        previewClassName="items-stretch"
      >
        <div className="mx-auto w-full max-w-sm">
          <LimitBarSkeleton />
        </div>
      </DocSection>

      <PropsTable
        title="Props de LimitBar"
        rows={[
          { prop: "segments", type: "{ fechada: number; aberta: number; parcelas: number }", description: "Do que o limite é feito, em reais: o LimiteDoCartao['segmentos'] de lib/credit-cards/limite." },
          { prop: "limite · disponivel", type: "number | null · number", description: "O limite inteiro e o que sobra. disponivel negativo diz quanto passou. limite null é o cartão sem limite cadastrado: o trilho é a soma dos trechos, o texto diz em aberto e disponivel é ignorado." },
          { prop: "size", type: '"sm" | "md"', default: '"md"', description: "A altura da barra: 6px (a legenda de um cartão na grade) ou 8px (o detalhe)." },
          { prop: "legend", type: 'boolean | "values"', default: "true", description: 'A legenda, embaixo: true são chips com o nome dos três trechos; "values" é uma linha por trecho não zerado, com o valor à direita.' },
          { prop: "labels", type: "Partial<Record<keyof segments, ReactNode>>", description: 'Troca o rótulo de um trecho na legenda "values"; o padrão é o nome do trecho, capitalizado.' },
          { prop: "aria-label", type: "string", default: '"Limite"', description: "O nome da barra; o texto alternativo soma o disponível e os três valores." },
        ]}
      />

      <PropsTable
        title="Props de LimitBarSkeleton"
        rows={[
          { prop: "legend · group", type: 'boolean | "values" · boolean', default: "true · true", description: 'A linha da legenda ("values" desenha três linhas de texto), e o SkeletonGroup em volta.' },
        ]}
      />
    </>
  )
}
