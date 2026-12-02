import { describe, expect, it } from "vitest";
import type { Cliente } from "@prisma/client";
import { comSituacao, receitaMensalEstimada } from "@/lib/clientes";
import { isoParaDate } from "@/lib/datas";
import { normalizarWhatsapp, textoParaCentavos, whatsappValido, formatarReais } from "@/lib/formato";
import { resumoPainel } from "@/lib/painel";

function cliente(nome: string, tipo: "MENSAL" | "ANUAL", valor: number, ultima: string): Cliente {
  return {
    id: nome, nome, whatsapp: "11987654321", plano: "P", tipo, valor,
    ultimaRenovacao: isoParaDate(ultima), indicadoPor: null, observacoes: null,
    aviso: "NAO_AVISADO", criadoEm: new Date(),
  };
}

describe("receita e painel", () => {
  it("receita mensal = mensais + anuais / 12", () => {
    expect(receitaMensalEstimada([{ tipo: "MENSAL", valor: 5000 }, { tipo: "ANUAL", valor: 60000 }])).toBe(10000);
  });

  it("resumo do painel e lista para avisar ordenada por urgência", () => {
    const hoje = "2026-12-02";
    const lista = [
      cliente("EmDia", "MENSAL", 1000, "2026-11-30"), // vence 30/12
      cliente("Tres", "MENSAL", 2000, "2026-11-05"), // vence 05/12 (3 dias)
      cliente("Hoje", "MENSAL", 3000, "2026-11-02"), // vence hoje
      cliente("Vencido", "MENSAL", 4000, "2026-10-20"), // venceu 20/11
      cliente("Seis", "ANUAL", 12000, "2025-12-08"), // vence 08/12 (6 dias)
    ].map((c) => comSituacao(c, hoje));
    const r = resumoPainel(lista);
    expect(r.vencidos).toBe(1);
    expect(r.vencemHoje).toBe(1);
    expect(r.vencem7Dias).toBe(2);
    expect(r.valorEmAtraso).toBe(4000);
    expect(r.aReceber7Dias).toBe(3000 + 2000 + 12000);
    expect(r.receitaMensal).toBe(1000 + 2000 + 3000 + 4000 + 1000);
    expect(r.paraAvisar.map((c) => c.nome)).toEqual(["Vencido", "Hoje", "Tres"]);
  });
});

describe("validações e formatos", () => {
  it("WhatsApp com 10 ou 11 dígitos e DDD", () => {
    expect(whatsappValido(normalizarWhatsapp("(11) 98765-4321"))).toBe(true);
    expect(whatsappValido(normalizarWhatsapp("21 3456-7890"))).toBe(true);
    expect(normalizarWhatsapp("+55 11 98765-4321")).toBe("11987654321");
    expect(whatsappValido("987654321")).toBe(false);
    expect(whatsappValido("119876543210")).toBe(false);
  });

  it("valor em reais para centavos", () => {
    expect(textoParaCentavos("49,90")).toBe(4990);
    expect(textoParaCentavos("R$ 1.234,56")).toBe(123456);
    expect(textoParaCentavos("49.9")).toBe(4990);
    expect(textoParaCentavos("1.200")).toBe(120000);
    expect(textoParaCentavos("abc")).toBeNull();
    expect(formatarReais(123456)).toBe("R$ 1.234,56");
  });
});
