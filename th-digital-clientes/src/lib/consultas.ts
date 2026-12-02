import "server-only";
import { type ClienteComSituacao, comSituacao } from "./clientes";
import { formatarDataBR, hojeSP } from "./datas";
import { formatarReais } from "./formato";
import {
  type ChaveModelo,
  CHAVES_MODELO,
  MODELOS_PADRAO,
  type OpcaoMensagem,
  TITULO_MODELO,
  linkWhatsapp,
  modeloPorSituacao,
  preencherModelo,
} from "./modelos";
import { prisma } from "./prisma";

export async function todosClientes(hoje = hojeSP()) {
  const lista = await prisma.cliente.findMany({ orderBy: { nome: "asc" } });
  return lista.map((c) => comSituacao(c, hoje));
}

export async function planosExistentes(): Promise<string[]> {
  const r = await prisma.cliente.findMany({ select: { plano: true }, distinct: ["plano"], orderBy: { plano: "asc" } });
  return r.map((p) => p.plano);
}


/** Textos dos modelos; cria os que faltarem com o texto padrão. */
export async function textosModelos(): Promise<Record<ChaveModelo, string>> {
  let lista = await prisma.modeloMensagem.findMany();
  if (lista.length < CHAVES_MODELO.length) {
    for (const chave of CHAVES_MODELO) {
      await prisma.modeloMensagem.upsert({ where: { chave }, update: {}, create: { chave, texto: MODELOS_PADRAO[chave] } });
    }
    lista = await prisma.modeloMensagem.findMany();
  }
  const r = { ...MODELOS_PADRAO };
  for (const m of lista) if (m.chave in r) r[m.chave as ChaveModelo] = m.texto;
  return r;
}

/** Mensagens prontas (todas os modelos) para um cliente, com a sugerida primeiro. */
export function mensagensDoCliente(c: ClienteComSituacao, textos: Record<ChaveModelo, string>) {
  const sugerida = modeloPorSituacao(c.dias, c.tipo);
  const vars = { nome: c.nome.split(" ")[0], plano: c.plano, data: formatarDataBR(c.vencimentoISO), valor: formatarReais(c.valor) };
  const opcoes: OpcaoMensagem[] = CHAVES_MODELO.map((chave) => {
    const texto = preencherModelo(textos[chave], vars);
    return { chave, titulo: TITULO_MODELO[chave], texto, url: linkWhatsapp(c.whatsapp, texto) };
  });
  return { sugerida, opcoes };
}
