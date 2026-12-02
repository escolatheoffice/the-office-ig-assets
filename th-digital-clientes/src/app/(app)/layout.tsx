import Link from "next/link";
import MenuInferior from "@/components/MenuInferior";
import { exigirLogin } from "@/lib/auth";
import { sair } from "../login/actions";

export const dynamic = "force-dynamic";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  await exigirLogin();
  return (
    <div className="min-h-dvh pb-24">
      <header className="sticky top-0 z-10 bg-emerald-700 text-white shadow">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Link href="/" className="text-lg font-bold">TH Digital <span className="font-normal opacity-80">· Clientes</span></Link>
          <form action={sair}>
            <button type="submit" className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-emerald-800">Sair</button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-4">{children}</main>
      <MenuInferior />
    </div>
  );
}
