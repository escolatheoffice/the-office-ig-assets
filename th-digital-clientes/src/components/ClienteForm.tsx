"use client";

import Link from "next/link";
import { useActionState } from "react";
import { type EstadoForm, salvarCliente } from "@/app/(app)/clientes/actions";

export interface ValoresCliente {
  id?: string;
  nome: string;
  whatsapp: string;
  plano: string;
  tipo: string;
  valor: string;
  ultimaRenovacao: string;
  indicadoPor: string;
  observacoes: string;
}

function Erro({ msg }: { msg?: string }) {
  return msg ? <p className="mt-1 text-sm font-medium text-red-700">{msg}</p> : null;
}

export default function ClienteForm({
  inicial,
  planos,
  hoje,
}: {
  inicial: ValoresCliente;
  planos: string[];
  hoje: string;
}) {
  const [estado, acao, salvando] = useActionState<EstadoForm, FormData>(salvarCliente, {});
  const v = { ...inicial, ...(estado.valores ?? {}) } as ValoresCliente;
  const e = estado.erros ?? {};
  // A chave força o formulário a remontar com os valores devolvidos após erro.
  const chave = JSON.stringify(estado.valores ?? {});

  return (
    <form key={chave} action={acao} className="space-y-4" noValidate>
      {inicial.id && <input type="hidden" name="id" value={inicial.id} />}
      {estado.geral && <p className="rounded-lg bg-red-50 p-3 text-red-700">{estado.geral}</p>}

      <div className="cartao space-y-4">
        <div>
          <label htmlFor="nome" className="rotulo">Nome</label>
          <input id="nome" name="nome" defaultValue={v.nome} className="campo" autoComplete="off" required />
          <Erro msg={e.nome} />
        </div>
        <div>
          <label htmlFor="whatsapp" className="rotulo">WhatsApp (com DDD)</label>
          <input id="whatsapp" name="whatsapp" defaultValue={v.whatsapp} className="campo" inputMode="tel" placeholder="(11) 98765-4321" required />
          <Erro msg={e.whatsapp} />
        </div>
      </div>

      <div className="cartao space-y-4">
        <div>
          <label htmlFor="plano" className="rotulo">Plano</label>
          <input id="plano" name="plano" defaultValue={v.plano} className="campo" list="planos" placeholder="Ex.: Básico, Pro, Premium" required />
          <datalist id="planos">{planos.map((p) => <option key={p} value={p} />)}</datalist>
          <Erro msg={e.plano} />
        </div>
        <fieldset>
          <legend className="rotulo">Tipo</legend>
          <div className="grid grid-cols-2 gap-2">
            {[["MENSAL", "Mensal"], ["ANUAL", "Anual"]].map(([valor, rotulo]) => (
              <label key={valor} className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white font-semibold has-[:checked]:border-emerald-600 has-[:checked]:bg-emerald-50 has-[:checked]:text-emerald-800">
                <input type="radio" name="tipo" value={valor} defaultChecked={v.tipo === valor} className="sr-only" />
                {rotulo}
              </label>
            ))}
          </div>
          <Erro msg={e.tipo} />
        </fieldset>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="valor" className="rotulo">Valor (R$)</label>
            <input id="valor" name="valor" defaultValue={v.valor} className="campo" inputMode="decimal" placeholder="49,90" required />
            <Erro msg={e.valor} />
          </div>
          <div>
            <label htmlFor="ultimaRenovacao" className="rotulo">Última renovação</label>
            <input id="ultimaRenovacao" name="ultimaRenovacao" type="date" max={hoje} defaultValue={v.ultimaRenovacao} className="campo" required />
            <Erro msg={e.ultimaRenovacao} />
          </div>
        </div>
      </div>

      <div className="cartao space-y-4">
        <div>
          <label htmlFor="indicadoPor" className="rotulo">Indicado por (opcional)</label>
          <input id="indicadoPor" name="indicadoPor" defaultValue={v.indicadoPor} className="campo" />
        </div>
        <div>
          <label htmlFor="observacoes" className="rotulo">Observações (opcional)</label>
          <textarea id="observacoes" name="observacoes" defaultValue={v.observacoes} rows={3} maxLength={500} className="campo" />
          <p className="mt-1 text-sm text-slate-500">Não guarde dados sensíveis aqui (CPF, senhas, cartão, saúde).</p>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <button type="submit" disabled={salvando} className="botao-primario sm:flex-1">
          {salvando ? "Salvando..." : "Salvar cliente"}
        </button>
        <Link href={inicial.id ? `/clientes/${inicial.id}` : "/clientes"} className="botao-secundario sm:flex-1">Cancelar</Link>
      </div>
    </form>
  );
}
