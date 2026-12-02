import Link from "next/link";
import { SeloAviso, SeloSituacao } from "@/components/Selos";
import AcoesCliente from "@/components/AcoesCliente";
import { mensagensDoCliente, textosModelos, todosClientes } from "@/lib/consultas";
import { descreverDias, formatarDataBR, hojeSP } from "@/lib/datas";
import { centavosParaTexto, formatarReais } from "@/lib/formato";
import { resumoPainel } from "@/lib/painel";

function Card({ titulo, valor, cor, href }: { titulo: string; valor: string; cor: string; href?: string }) {
  const corpo = (
    <>
      <p className="text-sm font-medium text-slate-600">{titulo}</p>
      <p className={`mt-1 text-2xl font-bold ${cor}`}>{valor}</p>
    </>
  );
  return href ? (
    <Link href={href} className="cartao block hover:ring-emerald-400">{corpo}</Link>
  ) : (
    <div className="cartao">{corpo}</div>
  );
}

export default async function Painel() {
  const hoje = hojeSP();
  const lista = await todosClientes(hoje);
  const r = resumoPainel(lista);
  const textos = await textosModelos();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Painel</h1>
        <p className="text-slate-600">Hoje é {formatarDataBR(hoje)}</p>
      </div>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Card titulo="Vencidos" valor={String(r.vencidos)} cor="text-red-600" href="/clientes?situacao=VENCIDO" />
        <Card titulo="Vencem hoje" valor={String(r.vencemHoje)} cor="text-orange-600" href="/clientes?situacao=HOJE" />
        <Card titulo="Vencem em 7 dias" valor={String(r.vencem7Dias)} cor="text-amber-600" />
        <Card titulo="Receita mensal estimada" valor={formatarReais(r.receitaMensal)} cor="text-emerald-700" />
        <Card titulo="A receber em 7 dias" valor={formatarReais(r.aReceber7Dias)} cor="text-slate-900" />
        <Card titulo="Valor em atraso" valor={formatarReais(r.valorEmAtraso)} cor="text-red-600" />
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
