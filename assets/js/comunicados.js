/**
 * comunicados.js
 * - Adaptado para arquitetura SPA (window.initComunicados)
 * - Controla as abas (Comunicados / Notícias)
 * - Sem innerHTML com dados externos (evita XSS vindo da planilha)
 */
window.initComunicados = function () {
    'use strict';

    const $ = (id) => document.getElementById(id);

    // Abas
    const tabComunicados    = $('tabBtnComunicados');
    const tabNoticias       = $('tabBtnNoticias');
    const painelComunicados = $('painelComunicados');
    const painelNoticias    = $('painelNoticias');
    const badgeCountCom     = $('badgeCountComunicados');

    // Filtros e lista de comunicados
    const container         = $('comunicadosContainer');
    const buscaInput        = $('buscaComunicado');
    const filtroDest        = $('filtroDestinatario');
    const filtroUrg         = $('filtroUrgencia');
    const filtroStatus      = $('filtroStatus');
    const limparFiltrosBtn  = $('limparFiltros');
    const statusEl          = $('comunicadosStatus');

    if (!container || !filtroDest || !filtroUrg || !filtroStatus) return;

    let todosComunicados = [];

    /* =====================================================
       AUXILIARES DOM E DATA
       ===================================================== */
    function el(tag, classe, texto, atributos) {
        const n = document.createElement(tag);
        if (classe) n.className = classe;
        if (texto != null) n.textContent = texto;
        if (atributos) Object.keys(atributos).forEach((k) => n.setAttribute(k, atributos[k]));
        return n;
    }

    function hojeSemHora() {
        const d = new Date();
        return new Date(d.getFullYear(), d.getMonth(), d.getDate());
    }

    function converterData(dataString) {
        if (!dataString || String(dataString).trim() === '') return null;
        const s = String(dataString).trim();

        // dd/mm/aaaa
        let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
        if (m) {
            let ano = parseInt(m[3], 10);
            if (ano < 100) ano += 2000;
            return new Date(ano, parseInt(m[2], 10) - 1, parseInt(m[1], 10));
        }

        // yyyy-mm-dd (com ou sem hora ISO)
        m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (m) {
            return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
        }

        const d = new Date(s);
        return isNaN(d.getTime()) ? null : d;
    }

    function formatarDataBR(dataString) {
        if (!dataString || String(dataString).trim() === '') return 'Não informada';
        const d = converterData(dataString);
        if (!d) return String(dataString);
        return d.toLocaleDateString('pt-BR');
    }

    function estaExpirado(comunicado) {
        const validade = converterData(comunicado.VALIDADE);
        return Boolean(validade && validade < hojeSemHora());
    }

    /* =====================================================
       CONTROLE DE ABAS
       ===================================================== */
    function ativarAba(aba) {
        const isNoticias = aba === 'noticias';

        tabComunicados.classList.toggle('active', !isNoticias);
        tabComunicados.setAttribute('aria-selected', String(!isNoticias));
        painelComunicados.hidden = isNoticias;

        tabNoticias.classList.toggle('active', isNoticias);
        tabNoticias.setAttribute('aria-selected', String(isNoticias));
        painelNoticias.hidden = !isNoticias;
    }

    if (tabComunicados && tabNoticias) {
            tabComunicados.onclick = () => ativarAba('comunicados');
            tabNoticias.onclick    = () => ativarAba('noticias');

            const abaSolicitada = sessionStorage.getItem('mural_aba_inicial');
            if (abaSolicitada) {
                sessionStorage.removeItem('mural_aba_inicial'); // Limpa para não afetar próximos acessos
            }

            if (abaSolicitada === 'noticias' || window.location.hash.includes('news')) {
                ativarAba('noticias');
            } else {
                ativarAba('comunicados');
            }
    }

    /* =====================================================
       RENDERIZAÇÃO DOS COMUNICADOS
       ===================================================== */
    function mostrarCarregando() {
        const box = el('div', 'loading-box');
        box.appendChild(el('i', 'fas fa-spinner fa-spin', null, { 'aria-hidden': 'true' }));
        box.appendChild(el('p', null, 'Carregando comunicados...'));
        container.replaceChildren(box);
    }

    function mostrarSemComunicados() {
        const box = el('div', 'empty-box');
        box.appendChild(el('i', 'far fa-folder-open', null, { 'aria-hidden': 'true' }));
        box.appendChild(el('p', null, 'Nenhum comunicado encontrado com os filtros atuais.'));
        container.replaceChildren(box);
        if (statusEl) statusEl.textContent = 'Nenhum comunicado encontrado.';
    }

    function ordenarComunicados(lista, mostrandoTodos) {
        return [...lista].sort((a, b) => {
            if (mostrandoTodos) {
                const expA = estaExpirado(a);
                const expB = estaExpirado(b);
                if (!expA && expB) return -1;
                if (expA && !expB) return 1;
            }

            const urgA = String(a.URGENTE || '').trim().toUpperCase() === 'SIM';
            const urgB = String(b.URGENTE || '').trim().toUpperCase() === 'SIM';
            if (urgA && !urgB) return -1;
            if (!urgA && urgB) return 1;

            const dA = converterData(a.DATA) || new Date(0);
            const dB = converterData(b.DATA) || new Date(0);
            return dB - dA;
        });
    }

    function criarCardComunicado(com) {
        const urgente  = String(com.URGENTE || '').trim().toUpperCase() === 'SIM';
        const expirado = estaExpirado(com);

        const card = el('article', 'comunicado-card');
        if (urgente)  card.classList.add('urgente');
        if (expirado) card.classList.add('expirado');

        // Cabeçalho
        const header = el('div', 'comunicado-header');
        header.appendChild(el('h3', 'comunicado-titulo', com.TITULO || 'Sem título'));

        const meta = el('div', 'comunicado-meta');
        if (urgente) {
            const bUrg = el('span', 'comunicado-badge badge-urgente');
            bUrg.appendChild(el('i', 'fas fa-exclamation-circle', null, { 'aria-hidden': 'true' }));
            bUrg.appendChild(document.createTextNode(' Urgente'));
            meta.appendChild(bUrg);
        }

        meta.appendChild(el('span', 'comunicado-badge badge-destinatario', com.DESTINATARIO || 'TODOS'));
        meta.appendChild(el('span', 'comunicado-badge badge-data', `Publicado: ${formatarDataBR(com.DATA)}`));

        if (com.VALIDADE) {
            meta.appendChild(
                el('span', `comunicado-badge badge-validade${expirado ? ' expirado' : ''}`, `Válido até: ${formatarDataBR(com.VALIDADE)}`)
            );
        }

        header.appendChild(meta);
        card.appendChild(header);

        // Conteúdo (white-space: pre-line no CSS preserva as quebras de linha com segurança)
        card.appendChild(el('div', 'comunicado-conteudo', com.MENSAGEM || 'Sem conteúdo'));

        // Rodapé
        const footer = el('div', 'comunicado-footer');
        footer.appendChild(el('span', 'comunicado-id', `Comunicado #${com.ID || 'S/N'}`));

        const statusPill = el('span', `status-pill ${expirado ? 'expirado' : 'ativo'}`);
        statusPill.appendChild(el('i', expirado ? 'far fa-clock' : 'fas fa-check-circle', null, { 'aria-hidden': 'true' }));
        statusPill.appendChild(document.createTextNode(expirado ? ' Expirado' : ' Ativo'));
        footer.appendChild(statusPill);

        card.appendChild(footer);
        return card;
    }

    function exibirComunicados(lista) {
        if (!lista.length) {
            mostrarSemComunicados();
            return;
        }

        const ordenados = ordenarComunicados(lista, filtroStatus.value === 'all');
        const frag = document.createDocumentFragment();
        ordenados.forEach((c) => frag.appendChild(criarCardComunicado(c)));
        container.replaceChildren(frag);

        if (statusEl) {
            statusEl.textContent = `${ordenados.length} ${ordenados.length === 1 ? 'comunicado exibido' : 'comunicados exibidos'}.`;
        }
    }

    /* =====================================================
       FILTROS
       ===================================================== */
    function filtrarComunicados() {
        let filtrados = [...todosComunicados];
        const termo = (buscaInput ? buscaInput.value : '').trim().toLowerCase();

        if (termo) {
            filtrados = filtrados.filter((c) =>
                String(c.TITULO || '').toLowerCase().includes(termo) ||
                String(c.MENSAGEM || '').toLowerCase().includes(termo)
            );
        }

        if (filtroDest.value !== 'all') {
            filtrados = filtrados.filter((c) =>
                String(c.DESTINATARIO || 'TODOS').trim().toUpperCase() === filtroDest.value
            );
        }

        if (filtroUrg.value !== 'all') {
            filtrados = filtrados.filter((c) =>
                String(c.URGENTE || 'NÃO').trim().toUpperCase() === filtroUrg.value
            );
        }

        if (filtroStatus.value !== 'all') {
            filtrados = filtrados.filter((c) => {
                const exp = estaExpirado(c);
                return filtroStatus.value === 'expirado' ? exp : !exp;
            });
        }

        exibirComunicados(filtrados);
    }

    if (buscaInput) buscaInput.oninput = filtrarComunicados;
    filtroDest.onchange   = filtrarComunicados;
    filtroUrg.onchange    = filtrarComunicados;
    filtroStatus.onchange = filtrarComunicados;

    if (limparFiltrosBtn) {
        limparFiltrosBtn.onclick = () => {
            if (buscaInput) buscaInput.value = '';
            filtroDest.value   = 'all';
            filtroUrg.value    = 'all';
            filtroStatus.value = 'ativo';
            filtrarComunicados();
        };
    }

    /* =====================================================
       CARREGAMENTO INICIAL
       ===================================================== */
    async function init() {
        mostrarCarregando();

        if (typeof window.fetchData === 'function') {
            try {
                const dados = await window.fetchData('COMUNICADOS', 'COMUNICADOS');
                if (Array.isArray(dados)) todosComunicados = dados;
            } catch (erro) {
                console.warn('Comunicados: erro ao carregar planilha.', erro);
            }
        }

        // Atualiza contador da aba com total de comunicados ativos
        if (badgeCountCom) {
            const ativos = todosComunicados.filter((c) => !estaExpirado(c)).length;
            badgeCountCom.textContent = String(ativos);
        }

        filtrarComunicados();

        // Se o módulo de notícias estiver disponível no escopo global, inicializa também
        if (typeof window.initTodasNoticias === 'function') {
            window.initTodasNoticias();
        }
    }

    init();
};