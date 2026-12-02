import ClienteForm from "@/components/ClienteForm";
import { hojeSP } from "@/lib/datas";
import { planosExistentes } from "@/lib/consultas";

export default async function NovoCliente() {
  const hoje = hojeSP();
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Novo cliente</h1>
      <ClienteForm
        hoje={hoje}
        planos={await planosExistentes()}
        inicial={{ nome: "", whatsapp: "", plano: "", tipo: "MENSAL", valor: "", ultimaRenovacao: hoje, indicadoPor: "", observacoes: "" }}
      />
    </>
  );
}
