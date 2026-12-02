"use server";

import { revalidatePath } from "next/cache";
import { exigirLogin } from "@/lib/auth";
import { CHAVES_MODELO, type ChaveModelo, MODELOS_PADRAO } from "@/lib/modelos";
import { prisma } from "@/lib/prisma";

export interface EstadoModelo {
  erro?: string;
  ok?: number; // timestamp para mostrar "Salvo"
  texto?: string;
}

export async function salvarModelo(_e: EstadoModelo, form: FormData): Promise<EstadoModelo> {
  await exigirLogin();
  const chave = String(form.get("chave") ?? "") as ChaveModelo;
  if (!CHAVES_MODELO.includes(chave)) return { erro: "Modelo inválido." };
  const restaurar = form.get("restaurar") === "1";
  const texto = restaurar ? MODELOS_PADRAO[chave] : String(form.get("texto") ?? "").trim();
  if (texto.length < 5) return { erro: "O texto está muito curto.", texto };
  if (texto.length > 1000) return { erro: "O texto passou de 1000 caracteres.", texto };
  await prisma.modeloMensagem.upsert({ where: { chave }, update: { texto }, create: { chave, texto } });
  revalidatePath("/", "layout");
  return { ok: Date.now(), texto };
}
