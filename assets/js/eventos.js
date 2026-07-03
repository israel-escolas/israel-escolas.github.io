document.addEventListener('DOMContentLoaded', async function() {
    const container = document.getElementById('eventosContainer');
    const filterType = document.getElementById('filterType');
    const filterMonth = document.getElementById('filterMonth');
    const resetBtn = document.getElementById('resetFilters');
    
    let todosEventos = [];
    let tiposUnicos = new Set();
    
    // Carrega eventos
    async function carregarEventos() {
        container.innerHTML = `
            <div class="loading-spinner">
                <i class="fas fa-spinner"></i>
                <p>Carregando eventos...</p>
            </div>
        `;
        
        const eventos = await fetchData('EVENTOS', 'EVENTOS');
        
        // *** ORDENA OS EVENTOS: MAIS RECENTES PRIMEIRO ***
        todosEventos = eventos.sort((a, b) => {
            const dataA = a.INICIO ? new Date(a.INICIO) : new Date(0);
            const dataB = b.INICIO ? new Date(b.INICIO) : new Date(0);
            return dataB - dataA;
        });
        
        if (todosEventos.length === 0) {
            container.innerHTML = '<p class="no-events">Nenhum evento cadastrado.</p>';
            return;
        }
        
        // Coleta tipos únicos
        todosEventos.forEach(evento => {
            if (evento.TIPO) tiposUnicos.add(evento.TIPO);
        });
        
        // Preenche filtro de tipos
        filterType.innerHTML = '<option value="all">Todos os tipos</option>';
        tiposUnicos.forEach(tipo => {
            filterType.innerHTML += `<option value="${tipo}">${tipo}</option>`;
        });
        
        exibirEventos(todosEventos);
    }
    
    // Exibe eventos na tela
    function exibirEventos(eventos) {
        if (eventos.length === 0) {
            container.innerHTML = '<p class="no-events">Nenhum evento encontrado com esses filtros.</p>';
            return;
        }
        
        container.innerHTML = '';
        
        eventos.forEach(evento => {
            const fotos = converterLinksDrive(evento.FOTOS || '');
            const primeiraFoto = fotos[0] || 'https://via.placeholder.com/400x300?text=Sem+Imagem';
            const dataInicio = formatarData(evento.INICIO);
            const dataFim = formatarData(evento.FIM);
            
            const eventoHTML = `
            <div class="evento-card" data-tipo="${evento.TIPO || 'NORMAL'}">
                <div class="evento-imagem">
                    <img src="${primeiraFoto}" alt="${evento.EVENTO}" loading="lazy">
                    <span class="evento-tipo">${evento.TIPO || 'Evento'}</span>
                </div>
                <div class="evento-info">
                    <h3>${evento.EVENTO}</h3>
                    <p class="evento-data">
                        <i class="far fa-calendar"></i> ${dataInicio} 
                        ${dataFim && dataFim !== dataInicio ? ` até ${dataFim}` : ''}
                    </p>
                    <p class="evento-descricao">${evento.DESCRICAO || 'Sem descrição'}</p>
                    <button class="btn-ver-mais" onclick="abrirModalEvento(${evento.ID})">
                        Ver detalhes <i class="fas fa-arrow-right"></i>
                    </button>
                </div>
            </div>
            `;
            
            container.innerHTML += eventoHTML;
        });
    }
    
    // Filtra eventos
    function filtrarEventos() {
        let filtrados = [...todosEventos];
        
        if (filterType.value !== 'all') {
            filtrados = filtrados.filter(e => e.TIPO === filterType.value);
        }
        
        if (filterMonth.value) {
            const [ano, mes] = filterMonth.value.split('-');
            filtrados = filtrados.filter(e => {
                if (!e.INICIO) return false;
                const dataEvento = new Date(e.INICIO);
                return dataEvento.getFullYear() == ano && 
                       (dataEvento.getMonth() + 1) == mes;
            });
        }
        
        exibirEventos(filtrados);
    }
    
    // Event Listeners dos filtros
    filterType.addEventListener('change', filtrarEventos);
    filterMonth.addEventListener('change', filtrarEventos);
    resetBtn.addEventListener('click', () => {
        filterType.value = 'all';
        filterMonth.value = '';
        exibirEventos(todosEventos);
    });
    
    // ============================================
    // MODAL DE DETALHES DO EVENTO
    // ============================================
    let fotosModal = [];
    let indexFoto = 0;
    const modalEl = document.getElementById("modalEvento");
    const galeriaEl = document.querySelector(".modal-galeria");

    // Cria badge de tipo
    let badgeTipo = document.getElementById('modalTipoBadge');
    if (!badgeTipo) {
        badgeTipo = document.createElement('span');
        badgeTipo.id = 'modalTipoBadge';
        badgeTipo.className = 'modal-tipo-badge';
        document.getElementById('modalTitulo').insertAdjacentElement('afterend', badgeTipo);
    }

    // Cria botão de expandir (abre lightbox)
    let btnExpandir = document.getElementById('galeriaExpand');
    if (!btnExpandir) {
        btnExpandir = document.createElement('button');
        btnExpandir.id = 'galeriaExpand';
        btnExpandir.className = 'galeria-expand';
        btnExpandir.type = 'button';
        btnExpandir.title = 'Ver galeria em tela cheia';
        btnExpandir.innerHTML = '<i class="fas fa-expand"></i>';
        galeriaEl.appendChild(btnExpandir);
    }
    
    // Cria contador de fotos
    let contadorFotos = document.getElementById('galeriaContador');
    if (!contadorFotos) {
        contadorFotos = document.createElement('span');
        contadorFotos.id = 'galeriaContador';
        contadorFotos.className = 'galeria-contador';
        galeriaEl.appendChild(contadorFotos);
    }

    // Atualiza imagem no modal de detalhes
    function atualizarImagemModal() {
        const img = document.getElementById("galeriaImagem");
        const url = fotosModal[indexFoto] || "https://via.placeholder.com/800x500?text=Sem+Imagem";
        
        img.style.opacity = '0';
        setTimeout(() => {
            img.src = url;
            img.style.opacity = '1';
        }, 150);

        // Remove clique na imagem (não abre mais em nova aba)
        img.onclick = null;
        img.style.cursor = 'default';

        // Contador
        if (fotosModal.length > 1) {
            contadorFotos.textContent = `${indexFoto + 1} / ${fotosModal.length}`;
            contadorFotos.style.display = 'block';
        } else {
            contadorFotos.style.display = 'none';
        }
    }

    // Abre modal de detalhes
    window.abrirModalEvento = function(id) {
        const evento = todosEventos.find(e => e.ID == id);
        if (!evento) return;

        document.getElementById("modalTitulo").textContent = evento.EVENTO;
        document.getElementById("modalDescricao").textContent = evento.DESCRICAO || "Sem descrição";
        document.getElementById("modalData").innerHTML =
            `<i class="far fa-calendar"></i> ${formatarData(evento.INICIO)}` +
            (evento.FIM ? " até " + formatarData(evento.FIM) : "");

        const tipo = (evento.TIPO || '').trim();
        modalEl.setAttribute('data-tipo', tipo);
        badgeTipo.textContent = tipo || 'Evento';

        fotosModal = converterLinksDrive(evento.FOTOS || '');
        indexFoto = 0;
        atualizarImagemModal();

        // Mostra/esconde setas
        const mostrarSetas = fotosModal.length > 1;
        document.getElementById("galeriaPrev").style.display = mostrarSetas ? 'flex' : 'none';
        document.getElementById("galeriaNext").style.display = mostrarSetas ? 'flex' : 'none';

        // Mostra/esconde botão expandir
        btnExpandir.style.display = fotosModal.length > 0 ? 'flex' : 'none';

        modalEl.classList.add("active");
        document.body.style.overflow = 'hidden';
    };

    // Fecha modal de detalhes
    function fecharModal() {
        modalEl.classList.remove("active");
        document.body.style.overflow = '';
    }

    // Botões de navegação da galeria no modal
    document.getElementById("galeriaNext").onclick = function() {
        if (fotosModal.length === 0) return;
        indexFoto = (indexFoto + 1) % fotosModal.length;
        atualizarImagemModal();
    };

    document.getElementById("galeriaPrev").onclick = function() {
        if (fotosModal.length === 0) return;
        indexFoto = (indexFoto - 1 + fotosModal.length) % fotosModal.length;
        atualizarImagemModal();
    };

    // Fechar modal de detalhes
    document.getElementById("modalClose").onclick = fecharModal;
    modalEl.onclick = function(e) {
        if (e.target.id === "modalEvento") {
            fecharModal();
        }
    };

    // ============================================
    // LIGHTBOX - VISUALIZAÇÃO EM TELA CHEIA
    // ============================================
    let lightboxFotos = [];
    let lightboxIndex = 0;
    let lightboxTitulo = '';

    // Cria o lightbox dinamicamente
    function criarLightbox() {
        // Verifica se já existe
        if (document.getElementById('lightboxOverlay')) return;

        const lightboxHTML = `
            <div id="lightboxOverlay" class="lightbox-overlay">
                <div class="lightbox-content">
                    <button class="lightbox-close" id="lightboxClose">&times;</button>
                    <button class="lightbox-nav lightbox-prev" id="lightboxPrev">&#10094;</button>
                    <img id="lightboxImg" class="lightbox-img" src="" alt="">
                    <button class="lightbox-nav lightbox-next" id="lightboxNext">&#10095;</button>
                    <div class="lightbox-counter" id="lightboxCounter"></div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', lightboxHTML);

        // Event listeners do lightbox
        document.getElementById('lightboxClose').onclick = fecharLightbox;
        document.getElementById('lightboxOverlay').onclick = function(e) {
            if (e.target.id === 'lightboxOverlay') fecharLightbox();
        };
        document.getElementById('lightboxNext').onclick = proximaFotoLightbox;
        document.getElementById('lightboxPrev').onclick = fotoAnteriorLightbox;
    }

    // Abre o lightbox
    function abrirLightbox(fotos, index, titulo) {
        criarLightbox();
        
        lightboxFotos = fotos;
        lightboxIndex = index;
        lightboxTitulo = titulo;

        const overlay = document.getElementById('lightboxOverlay');
        const img = document.getElementById('lightboxImg');
        const counter = document.getElementById('lightboxCounter');
        const prevBtn = document.getElementById('lightboxPrev');
        const nextBtn = document.getElementById('lightboxNext');

        // Atualiza imagem
        img.src = fotos[index];
        
        // Atualiza contador
        if (fotos.length > 1) {
            counter.textContent = `${index + 1} / ${fotos.length}`;
            counter.style.display = 'block';
            prevBtn.style.display = 'flex';
            nextBtn.style.display = 'flex';
        } else {
            counter.style.display = 'none';
            prevBtn.style.display = 'none';
            nextBtn.style.display = 'none';
        }

        overlay.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    // Fecha o lightbox
    function fecharLightbox() {
        document.getElementById('lightboxOverlay').classList.remove('active');
        document.body.style.overflow = '';
    }

    // Navegação no lightbox
    function proximaFotoLightbox() {
        if (lightboxFotos.length === 0) return;
        lightboxIndex = (lightboxIndex + 1) % lightboxFotos.length;
        atualizarFotoLightbox();
    }

    function fotoAnteriorLightbox() {
        if (lightboxFotos.length === 0) return;
        lightboxIndex = (lightboxIndex - 1 + lightboxFotos.length) % lightboxFotos.length;
        atualizarFotoLightbox();
    }

    function atualizarFotoLightbox() {
        const img = document.getElementById('lightboxImg');
        const counter = document.getElementById('lightboxCounter');
        
        img.style.opacity = '0';
        setTimeout(() => {
            img.src = lightboxFotos[lightboxIndex];
            img.style.opacity = '1';
        }, 150);

        if (lightboxFotos.length > 1) {
            counter.textContent = `${lightboxIndex + 1} / ${lightboxFotos.length}`;
        }
    }

    // Botão expandir abre o lightbox
    btnExpandir.onclick = function(e) {
        e.stopPropagation();
        if (fotosModal.length > 0) {
            abrirLightbox(fotosModal, indexFoto, document.getElementById("modalTitulo").textContent);
        }
    };

    // ============================================
    // NAVEGAÇÃO POR TECLADO
    // ============================================
    document.addEventListener("keydown", function(e) {
        const modalAtivo = modalEl.classList.contains("active");
        const lightboxAtivo = document.getElementById('lightboxOverlay')?.classList.contains('active');

        // Teclado no modal de detalhes
        if (modalAtivo && !lightboxAtivo) {
            switch(e.key) {
                case "Escape":
                    fecharModal();
                    break;
                case "ArrowRight":
                    document.getElementById("galeriaNext").click();
                    break;
                case "ArrowLeft":
                    document.getElementById("galeriaPrev").click();
                    break;
            }
        }

        // Teclado no lightbox
        if (lightboxAtivo) {
            switch(e.key) {
                case "Escape":
                    fecharLightbox();
                    break;
                case "ArrowRight":
                    proximaFotoLightbox();
                    break;
                case "ArrowLeft":
                    fotoAnteriorLightbox();
                    break;
            }
        }
    });

    // ============================================
    // SUPORTE A TOUCH/SWIPE
    // ============================================
    
    // Touch no modal de detalhes
    let touchStartX = 0;
    let touchEndX = 0;

    galeriaEl.addEventListener('touchstart', function(e) {
        touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    galeriaEl.addEventListener('touchend', function(e) {
        touchEndX = e.changedTouches[0].screenX;
        handleSwipeModal();
    }, { passive: true });

    function handleSwipeModal() {
        const diffX = touchEndX - touchStartX;
        const minSwipeDistance = 50;
        
        if (Math.abs(diffX) < minSwipeDistance) return;
        if (fotosModal.length <= 1) return;
        
        const img = document.getElementById("galeriaImagem");
        
        if (diffX > 0) {
            img.classList.add('swipe-right');
            setTimeout(() => {
                document.getElementById("galeriaPrev").click();
                img.classList.remove('swipe-right');
            }, 200);
        } else {
            img.classList.add('swipe-left');
            setTimeout(() => {
                document.getElementById("galeriaNext").click();
                img.classList.remove('swipe-left');
            }, 200);
        }
    }

    // Touch no lightbox
    document.addEventListener('touchstart', function(e) {
        if (!document.getElementById('lightboxOverlay')?.classList.contains('active')) return;
        touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    document.addEventListener('touchend', function(e) {
        if (!document.getElementById('lightboxOverlay')?.classList.contains('active')) return;
        touchEndX = e.changedTouches[0].screenX;
        handleSwipeLightbox();
    }, { passive: true });

    function handleSwipeLightbox() {
        const diffX = touchEndX - touchStartX;
        const minSwipeDistance = 50;
        
        if (Math.abs(diffX) < minSwipeDistance) return;
        if (lightboxFotos.length <= 1) return;
        
        const img = document.getElementById('lightboxImg');
        
        if (diffX > 0) {
            img.classList.add('swipe-right');
            setTimeout(() => {
                fotoAnteriorLightbox();
                img.classList.remove('swipe-right');
            }, 200);
        } else {
            img.classList.add('swipe-left');
            setTimeout(() => {
                proximaFotoLightbox();
                img.classList.remove('swipe-left');
            }, 200);
        }
    }

    // Inicializa
    carregarEventos();
});