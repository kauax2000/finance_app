"use client"

import * as React from "react"
import { AppCommandPalette } from "@/components/layout/app-command-palette"
import { NotificationBellButton, useUnreadBellCount } from "@/components/layout/notification-bell-link"
import { CalendarIcon, ChevronDownIcon, EllipsisHorizontalIcon, MagnifyingGlassIcon, PlusIcon } from "@heroicons/react/16/solid"
import { Button } from "@/components/ui/button"
import { usePageTitleDock } from "@/hooks/use-page-title-dock"
import { labelYearMonthPt, shortLabelYearMonthPt } from "@/lib/budget-month"
import { FilterLinesIcon } from "@/components/icons/filter-lines-icon"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { PageHeaderBack } from "@/components/ui/page-header"
import { ToolbarFilterIndicator } from "@/components/ui/toolbar"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"
import {
    TopBar,
    TopBarAction,
    TopBarActionGroup,
    TopBarActionSwap,
    TopBarActions,
    TopBarContent,
    TopBarSearch,
    TopBarStart,
    TopBarTitle,
} from "@/components/ui/top-bar"
import { resolveAppSubPageMeta } from "@/components/layout/breadcrumb"
import { defaultMobileTitle } from "@/components/layout/titulo-da-tela"
import { WorkspaceSwitcher } from "@/components/layout/workspace-switcher"
import { filtroDoCabecalho, usePageChromeFilterFor, usePageChromeMenuFor, usePageChromeState } from "@/components/layout/page-chrome-provider"
import { useBuscaDoCabecalho } from "@/hooks/use-busca-do-cabecalho"
import { ROUTES } from "@/config/navigation"
import { isVoceTabActive, mobileHeaderFilterFor, mobileHeaderMenuFor, mobileHeaderNovoFor, voceBackHref } from "@/config/mobile-navigation"

export function defaultMobileBackHref(pathname: string): string | undefined {
    const sub = resolveAppSubPageMeta(pathname)
    if (sub) return sub.parent
    if (
        pathname === `${ROUTES.DASHBOARD_CATEGORIES}/new` ||
        (/^\/categories\/[^/]+$/.test(pathname) &&
            pathname !== ROUTES.DASHBOARD_CATEGORIES)
    ) {
        return ROUTES.DASHBOARD_CATEGORIES
    }
    // Planos e pagamentos é linha de Você no telefone; no desktop a migalha não o
    // põe debaixo dela (a migalha só conhece os detalhes de cartão).
    if (pathname === ROUTES.PLANS) return ROUTES.ME
    // O detalhe de um projeto volta à lista.
    if (/^\/projetos\/[^/]+$/.test(pathname)) return ROUTES.PROJETOS
    // Por último: as telas listadas na página Você voltam a ela (não são
    // subpáginas de ninguém, então nada acima as reconhece).
    return voceBackHref(pathname)
}

type AppHeaderProps = {
    pathname: string
    titleMode: "dashboard" | "app"
}

/**
 * A barra do app é o `TopBar` na forma da casca: fixa no telefone com a área
 * segura, grudada no desktop, 56 no telefone e 52 no desktop — aberta ou
 * recolhida a barra lateral —, e sem tinta nem fio: o conteúdo que passa por
 * baixo some no borrão progressivo (`surface="edge"`), mais forte junto à
 * borda. No desktop ela corre por trás da placa flutuante da barra lateral e
 * não diz o nome da tela: do `lg` para cima são três colunas de peso igual —
 * vazio, busca do catálogo no meio, sino à direita.
 *
 * Uma árvore só: cada ponta diz o que mostra no telefone pelo `phone`, e os
 * `children` valem de `md` para cima. No telefone a carteira é o título, no
 * centro da barra (ícone, nome e chevron, como o "Instagram ⌄"), com o sino à
 * esquerda e a lupa à direita; nas subpáginas o voltar toma o lugar do sino, e
 * as telas abertas pela página Você voltam a ela. A tela que tem filtro o
 * publica (`usePageChromeFilter`), e ele cola na lupa, numa cápsula. O mês
 * das telas que o têm é esse filtro: o calendário na cápsula, que abre a grade
 * de meses. No desktop, só o gatilho da barra lateral.
 *
 * Trocar de tela no telefone é líquido: o sino e o voltar dividem um vidro só
 * (`TopBarActionSwap`), que afunda e volta enquanto o ícone troca, e o filtro
 * pinga da lupa e volta a ela (`TopBarActionGroup`). Montar não anima.
 */
const LG = "(min-width: 64rem)"
function assinarLg(avisar: () => void) {
    const mq = window.matchMedia(LG)
    mq.addEventListener("change", avisar)
    return () => mq.removeEventListener("change", avisar)
}

export function AppHeader({ pathname, titleMode }: AppHeaderProps) {
    const chromeSlot = usePageChromeState()
    const menuPublicado = usePageChromeMenuFor(pathname)
    const filtro = filtroDoCabecalho(mobileHeaderFilterFor(pathname), usePageChromeFilterFor(pathname))
    // Uma sondagem só: o sino aparece no telefone (esquerda) e no desktop (direita).
    useUnreadBellCount()
    // A busca tem um gatilho (lupa no telefone, pílula no desktop) e uma
    // paleta só, que também abre por ⌘K. Ela mora aqui porque a barra existe
    // em toda tela da casca.
    const [searchOpen, setSearchOpen] = React.useState(false)
    const openSearch = () => setSearchOpen(true)
    // Do `lg` para cima a busca é a pílula no centro ou a lupa colada ao sino,
    // pela escolha em Configurações › Aparência (neste aparelho).
    const [busca] = useBuscaDoCabecalho()
    // A pílula cabe do `lg` para cima. Abaixo, a lupa cola no sino (a do modo
    // "Botão"); a lupa escondida por CSS dentro do grupo achatava o canto do sino.
    const pilulaCabe = React.useSyncExternalStore(
        assinarLg,
        () => window.matchMedia(LG).matches,
        () => true
    )
    // A lupa do telefone é a origem da busca: a pílula nasce dela e volta a ela.
    // O ref de objeto basta: a lupa nunca troca (é o primeiro filho fixo da
    // cápsula), então nunca há duas montadas com o mesmo ref.
    const lupaRef = React.useRef<HTMLButtonElement>(null)
    // O filtro colado à lupa é a origem do ×: a cápsula se divide em duas
    // bolhas. Fica no botão, dentro da gota da cápsula. Nas telas sem filtro o
    // React zera o ref quando a gota volta à lupa, e a lupa se divide.
    const filtroRef = React.useRef<HTMLButtonElement>(null)
    // Na troca de ícone (Painel → Transações) o filtro de antes e o de agora
    // ficam montados juntos (`MioloQueTroca`): com um ref de objeto, o que sai
    // zeraria o ref ao desmontar, e a paleta faria o gesto sem filtro sobre a
    // cápsula. A limpeza só zera se o ref ainda for dela.
    const guardarFiltro = React.useCallback((no: HTMLButtonElement | null) => {
        filtroRef.current = no
        return () => {
            if (filtroRef.current === no) filtroRef.current = null
        }
    }, [])

    const pageTitle =
        chromeSlot?.title ?? defaultMobileTitle(pathname, titleMode)
    const mobileBackHref =
        chromeSlot?.backHref ?? defaultMobileBackHref(pathname)
    // Na página Você e nas telas dela não há seletor: a aba que saiu da barra segue
    // sendo aba, por isso a lista vazia, como no `voceBackHref`. No detalhe da
    // categoria também não: o topo da tela (ladrilho, nome e valor) já diz onde
    // se está, e o centro fica vazio até o título subir.
    const semSeletor = isVoceTabActive(pathname, []) || mobileHeaderMenuFor(pathname)
    const seletor = semSeletor ? null : <WorkspaceSwitcher appearance="header" />
    // A lupa de ação (o círculo de vidro branco), a mesma no telefone e no desktop.
    // `origem`: é a do telefone, de onde a busca nasce.
    const lupa = (origem = false) => (
        <TopBarAction
            ref={origem ? lupaRef : undefined}
            type="button"
            label="Buscar"
            plate
            // No desktop a dica diz o atalho (⌘K) e abre à esquerda, no vão da barra, como a do
            // botão da barra lateral abre ao lado; a do telefone (`origem`) fica sem, o toque não a abre.
            tooltip={!origem}
            tooltipSide="left"
            shortcut="mod+k"
            aria-haspopup="dialog"
            aria-expanded={searchOpen}
            onClick={openSearch}
        >
            <MagnifyingGlassIcon className="size-4" />
        </TopBarAction>
    )
    // O filtro da tela no telefone: abre a folha da tela, ou o popover que ela
    // entrega (o calendário do mês), ancorado no próprio botão. O ponto no
    // canto diz que há filtro fora do padrão. O declarado pela rota (`inerte`)
    // não abre nada e não esmaece: só o `disabled` publicado pela tela esmaece.
    const [filtroAberto, setFiltroAberto] = React.useState(false)
    const botaoDoFiltro = filtro ? (
        <TopBarAction
            ref={guardarFiltro}
            type="button"
            label={filtro.label}
            plate
            count={filtro.count}
            countLabel={filtro.count === 1 ? "1 ativo" : `${filtro.count} ativos`}
            tooltip={false}
            aria-haspopup="dialog"
            aria-expanded={filtro.popover ? filtroAberto : undefined}
            disabled={filtro.disabled}
            aria-disabled={filtro.inerte || undefined}
            onClick={filtro.popover ? undefined : filtro.onOpen}
        >
            {filtro.icon === "month" ? (
                <CalendarIcon className="size-4" />
            ) : (
                <FilterLinesIcon className="size-4" />
            )}
            {filtro.active && !filtro.count ? <ToolbarFilterIndicator className="top-2 right-2" /> : null}
        </TopBarAction>
    ) : null
    // Do `md` para cima, o mês da tela sobe à barra com o título (o mesmo
    // desfoque), à esquerda da lupa e do sino: só o mês curto e o chevron, sem
    // placa. Abre a mesma grade do mês. Fora do encaixe, invisível e inerte.
    const dock = usePageTitleDock(typeof document === "undefined" ? null : document)
    const mesSubiu = Boolean(dock?.docked)
    const [mesAberto, setMesAberto] = React.useState(false)
    const mesNaBarra =
        filtro?.month && filtro.popover ? (
            <span
                inert={!mesSubiu || undefined}
                data-docked={mesSubiu || undefined}
                className={cn(
                    "flex shrink-0 transition-[opacity,translate,filter] duration-(--duration-base) ease-(--ease-out)",
                    mesSubiu ? "translate-y-0 opacity-100 blur-none" : "pointer-events-none translate-y-1.5 opacity-0 blur-xs"
                )}
            >
                <Popover open={mesAberto && mesSubiu} onOpenChange={setMesAberto}>
                    <PopoverTrigger asChild>
                        <Button
                            variant="tertiary"
                            className="nums gap-1 px-2.5"
                            aria-label={`Escolher mês: ${labelYearMonthPt(filtro.month).toLocaleLowerCase("pt-BR")}`}
                        >
                            {/* Num elemento, o rótulo fica em minúscula ("nov 2026"). */}
                            <span>{shortLabelYearMonthPt(filtro.month).toLocaleLowerCase("pt-BR")}</span>
                            <ChevronDownIcon className="opacity-60" />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent align="end" size="auto" padding="none" label={filtro.label}>
                        {filtro.popover(() => setMesAberto(false))}
                    </PopoverContent>
                </Popover>
            </span>
        ) : null
    // O ⋯ ou o + da tela, na ponta parada da cápsula. Como o filtro, a publicação da
    // página vence (o `null` do convidado o tira); antes dela, a rota declara o
    // ⋯ inerte na mesma forma, que não abre nada e não esmaece.
    const novo = mobileHeaderNovoFor(pathname)
    const menu =
        menuPublicado !== undefined ? (
            menuPublicado
        ) : mobileHeaderMenuFor(pathname) ? (
            <TopBarAction type="button" label="Opções" plate tooltip={false} aria-disabled>
                <EllipsisHorizontalIcon className="size-4" aria-hidden />
            </TopBarAction>
        ) : novo ? (
            <TopBarAction type="button" label={novo} plate tooltip={false} aria-disabled>
                <PlusIcon className="size-4" aria-hidden />
            </TopBarAction>
        ) : null
    // A identidade do miolo da cápsula: o ícone que o botão desenha. Sem `icon`, o botão é o funil,
    // como o que a rota declara ("filter"); comparar `icon` cru trocava "filter" por `undefined`
    // quando a página publicava, e o funil piscava no fim do carregamento (27/11/2026).
    const chaveDoFiltro = filtro ? (filtro.icon ?? "filter") : undefined
    const filtroNoCabecalho =
        filtro?.popover && botaoDoFiltro ? (
            <Popover open={filtroAberto} onOpenChange={setFiltroAberto}>
                <PopoverTrigger asChild>{botaoDoFiltro}</PopoverTrigger>
                <PopoverContent align="end" size="auto" padding="none" label={filtro.label}>
                    {filtro.popover(() => setFiltroAberto(false))}
                </PopoverContent>
            </Popover>
        ) : (
            botaoDoFiltro
        )

    return (
        <TopBar position="auto" surface="adaptive">
            {/* O botão de recolher mora aqui, à esquerda, nos dois estados
                (`toggle="header"`): a pílula da placa, 36 como o sino, e a 16px da
                placa como o sino está da borda direita (o recuo de 16 da barra
                menos os 8 da calha que a folga inclui). Do `lg` para
                cima a ponta pesa o mesmo que a do sino (`flex-1`, base 0), para a
                busca seguir no centro. */}
            <TopBarStart
                className="lg:flex-1 lg:basis-0"
                phone={
                    // Um vidro só para o sino e o voltar: trocar de um para o
                    // outro afunda o círculo e troca o ícone dentro dele. O vidro
                    // é do swap, e nenhum dos dois desenha o próprio.
                    <TopBarActionSwap swapKey={mobileBackHref ? "voltar" : "sino"}>
                        {mobileBackHref ? (
                            // O voltar pelo histórico (rodada 232) fica desligado aqui:
                            // ligá-lo muda o destino do voltar do telefone, e isso é
                            // mudança de jornada (docs/JORNADAS.md e o Atlas).
                            <PageHeaderBack href={mobileBackHref} history={false} className="ms-0" />
                        ) : (
                            <NotificationBellButton />
                        )}
                    </TopBarActionSwap>
                }
            >
                <SidebarTrigger size="icon-lg" className="-ml-2 w-9" />
                {/* O título de um `PageHeader collapse` sobe para cá ao sair de vista. */}
                <TopBarTitle pageTitle className="ml-1" />
            </TopBarStart>
            {/* A barra não mostra o nome da tela, nem no telefone (lá quem diz
                onde se está é a barra de baixo; no desktop, a lateral): ele fica
                só para o leitor de tela, o `<h1>` da página. O meio segue como o
                par elástico da esquerda para a busca cair no centro. */}
            <TopBarContent
                phone={
                    <>
                        <h1 className="sr-only">{pageTitle}</h1>
                        {/* A carteira é o título visível do telefone, no centro da
                            barra. A largura deixa as pontas livres: 4rem de cada
                            lado com uma ação em cada ponta; 7rem quando a direita
                            tem duas ações (a lupa e o filtro, ou o filtro e o ⋯).
                            A caixa é sempre simétrica: o que mora no centro fica
                            no centro da barra inteira, nunca no espaço que sobra.
                            Ao rolar, o título sobe e toma o lugar dela; no Painel,
                            a tela da carteira, ela fica. */}
                        <div
                            className={cn(
                                "absolute flex justify-center",
                                !(menu || filtro) ? "inset-x-16" : "inset-x-28"
                            )}
                        >
                            {pathname === ROUTES.DASHBOARD ? (
                                seletor
                            ) : (
                                <TopBarTitle pageTitle className="text-center text-base font-semibold">
                                    {seletor}
                                </TopBarTitle>
                            )}
                        </div>
                    </>
                }
                className="lg:flex-none lg:-me-2"
            >
                <h1 className="sr-only">{pageTitle}</h1>
            </TopBarContent>
            {/* A busca é a do catálogo e mora no meio: o título (`flex-1`, base
                0) e as ações (`lg:flex-1 lg:basis-0`) têm peso igual, e a
                pílula, de largura própria, fica no centro da barra. Abaixo de
                `lg` é a lupa; o `-me-1` devolve os 4px que a lupa tinha do
                sino. Fica fora do `phone`: lá o sino e a busca montariam duas
                vezes. */}
            <div className="flex shrink-0 items-center gap-1 max-lg:-me-1 lg:w-full lg:max-w-xs xl:max-w-sm lg:justify-center">
                {/* A paleta já escuta ⌘K; o `/` ela não escuta, então a
                    pílula não o anuncia. */}
                {busca === "barra" ? (
                    // No telefone a lupa é o `TopBarAction` branco, na ponta
                    // direita: esta, cinza,
                    // fica para o tablet e o desktop. O `contents` não mexe no layout.
                    // Abaixo do `lg` a pílula não cabe e vira a lupa colada ao sino (a
                    // mesma do modo "Botão", abaixo), e não uma lupa solta ao lado dele.
                    <span className="contents max-lg:hidden">
                        <TopBarSearch
                            onOpen={openSearch}
                            listen={false}
                            slash={false}
                            collapse="lg"
                            plate
                            placeholder="Buscar telas e ações…"
                        />
                    </span>
                ) : null}
            </div>
            <TopBarActions
                className="lg:flex-1 lg:basis-0 lg:justify-end"
                phone={
                    // No telefone, a lupa à direita; com o filtro da tela, os
                    // dois colam numa cápsula, a lupa primeiro. O grupo é o
                    // mesmo com ou sem filtro: ele pinga da lupa ao chegar e
                    // volta a ela ao sair, e a identidade (`month`, `filter`)
                    // troca o ícone no lugar. O ⋯ ou o + da tela é a ponta parada
                    // (`end`), fora do esticar. A cápsula leva no máximo duas
                    // ações: com o ⋯ e o filtro, a lupa sai (a busca segue no ⌘K
                    // e na lupa das outras telas) e fica `[filtro | ⋯]`.
                    <TopBarActionGroup trailingKey={menu ? undefined : chaveDoFiltro} end={menu}>
                        {menu && filtroNoCabecalho ? filtroNoCabecalho : lupa(true)}
                        {menu ? null : filtroNoCabecalho}
                    </TopBarActionGroup>
                }
            >
                {/* Do `md` para cima, o sino; a lupa cola nele numa cápsula com a
                    busca em "Botão", e também em "Barra" abaixo do `lg`, onde a
                    pílula não cabe. */}
                {mesNaBarra}
                {busca === "botao" || !pilulaCabe ? (
                    <TopBarActionGroup>
                        {lupa()}
                        <NotificationBellButton />
                    </TopBarActionGroup>
                ) : (
                    <NotificationBellButton />
                )}
            </TopBarActions>

            {/* Portalizada: não ocupa lugar na linha do `TopBar`. */}
            <AppCommandPalette
                open={searchOpen}
                onOpenChange={setSearchOpen}
                origin={lupaRef}
                closeOrigin={filtroRef}
            />
        </TopBar>
    )
}
