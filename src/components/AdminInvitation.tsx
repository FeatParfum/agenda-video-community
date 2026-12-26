"use client";

import { useActionState } from "react";
import { createAdminInvitationAction } from "@/app/actions";
import { Button } from "@/components/ui";

export default function AdminInvitation({ memberId }: { memberId: string }) {
  const [state, action, pending] = useActionState(createAdminInvitationAction, {});
  return (
    <div className="flex flex-col gap-2 max-w-full">
      <form action={action}>
        <input type="hidden" name="id" value={memberId} />
        <Button type="submit" variant="secondary" disabled={pending} className="text-xs px-3 py-1.5">
          {pending ? "Gerando…" : "Gerar convite de senha"}
        </Button>
      </form>
      {state.error && <p role="alert" className="text-xs text-vermelho">{state.error}</p>}
      {state.code && (
        <div className="rounded-lg bg-bege p-2 text-xs">
          <p>Envie este código em particular. Válido por 24 horas e para um único uso.</p>
          <input readOnly aria-label="Código de convite" value={state.code} onFocus={(event) => event.currentTarget.select()} className="mt-1 w-full rounded border px-2 py-1 font-mono text-xs" />
        </div>
      )}
    </div>
  );
}

