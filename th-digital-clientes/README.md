# TH Digital - Gestão de Clientes

App web (mobile-first) para controlar renovações de clientes vendidos pelo WhatsApp.
Todo dia o **Painel** mostra quem precisa ser avisado e, com um toque, abre o WhatsApp
com a mensagem pronta.

- Next.js (App Router) + TypeScript + Tailwind CSS
- Prisma + SQLite (arquivo), com migrações versionadas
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

## 6. Publicar (Railway ou Render) — SQLite com disco persistente

> ⚠️ **SQLite precisa de disco persistente.** Em hospedagens sem disco persistente,
> como a **Vercel** (ou Netlify), o arquivo do banco é apagado a cada deploy/reinício
> e você **perde todos os dados**. Use Railway ou Render **com volume/disco**.
> Os dois cobram pelo disco (alguns dólares por mês; confira os preços atuais).

O projeto já vem pronto para isso:

| O quê | Onde |
|---|---|
| Configuração do Railway | `th-digital-clientes/railway.json` |
| Blueprint do Render | `render.yaml` (na raiz do repositório) |
| Comando de início em produção | `npm run start:prod` |
| Checagem de saúde (pública, sem dados) | `/api/saude` |
| Versão do Node | `.node-version` (22) |

O `npm run start:prod` faz, a cada início:
1. **Confere a configuração** e **não sobe o app** se faltar algo: e-mail, senha,
   `SESSION_SECRET`, banco fora do disco persistente ou disco não montado. A mensagem
   de erro aparece nos logs do deploy dizendo exatamente o que falta.
2. Aplica as migrações do banco (`prisma migrate deploy`). Nunca apaga dados.
3. Cria os modelos de mensagem que faltarem.
4. Inicia o app.

**Variáveis de ambiente** (as mesmas nos dois serviços):

| Variável | Valor |
|---|---|
| `DATABASE_URL` | `file:/data/dados.db` |
| `ADMIN_EMAIL` | seu e-mail de login |
| `ADMIN_PASSWORD` | sua senha (mínimo 8 caracteres) |
| `SESSION_SECRET` | texto aleatório com 32+ caracteres (veja a seção 2) |
| `SEED_EXEMPLOS` | opcional: `sim` cria os 3 clientes de exemplo se o banco estiver vazio. Remova depois de testar. |

### Railway

1. Em [railway.com](https://railway.com): **New Project → Deploy from GitHub repo** e
   escolha este repositório.
2. No serviço, em **Settings**:
   - **Source → Root Directory**: `/th-digital-clientes`
   - **Config-as-code → Railway Config File**: `/th-digital-clientes/railway.json`
     (o Railway não procura esse arquivo dentro da Root Directory sozinho)
3. Clique com o botão direito no serviço → **Attach Volume** → *mount path* `/data`.
4. Em **Variables**, crie as variáveis da tabela acima.
5. Em **Settings → Networking → Generate Domain** para ter o endereço público.
6. Faça o deploy. Nos logs deve aparecer `✔ Configuração verificada.`

### Render

1. Em [dashboard.render.com](https://dashboard.render.com): **New → Blueprint** e
   escolha este repositório. O Render lê o `render.yaml` da raiz e cria o serviço com
   disco de 1 GB em `/data`, plano *Starter* (o disco exige plano pago),
   `DATABASE_URL` e `SESSION_SECRET` (gerado automaticamente).
2. Ele vai pedir `ADMIN_EMAIL` e `ADMIN_PASSWORD`: preencha e confirme.
3. Aguarde o deploy. O endereço aparece no topo do serviço (`...onrender.com`).

### Cuidados

- Rode **uma instância só** (já configurado). SQLite não funciona com várias
  réplicas ao mesmo tempo.
- Em produção o cookie de sessão só trafega por **HTTPS** (Railway e Render já
  fornecem).
- **Backup**: o banco é o arquivo `/data/dados.db`. Exporte o CSV de vez em quando
  e, se o serviço oferecer, ative backups do volume/disco.
- Mudou o `schema.prisma`? Crie a migração localmente com
  `npx prisma migrate dev --name descricao`, faça commit da pasta
  `prisma/migrations` e publique; a migração é aplicada sozinha no próximo início.

### Instalar no celular

Abra o endereço publicado no celular:
- **Android (Chrome)**: menu ⋮ → *Adicionar à tela inicial*.
- **iPhone (Safari)**: botão Compartilhar → *Adicionar à Tela de Início*.

## 7. E se um dia quiser Postgres?

O projeto usa SQLite. Para migrar no futuro: mude `provider` para `"postgresql"` em
`prisma/schema.prisma`, apague a pasta `prisma/migrations`, aponte `DATABASE_URL` para
o Postgres e gere uma nova migração com `npx prisma migrate dev --name inicial`.
Os dados não são copiados automaticamente.

## 8. LGPD e segurança

- Guardamos só o necessário: nome, WhatsApp, plano, valor, datas, indicação e
  observações. O formulário avisa para **não** guardar dados sensíveis.
- **Excluir cliente** apaga o cadastro e todo o histórico de pagamentos.
- Nenhuma página ou API funciona sem login (middleware + checagem em cada ação).
- Segredos só no `.env` (fora do Git); use o `.env.example` como modelo.

## Estrutura

```
th-digital-clientes/
├─ prisma/            schema.prisma, migrations/, seed.ts
├─ scripts/           verificar-ambiente.mjs (checagem antes de subir)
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
