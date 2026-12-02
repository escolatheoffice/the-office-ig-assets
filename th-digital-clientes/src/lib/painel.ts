import { type ClienteComSituacao, receitaMensalEstimada } from "./clientes";

export interface ResumoPainel {
  vencidos: number;
  vencemHoje: number;
  vencem7Dias: number; // de amanhã até 7 dias
  receitaMensal: number; // centavos
  aReceber7Dias: number; // centavos, de hoje até 7 dias
  valorEmAtraso: number; // centavos
  paraAvisar: ClienteComSituacao[];
}

export function resumoPainel(lista: ClienteComSituacao[]): ResumoPainel {
  const soma = (l: ClienteComSituacao[]) => l.reduce((s, c) => s + c.valor, 0);
  const vencidos = lista.filter((c) => c.dias < 0);
  const hoje = lista.filter((c) => c.dias === 0);
  const prox7 = lista.filter((c) => c.dias >= 1 && c.dias <= 7);
  return {
    vencidos: vencidos.length,
    vencemHoje: hoje.length,
    vencem7Dias: prox7.length,
    receitaMensal: receitaMensalEstimada(lista),
    aReceber7Dias: soma([...hoje, ...prox7]),
    valorEmAtraso: soma(vencidos),
    // Vencidos, vencendo hoje ou em até 3 dias, do mais urgente ao menos urgente
    paraAvisar: lista
      .filter((c) => c.dias <= 3)
      .sort((a, b) => a.dias - b.dias || a.nome.localeCompare(b.nome, "pt-BR")),
  };
}
