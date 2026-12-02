"use client";

import { useActionState } from "react";
import { entrar } from "./actions";

export default function FormLogin() {
  const [estado, acao, enviando] = useActionState(entrar, {});
  return (
    <form action={acao} className="cartao space-y-4">
      <div>
        <label htmlFor="email" className="rotulo">E-mail</label>
        <input key={estado.email} id="email" name="email" type="email" autoComplete="username" required defaultValue={estado.email} className="campo" />
      </div>
      <div>
        <label htmlFor="senha" className="rotulo">Senha</label>
        <input id="senha" name="senha" type="password" autoComplete="current-password" required className="campo" />
      </div>
      {estado.erro && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">{estado.erro}</p>}
      <button type="submit" disabled={enviando} className="botao-primario w-full">
        {enviando ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}
