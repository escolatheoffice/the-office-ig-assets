// Roda no build da Netlify (antes das migrações).
// Para o deploy com uma mensagem clara se faltar configuração,
// em vez de publicar um app sem banco ou sem login.
const erros = [];
const env = process.env;

if (!env.ADMIN_EMAIL || !env.ADMIN_EMAIL.includes("@")) erros.push("ADMIN_EMAIL não definido (seu e-mail de login).");
if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 8) erros.push("ADMIN_PASSWORD precisa ter pelo menos 8 caracteres.");
if (env.ADMIN_PASSWORD === "troque-por-uma-senha-forte") erros.push("ADMIN_PASSWORD ainda é a senha do exemplo. Troque.");
if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) erros.push("SESSION_SECRET precisa ter pelo menos 32 caracteres aleatórios.");
if (env.SESSION_SECRET?.startsWith("troque-por")) erros.push("SESSION_SECRET ainda é o texto do exemplo. Gere um novo.");

const url = env.TURSO_DATABASE_URL ?? "";
if (!url) {
  erros.push(
    "TURSO_DATABASE_URL não definido. Sem ele o banco seria um arquivo temporário e os dados se perderiam. " +
      'Use a URL do banco no Turso (começa com "libsql://").',
  );
} else if (url.startsWith("libsql://") || url.startsWith("https://")) {
  if (!env.TURSO_AUTH_TOKEN) erros.push("TURSO_AUTH_TOKEN não definido (token do banco no Turso).");
} else if (!url.startsWith("file:")) {
  erros.push('TURSO_DATABASE_URL deve começar com "libsql://".');
}

if (erros.length) {
  console.error("\n❌ Configuração incompleta. O deploy foi interrompido:\n");
  for (const e of erros) console.error("  - " + e);
  console.error("\nVeja a seção \"Publicar\" do README.\n");
  process.exit(1);
}
console.log("✔ Configuração verificada.");
