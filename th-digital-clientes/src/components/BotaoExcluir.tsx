"use client";

import { useState, useTransition } from "react";
import { excluirCliente } from "@/app/(app)/clientes/actions";

export default function BotaoExcluir({ id, nome }: { id: string; nome: string }) {
  const [confirmando, setConfirmando] = useState(false);
  const [pendente, iniciar] = useTransition();

  if (!confirmando) {
    return (
      <button type="button" onClick={() => setConfirmando(true)} className="botao-secundario w-full text-red-700">
        Excluir cliente
      </button>
    );
  }
  return (
    <div role="alertdialog" aria-label="Confirmar exclusão" className="rounded-2xl border-2 border-red-300 bg-red-50 p-4">
      <p className="mb-3 font-semibold text-red-900">
        Excluir {nome}? Isso apaga o cadastro e todo o histórico de pagamentos. Não dá para desfazer.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setConfirmando(false)} className="botao-secundario" disabled={pendente}>
          Cancelar
        </button>
        <button type="button" onClick={() => iniciar(() => excluirCliente(id))} className="botao-perigo" disabled={pendente}>
          {pendente ? "Excluindo..." : "Sim, excluir"}
        </button>
      </div>
    </div>
  );
}
