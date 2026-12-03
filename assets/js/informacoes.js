/**
 * informacoes.js
 * - Adaptado para arquitetura SPA (window.initInformacoes)
 * - Checklist interativo de documentos necessários com contador e persistência na sessão
 * - Quadros expansivos (acordeão) no celular para Documentos, Fardamento e Sanções
 * - ScrollSpy sincronizado com o menu de navegação interna
 * - FAQ acordeão com filtro de busca instantânea
 * - Lightbox modal para fardamento + Carrossel dinâmico da estrutura
 */
window.initInformacoes = async function () {
    'use strict';

    const $ = (id) => document.getElementById(id);
    const pageRoot = document.querySelector('.informacoes-page');
    if (!pageRoot) return;

    function el(tag, classe, texto, atributos) {
        const n = document.createElement(tag);
        if (classe) n.className = classe;
        if (texto != null) n.textContent = texto;
        if (atributos) Object.keys(atributos).forEach((k) => n.setAttribute(k, atributos[k]));
        return n;
    }

    /* =====================================================
       0. QUADROS EXPANSIVOS NO CELULAR (DOCUMENTOS, FARDAMENTO, SANÇÕES)
       ===================================================== */
    function initQuadrosExpansivosMobile() {
        const cards = Array.from(pageRoot.querySelectorAll('.info-card'));

        cards.forEach((card) => {
            const header = card.querySelector('.info-card-header');
            const content = card.querySelector('.info-card-content');
            if (!header || !content) return;

            card.classList.add('is-collapsible');

            // Cria badge "Ver / Ocultar" + seta
            const indicator = el('span', 'card-toggle-indicator', null, { 'aria-hidden': 'true' });
            const labelSpan = el('span', 'toggle-text', 'Ver');
            const icon = el('i', 'fas fa-chevron-down');
            indicator.appendChild(labelSpan);
            indicator.appendChild(icon);
            header.appendChild(indicator);

            const sincronizarAria = () => {
                const mobile = window.innerWidth <= 768;
                if (mobile) {
                    const aberto = card.classList.contains('is-expanded');
                    header.setAttribute('role', 'button');
                    header.setAttribute('tabindex', '0');
                    header.setAttribute('aria-expanded', String(aberto));
                    labelSpan.textContent = aberto ? 'Fechar' : 'Ver';
                } else {
                    header.removeAttribute('role');
                    header.removeAttribute('tabindex');
                    header.removeAttribute('aria-expanded');
                }
            };

            const alternar = (e) => {
                if (window.innerWidth > 768) return;
                // Evita fechar o quadro quando clicar no botão "Limpar" do checklist
                if (e.target && e.target.closest('#docsLimparBtn')) return;

                card.classList.toggle('is-expanded');
                sincronizarAria();
            };

            header.onclick = alternar;
            header.onkeydown = (e) => {
                if (window.innerWidth <= 768 && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    alternar(e);
                }
            };

            window.addEventListener('resize', sincronizarAria, { passive: true });
            sincronizarAria();
        });
    }

    /* =====================================================
       1. CHECKLIST INTERATIVO DE DOCUMENTOS NECESSÁRIOS
       ===================================================== */
    function initChecklistDocumentos() {
        const checks     = Array.from(pageRoot.querySelectorAll('.doc-check'));
        const contadorEl = $('docsContador');
        const limparBtn  = $('docsLimparBtn');
        const STORAGE_KEY = 'mara_docs_checklist_2026';

        if (!checks.length || !contadorEl) return;

        // Restaura estado salvo na sessão
        try {
            const salvos = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '[]');
            checks.forEach((chk, idx) => {
                chk.checked = Boolean(salvos[idx]);
                const card = chk.closest('.doc-item');
                if (card) card.classList.toggle('checked', chk.checked);
            });
        } catch {
            // Ignora erro de storage
        }

        function atualizarContador() {
            const marcados = checks.filter((c) => c.checked).length;
            contadorEl.textContent = `${marcados} / ${checks.length} prontos`;
            if (limparBtn) limparBtn.hidden = marcados === 0;

            try {
                sessionStorage.setItem(STORAGE_KEY, JSON.stringify(checks.map((c) => c.checked)));
            } catch {
                // Ignora erro de storage
            }
        }

        checks.forEach((chk) => {
            chk.onchange = () => {
                const card = chk.closest('.doc-item');
                if (card) card.classList.toggle('checked', chk.checked);
                atualizarContador();
            };
        });

        if (limparBtn) {
            limparBtn.onclick = (e) => {
                e.stopPropagation();
                checks.forEach((chk) => {
                    chk.checked = false;
                    const card = chk.closest('.doc-item');
                    if (card) card.classList.remove('checked');
                });
                atualizarContador();
            };
        }

        atualizarContador();
    }

    /* =====================================================
       2. NAVEGAÇÃO INTERNA SUAVE + SCROLLSPY
       ===================================================== */
    function initNavInterna() {
        const navItems = Array.from(pageRoot.querySelectorAll('.info-nav-item[data-scroll-target]'));
        const sections = navItems
            .map((item) => $(item.getAttribute('data-scroll-target')))
            .filter(Boolean);

        navItems.forEach((link) => {
            link.onclick = (e) => {
                e.preventDefault();
                const targetId = link.getAttribute('data-scroll-target');
                const targetEl = $(targetId);
                if (!targetEl) return;

                navItems.forEach((item) => item.classList.remove('active'));
                link.classList.add('active');

                const top = targetEl.getBoundingClientRect().top + window.scrollY - 88;
                window.scrollTo({ top, behavior: 'smooth' });
            };
        });

        const onScroll = () => {
            if (!document.body.contains(pageRoot)) {
                window.removeEventListener('scroll', onScroll);
                return;
            }

            const pos = window.scrollY + 140;
            let ativoId = sections[0] ? sections[0].id : '';

            sections.forEach((sec) => {
                if (pos >= sec.offsetTop) ativoId = sec.id;
            });

            navItems.forEach((item) => {
                item.classList.toggle('active', item.getAttribute('data-scroll-target') === ativoId);
            });
        };

        window.addEventListener('scroll', onScroll, { passive: true });
    }

    /* =====================================================
       3. FAQ ACORDEÃO + BUSCA RÁPIDA
       ===================================================== */
    function initFaq() {
        const items       = Array.from(pageRoot.querySelectorAll('.faq-item'));
        const searchInput = $('faqSearchInput');
        const emptyMsg    = $('faqEmptyMsg');

        items.forEach((item) => {
            const btn = item.querySelector('.faq-question');
            if (!btn) return;

            btn.onclick = () => {
                const aberto = btn.getAttribute('aria-expanded') === 'true';
                const proximo = !aberto;

                items.forEach((other) => {
                    const ob = other.querySelector('.faq-question');
                    const oa = other.querySelector('.faq-answer');
                    if (ob) ob.setAttribute('aria-expanded', 'false');
                    if (oa) oa.hidden = true;
                });

                if (proximo) {
                    btn.setAttribute('aria-expanded', 'true');
                    const ans = btn.nextElementSibling;
                    if (ans) ans.hidden = false;
                }
            };
        });

        if (searchInput) {
            searchInput.oninput = () => {
                const termo = searchInput.value.trim().toLowerCase();
                let visiveis = 0;

                items.forEach((item) => {
                    const texto = item.textContent.toLowerCase();
                    const bate = !termo || texto.includes(termo);
                    item.hidden = !bate;
                    if (bate) visiveis++;
                });

                if (emptyMsg) emptyMsg.hidden = visiveis > 0;
            };
        }
    }

    /* =====================================================
       4. LIGHTBOX DO FARDAMENTO
       ===================================================== */
    function initModalFardamento() {
        const modal     = $('imageModal');
        const modalImg  = $('modalImage');
        const captionEl = $('modalCaption');
        const closeBtn  = modal ? modal.querySelector('.modal-close') : null;

        if (!modal || !modalImg || !captionEl) return;

        const fecharModal = () => {
            if (typeof modal.close === 'function') modal.close();
            else modal.removeAttribute('open');
        };

        pageRoot.querySelectorAll('.farda-btn').forEach((btn) => {
            btn.onclick = () => {
                const src = btn.getAttribute('data-zoom-src') || '';
                const cap = btn.getAttribute('data-zoom-caption') || 'Fardamento Escolar';
                modalImg.src = src;
                modalImg.alt = cap;
                captionEl.textContent = cap;

                if (typeof modal.showModal === 'function') modal.showModal();
                else modal.setAttribute('open', '');
            };
        });

        if (closeBtn) closeBtn.onclick = fecharModal;
        modal.onclick = (e) => { if (e.target === modal) fecharModal(); };
    }

    /* =====================================================
       5. ANIMAÇÃO DE REVELAÇÃO AO ROLAR
       ===================================================== */
    function initRevealCards() {
        if (typeof IntersectionObserver !== 'function') return;

        const cards = pageRoot.querySelectorAll(
            '.timeline-content, .doc-item, .uniform-card, .rule-card, .calendar-item, .estrutura-info .info-item'
        );

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('is-visible');
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.1 }
        );

        cards.forEach((c) => {
            c.classList.add('reveal-card');
            observer.observe(c);
        });
    }

    /* =====================================================
       6. CARROSSEL DA ESTRUTURA
       ===================================================== */
    async function initCarrosselEstrutura() {
        const carousel   = $('estruturaCarousel');
        const indicators = $('estruturaIndicators');
        const prevBtn    = $('estruturaPrev');
        const nextBtn    = $('estruturaNext');
        const counterBox = $('estruturaCounter');
        const currSpan   = $('currentSlide');
        const totalSpan  = $('totalSlides');

        if (!carousel) return;

        function mostrarAvisoCarrossel(icone, msg, detalhe) {
            const box = el('div', 'carousel-loading');
            box.appendChild(el('i', `fas ${icone}`, null, { 'aria-hidden': 'true' }));
            box.appendChild(el('span', null, msg));
            if (detalhe) box.appendChild(el('small', null, detalhe));
            carousel.replaceChildren(box);
        }

        if (typeof window.buscarFotosEstrutura !== 'function') {
            mostrarAvisoCarrossel('fa-camera-slash', 'Galeria da estrutura indisponível no momento.');
            return;
        }

        try {
            const fotos = await window.buscarFotosEstrutura();
            if (!Array.isArray(fotos) || fotos.length === 0) {
                mostrarAvisoCarrossel('fa-camera-slash', 'Nenhuma foto disponível no momento.');
                return;
            }

            let currentIndex = 0;
            let autoplayTimer = null;
            const slideEls = [];
            const indicatorEls = [];

            const fragSlides = document.createDocumentFragment();
            const fragInds   = document.createDocumentFragment();

            fotos.forEach((foto, idx) => {
                const links = typeof window.converterLinksDrive === 'function'
                    ? window.converterLinksDrive(foto.LINK || '')
                    : [foto.LINK];
                const imageUrl = (links && links[0]) || 'assets/img/LOGO.png';

                const slide = el('div', `estrutura-slide${idx === 0 ? ' active' : ''}`);
                const img = el('img', null, null, {
                    src: imageUrl,
                    alt: foto.DESCRICAO || foto.TITULO || 'Estrutura da escola',
                    loading: idx === 0 ? 'eager' : 'lazy'
                });
                slide.appendChild(img);

                if (foto.TITULO || foto.DESCRICAO) {
                    const cap = el('div', 'slide-caption');
                    cap.appendChild(el('h3', null, foto.TITULO || 'Nossa Estrutura'));
                    if (foto.DESCRICAO) cap.appendChild(el('p', null, foto.DESCRICAO));
                    slide.appendChild(cap);
                }

                fragSlides.appendChild(slide);
                slideEls.push(slide);

                const ind = el('button', `estrutura-indicator${idx === 0 ? ' active' : ''}`, null, {
                    type: 'button',
                    'aria-label': `Ir para foto ${idx + 1}`
                });
                ind.onclick = () => goToSlide(idx);
                fragInds.appendChild(ind);
                indicatorEls.push(ind);
            });

            carousel.replaceChildren(fragSlides);
            if (indicators) indicators.replaceChildren(fragInds);

            if (totalSpan) totalSpan.textContent = String(fotos.length);
            if (currSpan) currSpan.textContent = '1';
            if (counterBox) counterBox.hidden = false;

            function goToSlide(index) {
                slideEls[currentIndex].classList.remove('active');
                indicatorEls[currentIndex].classList.remove('active');

                currentIndex = (index + slideEls.length) % slideEls.length;

                slideEls[currentIndex].classList.add('active');
                indicatorEls[currentIndex].classList.add('active');
                if (currSpan) currSpan.textContent = String(currentIndex + 1);
                startTimer();
            }

            function startTimer() {
                if (autoplayTimer) clearInterval(autoplayTimer);
                autoplayTimer = setInterval(() => {
                    if (!document.body.contains(carousel)) {
                        clearInterval(autoplayTimer);
                        return;
                    }
                    goToSlide(currentIndex + 1);
                }, 5000);
            }

            if (prevBtn) prevBtn.onclick = () => goToSlide(currentIndex - 1);
            if (nextBtn) nextBtn.onclick = () => goToSlide(currentIndex + 1);

            carousel.onmouseenter = () => { if (autoplayTimer) clearInterval(autoplayTimer); };
            carousel.onmouseleave = () => startTimer();

            let touchStartX = 0;
            carousel.ontouchstart = (e) => {
                touchStartX = e.changedTouches[0].screenX;
            };
            carousel.ontouchend = (e) => {
                const diff = touchStartX - e.changedTouches[0].screenX;
                if (Math.abs(diff) > 50) {
                    goToSlide(diff > 0 ? currentIndex + 1 : currentIndex - 1);
                }
            };

            startTimer();
        } catch (error) {
            console.error('Informações: erro ao carregar carrossel da estrutura:', error);
            mostrarAvisoCarrossel('fa-exclamation-triangle', 'Erro ao carregar imagens da estrutura.', error.message || '');
        }
    }

    initQuadrosExpansivosMobile();
    initChecklistDocumentos();
    initNavInterna();
    initFaq();
    initModalFardamento();
    initRevealCards();
    await initCarrosselEstrutura();
};