# Reel Studio — The Office

App no navegador para criar vídeos curtos (9:16, 1080x1920) para TikTok e Reels
no padrão visual da escola, usando o gerador `templates/gen_reel.py`.

## Como usar

```bash
pip install playwright && python3 -m playwright install chromium   # uma vez
# ffmpeg também precisa estar instalado
python3 app/reel_studio.py
```

Abra http://127.0.0.1:8765 e:

1. Escreva a **frase** (`|` quebra linha, `*palavra*` fica em verde-limão e pulsa), a **tag** e o **CTA**.
2. Ajuste duração e tamanho da frase. A prévia animada atualiza na hora.
   Marque **Mostrar zona segura do TikTok** para ver o que a interface do app cobre.
3. Escreva a **legenda + hashtags** (salva em `legenda.txt`).
4. Clique em **Gerar vídeo MP4**. O vídeo fica em `reels/<pasta>/reel.mp4`,
   pronto para baixar e postar.

A lista "Vídeos gerados" mostra tudo o que já está em `reels/`.
O servidor escuta só em `127.0.0.1` por padrão; use `--host 0.0.0.0` para abrir
no celular pela mesma rede Wi-Fi.

## Versão online (sem instalar nada)

`app/reel_studio_online.html` é a mesma ferramenta rodando 100% no navegador:
a animação é desenhada num canvas e gravada em tempo real (MP4 no Chrome/Edge/Safari,
WebM no Firefox). Publicada como página privada no claude.ai:
https://claude.ai/artifact/XXb1Qa6yMe9aSXcbiLvWEc

## Banco de conteúdo (sem gastar créditos)

`app/banco.json` tem 1.000 títulos (frases no formato do reel), 1.000 legendas e 74 hashtags,
divididos em 6 temas (tráfego pago, sites com IA, diferencial do presencial, prova social,
matrícula, curiosidade de mercado). Gerado por `templates/gen_banco.py`, que combina blocos
escritos à mão. Para ampliar, acrescente frases nas listas do script e rode
`python3 templates/gen_banco.py`, depois republique a página com o novo `banco.json`.

Na página, "Buscar no banco" escolhe 3 títulos e 3 legendas do tema (detectado pela tag/descrição
ou escolhido na lista), com hashtags menos usadas. O que é confirmado fica registrado no banco de
dados da página (coleção `usos`) e deixa de aparecer no topo das buscas.

## 100 modelos de vídeo

Os vídeos mudam de roteiro, não só de estilo. São 5 estruturas:

1. **Frase com Offi**: o modelo original (frase animada, Offi, logo + CTA).
2. **Palavra gigante**: uma palavra por vez, enorme; a palavra-chave pode inverter a tela.
3. **Pergunta e resposta**: tela verde com a pergunta (todas as linhas menos a última), depois a resposta (última linha) em destaque.
4. **Dois tempos**: primeira metade em cima, uma linha verde corta a tela, a virada embaixo.
5. **Lista**: cada linha da frase vira um cartão numerado que entra um por vez.

Cada estrutura combina estilos de entrada do texto, fundo, destaque, movimento do Offi e
encerramento (a "Frase com Offi" também varia o layout). Os modelos 101–300 usam ainda
moldura (borda, barra de progresso, colchetes, faixas de cinema), caixa do texto (normal ou
MAIÚSCULAS) e câmera (fixa, zoom lento, batida). Por estrutura: 80 + 56 + 56 + 54 + 54 = 300;
dois modelos da mesma estrutura diferem em pelo menos 3 elementos. O Modelo 001 é o original.

Os 300 modelos ficam no banco de dados da página (coleção `modelos`, documentos `m001`…`m300`,
cópia em `app/modelos.json`). Na página, "Incluir este modelo no sorteio" tira ou devolve um
modelo do rodízio. Depois de cada vídeo o app sorteia outro modelo, de estrutura diferente,
priorizando os nunca usados (histórico na coleção `usos`). O número vai no nome do arquivo
(`...-m037.mp4`). Amostra das 5 estruturas: `app/estruturas-amostra.jpg`.

## Dentro do Hub (Redes e Anúncios)

O Reel Studio também está inteiro na aba **🎬 Reels / TikTok** do "Hub The Office — Redes e Anúncios"
(https://claude.ai/artifact/FuZzJonxgbGETZH6mHjoep). Cópia da página em `app/hub_redes_anuncios.html`.
O hub tem banco de dados próprio, com os mesmos 300 modelos e o histórico copiado em 24/11/2026;
daqui pra frente, o que for usado no hub fica registrado no banco do hub (e o Reel Studio avulso
continua com o banco dele).

## Reels com fotos (Hub, dez/2026)

A aba **🎬 Reels** é a primeira do Hub e foi refeita em 3 passos: **Roteiro → Fotos → Baixar e copiar**.
- Roteiros prontos (`app/hub_src/roteiros.json`, 8 temas no padrão de 5 cenas), "Escrever com IA",
  ou os seus roteiros salvos (coleção `roteiros` do banco do Hub).
- Fotos: 20 imagens recortadas em 9:16 (`app/reels-img/`), 5 sorteadas por vídeo sem repetir,
  evitando as usadas recentemente; dá para trocar uma a uma ou desligar (fundo preto).
- Copiar tudo (legenda + hashtags), só a legenda, só as hashtags ou os textos das cenas.
Fonte da aba: `app/hub_src/` (r6.html, r6.css, r6.js, roteiros.json). Para remontar o Hub:
`python3 app/hub_src/build.py` (gera `app/hub_redes_anuncios.html`).

## Estúdio de Reels GTA 6

Página separada (não mexe no Hub nem na escola): https://claude.ai/artifact/AXCVX5p6emhnV1PqVK4V2K
Mesmo motor do padrão de 5 cenas, voltado a Reels de GTA 6 (página de fã, não oficial).
- Projeto padrão "GTA 6": estrutura gancho → informação → contexto → 3 pontos → fechamento ("Segue o perfil").
- Formatos para a IA: notícia, teoria, curiosidade, top 3, comparação, opinião/enquete. A IA usa só os fatos
  colados no tema; o que não for confirmado sai como rumor/teoria; nunca fala como se fosse a Rockstar.
- Sem fotos, usa um fundo neon animado (pôr do sol com grade).
- Imagens próprias: área "Enviar imagens novas" no passo 2 (arrastar, escolher ou colar com Ctrl+V; JPG/PNG/WebP,
  até 20 por vez, recortadas em 9:16 e salvas no projeto). Tocar numa imagem a coloca na cena da prévia; × remove.
- Dá para criar outros projetos (tipo "Games/notícias" ou "Negócio"), cada um com marca, cor, rodapé,
  fechamento, legenda, hashtags, fotos e roteiros próprios. Banco de dados próprio (`projetos`, `roteiros`).
Fonte: `app/estudio/src/` (page.html, app.js). Para remontar: `python3 app/estudio/build.py`.
