---
name: "the-office-criativo"
description: "Use ao criar posts, stories, reels, panfletos ou qualquer peça visual de divulgação para a escola The Office, para manter o padrão visual e as regras de conteúdo público. Reels seguem sempre o padrão de 5 cenas."
---

# Criativo The Office

Padrão para qualquer peça de divulgação da escola The Office (tráfego pago e criação de sites com IA, curso presencial em turmas pequenas). Segue aqui o estilo visual e as regras de conteúdo já validadas com o usuário — aplique sempre, mesmo quando o pedido não repetir os detalhes.

## Quando usar
Criação de post de Instagram/TikTok, stories, reels, panfletos, banners, artes para WhatsApp Status, ou qualquer peça visual nova para divulgar a escola.

## Formato de entrega

- **Post para redes sociais**: sempre em par — uma versão feed (1080×1080) e uma versão stories (1080×1920). Nunca entregue só uma das duas sem avisar.
- **Reels**: sempre no **padrão de 5 cenas** (seção abaixo).
- **Panfleto/flyer impresso**: tamanho A5 (ou o formato pedido), gerado como PDF em alta resolução (300 dpi) a partir de PNG, para evitar bordas brancas de arredondamento.
- Gere sempre como imagem renderizada (HTML + Playwright → screenshot, ou equivalente), nunca como texto solto.

## Identidade visual

- **Mascote**: Offi — um robô 3D moderno, visual futurista (a escola "leva os alunos ao futuro"). Nunca estilo anos 90/retrô.
- **Cores**: preto/quase-preto de fundo (#060706) com verde-limão (#D4FF1F) como cor de destaque.
- **Tipografia**: Unbounded para títulos/destaques, Figtree para texto corrido.

## Reels — padrão de 5 cenas (aprovado em 09/12/2026)

Ferramentas: aba **Reels / TikTok → "Reels 5 cenas (padrão)"** do Hub The Office — Redes e Anúncios, ou o gerador `templates/gen_reel_cenas.py` do repositório `the-office-ig-assets` (roteiro em JSON → `reel.mp4` + `cena-1..5.png`). Exemplo aprovado: `reels/2026-12-09-site-com-ia-loja/`.

**Contexto para o texto**: escola presencial com inauguração em 2027; cursos de campanhas de tráfego pago no Meta Ads e criação de sites com IA para empresas; público: lojas, microempreendedores e empresas de Arujá e Itaquaquecetuba e pessoas que querem aprender marketing digital na prática; Instagram @escolatheoffice; diferencial: turmas pequenas e professor ao lado do aluno.

**Formato obrigatório**
- Vertical 1080×1920 (9:16), 15–20 s: 5 cenas de texto de 3 a 3,5 s (padrão: 3,4 s = 17 s).
- Fundo preto; texto principal branco em negrito (Unbounded); texto de apoio verde claro (#C3F5A3, Figtree); detalhes em verde neon (#D4FF1F).
- Seta verde neon apontando para cima no canto superior direito.
- Rodapé em todas as cenas, em verde neon: "@escolatheoffice • Arujá e Itaquaquecetuba".
- Sem música (áudio silencioso), para o usuário colocar um áudio em alta no Instagram.
- Sem emoji dentro do vídeo.
- Texto e rodapé fora das áreas cobertas pela interface do Instagram (topo ~220 px, base ~400 px, lateral direita).

**Estrutura das 5 cenas**
1. Gancho com a dor do dono de negócio, em forma de pergunta + frase de apoio.
2. O erro ou problema principal, em frase curta e direta.
3. Por que isso trava o resultado, em linguagem simples, sem jargão.
4. A solução prática em até 3 passos numerados, que a pessoa aplica hoje.
5. Fechamento fixo: "Na The Office você aprende isso na prática" + "Meta Ads + Sites com IA" / "Escola presencial • Inauguração em 2027" + chamada "Comenta EU QUERO".

**Regras de texto**: falar com uma pessoa só (dono de loja ou microempreendedor); uma ideia por cena; frases curtas; português do Brasil; não prometer resultado garantido, faturamento ou número de alunos; não inventar endereço, data exata de inauguração, preço ou desconto; usar exemplo de negócio local sempre que possível (loja de roupa, beleza, alimentação, serviços).

**Entrega**: (1) MP4 final; (2) imagens de cada cena; (3) texto das 5 cenas listado; (4) legenda pronta:
- primeira linha com a pergunta do gancho + emoji;
- 2 parágrafos curtos explicando o erro e a solução;
- 1 parágrafo sobre a The Office: tráfego pago e sites com IA na prática, escola presencial, turmas pequenas, inauguração em 2027, Arujá e Itaquaquecetuba;
- "Quer entrar na lista de interessados? Comenta EU QUERO 👇";
- hashtags: #MetaAds #TrafegoPago #MarketingDigital #Aruja #Itaquaquecetuba #Microempreendedor #LojaOnline #SitesComIA
Nunca publicar: gerar o material e entregar para aprovação.

## Regras de conteúdo (sempre aplicar)

- **Nunca citar o nome da cidade** em material público (posts, panfletos, anúncios). **Exceção autorizada pelo usuário:** nos Reels do padrão de 5 cenas, "Arujá e Itaquaquecetuba" aparecem no rodapé, na legenda e nas hashtags (#Aruja #Itaquaquecetuba).
- **Nunca informar a quantidade de aulas ou de horas do curso** em material público — fale de "turma presencial", "imersão", dias da semana, sem citar o número de encontros.
- **Nunca colocar preço em panfletos, apresentações ou peças impressas sem confirmar antes com o usuário.** Em posts digitais, o preço pode aparecer apenas quando o usuário já autorizou explicitamente para aquela peça.
- Quando preço for autorizado: valor integral R$ 2.129,99, valor promocional R$ 1.299,99 (mostrar os dois, nunca falar em "desconto"), 7 vagas por turma.
- Turmas atuais: TH1 — segunda-feira, 9h às 12h, início 11/01/2027; TH2 — terça-feira, 14h às 17h, início 12/01/2027. Mencionar dia/horário é ok; quantidade de aulas, não.
- Sempre reforçar o diferencial do presencial (turmas pequenas, atenção do professor, "sem ser mais um curso online que não ensina de verdade") quando o pedido for sobre captação de alunos.

## Antes de entregar

- Confira que o par feed+stories está completo (posts) ou que o Reels tem MP4, 5 imagens, textos e legenda (reels).
- Confira que nenhuma das regras acima foi violada (cidade fora da exceção dos Reels, quantidade de aulas, preço não autorizado, emoji dentro do vídeo, promessa de resultado).
- Tire um print/screenshot da peça final para conferência visual antes de mandar ao usuário.
