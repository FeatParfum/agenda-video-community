import Link from "next/link";
import type { TeamMember } from "@/lib/db";
import { logoutAction } from "@/app/actions";

export default function NavBar({ user }: { user: TeamMember }) {
  return (
    <header className="border-b border-[#dce6e8] bg-white">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
        <Link href="/" className="font-display text-lg sm:text-xl text-preto tracking-tight">
          <span className="text-laranja">Agenda</span> de Gravações
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2 text-sm font-semibold">
          <Link href="/" className="rounded-lg px-3 py-2 hover:bg-bege transition-colors">
            Calendário
          </Link>
          <Link href="/minhas-reservas" className="rounded-lg px-3 py-2 hover:bg-bege transition-colors">
            Minhas reservas
          </Link>
          {user.role === "admin" && (
            <Link href="/admin" className="rounded-lg px-3 py-2 hover:bg-bege transition-colors">
              Admin
            </Link>
          )}
          <div className="ml-1 sm:ml-3 flex items-center gap-2 pl-2 sm:pl-3 border-l border-[#dce6e8]">
            {user.role === "admin" ? <Link href="/conta" className="rounded-lg px-2 py-2 text-[#556773] hover:bg-bege">Minha conta</Link> : <span className="hidden sm:inline text-[#556773]">{user.name}</span>}
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-lg px-3 py-2 text-[#556773] hover:text-vermelho hover:bg-bege transition-colors"
              >
                Sair
              </button>
            </form>
          </div>
        </nav>
      </div>
    </header>
  );
}

