import { notFound } from "next/navigation";
import ClienteForm from "@/components/ClienteForm";
import { dateParaISO, hojeSP } from "@/lib/datas";
import { centavosParaTexto, formatarWhatsapp } from "@/lib/formato";
import { planosExistentes } from "@/lib/consultas";
import { prisma } from "@/lib/prisma";

export default async function EditarCliente({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await prisma.cliente.findUnique({ where: { id } });
  if (!c) notFound();
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Editar cliente</h1>
      <ClienteForm
        hoje={hojeSP()}
        planos={await planosExistentes()}
        inicial={{
          id: c.id,
          nome: c.nome,
          whatsapp: formatarWhatsapp(c.whatsapp),
          plano: c.plano,
          tipo: c.tipo,
          valor: centavosParaTexto(c.valor),
          ultimaRenovacao: dateParaISO(c.ultimaRenovacao),
          indicadoPor: c.indicadoPor ?? "",
          observacoes: c.observacoes ?? "",
        }}
      />
    </>
  );
}
