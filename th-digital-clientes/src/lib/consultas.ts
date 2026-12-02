import "server-only";
import { comSituacao } from "./clientes";
import { hojeSP } from "./datas";
import { prisma } from "./prisma";

export async function todosClientes(hoje = hojeSP()) {
  const lista = await prisma.cliente.findMany({ orderBy: { nome: "asc" } });
  return lista.map((c) => comSituacao(c, hoje));
}

export async function planosExistentes(): Promise<string[]> {
  const r = await prisma.cliente.findMany({ select: { plano: true }, distinct: ["plano"], orderBy: { plano: "asc" } });
  return r.map((p) => p.plano);
}
