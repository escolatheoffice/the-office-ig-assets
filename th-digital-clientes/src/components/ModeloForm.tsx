"use client";

import { useActionState, useState } from "react";
import { type EstadoModelo, salvarModelo } from "@/app/(app)/modelos/actions";
import { preencherModelo } from "@/lib/modelos";

const EXEMPLO = { nome: "Maria", plano: "Plano Pro", data: "15/01/2027", valor: "R$ 49,90" };

export default function ModeloForm({ chave, titulo, texto }: { chave: string; titulo: string; texto: string }) {
  const [estado, acao, salvando] = useActionState<EstadoModelo, FormData>(salvarModelo, {});
  const [atual, setAtual] = useState(texto);
  const [ultimoOk, setUltimoOk] = useState<number | undefined>();

  // Após "restaurar padrão", sincroniza o campo com o texto salvo
  if (estado.ok && estado.ok !== ultimoOk) {
    setUltimoOk(estado.ok);
    if (estado.texto !== undefined) setAtual(estado.texto);
  }

  return (
    <form action={acao} className="cartao space-y-3">
      <input type="hidden" name="chave" value={chave} />
      <label htmlFor={`t-${chave}`} className="block text-lg font-bold">{titulo}</label>
      <textarea
        id={`t-${chave}`}
        name="texto"
        rows={5}
        maxLength={1000}
        value={atual}
        onChange={(e) => setAtual(e.target.value)}
        className="campo"
      />
      <details className="text-slate-700">
        <summary className="cursor-pointer py-1 font-medium text-emerald-700">Ver prévia</summary>
        <p className="mt-2 whitespace-pre-wrap rounded-xl bg-emerald-50 p-3 ring-1 ring-emerald-200">{preencherModelo(atual, EXEMPLO)}</p>
      </details>
      {estado.erro && <p className="font-medium text-red-700">{estado.erro}</p>}
      {estado.ok && !estado.erro && atual === estado.texto && <p role="status" className="font-medium text-emerald-700">Salvo!</p>}
      <div className="grid grid-cols-2 gap-2">
        <button type="submit" name="restaurar" value="1" className="botao-secundario" disabled={salvando}>Restaurar padrão</button>
        <button type="submit" className="botao-primario" disabled={salvando}>{salvando ? "Salvando..." : "Salvar"}</button>
      </div>
    </form>
  );
}
