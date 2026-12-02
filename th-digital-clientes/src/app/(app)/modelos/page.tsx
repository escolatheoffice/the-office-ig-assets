import ModeloForm from "@/components/ModeloForm";
import { textosModelos } from "@/lib/consultas";
import { CHAVES_MODELO, TITULO_MODELO } from "@/lib/modelos";

export default async function Modelos() {
  const textos = await textosModelos();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Modelos de mensagem</h1>
        <p className="mt-1 text-slate-600">
          Use as variáveis <code className="rounded bg-slate-200 px-1">{"{nome}"}</code>{" "}
          <code className="rounded bg-slate-200 px-1">{"{plano}"}</code>{" "}
          <code className="rounded bg-slate-200 px-1">{"{data}"}</code> (vencimento) e{" "}
          <code className="rounded bg-slate-200 px-1">{"{valor}"}</code>. O app escolhe o modelo pela situação do cliente.
        </p>
      </div>
      {CHAVES_MODELO.map((chave) => (
        <ModeloForm key={chave} chave={chave} titulo={TITULO_MODELO[chave]} texto={textos[chave]} />
      ))}
    </div>
  );
}
