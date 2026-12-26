import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { changePasswordAction } from "@/app/actions";
import { Button, Card, PageHeader } from "@/components/ui";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/");
  const { erro } = await searchParams;
  return (
    <div className="mx-auto max-w-lg w-full px-4 py-10">
      <PageHeader title="Minha conta" subtitle={user.name} />
      <Card className="p-5 mt-4">
        {erro && <p role="alert" className="text-vermelho text-sm mb-4">Não foi possível validar a senha atual. Tente novamente mais tarde.</p>}
        <form action={changePasswordAction} className="flex flex-col gap-3">
          <label className="text-sm font-semibold">Senha atual<input name="currentPassword" type="password" autoComplete="current-password" required maxLength={128} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
          <label className="text-sm font-semibold">Nova senha (12 a 128 caracteres)<input name="newPassword" type="password" autoComplete="new-password" required minLength={12} maxLength={128} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
          <label className="text-sm font-semibold">Confirmar nova senha<input name="confirmPassword" type="password" autoComplete="new-password" required minLength={12} maxLength={128} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
          <Button type="submit">Alterar senha</Button>
        </form>
      </Card>
    </div>
  );
}

