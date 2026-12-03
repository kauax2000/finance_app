"use client"

import { useQuery } from "@tanstack/react-query"

import { Field, FieldControl, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useWorkspace } from "@/components/workspace-provider"
import { useMemberDirectoryQuery, type MemberDirectoryRow } from "@/lib/queries/use-member-directory"
import { supabase } from "@/lib/supabase"

/** O `Select` não aceita valor vazio: o "cartão da casa" (titular nulo) é esta chave. */
const CASA = "casa"

/** O nome do adulto, como o Painel o escreve: nome, o começo do e-mail, ou "Membro". */
function nomeDoMembro(m: Pick<MemberDirectoryRow, "full_name" | "email"> | undefined): string {
    const nome = m?.full_name?.trim()
    if (nome) return nome
    return m?.email?.trim().split("@")[0] || "Membro"
}

/**
 * O titular do cartão, no formulário do cartão (Bloco 7B). Só o dono da carteira o vê
 * (Ruling 4), e a lista é dos adultos dela. Nulo é o "cartão da casa".
 */
export function TitularDoCartaoField({
    id,
    valor,
    onChange,
    disabled,
}: {
    id: string
    valor: string | null
    onChange: (v: string | null) => void
    disabled?: boolean
}) {
    const { currentWorkspaceId, papel } = useWorkspace()
    const dono = papel === "owner"
    const diretorio = useMemberDirectoryQuery(dono ? currentWorkspaceId : null)
    const adultos = useQuery({
        queryKey: ["titulares-do-cartao", currentWorkspaceId],
        enabled: dono && Boolean(currentWorkspaceId),
        queryFn: async () => {
            const { data, error } = await supabase
                .from("workspace_members")
                .select("user_id")
                .eq("workspace_id", currentWorkspaceId!)
                .in("role", ["owner", "member"])
            if (error) throw error
            return (data ?? []).map((m) => m.user_id as string)
        },
    })
    if (!dono) return null

    const nome = (uid: string) => nomeDoMembro(diretorio.data?.find((m) => m.user_id === uid))
    const ids = adultos.data ?? []
    const foraDaCarteira = Boolean(valor && !adultos.isPending && !ids.includes(valor))

    return (
        <Field size="sm">
            <FieldLabel>Titular</FieldLabel>
            <Select
                value={valor ?? CASA}
                onValueChange={(v) => onChange(v === CASA ? null : v)}
                disabled={disabled || adultos.isPending}
            >
                {/* O embrulho vai no gatilho, não na raiz do `Select`. */}
                <FieldControl>
                    <SelectTrigger id={id} className="w-full min-w-0">
                        <SelectValue />
                    </SelectTrigger>
                </FieldControl>
                <SelectContent align="start" sideOffset={6}>
                    <SelectItem value={CASA}>Cartão da casa (sem titular)</SelectItem>
                    {ids.map((uid) => (
                        <SelectItem key={uid} value={uid}>
                            {nome(uid)}
                        </SelectItem>
                    ))}
                    {foraDaCarteira && valor ? (
                        <SelectItem value={valor}>{nome(valor)} (fora da carteira)</SelectItem>
                    ) : null}
                </SelectContent>
            </Select>
            <FieldDescription>
                {adultos.isError
                    ? "Não foi possível carregar os adultos da carteira."
                    : "Com titular, a fatura do banco e a conferência ficam só com o titular e o dono."}
            </FieldDescription>
        </Field>
    )
}
