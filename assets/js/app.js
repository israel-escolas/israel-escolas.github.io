// ==================== CONFIGURAÇÃO ====================
const CONFIG = {
    paginas: {
        'home': {
            arquivo: 'pages/home.html',
            css: 'assets/css/home.css',
            iniciar: 'initHome'
        },  
        'informacoes': {
            arquivo: 'pages/informacoes.html',
            css: 'assets/css/informacoes.css',
            iniciar: 'initInformacoes'
        },
        'horarios': {
            arquivo: 'pages/horarios.html',
            css: 'assets/css/horarios.css',
            iniciar: 'initHorarios'
        },
        'calendario': {
            arquivo: 'pages/calendario.html',
            css: 'assets/css/calendario.css',
            iniciar: 'initCalendario'
        },
        'eventos': {
            arquivo: 'pages/eventos.html',
            css: 'assets/css/eventos.css',
            iniciar: 'initEventos'
        },
        'comunicados': {
            arquivo: 'pages/comunicados.html',
            css: 'assets/css/comunicados.css',
            iniciar: 'initComunicados'
        },
        'galeria': {
            arquivo: 'pages/galeria.html',
            css: 'assets/css/galeria.css',
            iniciar: 'initGaleria'
        },
        'videos': {
            arquivo: 'pages/videos.html',
            css: 'assets/css/videos.css',
            iniciar: 'initVideos'
        },  
        'focoEnem': {
            arquivo: 'pages/focoEnem.html',
            css: 'assets/css/focoEnem.css',
            iniciar: 'initFocoEnem'
        },   
        'sobre': {
            arquivo: 'pages/sobre.html',
            css: 'assets/css/sobre.css',
            iniciar: 'initSobre'
        }, 
        'contato': {
            arquivo: 'pages/contato.html',
            css: 'assets/css/contato.css',
            iniciar: 'initContato'
        },
        'oportunidades': {
            arquivo: 'pages/oportunidades.html',
            css: 'assets/css/oportunidades.css',
            iniciar: 'initOportunidades'
        },
        'portal': {
            arquivo: 'pages/portal.html',
            css: 'assets/css/portal.css',
            iniciar: 'initPortal'
        },
        'biblioteca': {
            arquivo: 'pages/biblioteca.html',
            css: 'assets/css/biblioteca.css',
            iniciar: 'initBiblioteca'
        },
        'documentos': {
            arquivo: 'pages/documentos.html',
            css: 'assets/css/documentos.css',
            iniciar: 'initDocumentos'
        },
        // Adicione as outras páginas aqui conforme for criando
    },
    paginaInicial: 'home'
};

// ==================== ESTADO ====================
let paginaAtual = null;
let paginaCarregando = false;
let cssCarregados = {};

// ==================== SIDEBAR (GAVETA) ====================
function initSidebar() {
    const sidebar = document.getElementById('sideMenu');
    const openBtn = document.getElementById('openMenu');
    const closeBtn = document.getElementById('closeMenu');
    const overlay = document.getElementById('menuOverlay');

    if (!sidebar || !openBtn || !closeBtn || !overlay) {
        console.warn('⚠️ Elementos da sidebar não encontrados');
        return { close: () => {} };
    }

    const open = () => {
        sidebar.classList.add('active');
        overlay.classList.add('active');
        document.body.style.overflow = 'hidden';
    };

    const close = () => {
        sidebar.classList.remove('active');
        overlay.classList.remove('active');
        document.body.style.overflow = '';
    };

    openBtn.addEventListener('click', open);
    closeBtn.addEventListener('click', close);
    overlay.addEventListener('click', close);

    // Fecha ao clicar em um link do menu
    document.querySelectorAll('.side-nav a[data-page]').forEach(link => {
        link.addEventListener('click', close);
    });

    window.addEventListener('resize', () => {
        if (window.innerWidth > 992) {
            close();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && sidebar.classList.contains('active')) {
            close();
        }
    });

    return { close };
}

// ==================== CARREGAMENTO DE CSS ====================
function carregarCSS(url) {
    if (!url) return;

    const nomeArquivo = url.split('/').pop();
    if (cssCarregados[nomeArquivo]) return;

    const existe = document.querySelector(`link[href$="${nomeArquivo}"]`);
    if (existe) {
        cssCarregados[nomeArquivo] = true;
        return;
    }

    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = url;
    link.onload = () => {
        cssCarregados[nomeArquivo] = true;
    };
    link.onerror = () => {
        console.warn(`⚠️ Falha ao carregar CSS: ${nomeArquivo}`);
    };
    document.head.appendChild(link);
}

// ==================== CARREGAMENTO DE HTML ====================
async function carregarPaginaHTML(pageName) {
    const config = CONFIG.paginas[pageName];
    
    if (!config) {
        console.error(`❌ Página "${pageName}" não encontrada na configuração`);
        return null;
    }

    try {
        const response = await fetch(config.arquivo);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const html = await response.text();
        return html;
        
    } catch (error) {
        console.error(`❌ Erro ao carregar ${config.arquivo}:`, error);
        return null;
    }
}

// ==================== ESTADOS DE ERRO E CARREGAMENTO ====================
function mostrarErroPagina(pageName, mensagem) {
    const container = document.getElementById('pageContent');
    if (!container) return;

    container.innerHTML = `
        <div style="padding: 5rem 2rem; text-align: center;">
            <i class="fas fa-exclamation-triangle" style="font-size: 3rem; color: #e74c3c; margin-bottom: 1rem;"></i>
            <h3 style="color: #333;">Erro ao carregar página</h3>
            <p style="color: #666; margin-top: 0.5rem;">Não foi possível carregar "<strong>${pageName}</strong>".</p>
            <p style="font-size: 0.85rem; color: #999; margin-top: 0.5rem;">${mensagem || 'Tente novamente.'}</p>
            <button onclick="navegarPara('${CONFIG.paginaInicial}')" style="margin-top: 1.5rem; padding: 10px 20px; background: #2e175c; color: white; border: none; border-radius: 5px; cursor: pointer;">
                <i class="fas fa-home"></i> Voltar ao início
            </button>
        </div>
    `;
}

function mostrarCarregando() {
    const container = document.getElementById('pageContent');
    if (!container) return;

    container.innerHTML = `
        <div style="display: flex; justify-content: center; align-items: center; min-height: 400px;">
            <div style="text-align: center;">
                <i class="fas fa-spinner fa-pulse" style="font-size: 2rem; color: #2e175c; margin-bottom: 1rem;"></i>
                <p style="color: #666; font-size: 0.9rem;">Carregando...</p>
            </div>
        </div>
    `;
}

// ==================== NAVEGAÇÃO PRINCIPAL ====================
async function navegarPara(pageName) {
    if (!CONFIG.paginas[pageName]) {
        console.error(`❌ Página "${pageName}" não configurada`);
        return;
    }

    if (paginaAtual === pageName) {
        return;
    }
    
    if (paginaCarregando) {
        console.warn('⚠️ Já existe um carregamento em andamento');
        return;
    }

    paginaCarregando = true;

    try {
        // Atualiza o menu para mostrar qual página está ativa
        document.querySelectorAll('.side-nav a[data-page]').forEach(link => {
            const isActive = link.getAttribute('data-page') === pageName;
            link.classList.toggle('active', isActive);
        });

        mostrarCarregando();

        const config = CONFIG.paginas[pageName];

        // Carrega o CSS específico da página (se houver)
        if (config.css) {
            carregarCSS(config.css);
        }

        // Pequeno delay para mostrar o spinner (opcional)
        await new Promise(resolve => setTimeout(resolve, 200));

        // Busca o HTML
        const html = await carregarPaginaHTML(pageName);
        
        if (!html) {
            mostrarErroPagina(pageName, 'Arquivo não encontrado ou inacessível.');
            return;
        }

        // Injeta o HTML
        const container = document.getElementById('pageContent');
        if (container) {
            container.innerHTML = html;
        }

        // Rola para o topo
        window.scrollTo({ top: 0, behavior: 'smooth' });

        // Delay para garantir que o DOM foi renderizado
        await new Promise(resolve => setTimeout(resolve, 100));

        // Inicializa o JavaScript específico da página
        if (config.iniciar) {
            const funcIniciar = window[config.iniciar];
            if (typeof funcIniciar === 'function') {
                await funcIniciar();
            } else {
                console.warn(`⚠️ Função "${config.iniciar}" não encontrada no escopo global`);
            }
        }
        const secaoAlvo = sessionStorage.getItem('scroll_secao_alvo');
        if (secaoAlvo) {
            sessionStorage.removeItem('scroll_secao_alvo');
            const elAlvo = document.getElementById(secaoAlvo);
            if (elAlvo) {
                elAlvo.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        paginaAtual = pageName;

        // Atualiza a URL
        if (pageName !== CONFIG.paginaInicial) {
            history.pushState({ page: pageName }, '', `#/${pageName}`);
        } else {
            history.replaceState({ page: pageName }, '', window.location.pathname);
        }

    } catch (error) {
        console.error('❌ Erro na navegação:', error);
        mostrarErroPagina(pageName, error.message);
    } finally {
        paginaCarregando = false;
    }
}

// ==================== NAVEGAÇÃO POR LINKS ====================
function initNavigation(sidebarControls) {
    document.addEventListener('click', (e) => {
        const link = e.target.closest('[data-page]');
        if (!link) return;

        e.preventDefault();
        const page = link.getAttribute('data-page');
        const tab  = link.getAttribute('data-tab');
        const section = link.getAttribute('data-section');

        // Guarda a aba apenas se o link tiver data-tab (ex: botão "+ Notícias")
        if (tab) {
            sessionStorage.setItem('mural_aba_inicial', tab);
        } else {
            sessionStorage.removeItem('mural_aba_inicial');
        }

        if (section) {
            sessionStorage.setItem('scroll_secao_alvo', section);
        } else {
            sessionStorage.removeItem('scroll_secao_alvo');
        }
        
        if (page) {
            navegarPara(page);
            
            // Fecha a sidebar no mobile
            if (window.innerWidth <= 992 && sidebarControls) {
                sidebarControls.close();
            }
        }
    });

    // Escuta o botão "voltar" do navegador
    window.addEventListener('popstate', (e) => {
        if (e.state && e.state.page) {
            navegarPara(e.state.page);
        }
    });
}

// ==================== INICIALIZAÇÃO ====================
async function inicializarApp() {
    console.log('🚀 Iniciando site da Escola Mariana Cavalcanti...');

    // 1. Inicializa a Sidebar
    const sidebarControls = initSidebar();
    
    // 2. Inicializa a navegação
    initNavigation(sidebarControls);

    // 3. Define a página inicial baseada na URL
    let paginaInicial;
    const hash = window.location.hash.replace('#/', '');
    
    if (hash && CONFIG.paginas[hash]) {
        paginaInicial = hash;
    } else {
        paginaInicial = CONFIG.paginaInicial;
    }

    // 4. Carrega a página inicial
    await navegarPara(paginaInicial);

    console.log('✅ Sistema carregado com sucesso!');
}

// ==================== EXPORTAÇÃO GLOBAL ====================
window.navegarPara = navegarPara;
window.app = {
    navegar: navegarPara,
    paginaAtual: () => paginaAtual,
    paginas: () => Object.keys(CONFIG.paginas)
};

// ==================== START ====================
document.addEventListener('DOMContentLoaded', inicializarApp);