import Link from "next/link";
import { notFound } from "next/navigation";
import AcoesCliente from "@/components/AcoesCliente";
import BotaoExcluir from "@/components/BotaoExcluir";
import EscolhaAviso from "@/components/EscolhaAviso";
import { SeloAviso, SeloSituacao } from "@/components/Selos";
import { ROTULO_TIPO, comSituacao } from "@/lib/clientes";
import { mensagensDoCliente, textosModelos } from "@/lib/consultas";
import { dateParaISO, descreverDias, formatarDataBR, hojeSP } from "@/lib/datas";
import { centavosParaTexto, formatarReais, formatarWhatsapp } from "@/lib/formato";
import { prisma } from "@/lib/prisma";

export default async function PaginaCliente({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const bruto = await prisma.cliente.findUnique({
    where: { id },
    include: { pagamentos: { orderBy: [{ data: "desc" }, { criadoEm: "desc" }] } },
  });
  if (!bruto) notFound();
  const hoje = hojeSP();
  const c = comSituacao(bruto, hoje);
  const { sugerida, opcoes } = mensagensDoCliente(c, await textosModelos());

  const linhas: [string, React.ReactNode][] = [
    ["WhatsApp", formatarWhatsapp(c.whatsapp)],
    ["Plano", `${c.plano} (${ROTULO_TIPO[c.tipo]})`],
    ["Valor", formatarReais(c.valor)],
    ["Última renovação", formatarDataBR(c.ultimaISO)],
    ["Vencimento", `${formatarDataBR(c.vencimentoISO)} (${descreverDias(c.dias)})`],
  ];
  if (c.indicadoPor) linhas.push(["Indicado por", c.indicadoPor]);
  if (c.observacoes) linhas.push(["Observações", <span key="o" className="whitespace-pre-wrap">{c.observacoes}</span>]);

  return (
    <div className="space-y-4">
      <Link href="/clientes" className="inline-block py-1 text-emerald-700">← Clientes</Link>
      <div className="cartao">
        <h1 className="text-2xl font-bold">{c.nome}</h1>
        <div className="mt-2 flex flex-wrap gap-2">
          <SeloSituacao situacao={c.situacao} />
          <SeloAviso aviso={c.aviso} />
        </div>
        <dl className="mt-4 divide-y divide-slate-100">
          {linhas.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[8.5rem_1fr] gap-2 py-2">
              <dt className="text-slate-500">{k}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <section className="cartao space-y-4">
        <h2 className="text-lg font-bold">Avisar e renovar</h2>
        <AcoesCliente id={c.id} hoje={hoje} valorPadrao={centavosParaTexto(c.valor)} opcoes={opcoes} sugerida={sugerida} completo />
        <EscolhaAviso id={c.id} aviso={c.aviso} />
      </section>

      <section className="cartao">
        <h2 className="mb-2 text-lg font-bold">Histórico de pagamentos</h2>
        {bruto.pagamentos.length === 0 ? (
          <p className="text-slate-600">Nenhum pagamento registrado.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {bruto.pagamentos.map((p) => (
              <li key={p.id} className="flex justify-between py-2">
                <span>{formatarDataBR(dateParaISO(p.data))} · {ROTULO_TIPO[p.tipo as "MENSAL" | "ANUAL"] ?? p.tipo}</span>
                <span className="font-semibold">{formatarReais(p.valor)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-2">
        <Link href={`/clientes/${c.id}/editar`} className="botao-secundario">Editar dados</Link>
        <BotaoExcluir id={c.id} nome={c.nome} />
      </div>
    </div>
  );
}
