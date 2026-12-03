/**
 * galeria.js
 * - Adaptado para arquitetura SPA (window.initGaleria)
 * - Visualizador dinâmico em 2 modos: Grade do Álbum -> Modo Destaque com Filmstrip e fundo blur
 * - Sem innerHTML com dados externos (proteção contra XSS)
 */
window.initGaleria = function () {
    'use strict';

    const $ = (id) => document.getElementById(id);

    const container      = $('albunsContainer');
    const searchInput    = $('searchEvento');
    const filterAno      = $('filterAno');
    const statusEl       = $('galeriaStatus');

    // Elementos do Visualizador (<dialog>)
    const modalEl        = $('albumViewerModal');
    const viewerTitulo   = $('viewerTitulo');
    const viewerTipo     = $('viewerTipo');
    const viewerData     = $('viewerData');
    const viewerTotal    = $('viewerTotal');
    const viewerDesc     = $('viewerDescricao');
    const btnBackGrid    = $('viewerBackToGrid');
    const btnClose       = $('viewerClose');

    // Modo 1: Grade
    const gridView       = $('viewerGridView');
    const thumbsGrid     = $('viewerThumbsGrid');

    // Modo 2: Spotlight + Filmstrip
    const spotlightView  = $('viewerSpotlightView');
    const spotlightStage = $('spotlightStage');
    const spotlightBg    = $('spotlightBackdrop');
    const spotlightImg   = $('spotlightImg');
    const spotlightCount = $('spotlightCounter');
    const btnPrev        = $('spotlightPrev');
    const btnNext        = $('spotlightNext');
    const filmstripEl    = $('spotlightFilmstrip');

    if (!container || !searchInput || !filterAno) return;

    let todosAlbuns = [];
    let fotosAtuais = [];
    let fotoIdx     = 0;

    const PLACEHOLDER_CAPA = 'https://via.placeholder.com/800x600?text=Sem+Foto';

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

    function parseDataLocal(valor) {
        if (!valor) return null;
        const s = String(valor).trim();
        let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
        m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
        if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
        const d = new Date(s);
        return isNaN(d.getTime()) ? null : d;
    }

    function formatarDataBR(valor) {
        if (!valor) return '';
        if (typeof window.formatarData === 'function') return window.formatarData(valor);
        const d = parseDataLocal(valor);
        return d ? d.toLocaleDateString('pt-BR') : String(valor);
    }

    function extrairLinksValidos(raw) {
        if (!raw || typeof window.converterLinksDrive !== 'function') return [];
        return window.converterLinksDrive(String(raw)).filter(
            (url) => url && url.trim() !== '' && !url.includes('placeholder')
        );
    }

    /* =====================================================
       RENDERIZAÇÃO DOS CARDS DE ÁLBUNS
       ===================================================== */
    function mostrarCarregando() {
        const box = el('div', 'loading-spinner');
        box.appendChild(el('i', 'fas fa-spinner fa-spin', null, { 'aria-hidden': 'true' }));
        box.appendChild(el('p', null, 'Carregando álbuns...'));
        container.replaceChildren(box);
    }

    function mostrarVazio(mensagem, icone = 'fa-camera') {
        const box = el('div', 'no-albuns');
        box.appendChild(el('i', `fas ${icone}`, null, { 'aria-hidden': 'true' }));
        box.appendChild(el('p', null, mensagem));
        container.replaceChildren(box);
    }

    function criarCardAlbum(album) {
        const fotos = album._fotosArray || extrairLinksValidos(album.FOTOS || '');
        const capa = fotos[0] || PLACEHOLDER_CAPA;
        const total = fotos.length;

        const card = el('article', 'album-card', null, { tabindex: '0', role: 'button' });

        // Imagem de fundo
        const bg = el('div', 'album-bg');
        bg.style.backgroundImage = `url("${capa}")`;
        card.appendChild(bg);

        card.appendChild(el('div', 'album-overlay'));

        // Contador com ícone específico
        let icone = 'fa-images';
        if (album.ID === 'nossa-escola') icone = 'fa-school';
        else if (album.ID === 'nossa-estrutura') icone = 'fa-building';

        const contador = el('span', 'album-contador');
        contador.appendChild(el('i', `fas ${icone}`, null, { 'aria-hidden': 'true' }));
        contador.appendChild(document.createTextNode(` ${total} foto${total !== 1 ? 's' : ''}`));
        card.appendChild(contador);

        // Badge de tipo
        const tipoTexto = String(album.TIPO || 'Evento').trim();
        const badgeTipo = el('span', 'album-tipo', tipoTexto);
        if (album.ID === 'nossa-estrutura') badgeTipo.setAttribute('data-especial', 'ESTRUTURA');
        if (album.ID === 'nossa-escola')    badgeTipo.setAttribute('data-especial', 'ESCOLA');
        card.appendChild(badgeTipo);

        // Título e data
        const info = el('div', 'album-info');
        info.appendChild(el('h3', null, album.EVENTO || 'Álbum sem título'));

        const pData = el('p', 'album-data');
        pData.appendChild(el('i', 'far fa-calendar', null, { 'aria-hidden': 'true' }));
        pData.appendChild(document.createTextNode(' ' + formatarDataBR(album.INICIO)));
        info.appendChild(pData);
        card.appendChild(info);

        // Botão de ação
        const btn = el('button', 'album-btn', null, { type: 'button', title: 'Abrir álbum', 'aria-label': `Abrir álbum ${album.EVENTO}` });
        btn.appendChild(el('i', 'fas fa-expand-alt', null, { 'aria-hidden': 'true' }));
        card.appendChild(btn);

        const abrir = () => abrirVisualizadorAlbum(album, fotos);
        card.onclick = abrir;
        card.onkeydown = (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                abrir();
            }
        };

        return card;
    }

    function exibirAlbuns(lista) {
        if (!lista.length) {
            mostrarVazio('Nenhum álbum encontrado com esses filtros.', 'fa-search');
            if (statusEl) statusEl.textContent = 'Nenhum álbum encontrado.';
            return;
        }

        const frag = document.createDocumentFragment();
        lista.forEach((album) => frag.appendChild(criarCardAlbum(album)));
        container.replaceChildren(frag);

        if (statusEl) {
            statusEl.textContent = `${lista.length} ${lista.length === 1 ? 'álbum exibido' : 'álbuns exibidos'}.`;
        }
    }

    /* =====================================================
       VISUALIZADOR DINÂMICO (GRADE <-> SPOTLIGHT)
       ===================================================== */
    function alternarParaGrade() {
        gridView.hidden = false;
        spotlightView.hidden = true;
        btnBackGrid.hidden = true;
        modalEl.classList.remove('modo-spotlight');
    }

    function alternarParaSpotlight(idx) {
        if (!fotosAtuais.length) return;
        gridView.hidden = true;
        spotlightView.hidden = false;
        btnBackGrid.hidden = fotosAtuais.length <= 1;
        modalEl.classList.add('modo-spotlight');
        mostrarFotoSpotlight(idx);
    }

    function mostrarFotoSpotlight(idx) {
        fotoIdx = (idx + fotosAtuais.length) % fotosAtuais.length;
        const url = fotosAtuais[fotoIdx];

        spotlightImg.style.opacity = '0';
        setTimeout(() => {
            spotlightImg.src = url;
            spotlightImg.alt = `${viewerTitulo.textContent} - foto ${fotoIdx + 1}`;
            spotlightImg.style.opacity = '1';
        }, 110);

        if (spotlightBg) {
            spotlightBg.style.backgroundImage = `url("${url}")`;
        }

        if (spotlightCount) {
            spotlightCount.textContent = `${fotoIdx + 1} / ${fotosAtuais.length}`;
        }

        // Atualiza miniatura ativa na filmstrip e centraliza no scroll
        if (filmstripEl) {
            const itens = filmstripEl.querySelectorAll('.filmstrip-item');
            itens.forEach((item, i) => {
                const ativo = i === fotoIdx;
                item.classList.toggle('active', ativo);
                item.setAttribute('aria-selected', String(ativo));
                if (ativo) {
                    item.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                }
            });
        }
    }

    function abrirVisualizadorAlbum(album, fotos) {
        if (!fotos || !fotos.length || !modalEl) return;

        fotosAtuais = fotos;
        fotoIdx = 0;

        // Preenche cabeçalho
        viewerTitulo.textContent = album.EVENTO || 'Álbum de Fotos';
        viewerTipo.textContent   = String(album.TIPO || 'Evento').trim();
        viewerDesc.textContent   = album.DESCRICAO || '';
        viewerDesc.style.display = album.DESCRICAO ? 'block' : 'none';

        viewerData.replaceChildren(
            el('i', 'far fa-calendar', null, { 'aria-hidden': 'true' }),
            document.createTextNode(' ' + formatarDataBR(album.INICIO))
        );
        viewerTotal.replaceChildren(
            el('i', 'fas fa-images', null, { 'aria-hidden': 'true' }),
            document.createTextNode(` ${fotos.length} foto${fotos.length !== 1 ? 's' : ''}`)
        );

        // Monta Grade de Miniaturas (Modo 1)
        const fragGrid = document.createDocumentFragment();
        fotos.forEach((url, i) => {
            const tile = el('button', 'thumb-tile', null, {
                type: 'button',
                'aria-label': `Ampliar foto ${i + 1} de ${fotos.length}`
            });
            const img = el('img', null, null, {
                src: url,
                alt: `${album.EVENTO} - miniatura ${i + 1}`,
                loading: 'lazy'
            });
            tile.appendChild(img);
            tile.appendChild(el('span', 'thumb-index', String(i + 1)));
            tile.onclick = () => alternarParaSpotlight(i);
            fragGrid.appendChild(tile);
        });
        thumbsGrid.replaceChildren(fragGrid);

        // Monta Filmstrip (Modo 2)
        const fragStrip = document.createDocumentFragment();
        fotos.forEach((url, i) => {
            const btnStrip = el('button', 'filmstrip-item', null, {
                type: 'button',
                role: 'option',
                'aria-selected': i === 0 ? 'true' : 'false',
                'aria-label': `Ir para foto ${i + 1}`
            });
            btnStrip.appendChild(el('img', null, null, { src: url, alt: '' }));
            btnStrip.onclick = () => mostrarFotoSpotlight(i);
            fragStrip.appendChild(btnStrip);
        });
        filmstripEl.replaceChildren(fragStrip);

        const temVarias = fotos.length > 1;
        btnPrev.style.display = temVarias ? 'flex' : 'none';
        btnNext.style.display = temVarias ? 'flex' : 'none';

        // Se o álbum tiver só 1 foto, já abre direto no destaque; se tiver várias, abre na grade interativa
        if (fotos.length === 1) {
            alternarParaSpotlight(0);
        } else {
            alternarParaGrade();
        }

        if (typeof modalEl.showModal === 'function') modalEl.showModal();
        else modalEl.setAttribute('open', '');
    }

    function fecharVisualizador() {
        if (!modalEl) return;
        modalEl.classList.remove('modo-spotlight');
        if (typeof modalEl.close === 'function') modalEl.close();
        else modalEl.removeAttribute('open');
    }

    window.abrirAlbum = function (titulo, fotos, index = 0) {
        abrirVisualizadorAlbum({ EVENTO: titulo, TIPO: 'Galeria', INICIO: '' }, fotos);
        if (index > 0) alternarParaSpotlight(index);
    };

    if (btnBackGrid) btnBackGrid.onclick = alternarParaGrade;
    if (btnClose)    btnClose.onclick    = fecharVisualizador;
    if (btnPrev)     btnPrev.onclick     = () => mostrarFotoSpotlight(fotoIdx - 1);
    if (btnNext)     btnNext.onclick     = () => mostrarFotoSpotlight(fotoIdx + 1);

    if (modalEl) {
        modalEl.onclick = (e) => { if (e.target === modalEl) fecharVisualizador(); };
        modalEl.onkeydown = (e) => {
            if (spotlightView.hidden) return;
            if (e.key === 'ArrowLeft')  { e.preventDefault(); mostrarFotoSpotlight(fotoIdx - 1); }
            if (e.key === 'ArrowRight') { e.preventDefault(); mostrarFotoSpotlight(fotoIdx + 1); }
        };
    }

    // Suporte a swipe no palco de destaque
    if (spotlightStage) {
        let startX = 0;
        spotlightStage.ontouchstart = (e) => { startX = e.changedTouches[0].screenX; };
        spotlightStage.ontouchend = (e) => {
            const diff = e.changedTouches[0].screenX - startX;
            if (Math.abs(diff) < 50 || fotosAtuais.length <= 1) return;
            const cls = diff > 0 ? 'swipe-right' : 'swipe-left';
            spotlightImg.classList.add(cls);
            setTimeout(() => {
                mostrarFotoSpotlight(diff > 0 ? fotoIdx - 1 : fotoIdx + 1);
                spotlightImg.classList.remove(cls);
            }, 180);
        };
    }

    /* =====================================================
       FILTROS
       ===================================================== */
    function filtrarAlbuns() {
        let filtrados = [...todosAlbuns];
        const termo = searchInput.value.toLowerCase().trim();

        if (termo) {
            filtrados = filtrados.filter((ev) =>
                String(ev.EVENTO || '').toLowerCase().includes(termo) ||
                String(ev.DESCRICAO || '').toLowerCase().includes(termo) ||
                String(ev.TIPO || '').toLowerCase().includes(termo)
            );
        }

        if (filterAno.value !== 'all') {
            const anoSel = parseInt(filterAno.value, 10);
            filtrados = filtrados.filter((ev) => {
                const d = parseDataLocal(ev.INICIO);
                return d && d.getFullYear() === anoSel;
            });
        }

        exibirAlbuns(filtrados);
    }

    let debounceTimer = null;
    searchInput.oninput = () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(filtrarAlbuns, 250);
    };
    filterAno.onchange = filtrarAlbuns;

    /* =====================================================
       CARREGAMENTO DOS DADOS
       ===================================================== */
    async function carregarAlbuns() {
        mostrarCarregando();

        if (typeof window.fetchData !== 'function') {
            mostrarVazio('Serviço de dados indisponível no momento.', 'fa-exclamation-triangle');
            return;
        }

        try {
            const [eventos, escolaData, estruturaData] = await Promise.all([
                window.fetchData('EVENTOS', 'EVENTOS').catch(() => []),
                window.fetchData('FOTOS ESCOLA', 'FOTOS ESCOLA').catch(() => []),
                window.fetchData('FOTOS ESCOLA', 'FOTOS ESCOLA ESTRUTURA').catch(() => [])
            ]);

            const tiposProibidos = ['NORMAL', 'PROVAS', 'PROVA'];

            todosAlbuns = (eventos || [])
                .filter((ev) => {
                    const tipo = String(ev.TIPO || '').trim().toUpperCase();
                    if (!tipo || tiposProibidos.includes(tipo)) return false;
                    return extrairLinksValidos(ev.FOTOS || '').length > 0;
                })
                .sort((a, b) => {
                    const dA = parseDataLocal(a.INICIO) || new Date(0);
                    const dB = parseDataLocal(b.INICIO) || new Date(0);
                    return dB - dA;
                });

            const fotosEstrutura = [];
            (estruturaData || []).forEach((item) => {
                fotosEstrutura.push(...extrairLinksValidos(item.LINK || item.FOTOS || ''));
            });

            if (fotosEstrutura.length > 0) {
                todosAlbuns.unshift({
                    ID: 'nossa-estrutura',
                    EVENTO: 'Nossa Estrutura',
                    TIPO: 'ESTRUTURA',
                    INICIO: new Date().toISOString(),
                    DESCRICAO: 'Conheça as instalações da nossa escola',
                    _fotosArray: fotosEstrutura
                });
            }

            const fotosEscola = [];
            (escolaData || []).forEach((item) => {
                fotosEscola.push(...extrairLinksValidos(item.LINK || item.FOTOS || ''));
            });

            if (fotosEscola.length > 0) {
                todosAlbuns.unshift({
                    ID: 'nossa-escola',
                    EVENTO: 'Nossa Escola',
                    TIPO: 'ESCOLA',
                    INICIO: new Date().toISOString(),
                    DESCRICAO: 'Fotos da nossa escola e momentos especiais',
                    _fotosArray: fotosEscola
                });
            }

            if (!todosAlbuns.length) {
                mostrarVazio('Nenhum álbum de fotos disponível no momento.');
                return;
            }

            const anosUnicos = new Set();
            todosAlbuns.forEach((ev) => {
                const d = parseDataLocal(ev.INICIO);
                if (d) anosUnicos.add(d.getFullYear());
            });

            filterAno.replaceChildren(el('option', null, 'Todos os anos', { value: 'all' }));
            [...anosUnicos].sort((a, b) => b - a).forEach((ano) => {
                filterAno.appendChild(el('option', null, String(ano), { value: String(ano) }));
            });

            exibirAlbuns(todosAlbuns);
        } catch (error) {
            console.error('Galeria: erro ao carregar álbuns:', error);
            mostrarVazio('Erro ao carregar os álbuns. Tente novamente mais tarde.', 'fa-exclamation-triangle');
        }
    }

    carregarAlbuns();
};