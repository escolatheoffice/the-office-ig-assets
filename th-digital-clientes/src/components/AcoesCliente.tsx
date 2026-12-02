"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import {
  type EstadoPagamento,
  marcarAvisado,
  registrarPagamento,
} from "@/app/(app)/clientes/actions";
import type { OpcaoMensagem } from "@/lib/modelos";

interface Props {
  id: string;
  hoje: string;
  valorPadrao: string; // "49,90"
  opcoes: OpcaoMensagem[];
  sugerida: string;
  /** Mostra a escolha de modelo e a prévia (página do cliente) */
  completo?: boolean;
}

export default function AcoesCliente({ id, hoje, valorPadrao, opcoes, sugerida, completo }: Props) {
  const [chave, setChave] = useState(sugerida);
  const [pagando, setPagando] = useState(false);
  const [, iniciar] = useTransition();
  const [estado, acao, salvando] = useActionState<EstadoPagamento, FormData>(registrarPagamento, {});
  const msg = opcoes.find((o) => o.chave === chave) ?? opcoes[0];

  useEffect(() => {
    if (estado.ok) setPagando(false);
  }, [estado]);

  return (
    <div className="mt-3 space-y-2">
      {completo && (
        <div className="space-y-2">
          <label htmlFor={`modelo-${id}`} className="rotulo">Mensagem</label>
          <select id={`modelo-${id}`} className="campo" value={chave} onChange={(e) => setChave(e.target.value)}>
            {opcoes.map((o) => (
              <option key={o.chave} value={o.chave}>
                {o.titulo}{o.chave === sugerida ? " (sugerida)" : ""}
              </option>
            ))}
          </select>
          <p className="whitespace-pre-wrap rounded-xl bg-emerald-50 p-3 text-slate-800 ring-1 ring-emerald-200">{msg.texto}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <a
          href={msg.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => iniciar(() => marcarAvisado(id))}
          className="botao-whats"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
            <path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm0 18.2a8.2 8.2 0 01-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1112 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.7 6.7 0 01-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 00-.7.3 3 3 0 00-.9 2.2 5.2 5.2 0 001.1 2.7 11.8 11.8 0 004.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 001.8-1.2 2.2 2.2 0 00.1-1.3c0-.1-.2-.2-.5-.3z" />
          </svg>
          Enviar no WhatsApp
        </a>
        <button type="button" onClick={() => setPagando((x) => !x)} className="botao-secundario" aria-expanded={pagando}>
          Registrou pagamento
        </button>
      </div>

      {estado.ok && !pagando && (
        <p role="status" className="rounded-lg bg-emerald-50 p-3 font-medium text-emerald-800">Pagamento registrado. Vencimento atualizado.</p>
      )}

      {pagando && (
        <form action={acao} className="space-y-3 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
          <input type="hidden" name="clienteId" value={id} />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor={`data-${id}`} className="rotulo">Data da renovação</label>
              <input id={`data-${id}`} name="data" type="date" defaultValue={hoje} max={hoje} className="campo px-2" required />
            </div>
            <div>
              <label htmlFor={`valor-${id}`} className="rotulo">Valor (R$)</label>
              <input id={`valor-${id}`} name="valor" defaultValue={valorPadrao} inputMode="decimal" className="campo" required />
            </div>
          </div>
          {estado.erro && <p className="font-medium text-red-700">{estado.erro}</p>}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setPagando(false)} className="botao-secundario">Cancelar</button>
            <button type="submit" disabled={salvando} className="botao-primario">{salvando ? "Salvando..." : "Confirmar"}</button>
          </div>
        </form>
      )}
    </div>
  );
}
