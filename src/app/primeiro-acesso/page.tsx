import Link from "next/link";
import { activateAdminAction } from "@/app/actions";
import { Button, Card, PageHeader } from "@/components/ui";

export default async function FirstAccessPage({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  return (
    <div className="mx-auto max-w-lg w-full px-4 py-12">
      <PageHeader title="Primeiro acesso administrativo" subtitle="Escolha sua própria senha usando o código enviado pelo proprietário." />
      <Card className="mt-4 p-5">
        {erro && <p role="alert" className="mb-4 text-vermelho text-sm">Não foi possível ativar o acesso. Confira o convite e as senhas ou solicite um novo convite.</p>}
        <form action={activateAdminAction} className="flex flex-col gap-3">
          <label className="text-sm font-semibold">Nome de usuário<input name="name" autoComplete="username" required maxLength={120} className="mt-1 block w-full rounded-lg border px-3 py-2" /></label>
          <label className="text-sm font-semibold">Código de convite<input name="code" type="password" autoComplete="off" required minLength={64} maxLength={64} className="mt-1 block w-full rounded-lg border px-3 py-2" /></label>
          <label className="text-sm font-semibold">Nova senha (12 a 128 caracteres)<input name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} className="mt-1 block w-full rounded-lg border px-3 py-2" /></label>
          <label className="text-sm font-semibold">Confirmar senha<input name="confirmPassword" type="password" autoComplete="new-password" required minLength={12} maxLength={128} className="mt-1 block w-full rounded-lg border px-3 py-2" /></label>
          <Button type="submit">Definir minha senha</Button>
        </form>
        <Link href="/login" className="mt-4 block text-sm font-semibold text-laranja">Voltar ao login</Link>
      </Card>
    </div>
  );
}

