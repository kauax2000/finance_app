"use client"

import * as React from "react"

import { BrandLiquid, type BrandLiquidVariant } from "@/components/ui/brand-liquid"
import { Muted } from "@/components/ui/typography"
import {
  Controles,
  DocNote,
  DocSection,
  Eixo,
  Interruptor,
  Interruptores,
  PropsTable,
  Usage,
} from "../ds-doc"
import { IphoneFrame } from "../ds-frame"

const VARIANTES = ["current", "edge"] as const satisfies readonly BrandLiquidVariant[]

/** O cartão Well Finance: o fundo da marca, o nome e o final no lado escuro. */
function Cartao({ variant, nome }: { variant: BrandLiquidVariant; nome: string }) {
  return (
    <div className="relative isolate aspect-[1.586] w-full max-w-sm overflow-hidden rounded-surface text-white shadow-lg">
      <BrandLiquid variant={variant} seed={nome} />
      <div className="relative z-10 flex h-full flex-col justify-between p-5">
        <span className="text-lg font-semibold">{nome}</span>
        <span className="nums text-sm opacity-90">•• 4821 · 08/31</span>
      </div>
    </div>
  )
}

function DemoNaTela() {
  const [variant, setVariant] = React.useState<BrandLiquidVariant>("current")
  const [outro, setOutro] = React.useState(false)
  const nome = outro ? "Reserva da casa" : "Cartão da viagem"
  return (
    <div className="flex w-full flex-col gap-3">
      <Controles
        inicio={
          <Eixo
            rotulo="variant"
            valores={VARIANTES}
            valor={variant}
            onChange={setVariant}
            rotulos={{ current: "correnteza", edge: "faixa da borda" }}
          />
        }
        fim={
          <Interruptores>
            <Interruptor id="brand-liquid-seed" rotulo="outro nome" valor={outro} onChange={setOutro} />
          </Interruptores>
        }
      />
      <div className="flex w-full justify-center">
        <Cartao variant={variant} nome={nome} />
      </div>
    </div>
  )
}

export default function BrandLiquidDoc() {
  return (
    <>
      <Usage>
        O líquido da marca: as paradas do arco-íris (<code>--brand-*</code>) em faixas sobre um índigo quase preto, deformadas por um ruído parado, com o grão da marca. A receita veio do Wrapped 2026 do Spotify. Use-o como fundo de uma peça de marca, uma por tela: hoje, o cartão Well Finance (o cartão sem banco reconhecido). Ele preenche o pai, que é <code>relative</code> e decide a forma; o que se lê por cima fica à esquerda, no lado escuro.
      </Usage>

      <DocSection
        title="Na tela"
        description="As duas variantes no cartão Well Finance. Trocar o nome troca a semente do ruído: dois cartões não saem iguais."
        code={`<div className="relative isolate overflow-hidden rounded-surface">
  <BrandLiquid variant="current" seed={card.name} />
  …
</div>`}
        previewClassName="items-stretch"
      >
        <DemoNaTela />
      </DocSection>

      <DocNote title="As duas variantes">
        <code>current</code>, a correnteza: faixas diagonais com o fade inteiro entre as cores (uma parada por cor), o índigo dissolvendo no fundo em dois passos e o calor no canto de baixo, à direita. É o cartão Well Finance. <code>edge</code>, a faixa da borda: faixas concêntricas marcadas (duas paradas por cor), saindo da borda direita, com o núcleo verde a 40% da altura. Guardada para outros fundos de marca.
      </DocNote>

      <DocNote title="A exceção ao arco-íris">
        Arco-íris sob texto é proibido; aqui a exceção é nomeada. O texto fica sempre no lado escuro (à esquerda, sobre o índigo e o fundo), e o calor (verde, âmbar e coral) mora longe dele. O líquido conta como a peça de marca da tela. O fundo <code>--brand-liquid-base</code> é o mesmo nos dois temas; as paradas seguem o tema.
      </DocNote>

      <DocNote title="Parado de propósito">
        O líquido não se move: o ruído e as faixas são desenhados uma vez (<code>feTurbulence</code> + <code>feDisplacementMap</code>). O movimento do Wrapped (o shader dos protótipos em <code>docs/design/marca/liquido-neon.md</code>) fica para outras peças da marca.
      </DocNote>

      <DocSection title="No telefone" description="O mesmo fundo; nada muda com o toque.">
        <IphoneFrame title="O cartão Well Finance num iPhone">
          <div className="flex h-full flex-col justify-center px-4">
            <Cartao variant="current" nome="Cartão da viagem" />
          </div>
        </IphoneFrame>
      </DocSection>

      <DocSection title="Esqueleto" description="Não tem: o líquido é fundo, desenhado na hora, sem dado a esperar.">
        <Muted>Quem espera é a peça que o veste (o rosto do cartão tem o esqueleto dele).</Muted>
      </DocSection>

      <PropsTable
        title="Props de BrandLiquid"
        rows={[
          { prop: "variant", type: '"current" | "edge"', default: '"current"', description: "A correnteza ou a faixa da borda." },
          { prop: "seed", type: "string | number", default: "0", description: "A semente do ruído. O mesmo nome dá o mesmo desenho." },
          { prop: "className", type: "string", description: "Posição de quem monta; nunca cor." },
        ]}
      />
    </>
  )
}
