"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_SESSAO, DURACAO_SESSAO_SEG, credenciaisConferem, criarToken } from "@/lib/sessao";

export async function entrar(
  _estado: { erro?: string; email?: string },
  form: FormData,
): Promise<{ erro?: string; email?: string }> {
  const email = String(form.get("email") ?? "");
  const senha = String(form.get("senha") ?? "");

  let ok = false;
  try {
    ok = credenciaisConferem(email, senha);
  } catch (e) {
    return { erro: (e as Error).message, email };
  }
  if (!ok) {
    await new Promise((r) => setTimeout(r, 800)); // freia tentativas repetidas
    return { erro: "E-mail ou senha incorretos.", email };
  }

  const c = await cookies();
  c.set(COOKIE_SESSAO, await criarToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACAO_SESSAO_SEG,
  });
  redirect("/");
}

export async function sair() {
  const c = await cookies();
  c.delete(COOKIE_SESSAO);
  redirect("/login");
}
