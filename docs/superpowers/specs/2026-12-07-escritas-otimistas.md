# Escritas do app: o que vira otimista

Inventário da Task 1 do plano [`2026-12-07-app-instantaneo.md`](../plans/2026-12-07-app-instantaneo.md),
medido em 07/12/2026 no ramo `claude/cool-gauss-qmoigd`. É a especificação da Task 3: o dono
pediu "implementar tudo", então toda linha **otimista** abaixo entra na Task 3.

## Critério

- **Otimista**: a pessoa espera ver na hora e o resultado não depende de uma conta do servidor —
  lançar, editar, excluir, marcar como pago, pausar, mudar categoria, ler notificação, ligar uma
  preferência. A tela grava no cache primeiro e desfaz se o servidor recusar.
- **Fica esperando**: o resultado depende do servidor (ids gerados em lote, e-mail enviado,
  pagamento, upload, permissão do navegador, exclusão de conta) ou a ação é rara e grave. Continua
  com o `pending` de hoje.
- **Fora**: escrita automática (sem toque), leitura via RPC ou wireframe (`src/components/wireframe/`,
  que vira design system na revisão da tela e não entra agora).

## Achados que mudam o plano

1. **`categories/page-client.tsx` e `members/page-client.tsx` não são otimistas.** Os dois
   esperam a resposta (`await saveCategory(...)`, `await supabase.rpc("trocar_papel")`) e depois
   recarregam (`bumpCategories` + `fetchBudgetsAndSpend`; `invalidateQueries` do pacote de membros).
   O otimista de verdade que já existe mora em:
   - `src/hooks/use-lancamento-inteligente.ts:59` (`definirOtimista`: `cancelQueries` →
     `getQueryData` → `setQueryData` → grava → no erro devolve o anterior);
   - `src/hooks/use-workspace-notification-prefs.ts:53` (o mesmo, com fila de escritas);
   - `src/components/layout/notifications-panel.tsx:210` (estado local, não cache: `escrever` com
     contador de escritas em voo);
   - `src/components/workspace-provider.tsx:204` (troca de carteira, `setQueryData` no pacote).
   O ajudante da Task 2 espelha `definirOtimista`.
2. **A invalidação mora em dois caminhos**: `invalidateWorkspaceData` direto e os eventos
   `dispatchFinance*Mutated` (`src/lib/workspace-data-events.ts`), que a
   `workspace-query-invalidation-bridge.tsx:15` traduz em domínios:
   - Transações → `transactions, categories, credit_card_expense_rows, credit_cards, bills, installment_plans, subscriptions`
   - Categorias → `categories, transactions`
   - Assinaturas → `subscriptions, transactions`
   - Cartões → `credit_cards, credit_card_expense_rows, installment_plans`
   - Membros → `member_directory`
   Abaixo, "ponte: X" quer dizer o evento X.
3. **A fila offline** (`src/lib/offline/`) já recebe lançar, editar e excluir de transação,
   categoria, cartão, assinatura e conta: as funções de `src/lib/*/mutations.ts` chamam o `onQueued`
   sem rede. O otimista roda antes e não muda isso; com a escrita enfileirada o cache otimista fica
   (não é erro).

## Transações

| # | Onde a tela chama | Escrita (arquivo:linha) | Invalida hoje | Já otimista? | Classe |
|---|---|---|---|---|---|
| T1 | Lançar/editar: `use-transacoes-da-tela.ts:379`, `use-transactions-list-controller.ts:885`, `global-shell-dialogs-provider.tsx:135`, `dashboard/page-client.tsx:177`, `credit-cards/[cardId]/page-client.tsx:392` | `persistTransactionSave` (`lib/transaction-detail-sheet-mutations.ts:34`) → `saveTransaction` (`lib/transactions/mutations.ts:128`; `.update` :71/:78, `.upsert` :101/:108); Edge `evaluate-budgets` sem esperar (`transaction-form-persistence.ts:87`, `transaction-detail-sheet-mutations.ts:83/106`) | `invalidateWorkspaceData` com `transactions, categories, credit_cards, credit_card_expense_rows, bills, installment_plans` (`use-transacoes-da-tela.ts:232`, `use-transactions-list-controller.ts:689`); ponte: Transações | Não | **Otimista** |
| T2 | Criar compra parcelada (o mesmo formulário) | `.rpc` do plano (`transaction-form-persistence.ts:38`) + `.update` :61 e :75 | o de T1 | Não | Fica esperando: as parcelas e seus ids nascem no servidor |
| T3 | Editar parcelada: `use-transacoes-da-tela.ts:400` | `persistInstallmentPlanUpdate` (`transaction-detail-sheet-mutations.ts:143`) → `updateInstallmentPlan` (`mutations.ts:170`; `.update` :189/:195) | o de T1 | Não | Fica esperando: reescreve N parcelas no servidor |
| T4 | Encerrar parcelada: `detalhe/folha-do-plano.tsx:119` | `encerrarInstallmentPlan` (`mutations.ts:213`, `.update` :218) | ponte: Transações (`mutations.ts:231`) | Não | **Otimista** |
| T5 | Excluir uma e em lote: `use-transacoes-da-tela.ts:438`, `use-transactions-list-controller.ts:976`, `dashboard/page-client.tsx:254`, `credit-cards/[cardId]/page-client.tsx:440` | `deleteTransactionsByIds` (`transaction-detail-sheet-mutations.ts:211`) → `deletePlainTransactionById` (`mutations.ts:276`, `.delete` :289) ou `deleteInstallmentPlanCascade` (`mutations.ts:235`, `.rpc` :246) | o de T1; ponte: Transações (`mutations.ts:256/298`) | Não (há confirmação; depois espera) | **Otimista** (some depois do Confirmar, antes da resposta) |
| T6 | Marcar conferidos: `transacoes-tabela.tsx:496` | `marcarConferidos` (`mutations.ts:324`, `.update` :328) | `tela.invalidar()` (T1) + ponte | Não | **Otimista** |
| T7 | Confirmar todos "a conferir": `use-transacoes-da-tela.ts:411` | `marcarTodosConferidos` (`mutations.ts:338`, `.update` :341) | T1 + ponte | Não | **Otimista** |
| T8 | Mudar categoria em lote: `categorizar-em-lote-dialog.tsx:62` | `categorizarEmLote` (`mutations.ts:351`, `.update` :359) | ponte: Transações (`mutations.ts:365`) + `onDone` | Não | **Otimista** |
| T9 | Confirmar lançamento no detalhe: `a-conferir-no-detalhe.tsx:142` | `confirmarLancamento` (`lib/captura/a-conferir-acoes.ts:15`, `.update` :16) | `invalidateWorkspaceData` (`a-conferir-no-detalhe.tsx:122`) | Não | **Otimista** |
| T10 | Lembrar o cartão da Wallet: `a-conferir-no-detalhe.tsx:151` | `lembrarCartaoDaWallet` (`a-conferir-acoes.ts:34`, `.update` :39) | `setQueryData` depois da resposta (:153) | Meio (grava no cache depois) | **Otimista** |
| T11 | Desfazer lote capturado: `a-conferir-no-detalhe.tsx:166` | `desfazerLote` → `desfazerImportacao` (`lib/import/importar.ts:166`) | `invalidateWorkspaceData` (:122) | Não | Fica esperando |
| T12 | Importar extrato: `importar/use-importar-extrato.ts:344` (categorias que faltam) e :358 | `.upsert` :344; `importarLancamentos` (`importar.ts:148`, em fatias) | `transactions, categories, credit_card_expense_rows` (:766) | Não | Fica esperando |
| T13 | Desfazer importação: `use-importar-extrato.ts:781` | `desfazerImportacao` (`importar.ts:166`) | `transactions, credit_card_expense_rows` (:790) | Não | Fica esperando |
| T14 | Enviar anexo: `anexos-do-lancamento.tsx:65`, `transaction-form-use.tsx:763` | `enviarAnexo` (`lib/anexos.ts:98`; Storage + `.insert` :124) | `lista.refetch()` (:68) | Não | Fica esperando: upload |
| T15 | Apagar anexo: `anexos-do-lancamento.tsx:75` | `apagarAnexo` (`anexos.ts:184`, `.delete` :185) | `lista.refetch()` (:79) | Não | **Otimista** |
| T16 | Dividir a despesa: `partes-da-despesa.tsx:82` | `definirPartes` (`lib/divisao/dados.ts:63`, RPC tolerante) | `chaves.partes`, `chaves.saldos` (:88–89) | Não | **Otimista** |
| T17 | Apagar repetido (insight): `lib/insights/acoes.ts:176` (`apagarUm`) | `deleteTransactionById` (`mutations.ts:316`) | ponte: Transações | Não | **Otimista** |

## Contas a pagar e cartões

| # | Onde a tela chama | Escrita (arquivo:linha) | Invalida hoje | Já otimista? | Classe |
|---|---|---|---|---|---|
| C1 | Criar conta: `bills/page-client.tsx:507` | `insertBillWithFirstInstance` (`lib/bills/mutations.ts:98`; `.insert` :69 e :81, desfaz com `.delete` :91) | `invalidateWorkspaceData` (`bills/page-client.tsx:458`) | Não | **Otimista** |
| C2 | Editar conta: `bills/page-client.tsx:494` | `updateBillRow` (`mutations.ts:154`, `.update` :199) + `reprogramarPendenteDaConta` (`lib/bills/reprogramar.ts:106`; `.delete` :144, `.update` :162, `.insert` :166) | :458 | Não | **Otimista** |
| C3 | Excluir conta: `bills/page-client.tsx:541` | `deleteBillCascade` (`mutations.ts:221`, `.delete` :236) | :458 | Não | **Otimista** |
| C4 | Pular este mês: `bills/page-client.tsx:92` | `skipBillInstance` (`mutations.ts:249`, `.rpc` :260) | :458 | Não | **Otimista** |
| C5 | Ligar pagamento achado: `bills/page-client.tsx:472` | `ligarPagamento` (`lib/bills/casamento.ts:100`, `.rpc` :105) | :458 | Não | **Otimista** |
| C6 | Marcar como pago / "Já paguei": `bills/pay-bill-dialog.tsx:174`, `dashboard/dashboard-faturas-a-pagar.tsx:39`, `credit-cards/[cardId]/page-client.tsx:609` | `executePayBillFlow` (`lib/bills/pay-bill-flow.ts:61`; `.upsert` do lançamento :90, `.rpc pay_bill_instance` :112, Edge `evaluate-budgets` :41 sem esperar) | `onPaid` de quem chama; no cartão `transactionsWorkspaceAux` e `creditCardsPageBundle` (`[cardId]/page-client.tsx:628–629`) | Não | **Otimista** |
| C7 | Marcar/desmarcar fatura paga no painel: `credit-cards/credit-card-invoice-analytics-panel.tsx:468` e :518 | `.upsert` / `.delete` em `credit_card_invoice_payments` | `transactionsWorkspaceAux` (:499, :540) | Não | **Otimista** |
| C8 | Criar cartão: `credit-cards/credit-card-create-dialog.tsx:166` | `createCreditCard` (`lib/credit-cards/mutations.ts:23`, `.upsert` :42) | ponte: Cartões (:193) | Não | **Otimista** |
| C9 | Editar cartão e limite rápido: `credit-cards/[cardId]/page-client.tsx:733`, `credit-cards/limite-rapido.tsx:37` | `updateCreditCard` (`mutations.ts:82`, `.update` :96) | ponte: Cartões (`mutations.ts:110`) | Não | **Otimista** |
| C10 | Arquivar/reativar cartão: `[cardId]/page-client.tsx:782` | `setCreditCardActive` → `updateCreditCard` | ponte: Cartões | Não | **Otimista** |
| C11 | Excluir cartão: `[cardId]/page-client.tsx:768` | `deleteCreditCard` (`mutations.ts:126`, `.delete` :139) | ponte: Cartões (:153) | Não | **Otimista** |
| C12 | Migrar alertas de categoria do `localStorage`: `lib/credit-card-category-alerts.ts:160` | `.insert` :82 (e `.delete` :103, sem tela que chame) | — | — | Fora (automático) |
| C13 | Conferir/corrigir fatura (wireframe): `wireframe/conferir-fatura-wireframe.tsx:342`, `lib/fatura/aprovar.ts:17`, `lib/fatura/aplicar-correcoes.ts:103–150` | `.upsert`, `.update`, `.delete`, `.insert` | do wireframe | Não | Fora (wireframe; e quando virar tela, fica esperando) |

## Assinaturas

| # | Onde a tela chama | Escrita (arquivo:linha) | Invalida hoje | Já otimista? | Classe |
|---|---|---|---|---|---|
| A1 | Criar: `subscriptions/page-client.tsx:275`, `layout/global-shell-dialogs-provider.tsx:189` | `createSubscription` (`lib/subscriptions/mutations.ts:46`, `.upsert` :67) | `subscriptions, transactions` (`subscriptions/page-client.tsx:145`); ponte: Assinaturas (:291, `global-shell…:202`) | Não | **Otimista** |
| A2 | Editar: `subscriptions/page-client.tsx:259` e :327 | `updateSubscription` (`mutations.ts:81`, `.update` :94) | :145 + ponte (:313, :336) | Não | **Otimista** |
| A3 | Pausar/retomar: `subscriptions/page-client.tsx:304` | `setSubscriptionActive` (`mutations.ts:108`) → `updateSubscription` | :145 + ponte (:313) | Não | **Otimista** |
| A4 | Excluir: `subscriptions/page-client.tsx:348` | `deleteSubscriptions` (`mutations.ts:120`, `.delete` :136) | :145 + ponte (:356) | Não | **Otimista** |
| A5 | Atualizar o preço pelo insight: `categories/[categoryId]/page-client.tsx:594` | `atualizarPrecoDaAssinatura` (`lib/insights/acoes.ts:127`) → `updateSubscription` | `invalidateDetail` | Não | **Otimista** |
| A6 | Virar assinatura / virar conta (insight) | `.rpc virar_assinatura` (`acoes.ts:86`), `.rpc virar_conta` (:103) | ponte: Transações (:96, :116) | Não | Fica esperando: cria a entidade no servidor |
| A7 | Cobrança recorrente atrasada | `.rpc` (`lib/queries/use-recurring-billing-catchup.ts:58`) | :75 | — | Fora (automático) |

## Notificações

| # | Onde a tela chama | Escrita (arquivo:linha) | Invalida hoje | Já otimista? | Classe |
|---|---|---|---|---|---|
| N1 | Ler / não lida: `layout/notifications-panel.tsx:231` | `markRead` / `markUnread` (`lib/notifications.ts:71` `.update` :78; :86 `.update` :93) | sino ao fim da última escrita (`notifications-panel.tsx:220`) | **Sim** (estado local + contador) | **Otimista** — já feito; a Task 3 só confere a volta no erro (hoje o erro recarrega em vez de devolver) |
| N2 | Marcar todas: `notifications-panel.tsx:275` | `markAllRead` (`notifications.ts:106`, `.update` :109) | :220 | **Sim** | **Otimista** — já feito |
| N3 | Excluir (com desfazer de 8s): `notifications-panel.tsx:247` | `deleteNotification` (`notifications.ts:117`, `.delete` :124) | :220 | **Sim** | **Otimista** — já feito |
| N4 | Limpar todas: `notifications-panel.tsx:291` | `clearAllNotifications` (`notifications.ts:132`, `.delete` :138) | :220 | **Sim** | **Otimista** — já feito |
| N5 | Preferências da carteira: `hooks/use-workspace-notification-prefs.ts:53` | `patchWorkspaceNotificationPrefs` (`lib/workspace-notification-prefs.ts:122`, `.update` :131); `.insert` da linha ao ler (:102) | chave `notificationPrefsKeys.detail` | **Sim** | **Otimista** — já feito |
| N6 | Ativar/desativar push: `settings/notificacoes-canais.tsx:60`, `push/push-notification-provider.tsx:32` | Edge `push-subscribe` / `push-unsubscribe` (`lib/push/subscribe.ts:74`, :94, :103) | — | Não | Fica esperando: permissão do navegador |
| N7 | Insights: marcar visto/descartado/feito (`lib/insights/use-insights.ts:54` e :62; `categories/[categoryId]/page-client.tsx:585`), silenciar (`use-insights.ts:72`, `.insert`) | `.rpc marcar_insight` (`acoes.ts:49`), `.rpc registrar_insight` (`use-insights.ts:109`, automático) | chave dos insights (`use-insights.ts:58`) | Não | **Otimista** (marcar e silenciar); registrar é Fora |

## Categorias e orçamentos

| # | Onde a tela chama | Escrita (arquivo:linha) | Invalida hoje | Já otimista? | Classe |
|---|---|---|---|---|---|
| G1 | Criar/editar categoria: `categories/page-client.tsx:474` e :489 | `saveCategory` (`lib/categories/mutations.ts:16`; `.update` :41, `.upsert` :54) | `bumpCategories` + `fetchBudgetsAndSpend`; ponte: Categorias no offline | Não | **Otimista** |
| G2 | Criar categoria dentro do lançamento: `categories/category-create-dialog.tsx:103` (+ orçamento :129) | `.insert` direto | ponte: Categorias (:159) | Não | **Otimista** (usa `client_id`; a categoria nova já vem escolhida) |
| G3 | Excluir categoria: `categories/page-client.tsx:523`; detalhe `categories/[categoryId]/page-client.tsx:450` | `deleteCategoryById` (`mutations.ts:81`, `.delete` :92); `.delete` direto :450 | `bumpCategories`; no detalhe sai da tela | Não | **Otimista** na grade; no detalhe fica esperando (a tela navega para fora) |
| G4 | Editar no detalhe (nome, tipo; virar receita apaga orçamentos): `categories/[categoryId]/page-client.tsx:357` e :376 | `.update` categories, `.delete` budgets | `invalidateDetail` (:174) | Não | **Otimista** |
| G5 | Orçamento: salvar, remover, repetir — `categories/page-client.tsx:441/454/556`, `[categoryId]/page-client.tsx:294/306/425`, `category-create-dialog.tsx:129` | `upsertCategoryBudget` (`lib/category-budget-ops.ts:47`, `.upsert` :64), `deleteCategoryBudgetById` (:91, `.delete` :101), `definirRepeticao` (:127, `.update` :136) | `fetchBudgetsAndSpend` / `invalidateDetail` | Não | **Otimista** |
| G6 | Garantir orçamentos do mês | `.rpc garantir_orcamentos_do_mes` (`category-budget-ops.ts:157`) | — | — | Fora (automático) |

## Membros, carteira e conta

| # | Onde a tela chama | Escrita (arquivo:linha) | Invalida hoje | Já otimista? | Classe |
|---|---|---|---|---|---|
| M1 | Trocar papel: `members/page-client.tsx:141` | `.rpc trocar_papel` | `membersPageBundleKeys.bundle` (:104) + ponte: Membros | Não | **Otimista** |
| M2 | Revogar convite: `members/page-client.tsx:195`, `members/workspace-invite-dialog.tsx:290` | `.update({status:"revoked"})` | :104 + ponte; no diálogo `setQueryData` de `inviteLinksKeys` depois da resposta (:299) | Meio | **Otimista** |
| M3 | Remover membro: `members/page-client.tsx:218` | `.delete` em `workspace_members` | :104 | Não | **Otimista** |
| M4 | Convidar por e-mail / criar link / reenviar: `workspace-invite-dialog.tsx:150`, :200, :255; `members/page-client.tsx:160` | Edge `workspace-invites-*` | `inviteLinksKeys` (:215–220) + ponte | Não | Fica esperando: e-mail e link nascem no servidor |
| M5 | Aceitar convite: `(auth)/invites/accept/page-client.tsx:68` | Edge `workspace-invites-accept` | — | Não | Fica esperando |
| M6 | Limite por pessoa: `members/limites-secao.tsx:168`, :172, :187 | `gravarLimite` / `removerLimite` (`lib/limites/limites.ts:33` `.upsert` :36; :41 `.delete` :44) | recarga local da seção | Não | **Otimista** |
| M7 | Divisão: pesos e modo: `settings/carteira-divisao.tsx:92`, :96 | `gravarPesos` (`lib/divisao/dados.ts:72`, `.upsert` :76), `gravarModo` (:81, `.update` :82) | `chaves.pesos`, `chaves.saldos` (:102–103) | Não | **Otimista** |
| M8 | Editar aparência da carteira: `settings/workspace-appearance-edit-dialog.tsx:88`; `workspace/project-form-dialog.tsx:78` | `updateWorkspace` (`workspace-provider.tsx:335`, `.update`) | `workspaceKeys.list` (:349) | Não | **Otimista** |
| M9 | Trocar de carteira | `patchUserSettings` (`workspace-provider.tsx:212` → `lib/settings.ts:70`) | `setQueryData` (:204) + `workspaceKeys.list` (:219) | **Sim** | **Otimista** — já feito |
| M10 | Criar carteira compartilhada / de modelo: `workspace-provider.tsx:253`, `workspace/project-form-dialog.tsx:70` | `.rpc create_shared_workspace`; `criarCarteiraDeModelo` (`lib/projetos/dados.ts:80`) | `workspaceKeys.list` (:273) | Não | Fica esperando: o id nasce no servidor e a tela troca para ela |
| M11 | Sair da carteira / excluir carteira: `settings/workspace-leave-dialog.tsx:46`, `settings/workspace-delete-dialog.tsx:107` | `.rpc` (`workspace-provider.tsx:365`), `.rpc delete_workspace` (:395), `.delete` (:452) | `workspaceKeys.list` (:410, :464) | Não | Fica esperando |
| M12 | Editar carteira-projeto: `settings/carteira-projeto-form.tsx:63` | `editarCarteiraProjeto` (`lib/projetos/dados.ts:88`, `.update` :89) | — | Não | **Otimista** |
| M13 | Reserva mensal (previsão): `previsao/reserva-dialog.tsx:76` | `.update({monthly_savings_target})` em `workspaces` | — | Não | **Otimista** |
| M14 | Excluir conta: `security/DeleteAccountDialog.tsx:179` | Edge `delete-user` (`lib/delete-account.ts:8`); `.rpc get_account_delete_impact` (:81) é leitura | — | Não | Fica esperando |
| M15 | Plano: assinar e cancelar | Edge `billing-checkout` (`lib/planos/plano.ts:75`), `billing-cancel` (:87) | — | Não | Fica esperando |

## Outros

| # | Onde a tela chama | Escrita (arquivo:linha) | Invalida hoje | Já otimista? | Classe |
|---|---|---|---|---|---|
| O1 | Lançamento inteligente liga/desliga: `hooks/use-lancamento-inteligente.ts:59` | `.update` (:90) | a própria chave | **Sim** (`definirOtimista`) | **Otimista** — já feito |
| O2 | "Lançar ao pagar" configurado: `account/lancar-ao-pagar.ts:59` | `.update({apple_pay_configurado_em})` | `invalidateQueries` da chave (:62) | Não | **Otimista** |
| O3 | Atalho do iPhone: criar token `account/guia-do-atalho.tsx:198` | `.rpc create_capture_token` (+ revoga o trocado :205) | — | Não | Fica esperando: o token nasce no servidor |
| O4 | Atalho: revogar `account/atalho-secao.tsx:91`; mudar carteira `account/mudar-carteira-do-atalho.tsx:61` | `.rpc revoke_capture_token`, `.rpc set_capture_token_workspace` | — | Não | **Otimista** |
| O5 | Registro de acesso: `reativacao/registro-de-acesso.tsx:71` | `.update` | — | — | Fora (automático) |
| O6 | Linha de configurações ao ler: `lib/settings.ts:45`; `lib/queries/fetch-workspaces-data.ts:175` | `.insert` / `patchUserSettings` | — | — | Fora (automático) |
| O7 | Ler com IA: `lib/ia/ler.ts:57` | Edge `ia-ler` | — | — | Fora (leitura) |
| O8 | Wireframes: `wireframe/projetos-wireframe.tsx` (`criarProjeto`, `editarProjeto`, `lib/projetos/dados.ts:72/76`), `wireframe/divisao-wireframe.tsx` (`criarAcerto`/`apagarAcerto`, `lib/divisao/dados.ts:101/106`), `wireframe/jornada*-wireframe.tsx` (`concluirJornada`, `lib/jornada/jornada.ts:119`), `wireframe/insights-wireframe.tsx`, `wireframe/anexos-wireframe.tsx` | vários | do wireframe | Não | Fora (wireframe) |

As escritas de `src/lib/offline/handlers/*.ts` e `src/lib/offline/outbox.ts` são a fila que
repete as de cima quando a rede volta; não entram na tabela.

## Contagem

| Área | Otimista (a fazer) | Otimista (já feito) | Fica esperando | Fora |
|---|---|---|---|---|
| Transações (T1–T17) | 11 | 0 | 6 | 0 |
| Contas a pagar e cartões (C1–C13) | 11 | 0 | 0 | 2 |
| Assinaturas (A1–A7) | 5 | 0 | 1 | 1 |
| Notificações e insights (N1–N7) | 1 | 5 | 1 | 0 |
| Categorias e orçamentos (G1–G6) | 5 | 0 | 0 (o excluir do detalhe espera) | 1 |
| Membros, carteira e conta (M1–M15) | 8 | 1 | 6 | 0 |
| Outros (O1–O8) | 2 | 1 | 1 | 4 |
| **Total** | **43** | **7** | **15** | **8** |

## Ordem para a Task 3

1. Transações: T1, T5, T6–T9, T4, T8, T15–T17, T10.
2. Contas a pagar e cartões: C6 e C7 primeiro (marcar como pago), depois C1–C5, C8–C11.
3. Assinaturas: A3 (pausar/retomar), A4, A1, A2, A5.
4. Notificações: N1–N4 passam do estado local a devolver o anterior no erro (hoje recarregam); N7.
5. Categorias, membros e o resto da coluna "otimista", um commit por área.
