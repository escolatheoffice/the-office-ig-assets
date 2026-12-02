// Regras de negócio do TH Digital: datas, vencimento, situação, valores,
// WhatsApp, modelos de mensagem, painel e CSV.
// Funções puras (sem tela e sem armazenamento), cobertas por tests/regras.test.js.
// Datas de calendário são texto "AAAA-MM-DD"; "hoje" é sempre no fuso de São Paulo.

const Regras = (() => {
  const FUSO = "America/Sao_Paulo";
  const DIA_MS = 24 * 60 * 60 * 1000;

  // ---------- Datas ----------

  function partes(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!m) throw new Error("Data inválida: " + iso);
    return [Number(m[1]), Number(m[2]), Number(m[3])];
  }

  const dois = (n) => String(n).padStart(2, "0");

  function ultimoDiaDoMes(ano, mes) {
    return new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  }

  /** Verifica se é uma data real (ex.: rejeita 2026-02-30). */
  function dataValida(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return false;
    const [a, m, d] = partes(iso);
    return m >= 1 && m <= 12 && d >= 1 && d <= ultimoDiaDoMes(a, m);
  }

  /** Data de hoje (AAAA-MM-DD) no fuso de São Paulo. */
  function hojeSP(agora = new Date()) {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: FUSO, year: "numeric", month: "2-digit", day: "2-digit",
    }).format(agora);
  }

  /** Soma meses; se o dia não existir no mês de destino, usa o último dia do mês. */
  function somarMeses(iso, meses) {
    const [a, m, d] = partes(iso);
    const total = a * 12 + (m - 1) + meses;
    const ano = Math.floor(total / 12);
    const mes = (total % 12) + 1;
    return `${ano}-${dois(mes)}-${dois(Math.min(d, ultimoDiaDoMes(ano, mes)))}`;
  }

  /** Vencimento = última renovação + 1 mês (MENSAL) ou + 12 meses (ANUAL). */
  function calcularVencimento(ultimaRenovacao, tipo) {
    return somarMeses(ultimaRenovacao, tipo === "ANUAL" ? 12 : 1);
  }

  /** Diferença em dias de calendário: b - a. */
  function diferencaDias(a, b) {
    const [a1, m1, d1] = partes(a);
    const [a2, m2, d2] = partes(b);
    return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / DIA_MS);
  }

  /** Dias para vencer = vencimento - hoje (negativo = vencido). */
  function diasParaVencer(ultimaRenovacao, tipo, hoje = hojeSP()) {
    return diferencaDias(hoje, calcularVencimento(ultimaRenovacao, tipo));
  }

  const SITUACOES = {
    VENCIDO: { chave: "VENCIDO", rotulo: "Vencido", classe: "s-vencido" },
    HOJE: { chave: "HOJE", rotulo: "Vence hoje", classe: "s-hoje" },
    ATE_3: { chave: "ATE_3", rotulo: "Vence em até 3 dias", classe: "s-ate3" },
    ATE_7: { chave: "ATE_7", rotulo: "Vence em até 7 dias", classe: "s-ate7" },
    EM_DIA: { chave: "EM_DIA", rotulo: "Em dia", classe: "s-emdia" },
  };

  function situacaoPorDias(dias) {
    if (dias < 0) return SITUACOES.VENCIDO;
    if (dias === 0) return SITUACOES.HOJE;
    if (dias <= 3) return SITUACOES.ATE_3;
    if (dias <= 7) return SITUACOES.ATE_7;
    return SITUACOES.EM_DIA;
  }

  function descreverDias(dias) {
    if (dias === 0) return "vence hoje";
    if (dias === 1) return "vence amanhã";
    if (dias > 1) return `vence em ${dias} dias`;
    if (dias === -1) return "venceu ontem";
    return `venceu há ${-dias} dias`;
  }

  /** AAAA-MM-DD -> dd/mm/aaaa */
  function formatarDataBR(iso) {
    const [a, m, d] = partes(iso);
    return `${dois(d)}/${dois(m)}/${a}`;
  }

  // ---------- Valores e WhatsApp ----------

  const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

  /** 4990 -> "R$ 49,90" */
  function formatarReais(centavos) {
    return moeda.format(centavos / 100).replace(/ /g, " ");
  }

  /** 4990 -> "49,90" */
  function centavosParaTexto(centavos) {
    return (centavos / 100).toFixed(2).replace(".", ",");
  }

  /** "49,90", "49.90", "1.234,56", "R$ 49" -> centavos; null se inválido. */
  function textoParaCentavos(texto) {
    let t = String(texto || "").replace(/R\$|\s/g, "");
    if (!t) return null;
    if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
    if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
    return Math.round(Number(t) * 100);
  }

  /** Só dígitos; remove o 55 do país se vier junto (12 ou 13 dígitos). */
  function normalizarWhatsapp(texto) {
    let d = String(texto || "").replace(/\D/g, "");
    if ((d.length === 12 || d.length === 13) && d.startsWith("55")) d = d.slice(2);
    return d;
  }

  /** DDD (2 dígitos, sem zero) + 8 ou 9 dígitos. */
  function whatsappValido(digitos) {
    return /^[1-9]{2}\d{8,9}$/.test(digitos);
  }

  function formatarWhatsapp(d) {
    if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return d;
  }

  // ---------- Modelos de mensagem ----------

  const CHAVES_MODELO = ["TRES_DIAS_ANTES", "NO_DIA", "VENCIDO", "ANUAL", "INDICACAO"];

  const TITULO_MODELO = {
    TRES_DIAS_ANTES: "Lembrete antes de vencer (mensal)",
    NO_DIA: "Vence hoje",
    VENCIDO: "Vencido",
    ANUAL: "Plano anual (antes de vencer)",
    INDICACAO: "Pedido de indicação",
  };

  const MODELOS_PADRAO = {
    TRES_DIAS_ANTES:
      "Oi, {nome}! Tudo bem? Passando para lembrar que seu plano {plano} vence em {data}. O valor da renovação é {valor}. Quer que eu já te envie os dados para pagamento?",
    NO_DIA:
      "Oi, {nome}! Seu plano {plano} vence hoje ({data}). Para renovar é só fazer o pagamento de {valor} e me mandar o comprovante por aqui. Qualquer dúvida, estou à disposição!",
    VENCIDO:
      "Oi, {nome}! Vi que seu plano {plano} venceu em {data}. Quer renovar? O valor é {valor}. Me avisa que eu te mando os dados para pagamento.",
    ANUAL:
      "Oi, {nome}! Seu plano anual {plano} vence em {data}. A renovação por mais 12 meses fica em {valor}. Posso já deixar tudo certo para você?",
    INDICACAO:
      "Oi, {nome}! Que bom ter você com a gente no {plano}. Se conhecer alguém que também vai gostar, me indica! Cada indicação que fechar te dá [defina o benefício]. Obrigado!",
  };

  /** Escolhe o modelo pela situação do cliente. */
  function modeloPorSituacao(dias, tipo) {
    if (dias < 0) return "VENCIDO";
    if (dias === 0) return "NO_DIA";
    if (dias <= 7) return tipo === "ANUAL" ? "ANUAL" : "TRES_DIAS_ANTES";
    if (tipo === "ANUAL" && dias <= 30) return "ANUAL";
    return "INDICACAO"; // em dia: bom momento para pedir indicação
  }

  function preencherModelo(texto, v) {
    return texto
      .replace(/\{nome\}/g, v.nome)
      .replace(/\{plano\}/g, v.plano)
      .replace(/\{data\}/g, v.data)
      .replace(/\{valor\}/g, v.valor);
  }

  /** https://wa.me/55NUMERO?text=MENSAGEM */
  function linkWhatsapp(whatsapp, mensagem) {
    return `https://wa.me/55${String(whatsapp).replace(/\D/g, "")}?text=${encodeURIComponent(mensagem)}`;
  }

  // ---------- Clientes, painel e CSV ----------

  /** Acrescenta vencimento, dias e situação ao cliente. */
  function comSituacao(c, hoje = hojeSP()) {
    const vencimento = calcularVencimento(c.ultimaRenovacao, c.tipo);
    const dias = diferencaDias(hoje, vencimento);
    return { ...c, vencimento, dias, situacao: situacaoPorDias(dias) };
  }

  /** Mensagem pronta de um modelo para um cliente (com situação). */
  function mensagemPara(c, textoModelo) {
    const texto = preencherModelo(textoModelo, {
      nome: c.nome.trim().split(/\s+/)[0],
      plano: c.plano,
      data: formatarDataBR(c.vencimento),
      valor: formatarReais(c.valor),
    });
    return { texto, url: linkWhatsapp(c.whatsapp, texto) };
  }

  /** Receita mensal estimada = mensais + anuais / 12 (centavos). */
  function receitaMensalEstimada(lista) {
    return Math.round(lista.reduce((s, c) => s + (c.tipo === "ANUAL" ? c.valor / 12 : c.valor), 0));
  }

  const porNome = (a, b) => a.nome.localeCompare(b.nome, "pt-BR");

  /** Recebe clientes já com situação. */
  function resumoPainel(lista) {
    const soma = (l) => l.reduce((s, c) => s + c.valor, 0);
    const vencidos = lista.filter((c) => c.dias < 0);
    const hoje = lista.filter((c) => c.dias === 0);
    const prox7 = lista.filter((c) => c.dias >= 1 && c.dias <= 7);
    return {
      vencidos: vencidos.length,
      vencemHoje: hoje.length,
      vencem7Dias: prox7.length,
      receitaMensal: receitaMensalEstimada(lista),
      aReceber7Dias: soma(hoje) + soma(prox7),
      valorEmAtraso: soma(vencidos),
      // vencidos, vencendo hoje ou em até 3 dias, do mais urgente ao menos urgente
      paraAvisar: lista.filter((c) => c.dias <= 3).sort((a, b) => a.dias - b.dias || porNome(a, b)),
    };
  }

  function semAcento(t) {
    return t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  }

  /** filtros: { busca, situacao, tipo, ordem: "antes" | "depois" | "nome" } */
  function filtrarClientes(lista, f) {
    let r = lista;
    const busca = (f.busca || "").trim();
    if (busca) {
      const termo = semAcento(busca);
      const digitos = busca.replace(/\D/g, "");
      r = r.filter((c) => semAcento(c.nome).includes(termo) || (digitos.length >= 2 && c.whatsapp.includes(digitos)));
    }
    if (f.situacao) r = r.filter((c) => c.situacao.chave === f.situacao);
    if (f.tipo) r = r.filter((c) => c.tipo === f.tipo);
    if (f.ordem === "nome") return [...r].sort(porNome);
    const sinal = f.ordem === "depois" ? -1 : 1;
    return [...r].sort((a, b) => sinal * (a.dias - b.dias) || porNome(a, b));
  }

  const ROTULO_TIPO = { MENSAL: "Mensal", ANUAL: "Anual" };
  const ROTULO_AVISO = { NAO_AVISADO: "Não avisado", AVISADO: "Avisado", SEM_RESPOSTA: "Sem resposta" };

  function celulaCsv(v) {
    if (typeof v === "number") return String(v);
    let t = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; // evita fórmula no Excel
    return /[";\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  }

  /** CSV com ";" e BOM UTF-8, para abrir direto no Excel em português. */
  function gerarCsv(lista) {
    const cab = ["Nome", "WhatsApp", "Plano", "Tipo", "Valor (R$)", "Última renovação", "Vencimento",
      "Dias para vencer", "Situação", "Aviso", "Indicado por", "Observações"];
    const linhas = lista.map((c) =>
      [c.nome, c.whatsapp, c.plano, ROTULO_TIPO[c.tipo], centavosParaTexto(c.valor),
        formatarDataBR(c.ultimaRenovacao), formatarDataBR(c.vencimento), c.dias,
        c.situacao.rotulo, ROTULO_AVISO[c.aviso], c.indicadoPor, c.observacoes].map(celulaCsv).join(";"));
    return "﻿" + [cab.join(";"), ...linhas].join("\r\n") + "\r\n";
  }

  /** Valida o formulário de cliente. Retorna { dados } ou { erros }. */
  function validarCliente(form, hoje = hojeSP()) {
    const t = (k) => String(form[k] ?? "").trim();
    const erros = {};
    const nome = t("nome");
    if (nome.length < 2) erros.nome = "Informe o nome.";
    const whatsapp = normalizarWhatsapp(t("whatsapp"));
    if (!whatsappValido(whatsapp)) erros.whatsapp = "WhatsApp inválido. Use DDD + número (10 ou 11 dígitos).";
    const plano = t("plano");
    if (!plano) erros.plano = "Informe o plano.";
    const tipo = t("tipo");
    if (tipo !== "MENSAL" && tipo !== "ANUAL") erros.tipo = "Escolha mensal ou anual.";
    const valor = textoParaCentavos(t("valor"));
    if (valor === null || valor <= 0) erros.valor = "Informe um valor maior que zero (ex.: 49,90).";
    const ultimaRenovacao = t("ultimaRenovacao");
    if (!dataValida(ultimaRenovacao)) erros.ultimaRenovacao = "Informe a data da última renovação.";
    else if (ultimaRenovacao > hoje) erros.ultimaRenovacao = "A data não pode ser no futuro.";
    if (Object.keys(erros).length) return { erros };
    return {
      dados: {
        nome: nome.slice(0, 120), whatsapp, plano: plano.slice(0, 80), tipo, valor, ultimaRenovacao,
        indicadoPor: t("indicadoPor").slice(0, 120) || null,
        observacoes: t("observacoes").slice(0, 500) || null,
      },
    };
  }

  return {
    hojeSP, dataValida, somarMeses, calcularVencimento, diferencaDias, diasParaVencer,
    situacaoPorDias, descreverDias, formatarDataBR, SITUACOES,
    formatarReais, centavosParaTexto, textoParaCentavos, normalizarWhatsapp, whatsappValido, formatarWhatsapp,
    CHAVES_MODELO, TITULO_MODELO, MODELOS_PADRAO, modeloPorSituacao, preencherModelo, linkWhatsapp,
    comSituacao, mensagemPara, receitaMensalEstimada, resumoPainel, filtrarClientes, gerarCsv, validarCliente,
    ROTULO_TIPO, ROTULO_AVISO,
  };
})();

if (typeof module === "object" && module.exports) module.exports = Regras;
