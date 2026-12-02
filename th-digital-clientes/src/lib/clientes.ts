import type { Cliente } from "@prisma/client";
import {
  type ChaveSituacao,
  type Situacao,
  type TipoPlano,
  calcularVencimento,
  dataValida,
  dateParaISO,
  diferencaDias,
  hojeSP,
  situacaoPorDias,
} from "./datas";
import { normalizarWhatsapp, textoParaCentavos, whatsappValido } from "./formato";

export type Aviso = "NAO_AVISADO" | "AVISADO" | "SEM_RESPOSTA";

export const ROTULO_AVISO: Record<Aviso, string> = {
  NAO_AVISADO: "Não avisado",
  AVISADO: "Avisado",
  SEM_RESPOSTA: "Sem resposta",
};

export const ROTULO_TIPO: Record<TipoPlano, string> = { MENSAL: "Mensal", ANUAL: "Anual" };

export interface ClienteComSituacao extends Cliente {
  tipo: TipoPlano;
  aviso: Aviso;
  ultimaISO: string;
  vencimentoISO: string;
  dias: number;
  situacao: Situacao;
}

export function comSituacao(c: Cliente, hoje: string = hojeSP()): ClienteComSituacao {
  const tipo = c.tipo as TipoPlano;
  const ultimaISO = dateParaISO(c.ultimaRenovacao);
  const vencimentoISO = calcularVencimento(ultimaISO, tipo);
  const dias = diferencaDias(hoje, vencimentoISO);
  return { ...c, tipo, aviso: c.aviso as Aviso, ultimaISO, vencimentoISO, dias, situacao: situacaoPorDias(dias) };
}

export interface Filtros {
  q?: string;
  situacao?: ChaveSituacao | "";
  tipo?: TipoPlano | "";
  ordem?: "venc_asc" | "venc_desc" | "nome";
}

export function lerFiltros(sp: Record<string, string | string[] | undefined>): Filtros {
  const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const situacao = um(sp.situacao);
  const tipo = um(sp.tipo);
  const ordem = um(sp.ordem);
  return {
    q: um(sp.q).trim(),
    situacao: ["VENCIDO", "HOJE", "ATE_3", "ATE_7", "EM_DIA"].includes(situacao) ? (situacao as ChaveSituacao) : "",
    tipo: tipo === "MENSAL" || tipo === "ANUAL" ? tipo : "",
    ordem: ordem === "venc_desc" || ordem === "nome" ? ordem : "venc_asc",
  };
}

function semAcento(t: string) {
  return t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function filtrarClientes(lista: ClienteComSituacao[], f: Filtros): ClienteComSituacao[] {
  let r = lista;
  if (f.q) {
    const termo = semAcento(f.q);
    const digitos = f.q.replace(/\D/g, "");
    r = r.filter((c) => semAcento(c.nome).includes(termo) || (digitos.length >= 2 && c.whatsapp.includes(digitos)));
  }
  if (f.situacao) r = r.filter((c) => c.situacao.chave === f.situacao);
  if (f.tipo) r = r.filter((c) => c.tipo === f.tipo);
  const porNome = (a: ClienteComSituacao, b: ClienteComSituacao) => a.nome.localeCompare(b.nome, "pt-BR");
  if (f.ordem === "nome") return [...r].sort(porNome);
  const sinal = f.ordem === "venc_desc" ? -1 : 1;
  return [...r].sort((a, b) => sinal * (a.dias - b.dias) || porNome(a, b));
}

/** Receita mensal estimada = mensais + anuais / 12 (em centavos). */
export function receitaMensalEstimada(lista: Pick<Cliente, "tipo" | "valor">[]): number {
  return Math.round(lista.reduce((s, c) => s + (c.tipo === "ANUAL" ? c.valor / 12 : c.valor), 0));
}

// ---------- Validação do formulário ----------

export interface DadosCliente {
  nome: string;
  whatsapp: string;
  plano: string;
  tipo: TipoPlano;
  valor: number;
  ultimaRenovacao: string;
  indicadoPor: string | null;
  observacoes: string | null;
}

export type ErrosCliente = Partial<Record<keyof DadosCliente, string>>;

export function validarCliente(form: FormData): { dados?: DadosCliente; erros: ErrosCliente } {
  const txt = (k: string) => String(form.get(k) ?? "").trim();
  const erros: ErrosCliente = {};

  const nome = txt("nome");
  if (nome.length < 2) erros.nome = "Informe o nome.";
  if (nome.length > 120) erros.nome = "Nome muito longo.";

  const whatsapp = normalizarWhatsapp(txt("whatsapp"));
  if (!whatsappValido(whatsapp)) erros.whatsapp = "WhatsApp inválido. Use DDD + número (10 ou 11 dígitos).";

  const plano = txt("plano");
  if (!plano) erros.plano = "Informe o plano.";
  if (plano.length > 80) erros.plano = "Nome do plano muito longo.";

  const tipo = txt("tipo");
  if (tipo !== "MENSAL" && tipo !== "ANUAL") erros.tipo = "Escolha mensal ou anual.";

  const valor = textoParaCentavos(txt("valor"));
  if (valor === null || valor <= 0) erros.valor = "Informe um valor maior que zero (ex.: 49,90).";

  const ultimaRenovacao = txt("ultimaRenovacao");
  if (!dataValida(ultimaRenovacao)) erros.ultimaRenovacao = "Informe a data da última renovação.";
  else if (ultimaRenovacao > hojeSP()) erros.ultimaRenovacao = "A data não pode ser no futuro.";

  const indicadoPor = txt("indicadoPor").slice(0, 120) || null;
  const observacoes = txt("observacoes").slice(0, 500) || null;

  if (Object.keys(erros).length) return { erros };
  return {
    erros,
    dados: { nome, whatsapp, plano, tipo: tipo as TipoPlano, valor: valor!, ultimaRenovacao, indicadoPor, observacoes },
  };
}
