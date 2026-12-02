# TH Digital - Gestão de Clientes

App web (mobile-first) para controlar renovações de clientes vendidos pelo WhatsApp.
Todo dia o **Painel** mostra quem precisa ser avisado e, com um toque, abre o WhatsApp
com a mensagem pronta.

- Next.js (App Router) + TypeScript + Tailwind CSS
- Prisma + SQLite (arquivo local), pronto para trocar para Postgres
- Login único (e-mail e senha no `.env`), sessão em cookie httpOnly
- Funciona como atalho na tela inicial do celular (PWA)

---

## 1. Rodar localmente

Requisitos: **Node.js 22 ou mais novo** (`node -v`).

```bash
cd th-digital-clientes
npm install
cp .env.example .env        # depois edite o .env (veja a seção 2)
npm run setup               # cria o banco e coloca os 3 clientes de exemplo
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

## 6. Publicar (Railway ou Render)

> ⚠️ **SQLite precisa de disco persistente.** Em hospedagens sem disco persistente,
> como a **Vercel** (ou Netlify), o arquivo do banco é apagado a cada deploy/reinício
> e você **perde todos os dados**. Use Railway ou Render **com volume/disco**,
> ou troque para Postgres (seção 7).

Os dois serviços cobram pelo disco persistente/uso (alguns dólares por mês;
confira os preços atuais antes de assinar).

### Railway

1. Suba este repositório no GitHub e crie um projeto no Railway a partir dele.
2. Em **Settings → Root Directory**, coloque `th-digital-clientes`.
3. Adicione um **Volume** ao serviço com *mount path* `/data`.
4. Em **Variables**, crie:
   - `DATABASE_URL` = `file:/data/dados.db`
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SESSION_SECRET` (como na seção 2)
5. **Build command**: `npm install && npm run build`
6. **Start command**: `npx prisma db push && npm start`
7. Gere um domínio em **Settings → Networking**. (Opcional: rode
   `npm run db:seed` pelo shell do Railway para ter os exemplos.)

### Render

1. **New → Web Service**, conecte o repositório.
2. **Root Directory**: `th-digital-clientes`. Runtime: Node.
3. **Build Command**: `npm install && npm run build`
4. **Start Command**: `npx prisma db push && npm start`
5. Em **Disks**, adicione um disco com *mount path* `/data` (exige plano pago).
6. Em **Environment**, crie `DATABASE_URL=file:/data/dados.db`, `ADMIN_EMAIL`,
   `ADMIN_PASSWORD`, `SESSION_SECRET` e `NODE_VERSION=22`.

Em produção o cookie de sessão só trafega por **HTTPS** (Railway e Render já
fornecem).

### Instalar no celular

Abra o endereço publicado no celular:
- **Android (Chrome)**: menu ⋮ → *Adicionar à tela inicial*.
- **iPhone (Safari)**: botão Compartilhar → *Adicionar à Tela de Início*.

## 7. Trocar para Postgres depois

1. Em `prisma/schema.prisma`, mude `provider = "sqlite"` para `provider = "postgresql"`.
2. Ponha a URL do Postgres em `DATABASE_URL`.
3. Rode `npx prisma db push` (ou passe a usar `prisma migrate`).

Os dados do SQLite não são copiados automaticamente: exporte o CSV antes, se precisar.

## 8. LGPD e segurança

- Guardamos só o necessário: nome, WhatsApp, plano, valor, datas, indicação e
  observações. O formulário avisa para **não** guardar dados sensíveis.
- **Excluir cliente** apaga o cadastro e todo o histórico de pagamentos.
- Nenhuma página ou API funciona sem login (middleware + checagem em cada ação).
- Segredos só no `.env` (fora do Git); use o `.env.example` como modelo.
- Backup: copie o arquivo do banco (`prisma/dados.db` local ou `/data/dados.db`
  no servidor) de vez em quando.

## Estrutura

```
th-digital-clientes/
├─ prisma/            schema.prisma, seed.ts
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
