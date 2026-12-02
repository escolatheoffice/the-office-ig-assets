import { redirect } from "next/navigation";
import { estaLogado } from "@/lib/auth";
import FormLogin from "./FormLogin";

export const dynamic = "force-dynamic";

export default async function PaginaLogin() {
  if (await estaLogado()) redirect("/");
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <img src="/icones/icone-192.png" alt="" className="mx-auto mb-3 h-16 w-16 rounded-2xl" />
          <h1 className="text-2xl font-bold">TH Digital</h1>
          <p className="text-slate-600">Gestão de Clientes</p>
        </div>
        <FormLogin />
      </div>
    </main>
  );
}
