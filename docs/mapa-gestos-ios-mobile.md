# Mapa de gestos nativos do iPhone para a versão mobile

Escopo: PWA Next.js (instalado na tela de início, `viewportFit: cover`, `black-translucent`), telefone abaixo de 768px.
Objetivo: listar todo gesto que o iOS ensina à pessoa e dizer onde o app já cumpre, cumpre pela metade ou falha.

Legenda de status: **OK** já existe · **PARCIAL** existe em um lugar só · **FALTA** não existe · **SISTEMA** o iOS faz sozinho, só não atrapalhar · **VALIDAR** depende do comportamento do WebKit no aparelho, testar antes de construir.

## 0. Status depois da implementação (30/11/2026)

Regra que vale para tudo: **gesto de sistema ou de página nunca atrapalha um componente.** O gesto cede a campo, slider, carrossel, gráfico, linha que desliza, gaveta, diálogo e rolagem lateral (`src/lib/gesto-horizontal.ts`, `DONO_DO_PUXAR`), e nenhuma borda é reservada.

Segunda regra: **o gesto só existe onde faz sentido.** Telas principais (Painel, Transações, Categorias, Você) não são filhas umas das outras: trocar de aba é `replace` (`BottomBarTab`), e o voltar da borda não leva à aba anterior. Puxar para atualizar só vale em tela com dado do servidor (`telaAtualiza`); Você, Configurações e Planos não puxam. Mês, aba e linha só deslizam onde há mês, painel e ações.

| Item | Estado | Onde |
|---|---|---|
| A3 Re-tocar a aba numa subpágina | **OK** (já era: o link da aba ativa leva à raiz da aba; só sobe ao topo na própria rota) | `bottom-bar.tsx` |
| B1 Puxar para atualizar | **OK**, nas telas com dado do servidor, no telefone | `components/layout/puxar-para-atualizar.tsx`, `lib/puxar-para-atualizar.ts` |
| B3 Revalidar ao voltar ao app (escondido há mais de 60s) | **OK** | `components/query-provider.tsx` |
| C1 Sem clarão de toque, sem atraso/zoom de duplo toque | **OK** | `globals.css` (`html`) |
| C5 Pressão longa abre o menu da linha | **OK** onde há `ContextMenu` (o Radix trata o toque longo) | Lançamentos, Assinaturas |
| C8 Sem prévia de link na pressão longa de controle | **OK** | `globals.css` |
| C9 Tátil | **OK**, em progresso: abrir linha deslizável, trocar de aba por deslize, puxar para atualizar, trocar de mês | `lib/tatil.ts` |
| D2 Deslize de linha nas outras listas | **OK** | `lib/swipe-row.tsx` |
| E5 Teclado fecha ao arrastar o corpo da gaveta | **OK** | `drawer.tsx` |
| F3 Deslizar a página troca o mês | **OK** nas telas com mês no cabeçalho do telefone | `useMonthInHeader` |
| G1 Campo com menos de 16px (zoom do iOS) | **OK**: o único era o link do convite | `workspace-invite-dialog.tsx` |
| H1 Compartilhar | **OK** no link de convite; some onde não há `navigator.share` | `lib/compartilhar.ts` |
| A1 Voltar pela borda com a tela acompanhando o dedo | **Não feito**: depende de ver o que o WebKit já faz no aparelho; construir às cegas dobraria a navegação | validar no iPhone |
| C6, C7, D3, C3, C4, F2, B5, H5 | **Não feitos** (opcionais) | |
| F1 Gráfico | **Sem mudança**: os gráficos de linha/área são do Recharts, que já cuida do toque; as células de calor são toque simples | |
| G2/G3 `inputMode`/`autocomplete` | **Parcial**: login e cadastro já têm; não há `InputOTP` em uso fora do catálogo | |

## 1. O que o app já tem (levantado no código)

| Gesto | Onde | Arquivo |
|---|---|---|
| Deslizar linha para a esquerda revela ações (com elástico, trava de direção 8px, sem ação total). Componente `SwipeRow`, usado pelo `DataTable` (`mobileSwipe`, Lançamentos) e por Assinaturas, Notificações, Convites pendentes e Pessoas | `src/lib/swipe-row.tsx`, `src/lib/deslize.ts` |
| Arrastar a gaveta para baixo fecha (vaul, alça no topo) | todos os drawers | `src/components/ui/drawer.tsx` |
| Deslizar horizontal troca de aba (56px, 1.5x mais horizontal que vertical), ligado por padrão em todo `Tabs` com painéis, em toda a largura; cede a campo, slider, carrossel, linha que desliza e rolagem lateral | `Tabs` (`swipe`, padrão `true`) | `src/components/ui/tabs.tsx` |
| Re-tocar a aba ativa sobe ao topo | bottom bar | `src/components/ui/bottom-bar.tsx:~203` |
| Tocar no título sobe ao topo (substituto do toque na barra de status) | top bar | `src/components/ui/top-bar.tsx:~380` |
| Botão voltar usa `router.back()` quando veio de dentro do app | PageHeader | `src/components/ui/page-header.tsx:~719` |
| `overscroll-contain` em popovers, listas internas e scroll areas | vários | `popover.tsx`, `scroll-area.tsx` |
| Sem callout de pressão longa em link com hover-card | hover-card | `src/components/ui/hover-card.tsx:237` |
| Toast com swipe para dispensar | sonner (nativo da lib) | `src/components/ui/sonner.tsx` |
| Reduzir movimento respeitado | bottom bar, top bar | `matchMedia("(prefers-reduced-motion: reduce)")` |
| Teclado numérico no valor, `enterKeyHint` em busca/valor | inputs | `data-table.tsx:2252`, `filter-bar.tsx:1944` |
| Sincroniza fila offline ao voltar online / app voltar ao primeiro plano | PWA shell | `src/components/pwa/pwa-shell-provider.tsx` |
| Tema claro/escuro e área segura | global | `next-themes`, `env(safe-area-inset-*)` em `globals.css` |

Lacunas globais confirmadas por busca: nenhum `-webkit-tap-highlight-color`, nenhum `touch-action: manipulation`, nenhum `overscroll-behavior` no `html/body`, nenhum pull-to-refresh, nenhum haptic, nenhum `navigator.share`, nenhum `visibilitychange` que revalide dados (o React Query tem `refetchOnWindowFocus: false`, `query-provider.tsx:37`).

## 2. Mapa completo

### A. Navegação

| # | Gesto iOS | Comportamento esperado | Onde aplicar | Status |
|---|---|---|---|---|
| A1 | Arrastar da borda esquerda para a direita | Volta à tela anterior, a tela acompanha o dedo | Toda subpágina (tem `PageHeader` com voltar) | **VALIDAR**: o WebKit standalone faz o voltar do histórico, mas sem a animação que acompanha o dedo. Testar no aparelho. Se for seco, fazer o nosso: arrasto que parte da borda, move a página e chama `router.back()` ao passar de ~40% da largura ou ao soltar com velocidade, e que **cede a qualquer componente sob o dedo** (aba, linha que desliza, carrossel, slider, rolagem lateral) |
| A2 | Arrastar da borda direita para a esquerda | Avança no histórico | nada; o iOS não ensina isso em apps | **SISTEMA** (não implementar) |
| A3 | Re-tocar a aba ativa | Se está numa subpágina, volta à raiz da aba; se já está na raiz, sobe ao topo | `mobile-bottom-nav.tsx` | **PARCIAL**: sobe ao topo, mas não volta à raiz da aba |
| A4 | Tocar na barra de status | Rola ao topo | páginas com rolagem na janela | **PARCIAL**: o WebKit standalone pode ou não repassar o toque; o atalho pelo título já cobre. Validar |
| A5 | Segurar o botão voltar | Lista de páginas anteriores | n/a na web | **FALTA, baixa prioridade** (não há API; pular) |
| A6 | Deslizar entre abas principais | O iOS não faz isso entre abas do tab bar | n/a | **SISTEMA** (não implementar) |
| A7 | Deslizar para cima da borda inferior | Vai para a tela de início / app switcher | n/a | **SISTEMA**. Só garantir que a bottom bar respeita `safe-area-inset-bottom` e que nenhum gesto nosso começa nos 8px de baixo |
| A8 | Deslizar para baixo da borda superior | Central de notificações / Central de controle | n/a | **SISTEMA**. Não começar gesto vertical nos 8px de cima |

### B. Rolagem e atualização

| # | Gesto iOS | Comportamento esperado | Onde aplicar | Status |
|---|---|---|---|---|
| B1 | Puxar para baixo no topo | Recarrega os dados (indicador gira, volta ao lugar) | Dashboard, Lançamentos, Contas a pagar, Cartões, Categorias, Assinaturas, Previsão, Notificações | **FALTA** (o standalone do iOS não tem o puxar-para-atualizar do Safari). Construir um `usePuxarParaAtualizar` + componente, que chame `queryClient.invalidateQueries` da tela e o `processOutbox` |
| B2 | Elástico na borda da rolagem | A lista estica e volta | toda rolagem | **SISTEMA**. Cuidado: `overscroll-behavior: none` no `body` mata o elástico e o puxar; deixar o padrão, e usar `overscroll-contain` só em rolagem interna (já feito) |
| B3 | Voltar ao primeiro plano | Dados frescos sem a pessoa pedir | app inteiro | **FALTA**: `refetchOnWindowFocus: false` e o `visibilitychange` só sincroniza a fila. Revalidar as queries visíveis se o app ficou escondido por mais de ~60s |
| B4 | Rolagem com inércia e parada ao tocar | nativa | n/a | **SISTEMA** |
| B5 | Puxar para baixo na lista revela a busca | Busca escondida no topo da lista | Lançamentos | **FALTA, opcional** (hoje há filter-bar/busca na UI) |
| B6 | Sheet que rola: arrastar o conteúdo só fecha quando está no topo | Rolagem interna tem prioridade, depois o arrasto fecha | drawers com formulário | **OK** (vaul + `data-drawer-meio` com `overscroll-contain`) |

### C. Toque e pressão

| # | Gesto iOS | Comportamento esperado | Onde aplicar | Status |
|---|---|---|---|---|
| C1 | Toque simples sem atraso e sem flash cinza | Resposta imediata, sem destaque azul/cinza do WebKit | global | **FALTA**: adicionar `-webkit-tap-highlight-color: transparent` e `touch-action: manipulation` em `html` (mata o atraso de duplo toque e o zoom por duplo toque) |
| C2 | Estado pressionado | O controle escurece/encolhe enquanto o dedo está nele | botões, linhas, cartões, abas | **VALIDAR/auditar**: conferir `:active` em `button.tsx`, linhas da tabela e cards; hoje o feedback parece vir só de `hover` |
| C3 | Duplo toque | Dar zoom em foto/imagem | anexos, fotos de recibo | **FALTA, opcional** (visualizador de anexo) |
| C4 | Pinça | Zoom | visualizador de anexo/PDF (`pdfjs-dist`) | **FALTA, opcional**. Nas telas normais manter zoom desligado onde já está |
| C5 | Pressão longa em item | Menu de contexto com ações (Editar, Duplicar, Excluir, Marcar como paga) | linhas de lançamento, conta, cartão, assinatura, categoria | **VALIDAR**: a tabela já tem `rowContextMenu` (clique direito do desktop); o WebKit do iOS pode não disparar `contextmenu` no toque. Se não disparar, fazer pressão longa por `pointerdown` + 450ms + cancelar se mover >8px, com `-webkit-touch-callout: none` e `user-select: none` na linha |
| C6 | Pressão longa para iniciar seleção múltipla | Entra no modo seleção, marca a linha | Lançamentos (`enableSelection` já existe) | **FALTA**: hoje seleção é por caixa de marcação; ligar a pressão longa a ela |
| C7 | Pressão longa e arrastar para reordenar | Arrasta a linha para outra posição | Categorias, ordem de menus (`menu-de-ordem.tsx`) | **FALTA, opcional** |
| C8 | Pressão longa em link | Prévia da URL do iOS | links de navegação, abas | **PARCIAL**: só no hover-card. Aplicar `-webkit-touch-callout: none` nas abas, linhas e botões que são `<a>` |
| C9 | Feedback tátil | Vibração leve em ação concluída, alternância, erro | marcar paga, excluir, trocar aba, falha | **FALTA**. `navigator.vibrate` não existe no iOS. Truque conhecido: um `<input type="checkbox" switch>` acionado por script dá o tátil no iOS 17.4+. Tratar como melhoria progressiva, atrás de uma função `tatil("leve" \| "sucesso" \| "erro")` |

### D. Deslizar em linhas e cartões

| # | Gesto iOS | Comportamento esperado | Onde aplicar | Status |
|---|---|---|---|---|
| D1 | Deslizar para a esquerda revela ações finais | Excluir, Editar, Mais | Lançamentos | **OK** |
| D2 | Mesmo deslize nas outras listas | idem | Assinaturas, Notificações, Convites pendentes, Pessoas | **OK** (`SwipeRow`). Contas a pagar, Cartões e Categorias são grades de cartões com ⋯, não linhas: não entram |
| D3 | Deslizar para a direita revela ação inicial | Ação mais frequente, positiva (ex.: Marcar como paga, Marcar lida) | Contas a pagar, Notificações | **FALTA, opcional** |
| D4 | Deslizar até o fim executa a ação | Executa direto | n/a | Decisão já tomada: **não** (`Sem deslize total`, `data-table.tsx:1695`). Manter |
| D5 | Tocar fora de uma linha aberta fecha | Fecha a linha | toda lista com deslize | **VALIDAR** (conferir se abrir outra linha ou rolar fecha a anterior) |
| D6 | Deslizar um alerta/toast para dispensar | Sai para o lado | sonner | **OK** |

### E. Gavetas, sheets e diálogos

| # | Gesto iOS | Comportamento esperado | Onde aplicar | Status |
|---|---|---|---|---|
| E1 | Arrastar a alça/folha para baixo fecha | Fecha | Drawers | **OK** |
| E2 | Tocar fora fecha | No iOS fecha em sheets | Dialogs/drawers | **Decisão do projeto**: abaixo de 768px tocar fora **não** fecha (só ×, Cancelar, Esc ou arrasto). Manter |
| E3 | Sheet com alturas intermediárias (meia tela / tela cheia) | Arrastar para cima expande | Drawers com `snapPoints` | **PARCIAL**: suportado no `drawer.tsx`, usar onde faz sentido (detalhe de lançamento, filtros) |
| E4 | Página por trás encolhe ao abrir sheet | Efeito de cartões empilhados | Drawer raiz | **PARCIAL**: existe `onNestedOpenChange` (16px) para aninhados; avaliar para o raiz |
| E5 | Fechar teclado arrastando a rolagem | Teclado some quando o formulário rola | Formulários em drawer | **FALTA**: sem equivalente na web; fazer `blur()` do campo no início de uma rolagem por arrasto dentro de `data-drawer-meio` |
| E6 | Arrastar para baixo em Menu/Popover | Fecha | popovers | **PARCIAL**: fecha por rolagem (`PopoverScrollCloseContext`); sem arrasto |

### F. Gráficos

| # | Gesto iOS | Comportamento esperado | Onde aplicar | Status |
|---|---|---|---|---|
| F1 | Tocar e arrastar o dedo sobre o gráfico | A dica acompanha o dedo, com tátil leve a cada ponto | `chart.tsx` (Dashboard, Previsão, Análise do mês) | **PARCIAL**: há handlers de ponteiro; conferir se o arrasto horizontal não rola a página (`touch-action: pan-y` no gráfico) |
| F2 | Pinça para zoom no período | Aproxima o intervalo | gráficos de linha longos | **FALTA, opcional** |
| F3 | Deslizar para trocar de mês | Anterior/Próximo mês | Dashboard, Lançamentos, Contas, Fatura do cartão | **FALTA**: hoje seleção de mês por controle; adicionar deslize horizontal sobre o cabeçalho do mês |
| F4 | Carrossel com deslize e encaixe | Embla | carrosséis (`carousel.tsx`) | **OK** (Embla) |

### G. Teclado e texto

| # | Gesto iOS | Comportamento esperado | Onde aplicar | Status |
|---|---|---|---|---|
| G1 | Sem zoom automático ao focar campo | Fonte do campo ≥16px | todos os inputs | **VALIDAR/auditar**: se algum `Input` tem menos de 16px no telefone, o iOS dá zoom e não volta |
| G2 | `inputMode` e `enterKeyHint` corretos | Teclado certo, tecla de retorno certa | valor (`decimal`), busca, e-mail, senha, código (`input-otp`) | **PARCIAL**: valor, data e busca ok; auditar formulários de login/cadastro, descrição, parcelas (`numeric`), código OTP (`one-time-code`) |
| G3 | Preenchimento por senha/código do iOS | Sugere senha e código SMS/e-mail | login, cadastro, OTP | **PARCIAL**: `autoComplete` ok em login/cadastro; conferir `autocomplete="one-time-code"` no OTP |
| G4 | Barra de ferramentas do teclado | Conteúdo não fica atrás | formulários | Regra do projeto já registrada; **VALIDAR** em todos os drawers |
| G5 | Agitar para desfazer / três dedos | Desfaz digitação | n/a | **SISTEMA** em campos de texto. Para ações do app (excluir), usar toast com Desfazer, não agitar |
| G6 | Selecionar texto com pressão longa | Seleção e copiar | valores, descrições | **VALIDAR**: o `user-select: none` aplicado em linha para o gesto C5 não pode impedir copiar no detalhe |

### H. Integração com o sistema

| # | Gesto iOS | Comportamento esperado | Onde aplicar | Status |
|---|---|---|---|---|
| H1 | Compartilhar (folha de compartilhamento) | Abre a folha do iOS | Exportar lançamento/recibo/anexo, link de convite de membro, QR | **FALTA**: nenhum `navigator.share`; o QR usa só `clipboard` (`qr-code.tsx:179`). Usar `navigator.share` com queda para copiar |
| H2 | Copiar com toque no valor / pressão longa | Copia e confirma | códigos, chaves, link | **PARCIAL** (QR copia) |
| H3 | Câmera/Fotos/Arquivos no seletor | Seletor nativo | anexos, captura de recibo | **VALIDAR**: conferir `accept` e `capture` nos `<input type="file">` |
| H4 | Atalhos (app Atalhos) e ícone na tela de início | Lançar pelo iPhone | `/lancar-pelo-iphone`, `public/atalho` | **OK** (já há rota e atalho) |
| H5 | Selo no ícone do app | Número de pendências | notificações, contas a vencer | **FALTA, opcional**: `navigator.setAppBadge` (iOS 16.4+ PWA, com push já existente) |
| H6 | Notificação push | Toque abre a tela certa | push | **OK** (`push-subscribe`, notificações) |
| H7 | Pagar com Apple Pay | Folha do sistema | cobrança | **OK** (backups mostram Apple Pay) |

## 3. Conflitos entre gestos (decidir antes de construir)

1. **O componente vence a borda.** Nenhuma borda é reservada para o voltar: a troca de aba e o deslize de linha valem em toda a largura, a esquerda inclusive (decisão do dono, 30/11/2026). O voltar do sistema fica com o que o iOS pega sozinho, e um voltar nosso, se um dia existir, cede a qualquer componente que use o gesto horizontal (aba, linha que desliza, carrossel, slider, rolagem lateral). Regra geral: gesto de sistema nunca atrapalha um componente.
2. **Puxar para atualizar x arrastar a gaveta.** Só armar o puxar quando `scrollTop === 0` e fora de qualquer drawer; senão duas respostas ao mesmo arrasto.
3. **Pressão longa x deslize x rolagem.** A pressão longa cancela se o dedo andar mais de 8px (a mesma trava de `travarDirecao`); o deslize só começa depois da trava de eixo.
4. **Deslize de mês x deslize de linha.** O deslize de mês só no cabeçalho do mês, não na lista.
5. **Elástico.** Não aplicar `overscroll-behavior: none` globalmente: apagaria o puxar para atualizar e o elástico nativo.

## 4. Ordem sugerida

**Rodada 1, ganhos baratos e globais (1 arquivo CSS):** C1 (`tap-highlight`, `touch-action: manipulation`), C8 (`touch-callout`), G1/G2/G3 (auditoria de inputs).
**Rodada 2, gestos de alto impacto:** B1 + B3 (puxar para atualizar e revalidar ao voltar), A1 (validar voltar pela borda e, se preciso, construir), A3 (re-tocar aba volta à raiz), D2 (deslize de linha nas outras listas).
**Rodada 3, refinamento:** C5/C6 (pressão longa), C9 (tátil), H1 (compartilhar), F3 (deslize de mês), E5 (fechar teclado ao rolar), D3, F1.
**Opcionais:** C3, C4, C7, F2, B5, H5.

## 5. O que testar no aparelho antes de construir (VALIDAR)

A1, A4, C2, C5, D5, G1, G6, H3. Um teste de 10 minutos no iPhone com o app instalado resolve todos e evita construir o que o WebKit já entrega.
