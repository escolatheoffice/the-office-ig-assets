import Link from "next/link";
import Filtros from "@/components/Filtros";
import { SeloAviso, SeloSituacao } from "@/components/Selos";
import { ROTULO_TIPO, filtrarClientes, lerFiltros } from "@/lib/clientes";
import { todosClientes } from "@/lib/consultas";
import { descreverDias, formatarDataBR } from "@/lib/datas";
import { formatarReais } from "@/lib/formato";

export default async function Clientes({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const filtros = lerFiltros(sp);
  const todos = await todosClientes();
  const lista = filtrarClientes(todos, filtros);
  const qs = new URLSearchParams(
    Object.entries({ q: filtros.q, situacao: filtros.situacao, tipo: filtros.tipo, ordem: filtros.ordem }).filter(([, v]) => v) as [string, string][],
  ).toString();

  return (
    <>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Clientes <span className="text-base font-normal text-slate-500">({lista.length}{lista.length !== todos.length ? ` de ${todos.length}` : ""})</span></h1>
        <a href={`/api/export${qs ? `?${qs}` : ""}`} className="botao-secundario min-h-10 px-3 py-2 text-sm" download>
          Exportar CSV
        </a>
      </div>

      {sp.excluido && <p className="mb-3 rounded-lg bg-emerald-50 p-3 text-emerald-800">Cliente excluído com todo o histórico.</p>}

      <Filtros />

      <ul className="mt-4 space-y-3">
        {lista.map((c) => (
          <li key={c.id}>
            <Link href={`/clientes/${c.id}`} className="cartao block hover:ring-emerald-400">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-lg font-semibold">{c.nome}</p>
                  <p className="text-slate-600">{c.plano} · {ROTULO_TIPO[c.tipo]} · {formatarReais(c.valor)}</p>
                </div>
                <SeloSituacao situacao={c.situacao} />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-slate-600">
                <span>Vencimento {formatarDataBR(c.vencimentoISO)} · {descreverDias(c.dias)}</span>
                <SeloAviso aviso={c.aviso} />
              </div>
            </Link>
          </li>
        ))}
      </ul>

      {lista.length === 0 && (
        <div className="cartao mt-4 text-center text-slate-600">
          {todos.length === 0 ? (
            <>
              <p className="mb-3">Nenhum cliente cadastrado ainda.</p>
              <Link href="/clientes/novo" className="botao-primario">Cadastrar o primeiro cliente</Link>
            </>
          ) : (
            <p>Nenhum cliente encontrado com esses filtros.</p>
          )}
        </div>
      )}
    </>
  );
}
