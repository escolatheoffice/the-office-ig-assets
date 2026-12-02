// Assinatura do cookie de sessão com HMAC-SHA256 (Web Crypto).
// Funciona tanto no middleware (Edge) quanto no servidor (Node).

export const COOKIE_SESSAO = "thd_sessao";
export const DURACAO_SESSAO_SEG = 60 * 60 * 24 * 30; // 30 dias

function segredo(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    throw new Error("Defina SESSION_SECRET no .env com pelo menos 32 caracteres.");
  }
  return s;
}

function paraBase64Url(bytes: ArrayBuffer): string {
  let bin = "";
  for (const b of new Uint8Array(bytes)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function assinar(texto: string): Promise<string> {
  const chave = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(segredo()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return paraBase64Url(await crypto.subtle.sign("HMAC", chave, new TextEncoder().encode(texto)));
}

function iguais(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

/** Token = "expiracao.assinatura". O e-mail entra na assinatura: trocar o e-mail derruba a sessão. */
export async function criarToken(agoraMs = Date.now()): Promise<string> {
  const exp = Math.floor(agoraMs / 1000) + DURACAO_SESSAO_SEG;
  const email = (process.env.ADMIN_EMAIL ?? "").toLowerCase();
  return `${exp}.${await assinar(`${exp}|${email}`)}`;
}

export async function tokenValido(token: string | undefined, agoraMs = Date.now()): Promise<boolean> {
  if (!token) return false;
  const [expTxt, assinatura] = token.split(".");
  const exp = Number(expTxt);
  if (!exp || !assinatura || exp * 1000 < agoraMs) return false;
  try {
    const email = (process.env.ADMIN_EMAIL ?? "").toLowerCase();
    return iguais(assinatura, await assinar(`${exp}|${email}`));
  } catch {
    return false;
  }
}

export function credenciaisConferem(email: string, senha: string): boolean {
  const emailEnv = process.env.ADMIN_EMAIL;
  const senhaEnv = process.env.ADMIN_PASSWORD;
  if (!emailEnv || !senhaEnv) {
    throw new Error("Defina ADMIN_EMAIL e ADMIN_PASSWORD no .env.");
  }
  const okEmail = iguais(email.trim().toLowerCase(), emailEnv.trim().toLowerCase());
  const okSenha = iguais(senha, senhaEnv);
  return okEmail && okSenha;
}
