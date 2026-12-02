"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirLogin } from "@/lib/auth";
import { type ErrosCliente, validarCliente } from "@/lib/clientes";
import { isoParaDate } from "@/lib/datas";
import { prisma } from "@/lib/prisma";

export interface EstadoForm {
  erros?: ErrosCliente;
  geral?: string;
  valores?: Record<string, string>;
}

function valoresDoForm(form: FormData) {
  const v: Record<string, string> = {};
  for (const [k, val] of form.entries()) if (typeof val === "string" && !k.startsWith("$")) v[k] = val;
  return v;
}

export async function salvarCliente(_e: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirLogin();
  const id = String(form.get("id") ?? "");
  const { dados, erros } = validarCliente(form);
  if (!dados) return { erros, valores: valoresDoForm(form) };

  const data = { ...dados, ultimaRenovacao: isoParaDate(dados.ultimaRenovacao) };
  let destino: string;
  if (id) {
    const r = await prisma.cliente.updateMany({ where: { id }, data });
    if (r.count === 0) return { geral: "Cliente não encontrado.", valores: valoresDoForm(form) };
    destino = `/clientes/${id}`;
  } else {
    const novo = await prisma.cliente.create({ data });
    destino = `/clientes/${novo.id}`;
  }
  revalidatePath("/", "layout");
  redirect(destino);
}

/** Exclui o cliente e, em cascata, todo o histórico de pagamentos (LGPD). */
export async function excluirCliente(id: string) {
  await exigirLogin();
  await prisma.$transaction([
    prisma.pagamento.deleteMany({ where: { clienteId: id } }),
    prisma.cliente.deleteMany({ where: { id } }),
  ]);
  revalidatePath("/", "layout");
  redirect("/clientes?excluido=1");
}
