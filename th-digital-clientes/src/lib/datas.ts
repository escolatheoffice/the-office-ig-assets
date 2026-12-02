// Regras de data, vencimento e situação.
// Datas de calendário são tratadas como texto "AAAA-MM-DD" para evitar
// problemas de fuso. "Hoje" é sempre calculado no fuso America/Sao_Paulo.

export const FUSO = "America/Sao_Paulo";

export type TipoPlano = "MENSAL" | "ANUAL";

export type ChaveSituacao = "VENCIDO" | "HOJE" | "ATE_3" | "ATE_7" | "EM_DIA";

export interface Situacao {
  chave: ChaveSituacao;
  rotulo: string;
  /** classes Tailwind para o selo */
  classes: string;
  /** ordem de urgência (menor = mais urgente) */
  ordem: number;
}

const DIA_MS = 24 * 60 * 60 * 1000;

function partes(iso: string): [number, number, number] {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) throw new Error(`Data inválida: ${iso}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function doisDigitos(n: number) {
  return String(n).padStart(2, "0");
}

function montar(ano: number, mes: number, dia: number) {
  return `${ano}-${doisDigitos(mes)}-${doisDigitos(dia)}`;
}

/** Verifica se o texto é uma data AAAA-MM-DD real (ex.: rejeita 2025-02-30). */
export function dataValida(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [a, m, d] = partes(iso);
  if (m < 1 || m > 12 || d < 1) return false;
  return d <= ultimoDiaDoMes(a, m);
}

export function ultimoDiaDoMes(ano: number, mes: number): number {
  // Dia 0 do mês seguinte = último dia do mês atual
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate();
}

/** Data de hoje (AAAA-MM-DD) no fuso de São Paulo. */
export function hojeSP(agora: Date = new Date()): string {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return fmt.format(agora); // en-CA já formata como AAAA-MM-DD
}

/**
 * Soma meses a uma data. Se o dia não existir no mês de destino
 * (ex.: 31/01 + 1 mês), usa o último dia desse mês (28 ou 29/02).
 */
export function somarMeses(iso: string, meses: number): string {
  const [a, m, d] = partes(iso);
  const total = a * 12 + (m - 1) + meses;
  const ano = Math.floor(total / 12);
  const mes = (total % 12) + 1;
  const dia = Math.min(d, ultimoDiaDoMes(ano, mes));
  return montar(ano, mes, dia);
}

export function calcularVencimento(ultimaRenovacao: string, tipo: TipoPlano): string {
  return somarMeses(ultimaRenovacao, tipo === "ANUAL" ? 12 : 1);
}

/** Diferença em dias de calendário: b - a. */
export function diferencaDias(a: string, b: string): number {
  const [a1, m1, d1] = partes(a);
  const [a2, m2, d2] = partes(b);
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / DIA_MS);
}

/** Dias para vencer = vencimento - hoje (negativo = vencido). */
export function diasParaVencer(
  ultimaRenovacao: string,
  tipo: TipoPlano,
  hoje: string = hojeSP(),
): number {
  return diferencaDias(hoje, calcularVencimento(ultimaRenovacao, tipo));
}

export const SITUACOES: Record<ChaveSituacao, Situacao> = {
  VENCIDO: { chave: "VENCIDO", rotulo: "Vencido", classes: "bg-red-600 text-white", ordem: 0 },
  HOJE: { chave: "HOJE", rotulo: "Vence hoje", classes: "bg-orange-600 text-white", ordem: 1 },
  ATE_3: { chave: "ATE_3", rotulo: "Vence em até 3 dias", classes: "bg-orange-400 text-orange-950", ordem: 2 },
  ATE_7: { chave: "ATE_7", rotulo: "Vence em até 7 dias", classes: "bg-yellow-300 text-yellow-950", ordem: 3 },
  EM_DIA: { chave: "EM_DIA", rotulo: "Em dia", classes: "bg-green-600 text-white", ordem: 4 },
};

export function situacaoPorDias(dias: number): Situacao {
  if (dias < 0) return SITUACOES.VENCIDO;
  if (dias === 0) return SITUACOES.HOJE;
  if (dias <= 3) return SITUACOES.ATE_3;
  if (dias <= 7) return SITUACOES.ATE_7;
  return SITUACOES.EM_DIA;
}

/** Texto curto: "vence em 3 dias", "venceu há 2 dias"... */
export function descreverDias(dias: number): string {
  if (dias === 0) return "vence hoje";
  if (dias === 1) return "vence amanhã";
  if (dias > 1) return `vence em ${dias} dias`;
  if (dias === -1) return "venceu ontem";
  return `venceu há ${-dias} dias`;
}

/** AAAA-MM-DD -> dd/mm/aaaa */
export function formatarDataBR(iso: string): string {
  const [a, m, d] = partes(iso);
  return `${doisDigitos(d)}/${doisDigitos(m)}/${a}`;
}

/** Converte Date do banco (meia-noite UTC) para AAAA-MM-DD. */
export function dateParaISO(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Converte AAAA-MM-DD para Date (meia-noite UTC) para gravar no banco. */
export function isoParaDate(iso: string): Date {
  const [a, m, d] = partes(iso);
  return new Date(Date.UTC(a, m - 1, d));
}
