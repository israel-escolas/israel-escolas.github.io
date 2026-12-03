/**
 * videos.js
 * - Adaptado para arquitetura SPA (window.initVideos)
 * - Carregamento leve do YouTube (Facade com thumbnail + autoplay ao clicar)
 * - Filtro instantâneo por texto e categoria + acordeão acessível de ficha técnica
 */
window.initVideos = function () {
    'use strict';

    const $ = (id) => document.getElementById(id);

    const searchInput    = $('searchVideos');
    const filterCat      = $('filterCategoriaVideo');
    const emptyState     = $('videosEmptyState');
    const statusEl       = $('videosStatus');
    const pageRoot       = document.querySelector('.videos-page');

    if (!pageRoot) return;

    function el(tag, classe, texto, atributos) {
        const n = document.createElement(tag);
        if (classe) n.className = classe;
        if (texto != null) n.textContent = texto;
        if (atributos) Object.keys(atributos).forEach((k) => n.setAttribute(k, atributos[k]));
        return n;
    }

    /* =====================================================
       1. PLAYERS DO YOUTUBE (FACADE LEVE)
       ===================================================== */
    function carregarIframeYouTube(playerEl, videoId, titulo) {
        const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
        let params = '?autoplay=1&rel=0&modestbranding=1&playsinline=1';
        if (isMobile) params += '&fs=0';

        const iframe = el('iframe', null, null, {
            src: `https://www.youtube.com/embed/${encodeURIComponent(videoId)}${params}`,
            title: titulo || 'Vídeo educativo do YouTube',
            allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
            allowfullscreen: '',
            webkitplaysinline: '',
            playsinline: ''
        });

        playerEl.replaceChildren(iframe);
    }

    function initPlayers() {
        const players = pageRoot.querySelectorAll('.youtube-player');

        players.forEach((player) => {
            const videoId = player.getAttribute('data-id');
            const titulo  = player.getAttribute('data-title') || 'Vídeo educativo';
            if (!videoId) return;

            const btn = el('button', 'yt-facade-btn', null, {
                type: 'button',
                'aria-label': `Assistir ao vídeo: ${titulo}`
            });

            const thumb = el('img', 'yt-facade-thumb', null, {
                src: `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`,
                alt: `Miniatura do vídeo ${titulo}`,
                loading: 'lazy'
            });

            const playBadge = el('span', 'yt-play-badge', null, { 'aria-hidden': 'true' });
            playBadge.appendChild(el('i', 'fas fa-play'));

            const label = el('span', 'yt-facade-label', 'Clique para assistir');

            btn.appendChild(thumb);
            btn.appendChild(playBadge);
            btn.appendChild(label);

            btn.onclick = () => carregarIframeYouTube(player, videoId, titulo);
            player.replaceChildren(btn);
        });
    }

    /* =====================================================
       2. EXPANDIR / RECOLHER FICHA TÉCNICA
       ===================================================== */
    function initToggles() {
        const buttons = pageRoot.querySelectorAll('.toggle-btn');

        buttons.forEach((btn) => {
            const targetId = btn.getAttribute('data-target');
            const target   = targetId ? $(targetId) : null;
            const textSpan = btn.querySelector('.toggle-text');
            if (!target) return;

            btn.onclick = () => {
                const aberto = btn.getAttribute('aria-expanded') === 'true';
                const proximoEstado = !aberto;

                btn.setAttribute('aria-expanded', String(proximoEstado));
                target.hidden = !proximoEstado;

                if (textSpan) {
                    textSpan.textContent = proximoEstado
                        ? 'Ocultar informações do vídeo'
                        : 'Mostrar informações do vídeo';
                }

                if (proximoEstado) {
                    target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
            };
        });
    }

    /* =====================================================
       3. BUSCA E FILTRO POR CATEGORIA
       ===================================================== */
    function filtrarVideos() {
        const cards = pageRoot.querySelectorAll('.video-card');
        const termo = (searchInput ? searchInput.value : '').trim().toLowerCase();
        const cat   = filterCat ? filterCat.value : 'all';

        let visiveis = 0;

        cards.forEach((card) => {
            const cardCat = card.getAttribute('data-categoria') || '';
            const textoCard = card.textContent.toLowerCase();

            const bateCat   = cat === 'all' || cardCat === cat;
            const bateTexto = !termo || textoCard.includes(termo);

            const mostrar = bateCat && bateTexto;
            card.hidden = !mostrar;
            if (mostrar) visiveis++;
        });

        if (emptyState) emptyState.hidden = visiveis > 0;
        if (statusEl) {
            statusEl.textContent = visiveis > 0
                ? `${visiveis} ${visiveis === 1 ? 'vídeo exibido' : 'vídeos exibidos'}.`
                : 'Nenhum vídeo encontrado.';
        }
    }

    if (searchInput) searchInput.oninput = filtrarVideos;
    if (filterCat)   filterCat.onchange = filtrarVideos;

    initPlayers();
    initToggles();
};