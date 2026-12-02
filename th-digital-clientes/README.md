# TH Digital - Gestão de Clientes

App para celular que mostra, todo dia, quem precisa renovar e abre o WhatsApp com a
mensagem pronta.

**Simples de propósito:** é só um site (HTML + JavaScript). Não tem servidor, banco de
dados, login nem instalação. Os dados ficam guardados **no próprio celular**.

## Como publicar (grátis)

**Netlify (arrastar e soltar):**
1. Crie uma conta grátis em [netlify.com](https://www.netlify.com).
2. Abra [app.netlify.com/drop](https://app.netlify.com/drop) e arraste a pasta
   `th-digital-clientes` inteira para a página.
3. Pronto: ele mostra o endereço do app (`...netlify.app`). Dá para trocar o nome em
   *Site configuration → Change site name*.

Para atualizar depois, arraste a pasta de novo em *Deploys* do mesmo site.

> Outras opções grátis que também funcionam: GitHub Pages ou Cloudflare Pages.
> Qualquer lugar que publique arquivos estáticos serve.

## Instalar no celular

Abra o endereço no celular e:
- **Android (Chrome):** menu ⋮ → *Adicionar à tela inicial*.
- **iPhone (Safari):** botão Compartilhar → *Adicionar à Tela de Início*.

Use sempre pelo ícone na tela inicial e sempre no mesmo navegador. Depois da primeira
vez, o app abre mesmo sem internet (só o WhatsApp precisa de internet).

## ⚠️ Backup (importante)

Os dados ficam só no navegador deste celular. Você **perde tudo** se limpar os dados
do navegador, apagar o atalho (no iPhone) ou trocar de celular.

- Na aba **Backup**, toque em **Baixar backup** toda semana e guarde o arquivo
  (Drive, e-mail ou WhatsApp para você mesmo). O painel lembra você quando passar
  de 7 dias sem backup.
- Para recuperar ou passar para outro celular: **Backup → Escolher arquivo de backup**.

## Como usar

- **Painel:** vencidos, vencem hoje, vencem em 7 dias, receita mensal estimada
  (mensais + anuais ÷ 12), a receber em 7 dias, valor em atraso e a lista
  **Para avisar hoje** (vencidos, vencendo hoje ou em até 3 dias, do mais urgente ao
  menos urgente).
- **Enviar no WhatsApp:** abre o WhatsApp com a mensagem certa para a situação e marca
  o cliente como *Avisado*. Na página do cliente dá para escolher outra mensagem e
  marcar *Sem resposta*.
- **Registrou pagamento:** guarda no histórico, atualiza a última renovação (padrão
  hoje, dá para mudar) e volta o aviso para *Não avisado*.
- **Mensagens:** edite os textos. Variáveis: `{nome}` (primeiro nome), `{plano}`,
  `{data}` (vencimento) e `{valor}`. Troque `[defina o benefício]` na mensagem de
  indicação.
- **Exportar CSV:** na lista de clientes (respeita a busca e os filtros) ou em Backup.
- **Exemplos:** em Backup, *Carregar 3 clientes de exemplo* (marcados "EXEMPLO").

Regras: vencimento = última renovação + 1 mês (mensal) ou + 12 meses (anual). Se o dia
não existir no mês (ex.: 31), usa o último dia do mês. Tudo no horário de São Paulo.

## Privacidade (LGPD)

Guarda só nome, WhatsApp, plano, valor, datas, indicação e observações, e nada sai do
seu celular. Não guarde dados sensíveis nas observações. **Excluir cliente** apaga o
cadastro e todo o histórico; **Backup → Apagar todos os dados** limpa tudo.
O endereço do app pode ser aberto por qualquer pessoa, mas cada aparelho só vê os
próprios dados: quem abrir o link vê um app vazio.

## Para quem for mexer no código

| Arquivo | O que tem |
|---|---|
| `index.html` | estrutura da página e menu |
| `estilo.css` | aparência |
| `regras.js` | regras: datas, vencimento, situação, valores, mensagens, CSV |
| `app.js` | telas, armazenamento no aparelho e backup |
| `sw.js` | funcionamento sem internet |
| `tests/regras.test.js` | testes das regras |

- Rodar os testes (precisa do Node 18+): `node --test`
- Ver no computador: `python3 -m http.server 8080` dentro desta pasta e abrir
  http://localhost:8080 (abrir o `index.html` direto com dois cliques também funciona).
