// Modelos de mensagem + 3 clientes de exemplo marcados como "EXEMPLO".
// Local: npm run db:seed   (pode rodar de novo: não duplica)
// Produção (--producao, roda a cada deploy): cria só os modelos que faltarem;
// os clientes de exemplo só entram se SEED_EXEMPLOS=sim e o banco estiver vazio.
import { PrismaLibSQL } from "@prisma/adapter-libsql";
import { PrismaClient } from "@prisma/client";
import { CHAVES_MODELO, MODELOS_PADRAO } from "../src/lib/modelos.ts";

// Igual ao app: Turso se TURSO_DATABASE_URL estiver definido, senão o arquivo local.
const prisma = process.env.TURSO_DATABASE_URL
  ? new PrismaClient({
      adapter: new PrismaLibSQL({ url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN }),
    })
  : new PrismaClient();

function hojeSP(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

/** Data (meia-noite UTC) deslocada em dias/meses a partir de hoje em SP. */
function data(deslocDias: number, deslocMeses = 0): Date {
  const [a, m, d] = hojeSP().split("-").map(Number);
  return new Date(Date.UTC(a, m - 1 + deslocMeses, d + deslocDias));
}

async function main() {
  for (const chave of CHAVES_MODELO) {
    await prisma.modeloMensagem.upsert({
      where: { chave },
      update: {},
      create: { chave, texto: MODELOS_PADRAO[chave] },
    });
  }

  if (process.argv.includes("--producao")) {
    const total = await prisma.cliente.count();
    if (process.env.SEED_EXEMPLOS !== "sim" || total > 0) return;
  } else {
    const existentes = await prisma.cliente.count({ where: { observacoes: { startsWith: "EXEMPLO" } } });
    if (existentes > 0) {
      console.log("Clientes de exemplo já existem. Nada a fazer.");
      return;
    }
  }

  // Ana: mensal, venceu há 5 dias
  // Bruno: mensal, vence em 2 dias
  // Carla: anual, em dia (renovou há 2 meses)
  const exemplos = [
    { nome: "Ana Exemplo", whatsapp: "11999990001", plano: "Básico", tipo: "MENSAL", valor: 4990, ultimaRenovacao: data(-5, -1), indicadoPor: null },
    { nome: "Bruno Exemplo", whatsapp: "21999990002", plano: "Pro", tipo: "MENSAL", valor: 7990, ultimaRenovacao: data(2, -1), indicadoPor: "Ana Exemplo" },
    { nome: "Carla Exemplo", whatsapp: "31999990003", plano: "Premium", tipo: "ANUAL", valor: 79900, ultimaRenovacao: data(0, -2), indicadoPor: null },
  ];

  for (const e of exemplos) {
    await prisma.cliente.create({
      data: {
        ...e,
        observacoes: "EXEMPLO - cliente de teste, pode apagar.",
        pagamentos: { create: [{ valor: e.valor, data: e.ultimaRenovacao, tipo: e.tipo }] },
      },
    });
  }
  console.log("3 clientes de exemplo criados.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
