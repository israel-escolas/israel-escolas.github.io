document.addEventListener('DOMContentLoaded', () => {
    'use strict';

    // ==========================================
    // 1. MENU LATERAL (GAVETA) + CORREÇÃO ARIA-HIDDEN
    // ==========================================
    const openBtn  = document.getElementById('openMenu');
    const closeBtn = document.getElementById('closeMenu');
    const sideMenu = document.getElementById('sideMenu');
    const overlay  = document.getElementById('menuOverlay');

    function abrirMenu() {
        if (!sideMenu || !overlay) return;
        sideMenu.classList.add('active');
        sideMenu.setAttribute('aria-hidden', 'false');
        overlay.classList.add('active');
        document.body.style.overflow = 'hidden';
        if (openBtn) openBtn.setAttribute('aria-expanded', 'true');
    }

    function fecharMenu() {
        if (!sideMenu || !overlay) return;
        if (sideMenu.contains(document.activeElement)) {
            document.activeElement.blur();
        }
        sideMenu.classList.remove('active');
        sideMenu.setAttribute('aria-hidden', 'true');
        overlay.classList.remove('active');
        document.body.style.overflow = '';
        if (openBtn) openBtn.setAttribute('aria-expanded', 'false');
    }

    if (openBtn)  openBtn.addEventListener('click', abrirMenu);
    if (closeBtn) closeBtn.addEventListener('click', fecharMenu);
    if (overlay)  overlay.addEventListener('click', fecharMenu);

    document.querySelectorAll('.side-nav a[data-page]').forEach((link) => {
        link.addEventListener('click', fecharMenu);
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && sideMenu?.classList.contains('active')) {
            fecharMenu();
        }
    });

    // ==========================================
    // 2. MENU DOS 3 PONTINHOS (DROPDOWN MOBILE)
    // ==========================================
    const btnDots      = document.getElementById('btnDots');
    const dropdownMenu = document.getElementById('dropdownMenu');

    if (btnDots && dropdownMenu) {
        btnDots.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const isActive = dropdownMenu.classList.toggle('active');
            btnDots.setAttribute('aria-expanded', isActive ? 'true' : 'false');
        });

        dropdownMenu.querySelectorAll('a').forEach((link) => {
            link.addEventListener('click', () => {
                dropdownMenu.classList.remove('active');
                btnDots.setAttribute('aria-expanded', 'false');
            });
        });

        document.addEventListener('click', (e) => {
            if (!dropdownMenu.contains(e.target) && !btnDots.contains(e.target)) {
                dropdownMenu.classList.remove('active');
                btnDots.setAttribute('aria-expanded', 'false');
            }
        });
    }

    // ==========================================
    // 3. BARRA DE PESQUISA GLOBAL (PLANILHAS + PÁGINAS)
    // ==========================================
    const openSearchBtn   = document.getElementById('openSearch');
    const closeSearchBtn  = document.getElementById('closeSearch');
    const searchContainer = document.getElementById('searchBarContainer');
    const searchForm      = searchContainer?.querySelector('.search-form');
    const searchInput     = document.getElementById('searchInput');
    const searchSubmitBtn = searchContainer?.querySelector('.search-submit');

    const PAGINAS_FIXAS = [
        { tipo: 'Página', titulo: 'Página Inicial', resumo: 'Destaques e últimas notícias da escola', page: 'home', palavras: 'inicio home principal destaques' },
        { tipo: 'Seção', titulo: 'Matrículas e Documentos', resumo: 'Prazos, requisitos e documentação', page: 'informacoes', section: 'matriculas', palavras: 'matricula transferencia documentos vaga inscricao' },
        { tipo: 'Seção', titulo: 'Estrutura da Escola', resumo: 'Salas, laboratório e espaços de convivência', page: 'informacoes', section: 'estrutura', palavras: 'estrutura salas laboratorio biblioteca quadra' },
        { tipo: 'Página', titulo: 'Horários de Aula', resumo: 'Grade de horários por turma e turno', page: 'horarios', palavras: 'horario aula turma turno manha tarde noite professor' },
        { tipo: 'Página', titulo: 'Calendário Escolar', resumo: 'Datas letivas, feriados e avaliações', page: 'calendario', palavras: 'calendario feriado prova recesso letivo datas' },
        { tipo: 'Página', titulo: 'Eventos e Projetos', resumo: 'Feiras, projetos e atividades escolares', page: 'eventos', palavras: 'evento feira ciencias projeto comemoracao' },
        { tipo: 'Página', titulo: 'Comunicados e Notícias', resumo: 'Avisos oficiais para estudantes e famílias', page: 'comunicados', palavras: 'comunicado aviso noticia edital reuniao pais' },
        { tipo: 'Página', titulo: 'Competições e Olimpíadas', resumo: 'OBMEP, OBA, ONHB, concursos e inscrições', page: 'oportunidades', palavras: 'competicao olimpiada obmep oba onhb concurso redacao robotica' },
        { tipo: 'Página', titulo: 'Foco ENEM', resumo: 'Materiais e preparação para o exame', page: 'focoEnem', palavras: 'enem vestibular redacao simulado estudo' },
        { tipo: 'Página', titulo: 'Galeria de Fotos', resumo: 'Registros fotográficos da escola', page: 'galeria', palavras: 'galeria foto imagem album' },
        { tipo: 'Página', titulo: 'Vídeos Educativos', resumo: 'Videoaulas e conteúdos em vídeo', page: 'videos', palavras: 'video aula youtube canal' },
        { tipo: 'Página', titulo: 'Sobre a Escola', resumo: 'História, missão e equipe gestora', page: 'sobre', palavras: 'sobre historia missao equipe gestao' },
        { tipo: 'Página', titulo: 'Fale Conosco / Contato', resumo: 'Telefone, WhatsApp, e-mail e localização', page: 'contato', palavras: 'contato telefone whatsapp email endereco mapa localizacao secretaria' }
    ];

    let indiceCompleto = [...PAGINAS_FIXAS];
    let dadosDinamicosCarregados = false;
    let carregandoIndice = false;
    let resultadosAtuais = [];
    let indiceSelecionado = -1;

    let resultadosBox = document.getElementById('searchResultsBox');
    if (searchContainer && !resultadosBox) {
        resultadosBox = document.createElement('div');
        resultadosBox.id = 'searchResultsBox';
        resultadosBox.className = 'search-results-box';
        searchContainer.querySelector('.container')?.appendChild(resultadosBox);
    }

    function normalizar(texto) {
        return String(texto || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');
    }

    function escaparHTML(texto) {
        return String(texto || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function resumir(texto, max = 75) {
        const limpo = String(texto || '').replace(/\s+/g, ' ').trim();
        return limpo.length <= max ? limpo : limpo.slice(0, max).trim() + '...';
    }

    async function carregarIndiceDinamico() {
        if (dadosDinamicosCarregados || carregandoIndice || typeof window.fetchData !== 'function') return;
        carregandoIndice = true;

        try {
            const [noticias, eventos] = await Promise.all([
                window.fetchData('NEWS', 'news').catch(() => []),
                window.fetchData('EVENTOS', 'EVENTOS').catch(() => [])
            ]);

            const itensNoticias = (Array.isArray(noticias) ? noticias : [])
                .filter((n) => n && n.titulo)
                .map((n) => ({
                    tipo: 'Notícia',
                    titulo: String(n.titulo).trim(),
                    resumo: resumir(n.conteudo || n.legenda || 'Clique para ver nos comunicados'),
                    page: 'comunicados',
                    tab: 'noticias',
                    palavras: `${n.titulo} ${n.conteudo || ''} ${n.legenda || ''}`
                }));

            const itensEventos = (Array.isArray(eventos) ? eventos : [])
                .filter((ev) => ev && (ev.TITULO || ev.titulo || ev.NOME || ev.nome))
                .map((ev) => {
                    const titulo = String(ev.TITULO || ev.titulo || ev.NOME || ev.nome).trim();
                    const desc   = String(ev.DESCRICAO || ev.descricao || ev.LOCAL || ev.local || '').trim();
                    return {
                        tipo: 'Evento',
                        titulo,
                        resumo: resumir(desc || 'Ver detalhes na página de Eventos'),
                        page: 'eventos',
                        palavras: `${titulo} ${desc} ${ev.DATA || ev.data || ''}`
                    };
                });

            indiceCompleto = [...itensNoticias, ...itensEventos, ...PAGINAS_FIXAS];
            dadosDinamicosCarregados = true;

            if (searchInput && searchInput.value.trim()) {
                renderizarResultados(searchInput.value);
            }
        } finally {
            carregandoIndice = false;
        }
    }

    function fecharBusca() {
        searchContainer?.classList.remove('active');
        if (searchInput) searchInput.value = '';
        if (resultadosBox) resultadosBox.innerHTML = '';
        resultadosAtuais = [];
        indiceSelecionado = -1;
    }

    function irParaResultado(item) {
        if (!item) return;

        if (item.tab) sessionStorage.setItem('mural_aba_inicial', item.tab);
        else sessionStorage.removeItem('mural_aba_inicial');

        if (item.section) sessionStorage.setItem('scroll_secao_alvo', item.section);
        else sessionStorage.removeItem('scroll_secao_alvo');

        if (typeof window.navegarPara === 'function') {
            window.navegarPara(item.page);
        }

        fecharBusca();
    }

    function filtrarResultados(termo) {
        const palavrasBusca = normalizar(termo.trim()).split(/\s+/).filter(Boolean);
        if (!palavrasBusca.length) return [];

        return indiceCompleto
            .filter((item) => {
                const alvo = normalizar(`${item.tipo} ${item.titulo} ${item.resumo} ${item.palavras}`);
                return palavrasBusca.every((p) => alvo.includes(p));
            })
            .slice(0, 8);
    }

    function atualizarSelecaoTeclado() {
        if (!resultadosBox) return;
        resultadosBox.querySelectorAll('.search-result-item').forEach((btn, idx) => {
            btn.classList.toggle('selected', idx === indiceSelecionado);
        });
    }

    function renderizarResultados(termo) {
        if (!resultadosBox) return;
        indiceSelecionado = -1;

        if (!termo.trim()) {
            resultadosBox.innerHTML = '';
            resultadosAtuais = [];
            return;
        }

        if (carregandoIndice && !dadosDinamicosCarregados) {
            resultadosBox.innerHTML = '<div class="search-empty"><i class="fas fa-spinner fa-pulse"></i> Buscando no portal...</div>';
            return;
        }

        resultadosAtuais = filtrarResultados(termo);

        if (!resultadosAtuais.length) {
            resultadosBox.innerHTML = `<div class="search-empty">Nenhum resultado encontrado para "<strong>${escaparHTML(termo)}</strong>".</div>`;
            return;
        }

        resultadosBox.innerHTML = resultadosAtuais.map((item, idx) => `
            <button type="button" class="search-result-item" data-idx="${idx}">
                <span class="search-tag">${escaparHTML(item.tipo)}</span>
                <span class="search-result-text">
                    <strong>${escaparHTML(item.titulo)}</strong>
                    <small>${escaparHTML(item.resumo)}</small>
                </span>
            </button>
        `).join('');

        resultadosBox.querySelectorAll('.search-result-item').forEach((btn) => {
            btn.addEventListener('click', () => {
                irParaResultado(resultadosAtuais[Number(btn.dataset.idx)]);
            });
        });
    }

    if (openSearchBtn && searchContainer) {
        openSearchBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const isActive = searchContainer.classList.toggle('active');
            if (isActive) {
                carregarIndiceDinamico();
                if (searchInput) setTimeout(() => searchInput.focus(), 50);
            } else {
                fecharBusca();
            }
        });
    }

    if (closeSearchBtn) {
        closeSearchBtn.addEventListener('click', fecharBusca);
    }

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            if (!dadosDinamicosCarregados) carregarIndiceDinamico();
            renderizarResultados(e.target.value);
        });

        searchInput.addEventListener('keydown', (e) => {
            if (!resultadosAtuais.length) return;

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                indiceSelecionado = (indiceSelecionado + 1) % resultadosAtuais.length;
                atualizarSelecaoTeclado();
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                indiceSelecionado = (indiceSelecionado - 1 + resultadosAtuais.length) % resultadosAtuais.length;
                atualizarSelecaoTeclado();
            }
        });
    }

    function executarBuscaDireta(e) {
        if (e) e.preventDefault();
        if (!searchInput) return;

        if (indiceSelecionado >= 0 && resultadosAtuais[indiceSelecionado]) {
            irParaResultado(resultadosAtuais[indiceSelecionado]);
            return;
        }

        const lista = filtrarResultados(searchInput.value);
        if (lista.length > 0) {
            irParaResultado(lista[0]);
        } else {
            renderizarResultados(searchInput.value);
        }
    }

    if (searchForm)      searchForm.addEventListener('submit', executarBuscaDireta);
    if (searchSubmitBtn) searchSubmitBtn.addEventListener('click', executarBuscaDireta);
});