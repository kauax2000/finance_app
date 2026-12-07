import type { QueryClient } from "@tanstack/react-query"

import { chavesDosDominios } from "@/lib/queries/invalidate-workspace-data"
import { membersPageBundleKeys } from "@/lib/queries/keys"
import { escreverOtimista } from "@/lib/queries/otimista"
import type { ToastOptions } from "@/lib/toast"

type Pacote = { members: { user_id: string; role: string }[]; invites: { id: string }[] }

/** O pacote da tela e o diretório (o da ponte de Membros): quem chama não dispara a ponte. */
const chavesDeMembros = (workspaceId: string) => [
    membersPageBundleKeys.bundle(workspaceId),
    ...chavesDosDominios(workspaceId, ["member_directory"]),
]

async function escrever(
    queryClient: QueryClient,
    workspaceId: string,
    mudar: (p: Pacote) => Pacote,
    gravar: () => Promise<string | null>,
    mensagemDeErro: string,
    id: string,
): Promise<boolean> {
    let erro: string | null = null
    const opcoesDoToast: ToastOptions = {
        id,
        get description() {
            return erro && erro !== mensagemDeErro ? erro : undefined
        },
    }
    return escreverOtimista<unknown>({
        queryClient,
        chaves: chavesDeMembros(workspaceId),
        aplicar: (anterior) => {
            const p = anterior as Pacote | undefined
            return p && Array.isArray(p.members) && Array.isArray(p.invites) ? mudar(p) : anterior
        },
        escrever: async () => {
            erro = await gravar()
            if (erro) throw new Error(erro)
        },
        mensagemDeErro,
        opcoesDoToast,
    })
}

/** Trocar o papel, otimista: a pessoa muda já na lista e, no erro, volta com um toast só. */
export function trocarPapelOtimista(a: {
    queryClient: QueryClient
    workspaceId: string
    userId: string
    papel: "member" | "guest"
    escrever: () => Promise<string | null>
}): Promise<boolean> {
    return escrever(
        a.queryClient,
        a.workspaceId,
        (p) => ({ ...p, members: p.members.map((m) => (m.user_id === a.userId ? { ...m, role: a.papel } : m)) }),
        a.escrever,
        "Não foi possível trocar o papel.",
        `trocar-papel:${a.userId}`,
    )
}

/** Revogar um convite, otimista: sai já da lista e, no erro, volta com um toast só. */
export function revogarConviteOtimista(a: {
    queryClient: QueryClient
    workspaceId: string
    inviteId: string
    escrever: () => Promise<string | null>
}): Promise<boolean> {
    return escrever(
        a.queryClient,
        a.workspaceId,
        (p) => ({ ...p, invites: p.invites.filter((i) => i.id !== a.inviteId) }),
        a.escrever,
        "Não foi possível revogar o convite",
        `revogar-convite:${a.inviteId}`,
    )
}
