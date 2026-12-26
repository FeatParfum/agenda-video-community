import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { loginAction, memberLoginAction } from "@/app/actions";
import { listTrustedMembers } from "@/lib/db";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; senhaAlterada?: string }>;
}) {
  if (await getCurrentUser()) redirect("/");
  const { erro, senhaAlterada } = await searchParams;
  const members = await listTrustedMembers();
  return (
    <div
      className="relative flex-1 flex items-center justify-center bg-[#e8f4f5] px-4 py-12 sm:px-8"
      style={{ backgroundImage: "linear-gradient(135deg, #e8f4f5 0%, #f6fafb 56%, #d8edeb 100%)" }}
    >
      <div className="w-full max-w-md rounded-2xl border border-[#c7dce0] bg-white shadow-sm p-5 sm:p-6">
        <h1 className="font-display text-xl text-preto mb-4">Entrar na agenda</h1>
        {erro && <p role="alert" className="mb-4 rounded-xl bg-[#fde6e0] px-4 py-3 text-sm text-vermelho">Não foi possível entrar. Confira os dados ou tente novamente mais tarde.</p>}
        {senhaAlterada && <p role="status" className="mb-4 text-sm text-[#1f7a32]">Senha alterada. Entre novamente.</p>}
        {members.length > 0 && (
          <section className="mb-5">
            <h2 className="font-semibold text-preto mb-2">Equipe</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {members.map((member) => (
                <form key={member.id} action={memberLoginAction}>
                  <input type="hidden" name="memberId" value={member.id} />
                  <button type="submit" className="w-full rounded-xl border border-[#dce6e8] px-3 py-3 text-left font-semibold text-preto hover:border-laranja hover:bg-bege">{member.name}</button>
                </form>
              ))}
            </div>
          </section>
        )}
        <h2 className="font-semibold text-preto mb-2">Acesso administrativo</h2>
        <form action={loginAction} className="flex flex-col gap-3">
          <label className="text-sm font-semibold">Nome de usuário<input name="name" autoComplete="username" required maxLength={120} className="mt-1 block w-full rounded-lg border border-[#dce6e8] px-3 py-2" /></label>
          <label className="text-sm font-semibold">Senha<input type="password" name="password" autoComplete="current-password" required maxLength={128} className="mt-1 block w-full rounded-lg border border-[#dce6e8] px-3 py-2" /></label>
          <button type="submit" className="rounded-lg bg-laranja px-4 py-3 font-semibold text-white hover:opacity-90">Entrar</button>
        </form>
        <Link href="/primeiro-acesso" className="mt-3 block text-sm font-semibold text-laranja hover:underline">Primeiro acesso administrativo / redefinir senha</Link>
        <p className="mt-4 text-sm text-[#556773]">Se não encontrar seu nome ou tiver dificuldade de acesso, fale com o administrador.</p>
      </div>
    </div>
  );
}

