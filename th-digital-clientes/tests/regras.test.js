// Rode com: node --test
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const R = require("../regras.js");

const eq = assert.equal;

describe("vencimento", () => {
  it("mensal simples", () => eq(R.calcularVencimento("2026-03-10", "MENSAL"), "2026-04-10"));
  it("virada de mês e de ano", () => {
    eq(R.calcularVencimento("2026-12-15", "MENSAL"), "2027-01-15");
    eq(R.calcularVencimento("2026-12-31", "MENSAL"), "2027-01-31");
  });
  it("dia 31 em mês de 30 dias usa o último dia", () => {
    eq(R.calcularVencimento("2026-03-31", "MENSAL"), "2026-04-30");
    eq(R.calcularVencimento("2026-08-31", "MENSAL"), "2026-09-30");
  });
  it("31/01 vira 28/02 em ano comum", () => {
    eq(R.calcularVencimento("2026-01-31", "MENSAL"), "2026-02-28");
    eq(R.calcularVencimento("2026-01-29", "MENSAL"), "2026-02-28");
  });
  it("ano bissexto: 31/01 vira 29/02", () => {
    eq(R.calcularVencimento("2028-01-31", "MENSAL"), "2028-02-29");
    eq(R.calcularVencimento("2028-01-29", "MENSAL"), "2028-02-29");
  });
  it("plano anual soma 12 meses", () => {
    eq(R.calcularVencimento("2026-05-20", "ANUAL"), "2027-05-20");
    eq(R.calcularVencimento("2026-12-31", "ANUAL"), "2027-12-31");
  });
  it("anual a partir de 29/02 vira 28/02", () => eq(R.calcularVencimento("2028-02-29", "ANUAL"), "2029-02-28"));
  it("somarMeses com vários meses", () => {
    eq(R.somarMeses("2026-11-30", 3), "2027-02-28");
    eq(R.somarMeses("2027-11-30", 3), "2028-02-29");
  });
});

describe("dias e situação", () => {
  it("vence hoje", () => {
    const d = R.diasParaVencer("2026-11-02", "MENSAL", "2026-12-02");
    eq(d, 0);
    eq(R.situacaoPorDias(d).chave, "HOJE");
    eq(R.descreverDias(d), "vence hoje");
  });
  it("vencido", () => {
    const d = R.diasParaVencer("2026-10-25", "MENSAL", "2026-12-02");
    eq(d, -7);
    eq(R.situacaoPorDias(d).chave, "VENCIDO");
    eq(R.descreverDias(d), "venceu há 7 dias");
    eq(R.situacaoPorDias(-1).chave, "VENCIDO");
  });
  it("faixas", () => {
    eq(R.situacaoPorDias(1).chave, "ATE_3");
    eq(R.situacaoPorDias(3).chave, "ATE_3");
    eq(R.situacaoPorDias(4).chave, "ATE_7");
    eq(R.situacaoPorDias(7).chave, "ATE_7");
    eq(R.situacaoPorDias(8).chave, "EM_DIA");
  });
  it("atravessa a virada do ano", () => eq(R.diasParaVencer("2026-12-31", "MENSAL", "2026-12-30"), 32));
  it("conta 29/02 em ano bissexto", () => eq(R.diasParaVencer("2028-01-31", "MENSAL", "2028-02-27"), 2));
  it("anual vencendo amanhã", () => eq(R.diasParaVencer("2025-12-03", "ANUAL", "2026-12-02"), 1));
});

describe("fuso America/Sao_Paulo", () => {
  it("23h30 em SP ainda é o mesmo dia", () => eq(R.hojeSP(new Date("2026-12-03T02:30:00Z")), "2026-12-02"));
  it("00h10 em SP já é o dia seguinte", () => eq(R.hojeSP(new Date("2026-12-03T03:10:00Z")), "2026-12-03"));
});

describe("datas", () => {
  it("formata dd/mm/aaaa", () => eq(R.formatarDataBR("2026-01-05"), "05/01/2026"));
  it("valida datas reais", () => {
    eq(R.dataValida("2028-02-29"), true);
    eq(R.dataValida("2026-02-29"), false);
    eq(R.dataValida("2026-04-31"), false);
    eq(R.dataValida("31/01/2026"), false);
  });
});

function cliente(nome, tipo, valor, ultima) {
  return { id: nome, nome, whatsapp: "11987654321", plano: "P", tipo, valor, ultimaRenovacao: ultima,
    indicadoPor: null, observacoes: null, aviso: "NAO_AVISADO" };
}

describe("painel e receita", () => {
  it("receita = mensais + anuais / 12", () => {
    eq(R.receitaMensalEstimada([{ tipo: "MENSAL", valor: 5000 }, { tipo: "ANUAL", valor: 60000 }]), 10000);
  });
  it("resumo e lista para avisar por urgência", () => {
    const hoje = "2026-12-02";
    const lista = [
      cliente("EmDia", "MENSAL", 1000, "2026-11-30"),
      cliente("Tres", "MENSAL", 2000, "2026-11-05"),
      cliente("Hoje", "MENSAL", 3000, "2026-11-02"),
      cliente("Vencido", "MENSAL", 4000, "2026-10-20"),
      cliente("Seis", "ANUAL", 12000, "2025-12-08"),
    ].map((c) => R.comSituacao(c, hoje));
    const r = R.resumoPainel(lista);
    eq(r.vencidos, 1);
    eq(r.vencemHoje, 1);
    eq(r.vencem7Dias, 2);
    eq(r.valorEmAtraso, 4000);
    eq(r.aReceber7Dias, 3000 + 2000 + 12000);
    eq(r.receitaMensal, 1000 + 2000 + 3000 + 4000 + 1000);
    assert.deepEqual(r.paraAvisar.map((c) => c.nome), ["Vencido", "Hoje", "Tres"]);
  });
  it("busca e filtros", () => {
    const lista = [cliente("João Silva", "MENSAL", 100, "2026-10-01"), cliente("Maria", "ANUAL", 100, "2026-11-01")]
      .map((c) => R.comSituacao(c, "2026-12-02"));
    assert.deepEqual(R.filtrarClientes(lista, { busca: "joao" }).map((c) => c.nome), ["João Silva"]);
    assert.deepEqual(R.filtrarClientes(lista, { tipo: "ANUAL" }).map((c) => c.nome), ["Maria"]);
    assert.deepEqual(R.filtrarClientes(lista, { situacao: "VENCIDO" }).map((c) => c.nome), ["João Silva"]);
  });
});

describe("validações e formatos", () => {
  it("WhatsApp", () => {
    eq(R.whatsappValido(R.normalizarWhatsapp("(11) 98765-4321")), true);
    eq(R.whatsappValido(R.normalizarWhatsapp("21 3456-7890")), true);
    eq(R.normalizarWhatsapp("+55 11 98765-4321"), "11987654321");
    eq(R.whatsappValido("987654321"), false);
    eq(R.whatsappValido("119876543210"), false);
  });
  it("valores", () => {
    eq(R.textoParaCentavos("49,90"), 4990);
    eq(R.textoParaCentavos("R$ 1.234,56"), 123456);
    eq(R.textoParaCentavos("49.9"), 4990);
    eq(R.textoParaCentavos("1.200"), 120000);
    eq(R.textoParaCentavos("abc"), null);
    eq(R.formatarReais(123456), "R$ 1.234,56");
  });
  it("formulário de cliente", () => {
    const ruim = R.validarCliente({ nome: "A", whatsapp: "1199", plano: "", tipo: "X", valor: "0", ultimaRenovacao: "" }, "2026-12-02");
    assert.deepEqual(Object.keys(ruim.erros).sort(), ["nome", "plano", "tipo", "ultimaRenovacao", "valor", "whatsapp"]);
    const futuro = R.validarCliente({ nome: "Ana", whatsapp: "11987654321", plano: "Pro", tipo: "MENSAL", valor: "10", ultimaRenovacao: "2026-12-03" }, "2026-12-02");
    assert.ok(futuro.erros.ultimaRenovacao);
    const ok = R.validarCliente({ nome: "Ana", whatsapp: "(11) 98765-4321", plano: "Pro", tipo: "MENSAL", valor: "49,90", ultimaRenovacao: "2026-12-01" }, "2026-12-02");
    eq(ok.dados.whatsapp, "11987654321");
    eq(ok.dados.valor, 4990);
  });
});

describe("mensagens e WhatsApp", () => {
  it("modelo pela situação", () => {
    eq(R.modeloPorSituacao(-3, "MENSAL"), "VENCIDO");
    eq(R.modeloPorSituacao(0, "MENSAL"), "NO_DIA");
    eq(R.modeloPorSituacao(3, "MENSAL"), "TRES_DIAS_ANTES");
    eq(R.modeloPorSituacao(3, "ANUAL"), "ANUAL");
    eq(R.modeloPorSituacao(20, "ANUAL"), "ANUAL");
    eq(R.modeloPorSituacao(20, "MENSAL"), "INDICACAO");
  });
  it("preenche variáveis", () => {
    eq(R.preencherModelo("{nome}: {plano} vence {data} - {valor} ({nome})",
      { nome: "Ana", plano: "Pro", data: "05/01/2027", valor: "R$ 49,90" }),
      "Ana: Pro vence 05/01/2027 - R$ 49,90 (Ana)");
  });
  it("link wa.me com 55, só dígitos e texto codificado", () => {
    eq(R.linkWhatsapp("(11) 98765-4321", "Oi, Ana! R$ 49,90 & ok?"),
      "https://wa.me/5511987654321?text=Oi%2C%20Ana!%20R%24%2049%2C90%20%26%20ok%3F");
  });
  it("mensagem usa o primeiro nome e o vencimento", () => {
    const c = R.comSituacao({ ...cliente("Ana Souza", "MENSAL", 4990, "2026-11-02"), plano: "Pro" }, "2026-12-02");
    eq(R.mensagemPara(c, R.MODELOS_PADRAO.NO_DIA).texto.slice(0, 50), "Oi, Ana! Seu plano Pro vence hoje (02/12/2026). Pa");
  });
  it("indicação tem o marcador do benefício", () => assert.ok(R.MODELOS_PADRAO.INDICACAO.includes("[defina o benefício]")));
});

describe("CSV", () => {
  it("separador ;, vírgula decimal, aspas e fórmulas escapadas, número negativo intacto", () => {
    const c = R.comSituacao({ ...cliente('Ana "Teste"', "MENSAL", 4990, "2026-11-02"), plano: "Pro",
      observacoes: "=1+1; obs", aviso: "AVISADO" }, "2026-12-02");
    const csv = R.gerarCsv([c]);
    assert.ok(csv.startsWith("﻿Nome;WhatsApp"));
    eq(csv.split("\r\n")[1], '"Ana ""Teste""";11987654321;Pro;Mensal;49,90;02/11/2026;02/12/2026;0;Vence hoje;Avisado;;"\'=1+1; obs"');
    assert.ok(R.gerarCsv([{ ...c, dias: -4 }]).includes(";-4;"));
  });
});
