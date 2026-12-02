"use client";

import { useTransition } from "react";
import { definirAviso } from "@/app/(app)/clientes/actions";
import { type Aviso, ROTULO_AVISO } from "@/lib/clientes";

export default function EscolhaAviso({ id, aviso }: { id: string; aviso: Aviso }) {
  const [pendente, iniciar] = useTransition();
  return (
    <fieldset disabled={pendente}>
      <legend className="rotulo">Status do aviso</legend>
      <div className="grid grid-cols-3 gap-2">
        {(Object.keys(ROTULO_AVISO) as Aviso[]).map((a) => (
          <button
            key={a}
            type="button"
            onClick={() => iniciar(() => definirAviso(id, a))}
            aria-pressed={aviso === a}
            className={`min-h-12 rounded-xl border px-2 text-sm font-semibold ${aviso === a ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-slate-300 bg-white text-slate-700"}`}
          >
            {ROTULO_AVISO[a]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
