# TH Digital - Gestão de Clientes

App web (mobile-first) para controlar renovações de clientes vendidos pelo WhatsApp.
Todo dia o **Painel** mostra quem precisa ser avisado e, com um toque, abre o WhatsApp
com a mensagem pronta.

- Next.js (App Router) + TypeScript + Tailwind CSS
- Prisma + SQLite: arquivo no seu computador, Turso (SQLite na nuvem) na publicação
- Login único (e-mail e senha no `.env`), sessão em cookie httpOnly
- Funciona como atalho na tela inicial do celular (PWA)

---

## 1. Rodar localmente

Requisitos: **Node.js 22 ou mais novo** (`node -v`).

```bash
cd th-digital-clientes
npm install
cp .env.example .env        # depois edite o .env (veja a seção 2)
npm run setup               # cria o banco (migrações) e os 3 clientes de exemplo
npm run dev
```

Abra http://localhost:3000 e entre com o e-mail e a senha do `.env`.

Para testar no celular na mesma rede Wi-Fi: `npm run dev -- -H 0.0.0.0` e abra
`http://IP-DO-COMPUTADOR:3000` no celular.

## 2. Definir seu e-mail e senha

Edite o arquivo `.env` (ele **não** vai para o Git):

```env
DATABASE_URL="file:./dados.db"
ADMIN_EMAIL="seu-email@exemplo.com"
ADMIN_PASSWORD="uma-senha-forte"
SESSION_SECRET="texto-aleatorio-com-pelo-menos-32-caracteres"
```

Gere o `SESSION_SECRET` com:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Depois de mudar o `.env`, reinicie o app. Trocar o `ADMIN_EMAIL` ou o
`SESSION_SECRET` desconecta todas as sessões abertas.

## 3. Testes

```bash
npm test
```

Cobrem as regras de data e situação (virada de mês, dia 31, ano bissexto, plano anual,
vence hoje, vencido, fuso de São Paulo), receita, painel, validações, modelos de
mensagem/link do WhatsApp e o CSV.

## 4. Dados de exemplo

`npm run db:seed` cria 3 clientes com **"EXEMPLO"** nas observações (Ana vencida,
Bruno vencendo em 2 dias, Carla anual em dia) e os 5 modelos de mensagem.
Rodar de novo não duplica nada. Para apagar, abra cada cliente e toque em
**Excluir cliente**.

## 5. Como usar

- **Painel**: contadores, receita mensal estimada (mensais + anuais ÷ 12), a receber
  em 7 dias, valor em atraso e a lista **Para avisar hoje** (vencidos, vencendo hoje ou
  em até 3 dias, do mais urgente ao menos urgente).
- **Enviar no WhatsApp**: abre `wa.me` com o modelo certo pela situação e marca o
  cliente como *Avisado*. Na página do cliente dá para escolher outro modelo e ver a
  prévia, e mudar o status para *Sem resposta*.
- **Registrou pagamento**: grava no histórico, atualiza a última renovação (padrão
  hoje, editável) e volta o aviso para *Não avisado*.
- **Mensagens**: edite os textos. Variáveis: `{nome}` (primeiro nome), `{plano}`,
  `{data}` (vencimento) e `{valor}`. No modelo de indicação, troque
  `[defina o benefício]` pelo seu benefício real.
- **Exportar CSV**: na lista de clientes; respeita a busca e os filtros atuais.
  Abre direto no Excel (separador `;`, valores com vírgula).

Regras: vencimento = última renovação + 1 mês (mensal) ou + 12 meses (anual); se o
dia não existir no mês (ex.: 31), usa o último dia do mês. Tudo no fuso
America/Sao_Paulo.

## 6. Publicar de graça (Netlify + Turso)

O app roda na **Netlify** (plano gratuito) e o banco fica no **Turso**, que é SQLite
na nuvem (plano gratuito). No seu computador nada muda: continua o arquivo
`prisma/dados.db`.

> Por que não um arquivo SQLite no servidor? Hospedagens gratuitas não têm disco
> permanente: o arquivo seria apagado a cada deploy e você perderia os clientes.
> No Turso o banco fica guardado à parte.

> Limites dos planos gratuitos (confira as páginas de preço, porque mudam):
> Turso tem cerca de 5 GB e 100 bancos, e pede upgrade em vez de cobrar se passar.
> A Netlify tem uma cota mensal: se acabar, o site fica fora do ar até o mês
> seguinte. Um app de uma pessoa usa muito pouco das duas.
> A Netlify permite uso comercial no plano gratuito; a Vercel gratuita não.

### Passo 1 — Criar o banco no Turso

1. Crie uma conta grátis em [turso.tech](https://turso.tech) e crie um banco
   (ex.: `th-clientes`). Escolha a região mais próxima do Brasil que aparecer.
2. Na página do banco, copie:
   - a **URL** (começa com `libsql://...turso.io`) → será o `TURSO_DATABASE_URL`;
   - um **token** (*Create Token*, sem expiração, com leitura e escrita) → será o
     `TURSO_AUTH_TOKEN`.

   Pela linha de comando do Turso, o equivalente é:
   ```bash
   turso db create th-clientes
   turso db show th-clientes --url
   turso db tokens create th-clientes
   ```

Não precisa criar tabelas: o deploy faz isso sozinho.

### Passo 2 — Publicar na Netlify

1. Crie uma conta grátis em [netlify.com](https://www.netlify.com) e clique em
   **Add new project → Import an existing project → GitHub**. Escolha este repositório.
2. Em **Base directory**, coloque `th-digital-clientes`. O resto (comando de build,
   pasta e versão do Node) vem do arquivo `netlify.toml`.
3. Em **Environment variables** (pode ser antes do primeiro deploy, em
   *Add environment variables*), crie:

   | Variável | Valor |
   |---|---|
   | `TURSO_DATABASE_URL` | a URL `libsql://...` do Passo 1 |
   | `TURSO_AUTH_TOKEN` | o token do Passo 1 |
   | `ADMIN_EMAIL` | seu e-mail de login |
   | `ADMIN_PASSWORD` | sua senha (mínimo 8 caracteres) |
   | `SESSION_SECRET` | texto aleatório com 32+ caracteres (veja a seção 2) |
   | `SEED_EXEMPLOS` | opcional: `sim` cria os 3 clientes de exemplo se o banco estiver vazio. Apague depois de testar. |

   Deixe as variáveis valendo para todos os escopos (*All scopes*), que é o padrão.
4. Clique em **Deploy**. O endereço aparece no topo (`...netlify.app`); dá para
   trocar o nome em *Site configuration → Change site name*.

### O que acontece a cada deploy (`npm run build:netlify`)

1. **Confere a configuração**: se faltar e-mail, senha, `SESSION_SECRET` ou o banco
   do Turso, o deploy **para** e o log diz exatamente o que falta.
2. **Aplica as migrações no Turso** (`scripts/migrar-turso.mjs`). Cada migração roda
   uma vez só e nunca apaga dados.
3. Cria os modelos de mensagem (e os exemplos, se `SEED_EXEMPLOS=sim`).
4. Faz o build do app.

### Cuidados

- Mudou a senha ou outra variável? Em *Deploys → Trigger deploy* faça um novo deploy
  para ela valer.
- Mudou o `schema.prisma`? Crie a migração no seu computador com
  `npx prisma migrate dev --name descricao`, faça commit da pasta
  `prisma/migrations` e publique: o deploy aplica no Turso sozinho.
- **Backup**: o plano gratuito do Turso guarda pouco histórico. Exporte o CSV de vez
  em quando. Pela linha de comando: `turso db shell th-clientes .dump > backup.sql`.
- O cookie de sessão só trafega por **HTTPS**, que a Netlify já fornece.

### Instalar no celular

Abra o endereço publicado no celular:
- **Android (Chrome)**: menu ⋮ → *Adicionar à tela inicial*.
- **iPhone (Safari)**: botão Compartilhar → *Adicionar à Tela de Início*.

## 7. LGPD e segurança

- Guardamos só o necessário: nome, WhatsApp, plano, valor, datas, indicação e
  observações. O formulário avisa para **não** guardar dados sensíveis.
- **Excluir cliente** apaga o cadastro e todo o histórico de pagamentos.
- Nenhuma página ou API funciona sem login (middleware + checagem em cada ação).
- Segredos só no `.env` (fora do Git); use o `.env.example` como modelo.

## Estrutura

```
th-digital-clientes/
├─ netlify.toml      configuração da Netlify
├─ prisma/            schema.prisma, migrations/, seed.ts
├─ scripts/           verificar-ambiente.mjs, migrar-turso.mjs (usados no deploy)
├─ public/            manifest.webmanifest, ícones
├─ src/
│  ├─ app/
│  │  ├─ login/       tela e ações de login
│  │  ├─ (app)/       páginas protegidas: painel, clientes, modelos
│  │  └─ api/export/  CSV
│  ├─ components/     menu inferior, formulários, botões de ação
│  ├─ lib/            datas.ts (regras de vencimento), clientes, painel,
│  │                  modelos, formato, csv, sessão/auth, prisma
│  └─ middleware.ts   bloqueia tudo sem login
└─ tests/             testes (Vitest)
```
