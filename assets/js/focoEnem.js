/**
 * focoEnem.js
 * - Adaptado para arquitetura SPA (window.initFocoEnem)
 * - Contador regressivo com limpeza automática ao sair da página
 * - Acordeão acessível de conteúdos + gráficos SVG de inscritos por série
 * - Modal acessível de confirmação para links externos
 */
window.initFocoEnem = function () {
    'use strict';

    const $ = (id) => document.getElementById(id);

    const pageRoot      = document.querySelector('.enem-page');
    const contadorEl    = $('contadorEnemContainer');
    const gridStatsEl   = $('estatisticasGrid');
    const resumoStatsEl = $('resumoGeral');

    // Modal de confirmação de link externo
    const extDialog     = $('enemExternalDialog');
    const extDestino    = $('enemDialogDestino');
    const extCancelar   = $('enemDialogCancelar');
    const extConfirmar  = $('enemDialogConfirmar');

    if (!pageRoot) return;

    const SVG_NS = 'http://www.w3.org/2000/svg';

    function el(tag, classe, texto, atributos) {
        const n = document.createElement(tag);
        if (classe) n.className = classe;
        if (texto != null) n.textContent = texto;
        if (atributos) Object.keys(atributos).forEach((k) => n.setAttribute(k, atributos[k]));
        return n;
    }

    function svgEl(tag, atributos) {
        const n = document.createElementNS(SVG_NS, tag);
        if (atributos) Object.keys(atributos).forEach((k) => n.setAttribute(k, atributos[k]));
        return n;
    }

    /* =====================================================
       1. CONTADOR REGRESSIVO ENEM 2026 (08/11/2026 às 13h)
       ===================================================== */
    const DATA_PROVA = new Date('2026-11-08T13:00:00');
    let timerContador = null;

    function atualizarContador() {
        if (!contadorEl || !document.body.contains(contadorEl)) {
            if (timerContador) clearInterval(timerContador);
            return;
        }

        const diff = DATA_PROVA - new Date();
        if (diff <= 0) {
            contadorEl.replaceChildren(
                el('div', 'contador-status-msg', 'ENEM 2026 realizado!')
            );
            if (timerContador) clearInterval(timerContador);
            return;
        }

        const partes = [
            { valor: Math.floor(diff / 86400000), label: 'dias' },
            { valor: Math.floor((diff % 86400000) / 3600000), label: 'horas' },
            { valor: Math.floor((diff % 3600000) / 60000), label: 'min' },
            { valor: Math.floor((diff % 60000) / 1000), label: 'seg' }
        ];

        const wrap = el('div', 'contador-enem');
        partes.forEach((p) => {
            const item = el('div', 'contador-item');
            item.appendChild(el('span', 'contador-numero', String(p.valor).padStart(2, '0')));
            item.appendChild(el('span', 'contador-label', p.label));
            wrap.appendChild(item);
        });

        contadorEl.replaceChildren(wrap);
    }

    if (contadorEl) {
        atualizarContador();
        timerContador = setInterval(atualizarContador, 1000);
    }

    /* =====================================================
       2. ACORDEÃO DE CONTEÚDOS POR ÁREA
       ===================================================== */
    function initAcordeao() {
        const headers = pageRoot.querySelectorAll('.accordion-header');
        headers.forEach((btn) => {
            btn.onclick = () => {
                const aberto = btn.getAttribute('aria-expanded') === 'true';
                const proximo = !aberto;

                // Fecha todos os itens
                headers.forEach((h) => {
                    h.setAttribute('aria-expanded', 'false');
                    const content = h.nextElementSibling;
                    if (content) content.hidden = true;
                });

                // Abre o selecionado se estava fechado
                if (proximo) {
                    btn.setAttribute('aria-expanded', 'true');
                    const content = btn.nextElementSibling;
                    if (content) content.hidden = false;
                }
            };
        });
    }

    /* =====================================================
       3. ESTATÍSTICAS DE INSCRITOS (GRÁFICOS SVG)
       ===================================================== */
    const dadosSeries = [
        { nome: '1º Ano', icone: 'fa-star',   cor: '#1351b4', inscritos: 6,  total: 57, destaque: false },
        { nome: '2º Ano', icone: 'fa-medal',  cor: '#16a34a', inscritos: 26, total: 59, destaque: true  },
        { nome: '3º Ano', icone: 'fa-trophy', cor: '#7b2cbf', inscritos: 34, total: 37, destaque: false }
    ];

    function criarGraficoCircular(pct, cor) {
        const svg = svgEl('svg', { viewBox: '0 0 36 36', role: 'img', 'aria-label': `${pct}% inscritos` });
        const dPath = 'M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831';

        svg.appendChild(svgEl('path', {
            d: dPath,
            fill: 'none',
            stroke: '#e2e8f0',
            'stroke-width': '3'
        }));

        svg.appendChild(svgEl('path', {
            d: dPath,
            fill: 'none',
            stroke: cor,
            'stroke-width': '3',
            'stroke-dasharray': `${pct}, 100`
        }));

        const txt = svgEl('text', { x: '18', y: '20.5', 'text-anchor': 'middle', class: 'grafico-texto' });
        txt.textContent = `${pct}%`;
        svg.appendChild(txt);

        return svg;
    }

    function renderizarEstatisticas(series) {
        if (!gridStatsEl || !resumoStatsEl) return;

        const fragCards = document.createDocumentFragment();
        series.forEach((s) => {
            const pct = s.total > 0 ? Math.round((s.inscritos / s.total) * 100) : 0;
            const card = el('article', `estatistica-card${s.destaque ? ' destaque' : ''}`);

            const header = el('div', 'estatistica-header');
            const ic = el('i', `fas ${s.icone}`, null, { 'aria-hidden': 'true' });
            ic.style.color = s.cor;
            header.appendChild(ic);
            header.appendChild(el('h3', null, s.nome));
            card.appendChild(header);

            const grafWrap = el('div', 'grafico-container');
            const grafBox = el('div', 'grafico-circular');
            grafBox.appendChild(criarGraficoCircular(pct, s.cor));
            grafWrap.appendChild(grafBox);
            card.appendChild(grafWrap);

            const info = el('div', 'estatistica-info');
            const numRow = el('div', 'info-numero');
            const spanDest = el('span', 'numero-destaque', String(s.inscritos));
            spanDest.style.color = s.cor;
            numRow.appendChild(spanDest);
            numRow.appendChild(el('span', 'numero-total', ` / ${s.total}`));
            info.appendChild(numRow);
            info.appendChild(el('p', 'info-label', 'alunos inscritos'));
            card.appendChild(info);

            const barra = el('div', 'progresso-barra');
            const fill = el('div', 'progresso-preenchido');
            fill.style.width = `${pct}%`;
            fill.style.background = s.cor;
            barra.appendChild(fill);
            card.appendChild(barra);

            fragCards.appendChild(card);
        });
        gridStatsEl.replaceChildren(fragCards);

        // Resumo Geral
        const totalInscritos = series.reduce((acc, s) => acc + s.inscritos, 0);
        const totalAlunos    = series.reduce((acc, s) => acc + s.total, 0);
        const pctGeral       = totalAlunos > 0 ? Math.round((totalInscritos / totalAlunos) * 100) : 0;

        const itensResumo = [
            { icone: 'fa-users',         num: String(totalInscritos), label: 'Total de Inscritos' },
            { icone: 'fa-user-graduate', num: String(totalAlunos),    label: 'Total de Alunos' },
            { icone: 'fa-percentage',    num: `${pctGeral}%`,         label: 'Participação Geral' }
        ];

        const fragResumo = document.createDocumentFragment();
        itensResumo.forEach((it) => {
            const box = el('div', 'resumo-item');
            box.appendChild(el('i', `fas ${it.icone}`, null, { 'aria-hidden': 'true' }));
            const txtBox = el('div');
            txtBox.appendChild(el('span', 'resumo-numero', it.num));
            txtBox.appendChild(el('span', 'resumo-label', it.label));
            box.appendChild(txtBox);
            fragResumo.appendChild(box);
        });
        resumoStatsEl.replaceChildren(fragResumo);
    }

    /* =====================================================
       4. CONFIRMAÇÃO DE LINKS EXTERNOS
       ===================================================== */
    function initLinksExternos() {
        const links = pageRoot.querySelectorAll('a[data-site-nome]');
        links.forEach((link) => {
            link.onclick = (e) => {
                if (!extDialog || !extConfirmar || !extDestino) return;
                e.preventDefault();
                extDestino.textContent = link.getAttribute('data-site-nome') || 'um site externo';
                extConfirmar.href = link.href;

                if (typeof extDialog.showModal === 'function') extDialog.showModal();
                else extDialog.setAttribute('open', '');
            };
        });

        const fecharDialog = () => {
            if (!extDialog) return;
            if (typeof extDialog.close === 'function') extDialog.close();
            else extDialog.removeAttribute('open');
        };

        if (extCancelar)  extCancelar.onclick  = fecharDialog;
        if (extConfirmar) extConfirmar.onclick = fecharDialog;
        if (extDialog) {
            extDialog.onclick = (e) => { if (e.target === extDialog) fecharDialog(); };
        }
    }

    initAcordeao();
    renderizarEstatisticas(dadosSeries);
    initLinksExternos();

    window.atualizarDadosENEM = function (novosDados) {
        if (novosDados && Array.isArray(novosDados.series)) {
            renderizarEstatisticas(novosDados.series);
        }
    };
};