const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** 4990 -> "R$ 49,90" */
export function formatarReais(centavos: number): string {
  return moeda.format(centavos / 100).replace(/ /g, " ");
}

/** 4990 -> "49,90" (para campos de formulário e CSV) */
export function centavosParaTexto(centavos: number): string {
  return (centavos / 100).toFixed(2).replace(".", ",");
}

/**
 * Converte o texto digitado em centavos.
 * Aceita "49,90", "49.90", "1.234,56", "R$ 49", "49".
 * Retorna null se não for um número válido.
 */
export function textoParaCentavos(texto: string): number | null {
  let t = texto.replace(/R\$|\s/g, "").trim();
  if (!t) return null;
  if (t.includes(",")) {
    t = t.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(t)) {
    t = t.replace(/\./g, ""); // "1.234" = mil duzentos e trinta e quatro
  }
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  return Math.round(Number(t) * 100);
}

/** Mantém só dígitos. Remove o 55 do país se vier junto (12 ou 13 dígitos). */
export function normalizarWhatsapp(texto: string): string {
  let d = texto.replace(/\D/g, "");
  if ((d.length === 12 || d.length === 13) && d.startsWith("55")) d = d.slice(2);
  return d;
}

export function whatsappValido(digitos: string): boolean {
  return /^[1-9]{2}\d{8,9}$/.test(digitos);
}

/** "11987654321" -> "(11) 98765-4321" */
export function formatarWhatsapp(d: string): string {
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return d;
}
