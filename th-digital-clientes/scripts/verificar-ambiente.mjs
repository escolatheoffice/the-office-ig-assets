// Roda antes de iniciar em produção (npm run start:prod).
// Para o deploy com uma mensagem clara se faltar configuração,
// em vez de subir o app e perder dados ou ficar sem login.
import fs from "node:fs";
import path from "node:path";

const erros = [];
const env = process.env;
const emHospedagem = Boolean(env.RAILWAY_ENVIRONMENT || env.RENDER || env.EXIGIR_DISCO_PERSISTENTE);

if (!env.ADMIN_EMAIL || !env.ADMIN_EMAIL.includes("@")) erros.push("ADMIN_EMAIL não definido (seu e-mail de login).");
if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 8) erros.push("ADMIN_PASSWORD precisa ter pelo menos 8 caracteres.");
if (env.ADMIN_PASSWORD === "troque-por-uma-senha-forte") erros.push("ADMIN_PASSWORD ainda é a senha do exemplo. Troque.");
if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) erros.push("SESSION_SECRET precisa ter pelo menos 32 caracteres aleatórios.");
if (env.SESSION_SECRET?.startsWith("troque-por")) erros.push("SESSION_SECRET ainda é o texto do exemplo. Gere um novo.");

const url = env.DATABASE_URL ?? "";
if (!url.startsWith("file:")) {
  erros.push('DATABASE_URL deve ser um arquivo SQLite, ex.: "file:/data/dados.db".');
} else if (emHospedagem) {
  const arquivo = url.slice("file:".length).split("?")[0];
  if (!path.isAbsolute(arquivo)) {
    erros.push(
      `DATABASE_URL usa caminho relativo (${arquivo}). Na hospedagem o banco precisa ficar no disco persistente: ` +
        'use "file:/data/dados.db" e monte um volume/disco em /data.',
    );
  } else if (!fs.existsSync(path.dirname(arquivo))) {
    erros.push(
      `A pasta ${path.dirname(arquivo)} não existe. O volume/disco persistente não está montado nesse caminho.`,
    );
  }
}

if (erros.length) {
  console.error("\n❌ Configuração incompleta. O app NÃO foi iniciado:\n");
  for (const e of erros) console.error("  - " + e);
  console.error("\nVeja a seção \"Publicar\" do README.\n");
  process.exit(1);
}
console.log("✔ Configuração verificada.");
