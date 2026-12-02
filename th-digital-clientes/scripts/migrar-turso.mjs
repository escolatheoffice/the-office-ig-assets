// Aplica as migrações de prisma/migrations no banco do Turso.
// (O "prisma migrate deploy" não conversa com o Turso, então fazemos aqui.)
// Roda no build da Netlify. Seguro para rodar várias vezes: cada migração entra uma vez só.
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";

const url = process.env.TURSO_DATABASE_URL;
if (!url) {
  console.log("TURSO_DATABASE_URL não definido: pulando migração do Turso.");
  process.exit(0);
}

const db = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
const pasta = path.join(process.cwd(), "prisma", "migrations");

await db.execute(
  `CREATE TABLE IF NOT EXISTS "_migracoes_turso" ("nome" TEXT PRIMARY KEY, "aplicadaEm" TEXT NOT NULL)`,
);
const feitas = new Set((await db.execute(`SELECT "nome" FROM "_migracoes_turso"`)).rows.map((r) => r.nome));

const migracoes = fs
  .readdirSync(pasta, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

let aplicadas = 0;
for (const nome of migracoes) {
  if (feitas.has(nome)) continue;
  const sql = fs.readFileSync(path.join(pasta, nome, "migration.sql"), "utf8");
  // Cada migração + o registro dela rodam juntos: ou tudo entra, ou nada.
  const comandos = sql
    .split(/;\s*(?:\r?\n|$)/)
    .map((c) => c.replace(/^\s*--.*$/gm, "").trim())
    .filter(Boolean);
  await db.batch(
    [...comandos, { sql: `INSERT INTO "_migracoes_turso" ("nome", "aplicadaEm") VALUES (?, ?)`, args: [nome, new Date().toISOString()] }],
    "write",
  );
  console.log(`✔ Migração aplicada: ${nome}`);
  aplicadas++;
}
console.log(aplicadas ? `${aplicadas} migração(ões) aplicada(s) no Turso.` : "Banco do Turso já está atualizado.");
db.close();
