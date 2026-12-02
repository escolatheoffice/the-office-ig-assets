import { describe, expect, it } from "vitest";
import {
  calcularVencimento,
  dataValida,
  descreverDias,
  diasParaVencer,
  formatarDataBR,
  hojeSP,
  situacaoPorDias,
  somarMeses,
} from "@/lib/datas";

describe("somarMeses / calcularVencimento", () => {
  it("mensal simples: mesmo dia no mês seguinte", () => {
    expect(calcularVencimento("2026-03-10", "MENSAL")).toBe("2026-04-10");
  });

  it("virada de mês e de ano: dezembro -> janeiro", () => {
    expect(calcularVencimento("2026-12-15", "MENSAL")).toBe("2027-01-15");
    expect(calcularVencimento("2026-12-31", "MENSAL")).toBe("2027-01-31");
  });

  it("dia 31 em mês com 30 dias usa o último dia", () => {
    expect(calcularVencimento("2026-03-31", "MENSAL")).toBe("2026-04-30");
    expect(calcularVencimento("2026-08-31", "MENSAL")).toBe("2026-09-30");
  });

  it("dia 31 de janeiro vira 28/02 em ano comum", () => {
    expect(calcularVencimento("2026-01-31", "MENSAL")).toBe("2026-02-28");
    expect(calcularVencimento("2026-01-29", "MENSAL")).toBe("2026-02-28");
  });

  it("ano bissexto: 31/01 vira 29/02", () => {
    expect(calcularVencimento("2028-01-31", "MENSAL")).toBe("2028-02-29");
    expect(calcularVencimento("2028-01-29", "MENSAL")).toBe("2028-02-29");
  });

  it("plano anual: soma 12 meses", () => {
    expect(calcularVencimento("2026-05-20", "ANUAL")).toBe("2027-05-20");
    expect(calcularVencimento("2026-12-31", "ANUAL")).toBe("2027-12-31");
  });

  it("plano anual a partir de 29/02 vira 28/02 do ano seguinte", () => {
    expect(calcularVencimento("2028-02-29", "ANUAL")).toBe("2029-02-28");
  });

  it("somarMeses aceita vários meses", () => {
    expect(somarMeses("2026-11-30", 3)).toBe("2027-02-28");
    expect(somarMeses("2027-11-30", 3)).toBe("2028-02-29");
  });
});

describe("diasParaVencer e situação", () => {
  it("vence hoje = 0 dias", () => {
    const dias = diasParaVencer("2026-11-02", "MENSAL", "2026-12-02");
    expect(dias).toBe(0);
    expect(situacaoPorDias(dias).chave).toBe("HOJE");
    expect(descreverDias(dias)).toBe("vence hoje");
  });

  it("vencido = dias negativos", () => {
    const dias = diasParaVencer("2026-10-25", "MENSAL", "2026-12-02");
    expect(dias).toBe(-7);
    expect(situacaoPorDias(dias).chave).toBe("VENCIDO");
    expect(descreverDias(dias)).toBe("venceu há 7 dias");
    expect(situacaoPorDias(-1).chave).toBe("VENCIDO");
  });

  it("faixas de situação", () => {
    expect(situacaoPorDias(1).chave).toBe("ATE_3");
    expect(situacaoPorDias(3).chave).toBe("ATE_3");
    expect(situacaoPorDias(4).chave).toBe("ATE_7");
    expect(situacaoPorDias(7).chave).toBe("ATE_7");
    expect(situacaoPorDias(8).chave).toBe("EM_DIA");
  });

  it("conta dias atravessando a virada do ano", () => {
    expect(diasParaVencer("2026-12-31", "MENSAL", "2026-12-30")).toBe(32);
  });

  it("conta 29/02 em ano bissexto", () => {
    // 31/01/2028 + 1 mês = 29/02/2028; de 27/02 até 29/02 são 2 dias
    expect(diasParaVencer("2028-01-31", "MENSAL", "2028-02-27")).toBe(2);
  });

  it("anual vencendo amanhã", () => {
    expect(diasParaVencer("2025-12-03", "ANUAL", "2026-12-02")).toBe(1);
  });
});

describe("fuso America/Sao_Paulo", () => {
  it("23h30 em São Paulo ainda é o mesmo dia (já é o dia seguinte em UTC)", () => {
    // 02/12/2026 23:30 em SP = 03/12/2026 02:30 UTC
    expect(hojeSP(new Date("2026-12-03T02:30:00Z"))).toBe("2026-12-02");
  });

  it("00h10 em São Paulo já é o dia seguinte", () => {
    expect(hojeSP(new Date("2026-12-03T03:10:00Z"))).toBe("2026-12-03");
  });
});

describe("utilitários de data", () => {
  it("formata dd/mm/aaaa", () => {
    expect(formatarDataBR("2026-01-05")).toBe("05/01/2026");
  });

  it("valida datas reais", () => {
    expect(dataValida("2028-02-29")).toBe(true);
    expect(dataValida("2026-02-29")).toBe(false);
    expect(dataValida("2026-04-31")).toBe(false);
    expect(dataValida("31/01/2026")).toBe(false);
  });
});
