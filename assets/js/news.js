/**
 * todas-noticias.js
 * - Controla a aba "Notícias da Escola" dentro de pages/comunicados.html
 * - Lê da planilha ('NEWS', 'news') com fallback para 'assets/txt/news.json'
 * - Usa <dialog id="noticiaModal"> nativo com carrossel de fotos e navegação por teclado/swipe
 */
window.initTodasNoticias = function () {
    'use strict';

    const $ = (id) => document.getElementById(id);

    const galleryEl      = $('todasNoticiasContent');
    const searchInput    = $('searchTodasNoticias');
    const limparBtn      = $('limparFiltrosTodas');
    const countTotalEl   = $('countTodasNoticias');
    const countRecentesEl = $('countRecentes');

    // Elementos do Modal (<dialog id="noticiaModal">)
    const modalEl        = $('noticiaModal');
    const modalClose     = $('modalClose');
    const modalTrack     = $('modalCarouselTrack');
    const modalPrev      = $('modalPrev');
    const modalNext      = $('modalNext');
    const modalCounter   = $('modalCounter');
    const modalDots      = $('modalIndicators');
    const modalTitulo    = $('modalTitulo');
    const modalData      = $('modalData');
    const modalLegenda   = $('modalLegenda');
    const modalConteudo  = $('modalConteudo');
    const modalLink      = $('modalLink');

    if (!galleryEl) return;

    let todasNoticias = [];
    let fotosAtuais   = [];
    let slideAtual    = 0;

    const PLACEHOLDER_IMG = 'assets/img/LOGO.png';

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

    function parseData(valor) {
        if (!valor) return null;
        const s = String(valor).trim();

        // dd/mm/aaaa
        let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
        if (m) {
            let ano = parseInt(m[3], 10);
            if (ano < 100) ano += 2000;
            return new Date(ano, parseInt(m[2], 10) - 1, parseInt(m[1], 10));
        }

        // yyyy-mm-dd
        m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (m) {
            return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
        }

        const d = new Date(s);
        return isNaN(d.getTime()) ? null : d;
    }

    function formatarDataBR(valor) {
        if (!valor) return 'Data não informada';
        const d = parseData(valor);
        return d ? d.toLocaleDateString('pt-BR') : String(valor);
    }

    function extrairImagens(imagemRaw) {
        if (!imagemRaw || String(imagemRaw).trim() === '') return [PLACEHOLDER_IMG];

        if (typeof window.converterLinksDrive === 'function') {
            const convertidas = window.converterLinksDrive(String(imagemRaw));
            if (convertidas && convertidas.length > 0) return convertidas;
        }

        const urls = String(imagemRaw)
            .split(',')
            .map((u) => u.trim())
            .filter(Boolean);

        return urls.length ? urls : [PLACEHOLDER_IMG];
    }

    function ehRecente(dataValor) {
        const d = parseData(dataValor);
        if (!d) return false;
        const hoje = new Date();
        hoje.setHours(23, 59, 59, 999);
        const duasSemanasAtras = new Date();
        duasSemanasAtras.setDate(hoje.getDate() - 14);
        duasSemanasAtras.setHours(0, 0, 0, 0);
        return d >= duasSemanasAtras && d <= hoje;
    }

    /* =====================================================
       RENDERIZAÇÃO DA GALERIA
       ===================================================== */
    function mostrarCarregando() {
        const box = el('div', 'loading-box');
        box.style.gridColumn = '1 / -1';
        box.appendChild(el('i', 'fas fa-spinner fa-spin', null, { 'aria-hidden': 'true' }));
        box.appendChild(el('p', null, 'Carregando notícias...'));
        galleryEl.replaceChildren(box);
    }

    function criarCardNoticia(noticia) {
        const imagens = extrairImagens(noticia.imagem);
        const card = el('article', 'noticia-card', null, { tabindex: '0', role: 'button' });

        // Imagem de capa
        const imgBox = el('div', 'noticia-card-image');
        const img = el('img', null, null, {
            src: imagens[0],
            alt: noticia.titulo,
            loading: 'lazy'
        });
        img.onerror = () => { img.onerror = null; img.src = PLACEHOLDER_IMG; };
        imgBox.appendChild(img);
        card.appendChild(imgBox);

        // Corpo
        const body = el('div', 'noticia-card-body');
        body.appendChild(el('h3', null, noticia.titulo));
        body.appendChild(el('p', 'noticia-card-text', noticia.conteudo));

        // Metadados
        const meta = el('div', 'noticia-card-meta');

        const spanData = el('span');
        spanData.appendChild(el('i', 'far fa-calendar-alt', null, { 'aria-hidden': 'true' }));
        spanData.appendChild(document.createTextNode(' ' + formatarDataBR(noticia.data)));
        meta.appendChild(spanData);

        if (imagens.length > 1) {
            const spanFotos = el('span');
            spanFotos.appendChild(el('i', 'fas fa-images', null, { 'aria-hidden': 'true' }));
            spanFotos.appendChild(document.createTextNode(` ${imagens.length} fotos`));
            meta.appendChild(spanFotos);
        } else if (noticia.legenda) {
            const spanLeg = el('span');
            spanLeg.appendChild(el('i', 'fas fa-camera', null, { 'aria-hidden': 'true' }));
            spanLeg.appendChild(document.createTextNode(' ' + noticia.legenda));
            meta.appendChild(spanLeg);
        }

        body.appendChild(meta);
        card.appendChild(body);

        // Abertura do modal por clique ou Enter/Espaço
        const abrir = () => abrirModalNoticia(noticia, imagens);
        card.onclick = abrir;
        card.onkeydown = (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                abrir();
            }
        };

        return card;
    }

    function renderizarNoticias(lista) {
        if (!lista.length) {
            const vazio = el('div', 'empty-box');
            vazio.style.gridColumn = '1 / -1';
            vazio.appendChild(el('i', 'far fa-newspaper', null, { 'aria-hidden': 'true' }));
            vazio.appendChild(el('p', null, 'Nenhuma notícia encontrada.'));
            galleryEl.replaceChildren(vazio);
            return;
        }

        const frag = document.createDocumentFragment();
        lista.forEach((n) => frag.appendChild(criarCardNoticia(n)));
        galleryEl.replaceChildren(frag);
    }

    /* =====================================================
       BUSCA E CONTADORES
       ===================================================== */
    function atualizarContadores() {
        if (countTotalEl) countTotalEl.textContent = String(todasNoticias.length);
        if (countRecentesEl) {
            const recentes = todasNoticias.filter((n) => ehRecente(n.data)).length;
            countRecentesEl.textContent = String(recentes);
        }
    }

    function filtrarNoticias() {
        const termo = (searchInput ? searchInput.value : '').trim().toLowerCase();
        if (!termo) {
            renderizarNoticias(todasNoticias);
            return;
        }

        const filtradas = todasNoticias.filter((n) =>
            n.titulo.toLowerCase().includes(termo) ||
            n.conteudo.toLowerCase().includes(termo) ||
            n.legenda.toLowerCase().includes(termo)
        );
        renderizarNoticias(filtradas);
    }

    if (searchInput) searchInput.oninput = filtrarNoticias;
    if (limparBtn) {
        limparBtn.onclick = () => {
            if (searchInput) searchInput.value = '';
            renderizarNoticias(todasNoticias);
        };
    }

    /* =====================================================
       MODAL DE NOTÍCIA COM CARROSSEL
       ===================================================== */
    function atualizarSlideModal(idx) {
        if (!fotosAtuais.length) return;
        slideAtual = (idx + fotosAtuais.length) % fotosAtuais.length;

        if (modalTrack) {
            modalTrack.style.transform = `translateX(-${slideAtual * 100}%)`;
        }
        if (modalCounter) {
            modalCounter.textContent = `${slideAtual + 1} / ${fotosAtuais.length}`;
        }
        if (modalDots) {
            modalDots.querySelectorAll('.modal-carousel-indicator').forEach((dot, i) => {
                dot.classList.toggle('active', i === slideAtual);
            });
        }
    }

    function abrirModalNoticia(noticia, imagens) {
        if (!modalEl) return;

        fotosAtuais = imagens && imagens.length ? imagens : [PLACEHOLDER_IMG];
        slideAtual = 0;

        // Monta slides do carrossel
        if (modalTrack) {
            modalTrack.style.transform = 'translateX(0%)';
            const fragSlides = document.createDocumentFragment();
            fotosAtuais.forEach((url, i) => {
                const slide = el('div', 'modal-carousel-slide');
                const img = el('img', null, null, {
                    src: url,
                    alt: `${noticia.titulo} - foto ${i + 1}`
                });
                img.onerror = () => { img.onerror = null; img.src = PLACEHOLDER_IMG; };
                slide.appendChild(img);
                fragSlides.appendChild(slide);
            });
            modalTrack.replaceChildren(fragSlides);
        }

        // Indicadores (bolinhas)
        const temVarias = fotosAtuais.length > 1;
        if (modalDots) {
            modalDots.replaceChildren();
            if (temVarias) {
                fotosAtuais.forEach((_, i) => {
                    const dot = el('span', `modal-carousel-indicator${i === 0 ? ' active' : ''}`);
                    dot.onclick = () => atualizarSlideModal(i);
                    modalDots.appendChild(dot);
                });
            }
        }

        if (modalPrev)    modalPrev.style.display    = temVarias ? 'flex' : 'none';
        if (modalNext)    modalNext.style.display    = temVarias ? 'flex' : 'none';
        if (modalCounter) {
            modalCounter.style.display = temVarias ? 'block' : 'none';
            modalCounter.textContent   = `1 / ${fotosAtuais.length}`;
        }

        // Preenche textos
        if (modalTitulo)   modalTitulo.textContent   = noticia.titulo;
        if (modalConteudo) modalConteudo.textContent = noticia.conteudo;

        if (modalData) {
            modalData.replaceChildren(
                el('i', 'far fa-calendar-alt', null, { 'aria-hidden': 'true' }),
                document.createTextNode(' ' + formatarDataBR(noticia.data))
            );
        }

        if (modalLegenda) {
            if (noticia.legenda) {
                modalLegenda.style.display = 'inline-flex';
                modalLegenda.replaceChildren(
                    el('i', 'fas fa-camera', null, { 'aria-hidden': 'true' }),
                    document.createTextNode(' ' + noticia.legenda)
                );
            } else {
                modalLegenda.style.display = 'none';
            }
        }

        if (modalLink) {
            if (noticia.link && noticia.link.trim() !== '') {
                modalLink.href = noticia.link.trim();
                modalLink.style.display = 'inline-flex';
            } else {
                modalLink.style.display = 'none';
            }
        }

        if (typeof modalEl.showModal === 'function') modalEl.showModal();
        else modalEl.setAttribute('open', '');
    }

    function fecharModalNoticia() {
        if (!modalEl) return;
        if (typeof modalEl.close === 'function') modalEl.close();
        else modalEl.removeAttribute('open');
    }

    if (modalPrev)  modalPrev.onclick  = () => atualizarSlideModal(slideAtual - 1);
    if (modalNext)  modalNext.onclick  = () => atualizarSlideModal(slideAtual + 1);
    if (modalClose) modalClose.onclick = fecharModalNoticia;

    if (modalEl) {
        modalEl.onclick = (e) => { if (e.target === modalEl) fecharModalNoticia(); };
        modalEl.onkeydown = (e) => {
            if (e.key === 'ArrowLeft')  atualizarSlideModal(slideAtual - 1);
            if (e.key === 'ArrowRight') atualizarSlideModal(slideAtual + 1);
        };

        // Suporte a swipe no carrossel do modal
        let startX = 0;
        modalEl.ontouchstart = (e) => { startX = e.changedTouches[0].screenX; };
        modalEl.ontouchend = (e) => {
            const diff = e.changedTouches[0].screenX - startX;
            if (Math.abs(diff) < 50 || fotosAtuais.length <= 1) return;
            atualizarSlideModal(diff > 0 ? slideAtual - 1 : slideAtual + 1);
        };
    }

    /* =====================================================
       CARREGAMENTO DOS DADOS
       ===================================================== */
    async function carregarNoticias() {
        mostrarCarregando();
        let listaBruta = [];

        if (typeof window.fetchData === 'function') {
            try {
                const dados = await window.fetchData('NEWS', 'news');
                if (Array.isArray(dados)) listaBruta = dados;
            } catch (erro) {
                console.warn('Notícias: falha na planilha, tentando JSON local.', erro);
            }
        }

        // Fallback para JSON local se a planilha não retornar nada
        if (!listaBruta.length) {
            try {
                const resp = await fetch('assets/txt/news.json');
                if (resp.ok) {
                    const json = await resp.json();
                    if (Array.isArray(json.noticias)) listaBruta = json.noticias;
                }
            } catch (_) { /* ignora se não existir */ }
        }

        todasNoticias = listaBruta
            .filter((item) => item && item.titulo && String(item.titulo).trim() !== '')
            .map((item, idx) => ({
                id: item.id || idx + 1,
                titulo: String(item.titulo).trim(),
                conteudo: String(item.conteudo || 'Conteúdo não disponível').trim(),
                imagem: String(item.imagem || '').trim(),
                data: item.data || '',
                legenda: String(item.legenda || '').trim(),
                link: String(item.link || '').trim()
            }))
            .sort((a, b) => {
                const dA = parseData(a.data) || new Date(0);
                const dB = parseData(b.data) || new Date(0);
                return dB - dA;
            });

        atualizarContadores();
        renderizarNoticias(todasNoticias);
    }

    carregarNoticias();
};