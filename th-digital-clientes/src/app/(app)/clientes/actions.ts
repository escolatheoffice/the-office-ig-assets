"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirLogin } from "@/lib/auth";
import { type ErrosCliente, validarCliente } from "@/lib/clientes";
import { dataValida, hojeSP, isoParaDate } from "@/lib/datas";
import { textoParaCentavos } from "@/lib/formato";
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

// ---------- Avisos e pagamentos ----------

const AVISOS = ["NAO_AVISADO", "AVISADO", "SEM_RESPOSTA"];

export async function marcarAvisado(id: string) {
  await exigirLogin();
  await prisma.cliente.updateMany({ where: { id }, data: { aviso: "AVISADO" } });
  revalidatePath("/", "layout");
}

export async function definirAviso(id: string, aviso: string) {
  await exigirLogin();
  if (!AVISOS.includes(aviso)) return;
  await prisma.cliente.updateMany({ where: { id }, data: { aviso } });
  revalidatePath("/", "layout");
}

export interface EstadoPagamento {
  erro?: string;
  ok?: boolean;
}

/** Grava o pagamento, atualiza a última renovação e volta o aviso para NAO_AVISADO. */
export async function registrarPagamento(_e: EstadoPagamento, form: FormData): Promise<EstadoPagamento> {
  await exigirLogin();
  const id = String(form.get("clienteId") ?? "");
  const dataTxt = String(form.get("data") ?? "");
  const valor = textoParaCentavos(String(form.get("valor") ?? ""));

  if (!dataValida(dataTxt)) return { erro: "Informe a data do pagamento." };
  if (dataTxt > hojeSP()) return { erro: "A data não pode ser no futuro." };
  if (valor === null || valor <= 0) return { erro: "Informe um valor maior que zero." };

  const cliente = await prisma.cliente.findUnique({ where: { id } });
  if (!cliente) return { erro: "Cliente não encontrado." };

  const data = isoParaDate(dataTxt);
  await prisma.$transaction([
    prisma.pagamento.create({ data: { clienteId: id, valor, data, tipo: cliente.tipo } }),
    prisma.cliente.update({ where: { id }, data: { ultimaRenovacao: data, aviso: "NAO_AVISADO" } }),
  ]);
  revalidatePath("/", "layout");
  return { ok: true };
}
