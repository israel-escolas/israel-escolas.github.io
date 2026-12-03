/**
 * eventos.js
 * - Adaptado para arquitetura SPA (window.initEventos)
 * - Sem innerHTML com dados externos (evita XSS vindo da planilha)
 * - Usa <dialog> nativo para modal de detalhes e lightbox em tela cheia
 */
window.initEventos = function () {
    'use strict';

    const $ = (id) => document.getElementById(id);

    const container      = $('eventosContainer');
    const filterType     = $('filterType');
    const filterMonth    = $('filterMonth');
    const resetBtn       = $('resetFilters');
    const statusEl       = $('eventosStatus');

    // Modal de detalhes
    const modalEl        = $('modalEvento');
    const modalClose     = $('modalClose');
    const modalTitulo    = $('modalTitulo');
    const modalData      = $('modalData');
    const modalDescricao = $('modalDescricao');
    const badgeTipo      = $('modalTipoBadge');
    const galeriaEl      = document.querySelector('.eventos-page .modal-galeria');
    const galeriaImg     = $('galeriaImagem');
    const galeriaPrev    = $('galeriaPrev');
    const galeriaNext    = $('galeriaNext');
    const galeriaExpand  = $('galeriaExpand');
    const contadorFotos  = $('galeriaContador');

    // Lightbox
    const lightboxEl     = $('lightboxOverlay');
    const lightboxClose  = $('lightboxClose');
    const lightboxImg    = $('lightboxImg');
    const lightboxPrev   = $('lightboxPrev');
    const lightboxNext   = $('lightboxNext');
    const lightboxCount  = $('lightboxCounter');

    if (!container || !filterType || !filterMonth) return;

    let todosEventos = [];
    let fotosModal   = [];
    let indexFoto    = 0;
    let lightboxIdx  = 0;

    const PLACEHOLDER_CARD  = 'https://via.placeholder.com/400x300?text=Sem+Imagem';
    const PLACEHOLDER_MODAL = 'https://via.placeholder.com/800x500?text=Sem+Imagem';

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

    function textoPeriodo(inicioRaw, fimRaw) {
        const ini = typeof window.formatarData === 'function' ? window.formatarData(inicioRaw) : String(inicioRaw || '');
        const fim = fimRaw && typeof window.formatarData === 'function' ? window.formatarData(fimRaw) : String(fimRaw || '');
        return fim && fim !== ini ? `${ini} até ${fim}` : ini;
    }

    function normalizarChaveTipo(tipo) {
        return String(tipo || 'NORMAL')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toUpperCase()
            .trim()
            .replace(/[^A-Z0-9]+/g, '_');
    }

    /* =====================================================
       RENDERIZAÇÃO DOS CARDS
       ===================================================== */
    function mostrarCarregando() {
        const box = el('div', 'loading-spinner');
        box.appendChild(el('i', 'fas fa-spinner fa-spin', null, { 'aria-hidden': 'true' }));
        box.appendChild(el('p', null, 'Carregando eventos...'));
        container.replaceChildren(box);
    }

    function criarCardEvento(evento, idx) {
        const tipoTexto = String(evento.TIPO || 'Evento').trim();
        const tipoChave = normalizarChaveTipo(tipoTexto);
        const fotos = typeof window.converterLinksDrive === 'function'
            ? window.converterLinksDrive(evento.FOTOS || '')
            : [];
        const primeiraFoto = fotos[0] || PLACEHOLDER_CARD;

        const card = el('article', 'evento-card', null, { 'data-tipo': tipoChave });

        // Imagem + Tag
        const imgWrap = el('div', 'evento-imagem');
        const img = el('img', null, null, {
            src: primeiraFoto,
            alt: evento.EVENTO || 'Imagem do evento',
            loading: 'lazy'
        });
        img.onerror = () => { img.src = PLACEHOLDER_CARD; };
        imgWrap.appendChild(img);
        imgWrap.appendChild(el('span', 'evento-tipo', tipoTexto));
        card.appendChild(imgWrap);

        // Informações
        const info = el('div', 'evento-info');
        info.appendChild(el('h3', null, evento.EVENTO || 'Evento sem título'));

        const pData = el('p', 'evento-data');
        pData.appendChild(el('i', 'far fa-calendar', null, { 'aria-hidden': 'true' }));
        pData.appendChild(document.createTextNode(' ' + textoPeriodo(evento.INICIO, evento.FIM)));
        info.appendChild(pData);

        info.appendChild(el('p', 'evento-descricao', evento.DESCRICAO || 'Sem descrição'));

        const btn = el('button', 'btn-ver-mais', null, { type: 'button' });
        btn.appendChild(document.createTextNode('Ver detalhes '));
        btn.appendChild(el('i', 'fas fa-arrow-right', null, { 'aria-hidden': 'true' }));
        btn.onclick = () => abrirModalEvento(evento.ID != null ? evento.ID : idx);
        info.appendChild(btn);

        card.appendChild(info);
        return card;
    }

    function exibirEventos(lista) {
        if (!lista.length) {
            container.replaceChildren(el('p', 'no-events', 'Nenhum evento encontrado com esses filtros.'));
            if (statusEl) statusEl.textContent = 'Nenhum evento encontrado.';
            return;
        }

        const frag = document.createDocumentFragment();
        lista.forEach((ev, idx) => frag.appendChild(criarCardEvento(ev, idx)));
        container.replaceChildren(frag);

        if (statusEl) {
            statusEl.textContent = `${lista.length} ${lista.length === 1 ? 'evento exibido' : 'eventos exibidos'}.`;
        }
    }

    /* =====================================================
       FILTROS
       ===================================================== */
    function preencherSelectTipos(eventos) {
        const tiposMap = new Map();
        eventos.forEach((ev) => {
            const t = String(ev.TIPO || '').trim();
            if (t && !tiposMap.has(t.toUpperCase())) {
                tiposMap.set(t.toUpperCase(), t);
            }
        });

        filterType.replaceChildren(el('option', null, 'Todos os tipos', { value: 'all' }));
        tiposMap.forEach((label, key) => {
            filterType.appendChild(el('option', null, label, { value: key }));
        });
    }

    function filtrarEventos() {
        let filtrados = [...todosEventos];

        if (filterType.value !== 'all') {
            filtrados = filtrados.filter((e) => String(e.TIPO || '').trim().toUpperCase() === filterType.value);
        }

        if (filterMonth.value) {
            const [ano, mes] = filterMonth.value.split('-').map(Number);
            filtrados = filtrados.filter((e) => {
                const d = parseDataLocal(e.INICIO);
                return d && d.getFullYear() === ano && (d.getMonth() + 1) === mes;
            });
        }

        exibirEventos(filtrados);
    }

    filterType.onchange = filtrarEventos;
    filterMonth.onchange = filtrarEventos;
    if (resetBtn) {
        resetBtn.onclick = () => {
            filterType.value = 'all';
            filterMonth.value = '';
            exibirEventos(todosEventos);
        };
    }

    /* =====================================================
       MODAL DE DETALHES
       ===================================================== */
    function atualizarImagemModal() {
        const url = fotosModal[indexFoto] || PLACEHOLDER_MODAL;
        galeriaImg.style.opacity = '0';
        setTimeout(() => {
            galeriaImg.src = url;
            galeriaImg.style.opacity = '1';
        }, 120);

        if (fotosModal.length > 1) {
            contadorFotos.textContent = `${indexFoto + 1} / ${fotosModal.length}`;
            contadorFotos.style.display = 'block';
        } else {
            contadorFotos.style.display = 'none';
        }
    }

    function abrirModalEvento(id) {
        const evento = todosEventos.find((e, idx) => (e.ID != null ? e.ID == id : idx == id));
        if (!evento || !modalEl) return;

        const tipoTexto = String(evento.TIPO || 'Evento').trim();
        modalEl.setAttribute('data-tipo', normalizarChaveTipo(tipoTexto));
        badgeTipo.textContent = tipoTexto;
        modalTitulo.textContent = evento.EVENTO || 'Evento';
        modalDescricao.textContent = evento.DESCRICAO || 'Sem descrição';

        modalData.replaceChildren(
            el('i', 'far fa-calendar', null, { 'aria-hidden': 'true' }),
            document.createTextNode(' ' + textoPeriodo(evento.INICIO, evento.FIM))
        );

        fotosModal = typeof window.converterLinksDrive === 'function'
            ? window.converterLinksDrive(evento.FOTOS || '')
            : [];
        indexFoto = 0;
        atualizarImagemModal();

        const temVarias = fotosModal.length > 1;
        galeriaPrev.style.display = temVarias ? 'flex' : 'none';
        galeriaNext.style.display = temVarias ? 'flex' : 'none';
        galeriaExpand.style.display = fotosModal.length > 0 ? 'flex' : 'none';

        if (typeof modalEl.showModal === 'function') modalEl.showModal();
        else modalEl.setAttribute('open', '');
    }

    function fecharModal() {
        if (!modalEl) return;
        if (typeof modalEl.close === 'function') modalEl.close();
        else modalEl.removeAttribute('open');
    }

    window.abrirModalEvento = abrirModalEvento;

    if (galeriaNext) {
        galeriaNext.onclick = () => {
            if (!fotosModal.length) return;
            indexFoto = (indexFoto + 1) % fotosModal.length;
            atualizarImagemModal();
        };
    }

    if (galeriaPrev) {
        galeriaPrev.onclick = () => {
            if (!fotosModal.length) return;
            indexFoto = (indexFoto - 1 + fotosModal.length) % fotosModal.length;
            atualizarImagemModal();
        };
    }

    if (modalClose) modalClose.onclick = fecharModal;
    if (modalEl) {
        modalEl.onclick = (e) => { if (e.target === modalEl) fecharModal(); };
        modalEl.onkeydown = (e) => {
            if (lightboxEl && lightboxEl.open) return;
            if (e.key === 'ArrowRight') galeriaNext.click();
            if (e.key === 'ArrowLeft') galeriaPrev.click();
        };
    }

    /* =====================================================
       LIGHTBOX EM TELA CHEIA
       ===================================================== */
    function atualizarFotoLightbox() {
        lightboxImg.style.opacity = '0';
        setTimeout(() => {
            lightboxImg.src = fotosModal[lightboxIdx];
            lightboxImg.style.opacity = '1';
        }, 120);

        if (fotosModal.length > 1) {
            lightboxCount.textContent = `${lightboxIdx + 1} / ${fotosModal.length}`;
        }
    }

    function abrirLightbox(idx) {
        if (!fotosModal.length || !lightboxEl) return;
        lightboxIdx = idx;
        lightboxImg.src = fotosModal[lightboxIdx];

        const temVarias = fotosModal.length > 1;
        lightboxCount.style.display = temVarias ? 'block' : 'none';
        lightboxPrev.style.display  = temVarias ? 'flex' : 'none';
        lightboxNext.style.display  = temVarias ? 'flex' : 'none';
        if (temVarias) lightboxCount.textContent = `${lightboxIdx + 1} / ${fotosModal.length}`;

        if (typeof lightboxEl.showModal === 'function') lightboxEl.showModal();
        else lightboxEl.setAttribute('open', '');
    }

    function fecharLightbox() {
        if (!lightboxEl) return;
        if (typeof lightboxEl.close === 'function') lightboxEl.close();
        else lightboxEl.removeAttribute('open');
    }

    if (galeriaExpand) {
        galeriaExpand.onclick = (e) => {
            e.stopPropagation();
            abrirLightbox(indexFoto);
        };
    }

    if (lightboxClose) lightboxClose.onclick = fecharLightbox;
    if (lightboxEl) {
        lightboxEl.onclick = (e) => { if (e.target === lightboxEl) fecharLightbox(); };
        lightboxEl.onkeydown = (e) => {
            if (e.key === 'ArrowRight') lightboxNext.click();
            if (e.key === 'ArrowLeft') lightboxPrev.click();
        };
    }

    if (lightboxNext) {
        lightboxNext.onclick = () => {
            if (!fotosModal.length) return;
            lightboxIdx = (lightboxIdx + 1) % fotosModal.length;
            atualizarFotoLightbox();
        };
    }

    if (lightboxPrev) {
        lightboxPrev.onclick = () => {
            if (!fotosModal.length) return;
            lightboxIdx = (lightboxIdx - 1 + fotosModal.length) % fotosModal.length;
            atualizarFotoLightbox();
        };
    }

    /* =====================================================
       SUPORTE A TOUCH / SWIPE
       ===================================================== */
    function bindSwipe(elemento, onLeft, onRight, imgAlvo) {
        if (!elemento) return;
        let startX = 0;
        elemento.ontouchstart = (e) => { startX = e.changedTouches[0].screenX; };
        elemento.ontouchend = (e) => {
            const diff = e.changedTouches[0].screenX - startX;
            if (Math.abs(diff) < 50 || fotosModal.length <= 1) return;
            const cls = diff > 0 ? 'swipe-right' : 'swipe-left';
            imgAlvo.classList.add(cls);
            setTimeout(() => {
                if (diff > 0) onRight();
                else onLeft();
                imgAlvo.classList.remove(cls);
            }, 180);
        };
    }

    bindSwipe(galeriaEl, () => galeriaNext.click(), () => galeriaPrev.click(), galeriaImg);
    bindSwipe(lightboxEl, () => lightboxNext.click(), () => lightboxPrev.click(), lightboxImg);

    /* =====================================================
       INICIALIZAÇÃO
       ===================================================== */
    async function carregarEventos() {
        mostrarCarregando();

        let remotos = [];
        if (typeof window.fetchData === 'function') {
            try {
                const r = await window.fetchData('EVENTOS', 'EVENTOS');
                if (Array.isArray(r)) remotos = r;
            } catch (err) {
                console.warn('Eventos: falha ao buscar planilha EVENTOS.', err);
            }
        }

        todosEventos = remotos.sort((a, b) => {
            const dA = parseDataLocal(a.INICIO) || new Date(0);
            const dB = parseDataLocal(b.INICIO) || new Date(0);
            return dB - dA;
        });

        if (!todosEventos.length) {
            container.replaceChildren(el('p', 'no-events', 'Nenhum evento cadastrado.'));
            return;
        }

        preencherSelectTipos(todosEventos);
        exibirEventos(todosEventos);
    }

    carregarEventos();
};