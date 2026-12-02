import type { Situacao } from "@/lib/datas";
import { type Aviso, ROTULO_AVISO } from "@/lib/clientes";

export function SeloSituacao({ situacao }: { situacao: Situacao }) {
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-bold ${situacao.classes}`}>
      {situacao.rotulo}
    </span>
  );
}

const CORES_AVISO: Record<Aviso, string> = {
  NAO_AVISADO: "bg-slate-100 text-slate-700 ring-slate-300",
  AVISADO: "bg-sky-50 text-sky-800 ring-sky-300",
  SEM_RESPOSTA: "bg-purple-50 text-purple-800 ring-purple-300",
};

export function SeloAviso({ aviso }: { aviso: Aviso }) {
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ring-1 ${CORES_AVISO[aviso]}`}>
      {ROTULO_AVISO[aviso]}
    </span>
  );
}
