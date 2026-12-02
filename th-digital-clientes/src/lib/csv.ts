import { type ClienteComSituacao, ROTULO_AVISO, ROTULO_TIPO } from "./clientes";
import { formatarDataBR } from "./datas";
import { centavosParaTexto } from "./formato";

function celula(v: string | number | null | undefined): string {
  if (typeof v === "number") return String(v);
  let t = v ?? "";
  // Evita que o Excel interprete o conteúdo como fórmula
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
  return /[";\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

/** CSV com ";" e BOM UTF-8, para abrir direto no Excel em português. */
export function gerarCsv(lista: ClienteComSituacao[]): string {
  const cab = ["Nome", "WhatsApp", "Plano", "Tipo", "Valor (R$)", "Última renovação", "Vencimento", "Dias para vencer", "Situação", "Aviso", "Indicado por", "Observações"];
  const linhas = lista.map((c) =>
    [
      c.nome, c.whatsapp, c.plano, ROTULO_TIPO[c.tipo], centavosParaTexto(c.valor),
      formatarDataBR(c.ultimaISO), formatarDataBR(c.vencimentoISO), c.dias,
      c.situacao.rotulo, ROTULO_AVISO[c.aviso], c.indicadoPor, c.observacoes,
    ].map(celula).join(";"),
  );
  return "﻿" + [cab.join(";"), ...linhas].join("\r\n") + "\r\n";
}
