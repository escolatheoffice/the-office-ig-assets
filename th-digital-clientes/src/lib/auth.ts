import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_SESSAO, tokenValido } from "./sessao";

export async function estaLogado(): Promise<boolean> {
  const c = await cookies();
  return tokenValido(c.get(COOKIE_SESSAO)?.value);
}

/** Use no início de toda server action e página protegida (além do middleware). */
export async function exigirLogin(): Promise<void> {
  if (!(await estaLogado())) redirect("/login");
}
