import { NextResponse, type NextRequest } from "next/server";
import { estaLogado } from "@/lib/auth";
import { filtrarClientes, lerFiltros } from "@/lib/clientes";
import { todosClientes } from "@/lib/consultas";
import { gerarCsv } from "@/lib/csv";
import { hojeSP } from "@/lib/datas";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await estaLogado())) return NextResponse.json({ erro: "Não autorizado" }, { status: 401 });
  const filtros = lerFiltros(Object.fromEntries(req.nextUrl.searchParams));
  const hoje = hojeSP();
  const lista = filtrarClientes(await todosClientes(hoje), filtros);
  return new NextResponse(gerarCsv(lista), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="clientes-${hoje}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
