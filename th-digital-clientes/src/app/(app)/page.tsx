import Link from "next/link";
import { SeloAviso, SeloSituacao } from "@/components/Selos";
import AcoesCliente from "@/components/AcoesCliente";
import { mensagensDoCliente, textosModelos, todosClientes } from "@/lib/consultas";
import { descreverDias, formatarDataBR, hojeSP } from "@/lib/datas";
import { centavosParaTexto, formatarReais } from "@/lib/formato";
import { resumoPainel } from "@/lib/painel";

function Contador({ titulo, valor, cor, href }: { titulo: string; valor: number; cor: string; href: string }) {
  return (
    <Link href={href} className="cartao block p-3 text-center hover:ring-emerald-400">
      <p className={`text-3xl font-bold ${cor}`}>{valor}</p>
      <p className="text-sm font-medium leading-tight text-slate-600">{titulo}</p>
    </Link>
  );
}

export default async function Painel() {
  const hoje = hojeSP();
  const lista = await todosClientes(hoje);
  const r = resumoPainel(lista);
  const textos = await textosModelos();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Painel</h1>
        <p className="text-slate-600">Hoje é {formatarDataBR(hoje)}</p>
      </div>

      <section className="grid grid-cols-3 gap-2">
        <Contador titulo="Vencidos" valor={r.vencidos} cor="text-red-600" href="/clientes?situacao=VENCIDO" />
        <Contador titulo="Vencem hoje" valor={r.vencemHoje} cor="text-orange-600" href="/clientes?situacao=HOJE" />
        <Contador titulo="Vencem em 7 dias" valor={r.vencem7Dias} cor="text-amber-600" href="/clientes?ordem=venc_asc" />
      </section>

      <section className="cartao divide-y divide-slate-100 py-1">
        {([
          ["Receita mensal estimada", r.receitaMensal, "text-emerald-700"],
          ["A receber em 7 dias", r.aReceber7Dias, "text-slate-900"],
          ["Valor em atraso", r.valorEmAtraso, "text-red-600"],
        ] as const).map(([titulo, valor, cor]) => (
          <div key={titulo} className="flex items-center justify-between gap-2 py-2">
            <span className="text-slate-600">{titulo}</span>
            <span className={`text-lg font-bold ${cor}`}>{formatarReais(valor)}</span>
          </div>
        ))}
      </section>

      <section>
        <h2 className="mb-2 text-xl font-bold">Para avisar hoje <span className="text-base font-normal text-slate-500">({r.paraAvisar.length})</span></h2>
        {r.paraAvisar.length === 0 ? (
          <div className="cartao text-center text-slate-600">Ninguém para avisar hoje. 🎉</div>
        ) : (
          <ul className="space-y-3">
            {r.paraAvisar.map((c) => {
              const { sugerida, opcoes } = mensagensDoCliente(c, textos);
              return (
              <li key={c.id} className="cartao">
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/clientes/${c.id}`} className="min-w-0">
                    <p className="truncate text-lg font-semibold underline-offset-2 hover:underline">{c.nome}</p>
                    <p className="text-slate-600">{c.plano} · {formatarReais(c.valor)}</p>
                  </Link>
                  <SeloSituacao situacao={c.situacao} />
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-slate-600">
                  <span>{formatarDataBR(c.vencimentoISO)} · {descreverDias(c.dias)}</span>
                  <SeloAviso aviso={c.aviso} />
                </div>
                <AcoesCliente id={c.id} hoje={hoje} valorPadrao={centavosParaTexto(c.valor)} opcoes={opcoes} sugerida={sugerida} />
              </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
