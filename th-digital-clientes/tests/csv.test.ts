import { describe, expect, it } from "vitest";
import { comSituacao } from "@/lib/clientes";
import { gerarCsv } from "@/lib/csv";
import { isoParaDate } from "@/lib/datas";

describe("CSV", () => {
  it("gera cabeçalho, ; como separador, valores com vírgula e escapa aspas/fórmulas", () => {
    const c = comSituacao(
      {
        id: "1", nome: 'Ana "Teste"', whatsapp: "11987654321", plano: "Pro", tipo: "MENSAL", valor: 4990,
        ultimaRenovacao: isoParaDate("2026-11-02"), indicadoPor: null, observacoes: "=1+1; obs",
        aviso: "AVISADO", criadoEm: new Date(),
      },
      "2026-12-02",
    );
    const csv = gerarCsv([c]);
    expect(csv.startsWith("﻿Nome;WhatsApp")).toBe(true);
    const linha = csv.split("\r\n")[1];
    expect(gerarCsv([{ ...c, dias: -4 }]).split("\r\n")[1]).toContain(";-4;");
    expect(linha).toBe('"Ana ""Teste""";11987654321;Pro;Mensal;49,90;02/11/2026;02/12/2026;0;Vence hoje;Avisado;;"\'=1+1; obs"');
  });
});
