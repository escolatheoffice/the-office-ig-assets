// Modelos de mensagem do WhatsApp. Sem dependências: usado pelo app e pelo seed.

export type ChaveModelo = "TRES_DIAS_ANTES" | "NO_DIA" | "VENCIDO" | "ANUAL" | "INDICACAO";

export const CHAVES_MODELO: ChaveModelo[] = ["TRES_DIAS_ANTES", "NO_DIA", "VENCIDO", "ANUAL", "INDICACAO"];

export const TITULO_MODELO: Record<ChaveModelo, string> = {
  TRES_DIAS_ANTES: "Lembrete antes de vencer (mensal)",
  NO_DIA: "Vence hoje",
  VENCIDO: "Vencido",
  ANUAL: "Plano anual (antes de vencer)",
  INDICACAO: "Pedido de indicação",
};

export const MODELOS_PADRAO: Record<ChaveModelo, string> = {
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

/** Escolhe o modelo certo pela situação do cliente. */
export function modeloPorSituacao(dias: number, tipo: "MENSAL" | "ANUAL"): ChaveModelo {
  if (dias < 0) return "VENCIDO";
  if (dias === 0) return "NO_DIA";
  if (dias <= 7) return tipo === "ANUAL" ? "ANUAL" : "TRES_DIAS_ANTES";
  if (tipo === "ANUAL" && dias <= 30) return "ANUAL";
  return "INDICACAO"; // cliente em dia: bom momento para pedir indicação
}

export interface OpcaoMensagem {
  chave: ChaveModelo;
  titulo: string;
  texto: string;
  url: string;
}

export interface VariaveisMensagem {
  nome: string;
  plano: string;
  data: string; // dd/mm/aaaa
  valor: string; // R$ 49,90
}

export function preencherModelo(texto: string, v: VariaveisMensagem): string {
  return texto
    .replace(/\{nome\}/g, v.nome)
    .replace(/\{plano\}/g, v.plano)
    .replace(/\{data\}/g, v.data)
    .replace(/\{valor\}/g, v.valor);
}

/** https://wa.me/55NUMERO?text=MENSAGEM */
export function linkWhatsapp(whatsapp: string, mensagem: string): string {
  const numero = whatsapp.replace(/\D/g, "");
  return `https://wa.me/55${numero}?text=${encodeURIComponent(mensagem)}`;
}
