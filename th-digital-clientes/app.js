// TH Digital - Gestão de Clientes
// Telas e armazenamento. Os dados ficam só neste aparelho (localStorage do navegador).
// As regras de negócio estão em regras.js.

(() => {
  "use strict";
  const R = Regras;
  const CHAVE = "thdigital-clientes-v1";
  const tela = document.getElementById("tela");

  // ================= Armazenamento =================

  function dadosVazios() {
    return { versao: 1, clientes: [], pagamentos: [], modelos: { ...R.MODELOS_PADRAO }, ultimoBackup: null };
  }

  function carregar() {
    try {
      const d = JSON.parse(localStorage.getItem(CHAVE));
      if (d && Array.isArray(d.clientes)) {
        d.modelos = { ...R.MODELOS_PADRAO, ...(d.modelos || {}) };
        d.pagamentos = d.pagamentos || [];
        return d;
      }
    } catch (e) { /* dados ilegíveis: começa vazio */ }
    return dadosVazios();
  }

  let db = carregar();

  function salvar() {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(db));
    } catch (e) {
      alert("Não foi possível salvar neste aparelho. Verifique o espaço livre ou se o navegador está em modo anônimo.");
    }
  }

  const novoId = () =>
    (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

  const clientePorId = (id) => db.clientes.find((c) => c.id === id);

  function clientesComSituacao() {
    const hoje = R.hojeSP();
    return db.clientes.map((c) => R.comSituacao(c, hoje));
  }

  // Pede ao navegador para não apagar os dados sozinho (quando ele permite).
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  // ================= Utilitários de tela =================

  const esc = (t) =>
    String(t ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);

  let temporizador;
  function avisar(texto) {
    const el = document.getElementById("aviso-rapido");
    el.textContent = texto;
    el.hidden = false;
    clearTimeout(temporizador);
    temporizador = setTimeout(() => (el.hidden = true), 2800);
  }

  const selo = (c) => `<span class="selo ${c.situacao.classe}">${esc(c.situacao.rotulo)}</span>`;
  const seloAviso = (c) => `<span class="aviso a-${c.aviso}">${esc(R.ROTULO_AVISO[c.aviso])}</span>`;
  const icWhats = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm0 18.2a8.2 8.2 0 01-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1112 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.7 6.7 0 01-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 00-.7.3 3 3 0 00-.9 2.2 5.2 5.2 0 001.1 2.7 11.8 11.8 0 004.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 001.8-1.2 2.2 2.2 0 00.1-1.3c0-.1-.2-.2-.5-.3z"/></svg>`;

  function baixarArquivo(nome, conteudo, tipo) {
    const arquivo = new File([conteudo], nome, { type: tipo });
    const celular = matchMedia("(pointer: coarse)").matches;
    // No celular, "Compartilhar" deixa salvar em Arquivos, Drive ou mandar no WhatsApp.
    if (celular && navigator.canShare && navigator.canShare({ files: [arquivo] })) {
      return navigator.share({ files: [arquivo], title: nome }).then(() => true).catch(() => false);
    }
    const url = URL.createObjectURL(arquivo);
    const a = document.createElement("a");
    a.href = url;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return Promise.resolve(true);
  }

  // ================= Ações do cliente (WhatsApp e pagamento) =================

  function blocoAcoes(c, completo) {
    const sugerida = R.modeloPorSituacao(c.dias, c.tipo);
    const msg = R.mensagemPara(c, db.modelos[sugerida]);
    const escolha = completo
      ? `<div class="campo">
          <label for="modelo-${c.id}">Mensagem</label>
          <select id="modelo-${c.id}" data-modelo="${c.id}">
            ${R.CHAVES_MODELO.map((k) => `<option value="${k}" ${k === sugerida ? "selected" : ""}>${esc(R.TITULO_MODELO[k])}${k === sugerida ? " (sugerida)" : ""}</option>`).join("")}
          </select>
          <p class="previa" data-previa="${c.id}">${esc(msg.texto)}</p>
        </div>`
      : "";
    return `
      ${escolha}
      <div class="botoes lado">
        <a class="botao whats" href="${esc(msg.url)}" target="_blank" rel="noopener" data-acao="whats" data-id="${c.id}">${icWhats} Enviar no WhatsApp</a>
        <button type="button" class="botao" data-acao="abrir-pagamento" data-id="${c.id}">Registrou pagamento</button>
      </div>
      <form class="caixa" data-form="pagamento" data-id="${c.id}" hidden>
        <div class="duas-col">
          <div>
            <label for="pg-data-${c.id}">Data da renovação</label>
            <input id="pg-data-${c.id}" name="data" type="date" value="${R.hojeSP()}" max="${R.hojeSP()}" required>
          </div>
          <div>
            <label for="pg-valor-${c.id}">Valor (R$)</label>
            <input id="pg-valor-${c.id}" name="valor" inputmode="decimal" value="${R.centavosParaTexto(c.valor)}" required>
          </div>
        </div>
        <span class="erro" data-erro-pagamento></span>
        <div class="botoes dois">
          <button type="button" class="botao" data-acao="fechar-pagamento" data-id="${c.id}">Cancelar</button>
          <button type="submit" class="botao primario">Confirmar</button>
        </div>
      </form>`;
  }

  // ================= Telas =================

  function telaPainel() {
    const hoje = R.hojeSP();
    const r = R.resumoPainel(clientesComSituacao());
    const diasSemBackup = db.ultimoBackup ? R.diferencaDias(db.ultimoBackup, hoje) : null;
    const lembrarBackup = db.clientes.length > 0 && (diasSemBackup === null || diasSemBackup >= 7);

    tela.innerHTML = `
      <div>
        <h1>Painel</h1>
        <p class="suave">Hoje é ${R.formatarDataBR(hoje)}</p>
      </div>
      ${lembrarBackup ? `<a href="#/backup" class="faixa" style="display:block;color:inherit;text-decoration:none">
        <b>Faça um backup.</b> ${diasSemBackup === null ? "Você ainda não fez nenhum." : `O último foi há ${diasSemBackup} dias.`}
        Os dados ficam só neste aparelho. <u>Fazer agora</u></a>` : ""}
      <section class="contadores">
        <a href="#/clientes?situacao=VENCIDO" class="cartao contador"><b class="cor-vermelho">${r.vencidos}</b><span>Vencidos</span></a>
        <a href="#/clientes?situacao=HOJE" class="cartao contador"><b class="cor-laranja">${r.vencemHoje}</b><span>Vencem hoje</span></a>
        <a href="#/clientes" class="cartao contador"><b class="cor-amarelo">${r.vencem7Dias}</b><span>Vencem em 7 dias</span></a>
      </section>
      <section class="cartao valores">
        <div><span class="suave">Receita mensal estimada</span><b class="cor-verde">${R.formatarReais(r.receitaMensal)}</b></div>
        <div><span class="suave">A receber em 7 dias</span><b>${R.formatarReais(r.aReceber7Dias)}</b></div>
        <div><span class="suave">Valor em atraso</span><b class="cor-vermelho">${R.formatarReais(r.valorEmAtraso)}</b></div>
      </section>
      <section>
        <h2>Para avisar hoje <span class="suave" style="font-weight:400">(${r.paraAvisar.length})</span></h2>
        ${r.paraAvisar.length === 0
          ? `<div class="cartao vazio">${db.clientes.length ? "Ninguém para avisar hoje. 🎉" : 'Nenhum cliente ainda. <a href="#/novo">Cadastre o primeiro</a> ou carregue exemplos em <a href="#/backup">Backup</a>.'}</div>`
          : `<ul class="lista">${r.paraAvisar.map((c) => `
            <li class="cartao">
              <div class="linha">
                <a href="#/cliente/${c.id}" style="color:inherit;text-decoration:none">
                  <p class="nome">${esc(c.nome)}</p>
                  <p class="suave">${esc(c.plano)} · ${R.formatarReais(c.valor)}</p>
                </a>
                ${selo(c)}
              </div>
              <div class="linha-meio suave"><span>${R.formatarDataBR(c.vencimento)} · ${R.descreverDias(c.dias)}</span>${seloAviso(c)}</div>
              ${blocoAcoes(c, false)}
            </li>`).join("")}</ul>`}
      </section>`;
  }

  const filtros = { busca: "", situacao: "", tipo: "", ordem: "antes" };

  function telaClientes(params) {
    if (params.has("situacao")) {
      filtros.situacao = params.get("situacao");
      filtros.busca = "";
      filtros.tipo = "";
      history.replaceState(null, "", "#/clientes"); // o filtro passa a valer só na tela
    }
    const opcao = (valor, rotulo, atual) => `<option value="${valor}" ${valor === atual ? "selected" : ""}>${rotulo}</option>`;
    tela.innerHTML = `
      <div class="linha" style="align-items:center">
        <h1>Clientes <span class="suave" style="font-size:1rem;font-weight:400" id="contagem"></span></h1>
        <button type="button" class="botao pequeno" data-acao="csv">Exportar CSV</button>
      </div>
      <div>
        <input type="search" id="busca" placeholder="Buscar por nome ou WhatsApp" aria-label="Buscar por nome ou WhatsApp" value="${esc(filtros.busca)}">
        <div class="filtros">
          <select id="f-situacao" aria-label="Situação">
            ${opcao("", "Situação", filtros.situacao)}${opcao("VENCIDO", "Vencidos", filtros.situacao)}${opcao("HOJE", "Vence hoje", filtros.situacao)}
            ${opcao("ATE_3", "Até 3 dias", filtros.situacao)}${opcao("ATE_7", "Até 7 dias", filtros.situacao)}${opcao("EM_DIA", "Em dia", filtros.situacao)}
          </select>
          <select id="f-tipo" aria-label="Tipo">${opcao("", "Tipo", filtros.tipo)}${opcao("MENSAL", "Mensal", filtros.tipo)}${opcao("ANUAL", "Anual", filtros.tipo)}</select>
          <select id="f-ordem" aria-label="Ordenar">${opcao("antes", "Vence antes", filtros.ordem)}${opcao("depois", "Vence depois", filtros.ordem)}${opcao("nome", "Nome A-Z", filtros.ordem)}</select>
        </div>
      </div>
      <ul class="lista" id="lista"></ul>`;
    desenharLista();
  }

  function listaFiltrada() {
    return R.filtrarClientes(clientesComSituacao(), filtros);
  }

  function desenharLista() {
    const todos = db.clientes.length;
    const lista = listaFiltrada();
    document.getElementById("contagem").textContent = `(${lista.length}${lista.length !== todos ? ` de ${todos}` : ""})`;
    document.getElementById("lista").innerHTML = lista.length
      ? lista.map((c) => `
        <li><a href="#/cliente/${c.id}" class="cartao">
          <div class="linha">
            <div><p class="nome">${esc(c.nome)}</p><p class="suave">${esc(c.plano)} · ${R.ROTULO_TIPO[c.tipo]} · ${R.formatarReais(c.valor)}</p></div>
            ${selo(c)}
          </div>
          <div class="linha-meio suave"><span>Vence ${R.formatarDataBR(c.vencimento)} · ${R.descreverDias(c.dias)}</span>${seloAviso(c)}</div>
        </a></li>`).join("")
      : `<li class="cartao vazio">${todos ? "Nenhum cliente com esses filtros." : 'Nenhum cliente ainda. <a href="#/novo">Cadastrar o primeiro</a>'}</li>`;
  }

  function telaCliente(id) {
    const bruto = clientePorId(id);
    if (!bruto) return telaNaoEncontrado();
    const c = R.comSituacao(bruto, R.hojeSP());
    const pagamentos = db.pagamentos.filter((p) => p.clienteId === id).sort((a, b) => (a.data < b.data ? 1 : -1));
    const linhas = [
      ["WhatsApp", R.formatarWhatsapp(c.whatsapp)],
      ["Plano", `${c.plano} (${R.ROTULO_TIPO[c.tipo]})`],
      ["Valor", R.formatarReais(c.valor)],
      ["Última renovação", R.formatarDataBR(c.ultimaRenovacao)],
      ["Vencimento", `${R.formatarDataBR(c.vencimento)} (${R.descreverDias(c.dias)})`],
    ];
    if (c.indicadoPor) linhas.push(["Indicado por", c.indicadoPor]);
    if (c.observacoes) linhas.push(["Observações", c.observacoes]);

    tela.innerHTML = `
      <a href="#/clientes">← Clientes</a>
      <section class="cartao">
        <h1>${esc(c.nome)}</h1>
        <div class="linha-meio" style="justify-content:flex-start">${selo(c)}${seloAviso(c)}</div>
        <dl class="dados">${linhas.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
      </section>
      <section class="cartao">
        <h2>Avisar e renovar</h2>
        ${blocoAcoes(c, true)}
        <div class="campo" style="margin-top:1rem">
          <span class="rotulo">Status do aviso</span>
          <div class="opcoes tres">
            ${Object.keys(R.ROTULO_AVISO).map((a) => `<button type="button" class="opcao ${c.aviso === a ? "marcada" : ""}" aria-pressed="${c.aviso === a}" data-acao="aviso" data-id="${c.id}" data-valor="${a}">${R.ROTULO_AVISO[a]}</button>`).join("")}
          </div>
        </div>
      </section>
      <section class="cartao">
        <h2>Histórico de pagamentos</h2>
        ${pagamentos.length
          ? `<dl class="dados">${pagamentos.map((p) => `<div><dt>${R.formatarDataBR(p.data)} · ${R.ROTULO_TIPO[p.tipo]}</dt><dd style="text-align:right">${R.formatarReais(p.valor)}</dd></div>`).join("")}</dl>`
          : `<p class="suave">Nenhum pagamento registrado.</p>`}
      </section>
      <div class="botoes">
        <a href="#/editar/${c.id}" class="botao">Editar dados</a>
        <div id="area-excluir"><button type="button" class="botao texto-perigo" data-acao="excluir-pedir">Excluir cliente</button></div>
      </div>`;
    tela.dataset.cliente = c.id;
  }

  function telaFormulario(id) {
    const c = id ? clientePorId(id) : null;
    if (id && !c) return telaNaoEncontrado();
    const v = c
      ? { ...c, whatsapp: R.formatarWhatsapp(c.whatsapp), valor: R.centavosParaTexto(c.valor) }
      : { nome: "", whatsapp: "", plano: "", tipo: "MENSAL", valor: "", ultimaRenovacao: R.hojeSP(), indicadoPor: "", observacoes: "" };
    const planos = [...new Set(db.clientes.map((x) => x.plano))].sort();
    const campo = (nome, rotulo, extra = "") => `
      <div class="campo">
        <label for="${nome}">${rotulo}</label>
        <input id="${nome}" name="${nome}" value="${esc(v[nome])}" ${extra}>
        <span class="erro" data-erro="${nome}"></span>
      </div>`;

    tela.innerHTML = `
      <h1>${c ? "Editar cliente" : "Novo cliente"}</h1>
      <form data-form="cliente" ${c ? `data-id="${c.id}"` : ""} novalidate>
        <div class="cartao">
          ${campo("nome", "Nome", 'autocomplete="off"')}
          ${campo("whatsapp", "WhatsApp (com DDD)", 'inputmode="tel" placeholder="(11) 98765-4321"')}
        </div>
        <div class="cartao" style="margin-top:1rem">
          ${campo("plano", "Plano", 'list="planos" placeholder="Ex.: Básico, Pro, Premium"')}
          <div class="campo">
            <span class="rotulo">Tipo</span>
            <div class="opcoes">
              <label class="opcao"><input type="radio" name="tipo" value="MENSAL" ${v.tipo === "MENSAL" ? "checked" : ""}>Mensal</label>
              <label class="opcao"><input type="radio" name="tipo" value="ANUAL" ${v.tipo === "ANUAL" ? "checked" : ""}>Anual</label>
            </div>
            <span class="erro" data-erro="tipo"></span>
          </div>
          <div class="duas-col campo">
            <div>
              <label for="valor">Valor (R$)</label>
              <input id="valor" name="valor" inputmode="decimal" placeholder="49,90" value="${esc(v.valor)}">
              <span class="erro" data-erro="valor"></span>
            </div>
            <div>
              <label for="ultimaRenovacao">Última renovação</label>
              <input id="ultimaRenovacao" name="ultimaRenovacao" type="date" max="${R.hojeSP()}" value="${esc(v.ultimaRenovacao)}">
              <span class="erro" data-erro="ultimaRenovacao"></span>
            </div>
          </div>
        </div>
        <datalist id="planos">${planos.map((p) => `<option value="${esc(p)}">`).join("")}</datalist>
        <div class="cartao" style="margin-top:1rem">
          ${campo("indicadoPor", "Indicado por (opcional)")}
          <div class="campo">
            <label for="observacoes">Observações (opcional)</label>
            <textarea id="observacoes" name="observacoes" rows="3" maxlength="500">${esc(v.observacoes)}</textarea>
            <p class="suave pequeno">Não guarde dados sensíveis aqui (CPF, senhas, cartão, saúde).</p>
          </div>
        </div>
        <div class="botoes" style="margin-top:1rem">
          <button type="submit" class="botao primario">Salvar cliente</button>
          <a href="${c ? `#/cliente/${c.id}` : "#/clientes"}" class="botao">Cancelar</a>
        </div>
      </form>`;
  }

  function telaMensagens() {
    const exemplo = { nome: "Maria", plano: "Pro", data: "15/01/2027", valor: "R$ 49,90" };
    tela.innerHTML = `
      <div>
        <h1>Modelos de mensagem</h1>
        <p class="suave">Use <code>{nome}</code> <code>{plano}</code> <code>{data}</code> (vencimento) e <code>{valor}</code>.
        O app escolhe o modelo pela situação do cliente.</p>
      </div>
      ${R.CHAVES_MODELO.map((k) => `
        <form class="cartao" data-form="modelo" data-chave="${k}">
          <label for="m-${k}" style="font-size:1.05rem">${esc(R.TITULO_MODELO[k])}</label>
          <textarea id="m-${k}" name="texto" rows="5" maxlength="1000" data-previa-modelo="${k}">${esc(db.modelos[k])}</textarea>
          <details><summary>Ver prévia</summary><p class="previa" id="previa-${k}">${esc(R.preencherModelo(db.modelos[k], exemplo))}</p></details>
          <div class="botoes dois">
            <button type="button" class="botao" data-acao="restaurar" data-chave="${k}">Restaurar padrão</button>
            <button type="submit" class="botao primario">Salvar</button>
          </div>
        </form>`).join("")}`;
    tela.dataset.exemplo = JSON.stringify(exemplo);
  }

  function telaBackup() {
    const temExemplos = db.clientes.some((c) => (c.observacoes || "").startsWith("EXEMPLO"));
    tela.innerHTML = `
      <div>
        <h1>Backup</h1>
        <p class="suave">Seus dados ficam guardados <b>só neste aparelho</b>, no navegador.
        Se você limpar os dados do navegador, desinstalar o atalho ou trocar de celular, eles se perdem.
        Faça backup toda semana e guarde o arquivo (Drive, e-mail ou WhatsApp para você mesmo).</p>
      </div>
      <section class="cartao">
        <h2>Fazer backup</h2>
        <p class="suave">${db.ultimoBackup ? `Último backup: ${R.formatarDataBR(db.ultimoBackup)}.` : "Você ainda não fez nenhum backup."}
          ${db.clientes.length} cliente(s) e ${db.pagamentos.length} pagamento(s).</p>
        <div class="botoes"><button type="button" class="botao primario" data-acao="backup">Baixar backup</button></div>
      </section>
      <section class="cartao">
        <h2>Restaurar backup</h2>
        <p class="suave">Troca os dados deste aparelho pelos do arquivo. Use também para passar os dados para outro celular.</p>
        <div class="botoes">
          <label class="botao" style="margin:0">Escolher arquivo de backup
            <input type="file" accept=".json,application/json" data-acao="restaurar-backup" hidden>
          </label>
        </div>
      </section>
      <section class="cartao">
        <h2>Planilha</h2>
        <p class="suave">Exporta todos os clientes em CSV (abre no Excel). Não serve para restaurar.</p>
        <div class="botoes"><button type="button" class="botao" data-acao="csv-todos">Exportar CSV</button></div>
      </section>
      <section class="cartao">
        <h2>Dados de exemplo</h2>
        <p class="suave">3 clientes marcados como "EXEMPLO" para testar. Apague depois em cada cliente.</p>
        <div class="botoes"><button type="button" class="botao" data-acao="exemplos" ${temExemplos ? "disabled" : ""}>${temExemplos ? "Exemplos já carregados" : "Carregar 3 clientes de exemplo"}</button></div>
      </section>
      <section class="cartao">
        <h2>Apagar tudo</h2>
        <p class="suave">Remove todos os clientes, pagamentos e mensagens deste aparelho.</p>
        <div class="botoes"><button type="button" class="botao texto-perigo" data-acao="apagar-tudo">Apagar todos os dados</button></div>
      </section>`;
  }

  function telaNaoEncontrado() {
    tela.innerHTML = `<div class="cartao vazio"><p>Cliente não encontrado.</p><p><a href="#/clientes">Voltar para clientes</a></p></div>`;
  }

  // ================= Navegação =================

  function rota() {
    const [caminho, consulta] = (location.hash.slice(1) || "/").split("?");
    const params = new URLSearchParams(consulta || "");
    const p = caminho.split("/").filter(Boolean);
    delete tela.dataset.cliente;
    let menu = "painel";
    if (p[0] === "clientes") { menu = "clientes"; telaClientes(params); }
    else if (p[0] === "cliente") { menu = "clientes"; telaCliente(p[1]); }
    else if (p[0] === "novo") { menu = "novo"; telaFormulario(null); }
    else if (p[0] === "editar") { menu = "clientes"; telaFormulario(p[1]); }
    else if (p[0] === "mensagens") { menu = "mensagens"; telaMensagens(); }
    else if (p[0] === "backup") { menu = "backup"; telaBackup(); }
    else telaPainel();
    document.querySelectorAll(".menu a").forEach((a) => a.classList.toggle("ativo", a.dataset.menu === menu));
  }

  function ir(hash) {
    if (location.hash === hash) rota();
    else location.hash = hash;
    window.scrollTo(0, 0);
  }

  window.addEventListener("hashchange", () => { rota(); window.scrollTo(0, 0); });

  // Ao voltar para o app (ex.: depois do WhatsApp ou no dia seguinte), atualiza a tela,
  // a não ser que haja um formulário sendo preenchido.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    const preenchendo = tela.querySelector('form[data-form="cliente"], form[data-form="modelo"], form[data-form="pagamento"]:not([hidden])');
    if (!preenchendo) rota();
  });

  // ================= Eventos =================

  tela.addEventListener("click", (e) => {
    const alvo = e.target.closest("[data-acao]");
    if (!alvo) return;
    const acao = alvo.dataset.acao;
    const id = alvo.dataset.id;

    if (acao === "whats") {
      // Deixa o link abrir o WhatsApp e marca o cliente como AVISADO.
      const c = clientePorId(id);
      if (c) { c.aviso = "AVISADO"; salvar(); }
      setTimeout(rota, 400);
    } else if (acao === "abrir-pagamento" || acao === "fechar-pagamento") {
      const form = tela.querySelector(`form[data-form="pagamento"][data-id="${id}"]`);
      form.hidden = acao === "fechar-pagamento" ? true : !form.hidden;
      if (!form.hidden) form.querySelector('input[name="valor"]').focus();
    } else if (acao === "aviso") {
      clientePorId(id).aviso = alvo.dataset.valor;
      salvar();
      rota();
    } else if (acao === "excluir-pedir") {
      const c = clientePorId(tela.dataset.cliente);
      document.getElementById("area-excluir").innerHTML = `
        <div class="confirmar" role="alertdialog" aria-label="Confirmar exclusão">
          <p>Excluir ${esc(c.nome)}? Isso apaga o cadastro e todo o histórico de pagamentos. Não dá para desfazer.</p>
          <div class="botoes dois">
            <button type="button" class="botao" data-acao="excluir-cancelar">Cancelar</button>
            <button type="button" class="botao perigo" data-acao="excluir-confirmar">Sim, excluir</button>
          </div>
        </div>`;
    } else if (acao === "excluir-cancelar") {
      rota();
    } else if (acao === "excluir-confirmar") {
      const cid = tela.dataset.cliente;
      db.clientes = db.clientes.filter((c) => c.id !== cid);
      db.pagamentos = db.pagamentos.filter((p) => p.clienteId !== cid);
      salvar();
      ir("#/clientes");
      avisar("Cliente excluído com todo o histórico.");
    } else if (acao === "csv" || acao === "csv-todos") {
      const lista = acao === "csv" ? listaFiltrada() : R.filtrarClientes(clientesComSituacao(), { ordem: "nome" });
      baixarArquivo(`clientes-${R.hojeSP()}.csv`, R.gerarCsv(lista), "text/csv;charset=utf-8");
    } else if (acao === "restaurar") {
      const k = alvo.dataset.chave;
      db.modelos[k] = R.MODELOS_PADRAO[k];
      salvar();
      tela.querySelector(`textarea[data-previa-modelo="${k}"]`).value = db.modelos[k];
      atualizarPreviaModelo(k);
      avisar("Texto padrão restaurado.");
    } else if (acao === "backup") {
      const hoje = R.hojeSP();
      const copia = { ...db, ultimoBackup: hoje, app: "TH Digital - Gestão de Clientes" };
      baixarArquivo(`th-digital-backup-${hoje}.json`, JSON.stringify(copia, null, 2), "application/json").then((ok) => {
        if (!ok) return;
        db.ultimoBackup = hoje;
        salvar();
        rota();
        avisar("Backup gerado. Guarde o arquivo em local seguro.");
      });
    } else if (acao === "exemplos") {
      carregarExemplos();
      rota();
      avisar("3 clientes de exemplo carregados.");
    } else if (acao === "apagar-tudo") {
      if (confirm("Apagar TODOS os clientes, pagamentos e mensagens deste aparelho?") &&
          confirm("Tem certeza? Não dá para desfazer (a não ser com um backup).")) {
        db = dadosVazios();
        salvar();
        rota();
        avisar("Todos os dados foram apagados.");
      }
    }
  });

  tela.addEventListener("input", (e) => {
    const el = e.target;
    if (el.id === "busca") { filtros.busca = el.value; desenharLista(); }
    if (el.dataset.previaModelo) atualizarPreviaModelo(el.dataset.previaModelo);
  });

  tela.addEventListener("change", (e) => {
    const el = e.target;
    if (el.id === "f-situacao") { filtros.situacao = el.value; desenharLista(); }
    if (el.id === "f-tipo") { filtros.tipo = el.value; desenharLista(); }
    if (el.id === "f-ordem") { filtros.ordem = el.value; desenharLista(); }
    if (el.dataset.modelo) {
      // Página do cliente: troca o modelo da mensagem
      const c = R.comSituacao(clientePorId(el.dataset.modelo), R.hojeSP());
      const msg = R.mensagemPara(c, db.modelos[el.value]);
      tela.querySelector(`[data-previa="${c.id}"]`).textContent = msg.texto;
      tela.querySelector(`a[data-acao="whats"][data-id="${c.id}"]`).href = msg.url;
    }
    if (el.dataset.acao === "restaurar-backup" && el.files[0]) restaurarBackup(el.files[0]);
  });

  tela.addEventListener("submit", (e) => {
    e.preventDefault();
    const form = e.target;
    const dados = Object.fromEntries(new FormData(form));

    if (form.dataset.form === "cliente") {
      const { dados: ok, erros } = R.validarCliente(dados);
      form.querySelectorAll("[data-erro]").forEach((el) => (el.textContent = (erros || {})[el.dataset.erro] || ""));
      if (!ok) {
        form.querySelector(".erro:not(:empty)")?.scrollIntoView({ block: "center", behavior: "smooth" });
        return;
      }
      let id = form.dataset.id;
      if (id) Object.assign(clientePorId(id), ok);
      else {
        id = novoId();
        db.clientes.push({ id, ...ok, aviso: "NAO_AVISADO", criadoEm: new Date().toISOString() });
      }
      salvar();
      ir(`#/cliente/${id}`);
      avisar("Cliente salvo.");
    } else if (form.dataset.form === "pagamento") {
      const erro = form.querySelector("[data-erro-pagamento]");
      const valor = R.textoParaCentavos(dados.valor);
      if (!R.dataValida(dados.data)) return (erro.textContent = "Informe a data do pagamento.");
      if (dados.data > R.hojeSP()) return (erro.textContent = "A data não pode ser no futuro.");
      if (valor === null || valor <= 0) return (erro.textContent = "Informe um valor maior que zero.");
      const c = clientePorId(form.dataset.id);
      // Grava no histórico, atualiza a última renovação e volta o aviso para NAO_AVISADO.
      db.pagamentos.push({ id: novoId(), clienteId: c.id, valor, data: dados.data, tipo: c.tipo });
      c.ultimaRenovacao = dados.data;
      c.aviso = "NAO_AVISADO";
      salvar();
      rota();
      avisar("Pagamento registrado. Vencimento atualizado.");
    } else if (form.dataset.form === "modelo") {
      const k = form.dataset.chave;
      const texto = dados.texto.trim();
      if (texto.length < 5) return avisar("O texto está muito curto.");
      db.modelos[k] = texto;
      salvar();
      avisar("Mensagem salva.");
    }
  });

  function atualizarPreviaModelo(k) {
    const exemplo = JSON.parse(tela.dataset.exemplo || "{}");
    const texto = tela.querySelector(`textarea[data-previa-modelo="${k}"]`).value;
    document.getElementById(`previa-${k}`).textContent = R.preencherModelo(texto, exemplo);
  }

  // ================= Backup e exemplos =================

  function restaurarBackup(arquivo) {
    const leitor = new FileReader();
    leitor.onload = () => {
      let d;
      try { d = JSON.parse(leitor.result); } catch (e) { d = null; }
      const valido = d && Array.isArray(d.clientes) && Array.isArray(d.pagamentos) &&
        d.clientes.every((c) => c.id && c.nome && R.dataValida(c.ultimaRenovacao) && (c.tipo === "MENSAL" || c.tipo === "ANUAL"));
      if (!valido) return alert("Este arquivo não é um backup válido do TH Digital.");
      if (!confirm(`Restaurar ${d.clientes.length} cliente(s) e ${d.pagamentos.length} pagamento(s)? Os dados atuais deste aparelho serão substituídos.`)) return rota();
      db = { versao: 1, clientes: d.clientes, pagamentos: d.pagamentos, modelos: { ...R.MODELOS_PADRAO, ...(d.modelos || {}) }, ultimoBackup: d.ultimoBackup || null };
      salvar();
      ir("#/");
      avisar("Backup restaurado.");
    };
    leitor.readAsText(arquivo);
  }

  function carregarExemplos() {
    const hoje = R.hojeSP();
    // Ana: vencida há 4 dias · Bruno: vence em 2 dias · Carla: anual em dia
    const diasAtras = (n) => { const [a, m, d] = hoje.split("-").map(Number); return new Date(Date.UTC(a, m - 1, d - n)).toISOString().slice(0, 10); };
    const exemplos = [
      { nome: "Ana Exemplo", whatsapp: "11999990001", plano: "Básico", tipo: "MENSAL", valor: 4990, ultimaRenovacao: R.somarMeses(diasAtras(4), -1), indicadoPor: null },
      { nome: "Bruno Exemplo", whatsapp: "21999990002", plano: "Pro", tipo: "MENSAL", valor: 7990, ultimaRenovacao: R.somarMeses(diasAtras(-2), -1), indicadoPor: "Ana Exemplo" },
      { nome: "Carla Exemplo", whatsapp: "31999990003", plano: "Premium", tipo: "ANUAL", valor: 79900, ultimaRenovacao: R.somarMeses(hoje, -2), indicadoPor: null },
    ];
    for (const e of exemplos) {
      const id = novoId();
      db.clientes.push({ id, ...e, observacoes: "EXEMPLO - cliente de teste, pode apagar.", aviso: "NAO_AVISADO", criadoEm: new Date().toISOString() });
      db.pagamentos.push({ id: novoId(), clienteId: id, valor: e.valor, data: e.ultimaRenovacao, tipo: e.tipo });
    }
    salvar();
  }

  // ================= Início =================

  rota();

  // Funciona sem internet e como atalho na tela inicial.
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
