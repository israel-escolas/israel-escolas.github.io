window.initHome = function () {
    'use strict';

    /* =====================================================
       1. SLIDER DE DESTAQUES
       ===================================================== */
    const slider = document.getElementById('slider');
    if (slider) {
        const track  = slider.querySelector('.slider-track');
        const slides = Array.from(slider.querySelectorAll('.slide'));
        const dotsEl = slider.querySelector('.slider-dots');
        const prev   = slider.querySelector('.prev');
        const next   = slider.querySelector('.next');

        const INTERVALO = 5000;
        const reduzMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let atual = 0;
        let timer = null;

        if (dotsEl) dotsEl.replaceChildren();
        const dots = slides.map((_, i) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.setAttribute('role', 'tab');
            b.setAttribute('aria-label', `Ir para o slide ${i + 1}`);
            b.addEventListener('click', () => { ir(i); reiniciar(); });
            if (dotsEl) dotsEl.appendChild(b);
            return b;
        });

        function ir(i) {
            if (!slides.length || !track) return;
            atual = (i + slides.length) % slides.length;
            track.style.transform = `translateX(-${atual * 100}%)`;
            dots.forEach((d, n) => d.setAttribute('aria-selected', n === atual ? 'true' : 'false'));
            slides.forEach((s, n) => {
                s.setAttribute('aria-hidden', n === atual ? 'false' : 'true');
                s.querySelectorAll('a').forEach((a) => { a.tabIndex = n === atual ? 0 : -1; });
            });
        }

        function iniciar() {
            if (reduzMovimento || slides.length <= 1) return;
            parar();
            timer = setInterval(() => {
                if (!document.body.contains(slider)) { parar(); return; }
                ir(atual + 1);
            }, INTERVALO);
        }
        function parar()     { clearInterval(timer); timer = null; }
        function reiniciar() { parar(); iniciar(); }

        if (prev) prev.onclick = () => { ir(atual - 1); reiniciar(); };
        if (next) next.onclick = () => { ir(atual + 1); reiniciar(); };

        slider.onmouseenter = parar;
        slider.onmouseleave = iniciar;

        ir(0);
        iniciar();
    }

    /* =====================================================
       2. NOTÍCIAS NOS 4 CARDS + MODAL SEM CORTES
       ===================================================== */
    const newsGrid      = document.getElementById('homeNewsGrid');
    const modalEl       = document.getElementById('homeNoticiaModal');
    const modalClose    = document.getElementById('homeModalClose');
    const modalCarousel = modalEl ? modalEl.querySelector('.home-modal-carousel') : null;
    const modalTrack    = document.getElementById('homeModalTrack');
    const modalPrev     = document.getElementById('homeModalPrev');
    const modalNext     = document.getElementById('homeModalNext');
    const modalCounter  = document.getElementById('homeModalCounter');
    const modalThumbs   = document.getElementById('homeModalThumbs');
    const modalExpand   = document.getElementById('homeModalExpand');
    const modalTitulo   = document.getElementById('homeModalTitulo');
    const modalData     = document.getElementById('homeModalData');
    const modalLegenda  = document.getElementById('homeModalLegenda');
    const modalConteudo = document.getElementById('homeModalConteudo');
    const modalLink     = document.getElementById('homeModalLink');
    const modalVerTodas = document.getElementById('homeModalVerTodas');

    if (!newsGrid) return;

    const FALLBACK_IMG = '/assets/img/Escola_Entrada.jpg';
    let fotosAtuais = [];
    let slideModalAtual = 0;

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

        let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
        if (m) {
            let ano = parseInt(m[3], 10);
            if (ano < 100) ano += 2000;
            return new Date(ano, parseInt(m[2], 10) - 1, parseInt(m[1], 10));
        }

        m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (m) {
            return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
        }

        const d = new Date(s);
        return isNaN(d.getTime()) ? null : d;
    }

    function formatarDataExtenso(valor) {
        const d = parseData(valor);
        if (!d) return valor ? String(valor) : '';
        return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
    }

    function formatarDataISO(valor) {
        const d = parseData(valor);
        if (!d) return '';
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function extrairImagens(imagemRaw) {
        if (!imagemRaw || String(imagemRaw).trim() === '') return [FALLBACK_IMG];

        if (typeof window.converterLinksDrive === 'function') {
            const convertidas = window.converterLinksDrive(String(imagemRaw));
            if (convertidas && convertidas.length > 0) return convertidas;
        }

        const urls = String(imagemRaw)
            .split(',')
            .map((u) => u.trim())
            .filter(Boolean);

        return urls.length ? urls : [FALLBACK_IMG];
    }

    function resumirTexto(texto, max = 105) {
        const limpo = String(texto || '').trim();
        return limpo.length <= max ? limpo : limpo.slice(0, max).trim() + '...';
    }

    /* ---------- Tela cheia da imagem ---------- */
    function alternarTelaCheia(forcarFechar = false) {
        if (!modalCarousel) return;
        const ativo = forcarFechar ? false : !modalCarousel.classList.contains('fullscreen');
        modalCarousel.classList.toggle('fullscreen', ativo);

        if (modalExpand) {
            const icone = modalExpand.querySelector('i');
            if (icone) icone.className = ativo ? 'fas fa-compress' : 'fas fa-expand';
            modalExpand.setAttribute('aria-label', ativo ? 'Sair da tela cheia' : 'Ampliar foto em tela cheia');
        }
    }

    /* ---------- Controle do Modal ---------- */
    function atualizarSlideModal(idx) {
        if (!fotosAtuais.length) return;
        slideModalAtual = (idx + fotosAtuais.length) % fotosAtuais.length;

        if (modalTrack) modalTrack.style.transform = `translateX(-${slideModalAtual * 100}%)`;
        if (modalCounter) modalCounter.textContent = `${slideModalAtual + 1} / ${fotosAtuais.length}`;
        if (modalThumbs) {
            modalThumbs.querySelectorAll('.home-modal-thumb').forEach((thumb, i) => {
                const ativo = i === slideModalAtual;
                thumb.classList.toggle('active', ativo);
                if (ativo) thumb.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
            });
        }
    }

    function fecharModalNoticia() {
        alternarTelaCheia(true);
        if (!modalEl) return;
        if (typeof modalEl.close === 'function') modalEl.close();
        else modalEl.removeAttribute('open');
    }

    function abrirModalNoticia(noticia) {
        if (!modalEl) return;

        alternarTelaCheia(true);
        fotosAtuais = extrairImagens(noticia.imagem);
        slideModalAtual = 0;

        if (modalTrack) {
            modalTrack.style.transform = 'translateX(0%)';
            const frag = document.createDocumentFragment();
            fotosAtuais.forEach((url, i) => {
                const slide = el('div', 'home-modal-slide');
                const img = el('img', null, null, {
                    src: url,
                    alt: `${noticia.titulo} - foto ${i + 1}`,
                    title: 'Clique para ampliar'
                });
                img.onerror = () => { img.onerror = null; img.src = FALLBACK_IMG; };
                img.onclick = () => alternarTelaCheia();
                slide.appendChild(img);
                frag.appendChild(slide);
            });
            modalTrack.replaceChildren(frag);
        }

        const temVarias = fotosAtuais.length > 1;
        if (modalThumbs) {
            modalThumbs.replaceChildren();
            if (temVarias) {
                const fragThumbs = document.createDocumentFragment();
                fotosAtuais.forEach((url, i) => {
                    const btn = el('button', `home-modal-thumb${i === 0 ? ' active' : ''}`, null, {
                        type: 'button',
                        'aria-label': `Ver foto ${i + 1}`
                    });
                    const tImg = el('img', null, null, { src: url, alt: '' });
                    tImg.onerror = () => { tImg.onerror = null; tImg.src = FALLBACK_IMG; };
                    btn.appendChild(tImg);
                    btn.onclick = () => atualizarSlideModal(i);
                    fragThumbs.appendChild(btn);
                });
                modalThumbs.replaceChildren(fragThumbs);
            }
        }

        if (modalPrev)    modalPrev.style.display    = temVarias ? 'flex' : 'none';
        if (modalNext)    modalNext.style.display    = temVarias ? 'flex' : 'none';
        if (modalCounter) {
            modalCounter.style.display = temVarias ? 'block' : 'none';
            modalCounter.textContent   = `1 / ${fotosAtuais.length}`;
        }

        if (modalTitulo)   modalTitulo.textContent   = noticia.titulo;
        if (modalConteudo) modalConteudo.textContent = noticia.conteudo || 'Conteúdo não disponível.';

        const dataFmt = formatarDataExtenso(noticia.data);
        if (modalData) {
            modalData.replaceChildren(
                el('i', 'far fa-calendar-alt', null, { 'aria-hidden': 'true' }),
                document.createTextNode(' ' + (dataFmt || 'Data não informada'))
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
            if (noticia.link) {
                modalLink.href = noticia.link;
                modalLink.style.display = 'inline-flex';
            } else {
                modalLink.style.display = 'none';
            }
        }

        if (typeof modalEl.showModal === 'function') modalEl.showModal();
        else modalEl.setAttribute('open', '');
    }

    if (modalPrev)     modalPrev.onclick     = () => atualizarSlideModal(slideModalAtual - 1);
    if (modalNext)     modalNext.onclick     = () => atualizarSlideModal(slideModalAtual + 1);
    if (modalExpand)   modalExpand.onclick   = () => alternarTelaCheia();
    if (modalClose)    modalClose.onclick    = fecharModalNoticia;
    if (modalVerTodas) modalVerTodas.onclick = fecharModalNoticia;

    if (modalEl) {
        modalEl.onclick = (e) => { if (e.target === modalEl) fecharModalNoticia(); };
        modalEl.onkeydown = (e) => {
            if (e.key === 'ArrowLeft')  atualizarSlideModal(slideModalAtual - 1);
            if (e.key === 'ArrowRight') atualizarSlideModal(slideModalAtual + 1);
            if (e.key === 'Escape' && modalCarousel && modalCarousel.classList.contains('fullscreen')) {
                e.preventDefault();
                alternarTelaCheia(true);
            }
        };

        let touchStartX = 0;
        modalEl.ontouchstart = (e) => { touchStartX = e.changedTouches[0].screenX; };
        modalEl.ontouchend = (e) => {
            const diff = e.changedTouches[0].screenX - touchStartX;
            if (Math.abs(diff) < 50 || fotosAtuais.length <= 1) return;
            atualizarSlideModal(diff > 0 ? slideModalAtual - 1 : slideModalAtual + 1);
        };
    }

    /* ---------- Busca na Planilha / JSON ---------- */
    async function buscarNoticias() {
        if (typeof window.fetchData === 'function') {
            for (const aba of ['news', 'NEWS']) {
                try {
                    const dados = await window.fetchData('NEWS', aba);
                    if (Array.isArray(dados) && dados.length > 0) return dados;
                } catch (_) { /* tenta próxima opção */ }
            }
        }

        try {
            const resp = await fetch('assets/txt/news.json');
            if (resp.ok) {
                const json = await resp.json();
                if (Array.isArray(json.noticias)) return json.noticias;
            }
        } catch (_) { /* ignora */ }

        return [];
    }

    /* ---------- Preenche os 4 Cards Originais ---------- */
    async function preencherCardsNoticias() {
        const listaBruta = await buscarNoticias();

        const noticias = listaBruta
            .filter((item) => item && item.titulo && String(item.titulo).trim() !== '')
            .map((item) => ({
                titulo:   String(item.titulo).trim(),
                conteudo: String(item.conteudo || '').trim(),
                imagem:   String(item.imagem || '').trim(),
                data:     item.data || '',
                legenda:  String(item.legenda || '').trim(),
                link:     String(item.link || '').trim()
            }))
            .sort((a, b) => (parseData(b.data) || 0) - (parseData(a.data) || 0))
            .slice(0, 4);

        const cards = Array.from(newsGrid.querySelectorAll('.news-card'));

        if (!noticias.length) {
            cards.forEach((card, i) => {
                if (i > 0) { card.style.display = 'none'; return; }
                const timeEl = card.querySelector('time');
                const h3El   = card.querySelector('h3');
                const pEl    = card.querySelector('p');
                if (timeEl) timeEl.textContent = '';
                if (h3El)   h3El.textContent   = 'Nenhuma notícia publicada';
                if (pEl)    pEl.textContent    = 'Em breve teremos novidades da escola.';
            });
            return;
        }

        cards.forEach((card, idx) => {
            const noticia = noticias[idx];
            if (!noticia) {
                card.style.display = 'none';
                return;
            }

            card.style.display = '';
            card.removeAttribute('data-page');
            card.removeAttribute('data-tab');
            card.href = '#';

            card.onclick = (e) => {
                e.preventDefault();
                abrirModalNoticia(noticia);
            };

            const mediaEl = card.querySelector('.media');
            const timeEl  = card.querySelector('time');
            const h3El    = card.querySelector('h3');
            const pEl     = card.querySelector('p');

            const imagens = extrairImagens(noticia.imagem);
            const imgUrl  = imagens[0];

            if (mediaEl) {
                mediaEl.style.setProperty('--img', `url('${imgUrl}')`);
                const teste = new Image();
                teste.onerror = () => mediaEl.style.setProperty('--img', `url('${FALLBACK_IMG}')`);
                teste.src = imgUrl;
            }

            if (timeEl) {
                timeEl.textContent = formatarDataExtenso(noticia.data);
                const iso = formatarDataISO(noticia.data);
                if (iso) timeEl.setAttribute('datetime', iso);
            }
            if (h3El) h3El.textContent = noticia.titulo;
            if (pEl)  pEl.textContent  = resumirTexto(noticia.conteudo, 105);
        });
    }

    preencherCardsNoticias();
    /* =====================================================
       3. FAIXA DE COMUNICADOS ATIVOS NA HOME
       ===================================================== */
    async function preencherFaixaComunicados() {
        const badgeEl   = document.getElementById('homeComBadge');
        const dataEl    = document.getElementById('homeComData');
        const tituloEl  = document.getElementById('homeComunicadosHeading');
        const resumoEl  = document.getElementById('homeComResumo');
        const navEl     = document.getElementById('homeComNav');
        const prevBtn   = document.getElementById('homeComPrev');
        const nextBtn   = document.getElementById('homeComNext');
        const counterEl = document.getElementById('homeComCounter');

        if (!tituloEl) return;

        let listaBruta = [];

        if (typeof window.fetchData === 'function') {
            for (const [planilha, aba] of [['COMUNICADOS', 'COMUNICADOS'], ['COMUNICADOS', 'comunicados'], ['NEWS', 'COMUNICADOS']]) {
                try {
                    const dados = await window.fetchData(planilha, aba);
                    if (Array.isArray(dados) && dados.length > 0) {
                        listaBruta = dados;
                        break;
                    }
                } catch (_) { /* tenta próxima combinação */ }
            }
        }

        if (!listaBruta.length) {
            try {
                const resp = await fetch('assets/txt/comunicados.json');
                if (resp.ok) {
                    const json = await resp.json();
                    listaBruta = Array.isArray(json) ? json : (json.comunicados || []);
                }
            } catch (_) { /* mantém texto padrão se não houver arquivo */ }
        }

        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0);

        const ativos = listaBruta
            .filter((item) => {
                if (!item) return false;
                const titulo = String(item.titulo || item.TITULO || item.aviso || item.AVISO || '').trim();
                if (!titulo) return false;

                // Filtra por status se a coluna existir
                const status = String(item.status || item.STATUS || item.ativo || item.ATIVO || 'ativo').trim().toLowerCase();
                if (['inativo', 'arquivado', 'nao', 'não', 'false', '0'].includes(status)) return false;

                // Filtra por validade/expiração se a coluna existir
                const validadeRaw = item.validade || item.VALIDADE || item.expira || item.EXPIRA || '';
                if (validadeRaw) {
                    const dtVal = parseData(validadeRaw);
                    if (dtVal && dtVal < hoje) return false;
                }

                return true;
            })
            .map((item) => ({
                titulo:    String(item.titulo || item.TITULO || item.aviso || item.AVISO || '').trim(),
                conteudo:  String(item.conteudo || item.CONTEUDO || item.descricao || item.DESCRICAO || item.mensagem || item.MENSAGEM || '').trim(),
                categoria: String(item.categoria || item.CATEGORIA || item.tipo || item.TIPO || 'Comunicado').trim(),
                data:      item.data || item.DATA || ''
            }))
            .sort((a, b) => (parseData(b.data) || 0) - (parseData(a.data) || 0));

        if (!ativos.length) return; // Mantém o texto institucional padrão se não houver aviso ativo

        let idxAtual = 0;

        function renderizarComunicado(idx) {
            idxAtual = (idx + ativos.length) % ativos.length;
            const com = ativos[idxAtual];

            if (badgeEl) {
                badgeEl.innerHTML = `<i class="fas fa-bullhorn" aria-hidden="true"></i> ${com.categoria || 'Comunicado'}`;
            }

            const dataFmt = formatarDataExtenso(com.data);
            if (dataEl) {
                dataEl.textContent = dataFmt ? `Publicado em ${dataFmt}` : '';
            }

            tituloEl.textContent = com.titulo;

            if (resumoEl) {
                if (com.conteudo) {
                    resumoEl.hidden = false;
                    resumoEl.textContent = resumirTexto(com.conteudo, 165);
                } else {
                    resumoEl.hidden = true;
                }
            }

            if (navEl && counterEl) {
                if (ativos.length > 1) {
                    navEl.hidden = false;
                    counterEl.textContent = `${idxAtual + 1} / ${ativos.length}`;
                } else {
                    navEl.hidden = true;
                }
            }
        }

        if (prevBtn) prevBtn.onclick = () => renderizarComunicado(idxAtual - 1);
        if (nextBtn) nextBtn.onclick = () => renderizarComunicado(idxAtual + 1);

        renderizarComunicado(0);
    }

    preencherFaixaComunicados();
};