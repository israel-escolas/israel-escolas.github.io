document.addEventListener('DOMContentLoaded', async function() {
    const container = document.getElementById('albunsContainer');
    const searchInput = document.getElementById('searchEvento');
    const filterAno = document.getElementById('filterAno');
    
    let todosAlbuns = [];
    let anosUnicos = new Set();
    
    async function carregarAlbuns() {
        container.innerHTML = `
            <div class="loading-spinner">
                <i class="fas fa-spinner"></i>
                <p>Carregando álbuns...</p>
            </div>
        `;
        
        try {
            const eventos = await fetchData('EVENTOS', 'EVENTOS');

            todosAlbuns = eventos
                .filter(evento => {
                    const tipo = (evento.TIPO || '').trim().toUpperCase();
                    const tiposProibidos = ['NORMAL', 'PROVAS', 'PROVA'];
                    if (tiposProibidos.includes(tipo)) return false;
                    if (tipo === '') return false;
                    if (!evento.FOTOS) return false;
                    
                    const fotosStr = String(evento.FOTOS).trim();
                    if (fotosStr === '' || fotosStr === 'null' || fotosStr === 'undefined') return false;
                    
                    const fotosArray = converterLinksDrive(fotosStr);
                    const fotosValidas = fotosArray.filter(url => 
                        url && url.trim() !== '' && !url.includes('placeholder')
                    );
                    
                    return fotosValidas.length > 0;
                })
                .sort((a, b) => {
                    const dataA = a.INICIO ? new Date(a.INICIO) : new Date(0);
                    const dataB = b.INICIO ? new Date(b.INICIO) : new Date(0);
                    return dataB - dataA;
                });
            
            let fotosEscola = [];
            try {
                const escolaData = await fetchData('FOTOS ESCOLA', 'FOTOS ESCOLA');
                if (escolaData && escolaData.length > 0) {
                    escolaData.forEach(item => {
                        const campoFotos = item.LINK || item.FOTOS || '';
                        const links = converterLinksDrive(campoFotos);
                        const linksValidos = links.filter(url => 
                            url && url.trim() !== '' && !url.includes('placeholder')
                        );
                        fotosEscola.push(...linksValidos);
                    });
                }
            } catch (err) {
                console.log('Nenhuma foto da escola encontrada:', err);
            }
            
            let fotosEstrutura = [];
            try {
                const estruturaData = await fetchData('FOTOS ESCOLA', 'FOTOS ESCOLA ESTRUTURA');
                if (estruturaData && estruturaData.length > 0) {
                    estruturaData.forEach(item => {
                        const campoFotos = item.LINK || item.FOTOS || '';
                        const links = converterLinksDrive(campoFotos);
                        const linksValidos = links.filter(url => 
                            url && url.trim() !== '' && !url.includes('placeholder')
                        );
                        fotosEstrutura.push(...linksValidos);
                    });
                }
            } catch (err) {
                console.log('Nenhuma foto da estrutura encontrada:', err);
            }
            
            if (fotosEstrutura.length > 0) {
                const albumEstrutura = {
                    ID: 'nossa-estrutura',
                    EVENTO: 'Nossa Estrutura',
                    TIPO: 'ESTRUTURA',
                    INICIO: new Date().toISOString(),
                    DESCRICAO: 'Conheça as instalações da nossa escola',
                    _fotosArray: fotosEstrutura
                };
                todosAlbuns.unshift(albumEstrutura);
            }
            
            if (fotosEscola.length > 0) {
                const albumEscola = {
                    ID: 'nossa-escola',
                    EVENTO: 'Nossa Escola',
                    TIPO: 'ESCOLA',
                    INICIO: new Date().toISOString(),
                    DESCRICAO: 'Fotos da nossa escola e eventos',
                    _fotosArray: fotosEscola
                };
                todosAlbuns.unshift(albumEscola);
            }
            
            if (todosAlbuns.length === 0) {
                container.innerHTML = `
                    <div class="no-albuns">
                        <i class="fas fa-camera" style="font-size: 3rem; color: #bdc3c7; margin-bottom: 1rem; display: block;"></i>
                        <p>Nenhum álbum de fotos disponível no momento.</p>
                    </div>
                `;
                return;
            }

            anosUnicos.clear();
            todosAlbuns.forEach(evento => {
                if (evento.INICIO) {
                    const ano = new Date(evento.INICIO).getFullYear();
                    anosUnicos.add(ano);
                }
            });

            filterAno.innerHTML = '<option value="all">Todos os anos</option>';
            [...anosUnicos].sort((a, b) => b - a).forEach(ano => {
                filterAno.innerHTML += `<option value="${ano}">${ano}</option>`;
            });
            
            exibirAlbuns(todosAlbuns);
            
        } catch (error) {
            console.error('Erro ao carregar álbuns:', error);
            container.innerHTML = `
                <div class="no-albuns">
                    <i class="fas fa-exclamation-triangle" style="font-size: 3rem; color: #e74c3c; margin-bottom: 1rem; display: block;"></i>
                    <p>Erro ao carregar os álbuns. Tente novamente mais tarde.</p>
                </div>
            `;
        }
    }

    function exibirAlbuns(albuns) {
        if (albuns.length === 0) {
            container.innerHTML = `
                <div class="no-albuns">
                    <i class="fas fa-search" style="font-size: 3rem; color: #bdc3c7; margin-bottom: 1rem; display: block;"></i>
                    <p>Nenhum álbum encontrado com esses filtros.</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = '';
        
        albuns.forEach(evento => {
            let fotosValidas;
            if (evento._fotosArray) {
                fotosValidas = evento._fotosArray;
            } else {
                const fotos = converterLinksDrive(evento.FOTOS || '');
                fotosValidas = fotos.filter(url => 
                    url && url.trim() !== '' && !url.includes('placeholder')
                );
            }
            
            const capa = fotosValidas[0] || 'https://via.placeholder.com/800x600?text=Sem+Foto';
            const dataInicio = formatarData(evento.INICIO);
            const totalFotos = fotosValidas.length;
            
            let iconeAlbum = '<i class="fas fa-images"></i>';
            if (evento.ID === 'nossa-escola') {
                iconeAlbum = '<i class="fas fa-school"></i>';
            } else if (evento.ID === 'nossa-estrutura') {
                iconeAlbum = '<i class="fas fa-building"></i>';
            }
            
            let tagClass = '';
            if (evento.ID === 'nossa-estrutura') tagClass = 'style="background: #16a085;"';
            if (evento.ID === 'nossa-escola') tagClass = 'style="background: #8e44ad;"';
            
            const albumHTML = `
            <div class="album-card" data-eventoid="${evento.ID}">
                <div class="album-bg" style="background-image: url('${capa}');"></div>
                <div class="album-overlay"></div>
                <span class="album-contador">
                    ${iconeAlbum} ${totalFotos} foto${totalFotos !== 1 ? 's' : ''}
                </span>
                <span class="album-tipo" ${tagClass}>${evento.TIPO || 'Evento'}</span>
                <div class="album-info">
                    <h3>${evento.EVENTO}</h3>
                    <p class="album-data">
                        <i class="far fa-calendar"></i> ${dataInicio}
                    </p>
                </div>
                <button class="album-btn" title="Ver álbum">
                    <i class="fas fa-expand"></i>
                </button>
            </div>
            `;
            
            container.insertAdjacentHTML('beforeend', albumHTML);
            
            const card = container.lastElementChild;
            
            card.addEventListener('click', function(e) {
                if (e.target.closest('.album-btn')) return;
                abrirAlbum(evento.EVENTO, fotosValidas, 0);
            });
            
            const btn = card.querySelector('.album-btn');
            if (btn) {
                btn.addEventListener('click', function(e) {
                    e.stopPropagation();
                    abrirAlbum(evento.EVENTO, fotosValidas, 0);
                });
            }
        });
    }
    
    function filtrarAlbuns() {
        let filtrados = [...todosAlbuns];
        const termo = searchInput.value.toLowerCase().trim();
        if (termo) {
            filtrados = filtrados.filter(evento => 
                evento.EVENTO.toLowerCase().includes(termo) ||
                (evento.DESCRICAO && evento.DESCRICAO.toLowerCase().includes(termo)) ||
                (evento.TIPO && evento.TIPO.toLowerCase().includes(termo))
            );
        }
        
        if (filterAno.value !== 'all') {
            const anoSelecionado = parseInt(filterAno.value);
            filtrados = filtrados.filter(evento => {
                if (!evento.INICIO) return false;
                return new Date(evento.INICIO).getFullYear() === anoSelecionado;
            });
        }
        
        exibirAlbuns(filtrados);
    }
    
    searchInput.addEventListener('input', function() {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
            filtrarAlbuns();
        }, 300);
    });
    
    filterAno.addEventListener('change', filtrarAlbuns);
    
    let lightboxFotos = [];
    let lightboxIndex = 0;
    let lightboxTitulo = '';
    
    window.abrirAlbum = function(titulo, fotos, index) {
        if (!fotos || fotos.length === 0) {
            alert('Este álbum não possui fotos disponíveis.');
            return;
        }
        
        lightboxFotos = fotos;
        lightboxIndex = index;
        lightboxTitulo = titulo;
        
        const overlay = document.getElementById('lightboxOverlay');
        const img = document.getElementById('lightboxImg');
        const counter = document.getElementById('lightboxCounter');
        const caption = document.getElementById('lightboxCaption');
        const prevBtn = document.getElementById('lightboxPrev');
        const nextBtn = document.getElementById('lightboxNext');
        
        img.style.opacity = '0';
        setTimeout(() => {
            img.src = fotos[index];
            img.style.opacity = '1';
        }, 100);
        
        caption.textContent = titulo;
        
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
    };
    
    function fecharLightbox() {
        const overlay = document.getElementById('lightboxOverlay');
        overlay.classList.remove('active');
        document.body.style.overflow = '';
        setTimeout(() => {
            document.getElementById('lightboxImg').src = '';
        }, 300);
    }
    
    function proximaFoto() {
        if (lightboxFotos.length === 0) return;
        lightboxIndex = (lightboxIndex + 1) % lightboxFotos.length;
        atualizarFotoLightbox();
    }
    
    function fotoAnterior() {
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
    
    document.getElementById('lightboxClose').addEventListener('click', fecharLightbox);
    document.getElementById('lightboxOverlay').addEventListener('click', function(e) {
        if (e.target.id === 'lightboxOverlay') fecharLightbox();
    });
    document.getElementById('lightboxNext').addEventListener('click', function(e) {
        e.stopPropagation();
        proximaFoto();
    });
    document.getElementById('lightboxPrev').addEventListener('click', function(e) {
        e.stopPropagation();
        fotoAnterior();
    });
    
    document.addEventListener('keydown', function(e) {
        const lightboxAtivo = document.getElementById('lightboxOverlay').classList.contains('active');
        if (!lightboxAtivo) return;
        switch(e.key) {
            case 'Escape': fecharLightbox(); break;
            case 'ArrowRight': e.preventDefault(); proximaFoto(); break;
            case 'ArrowLeft': e.preventDefault(); fotoAnterior(); break;
        }
    });
    
    let touchStartX = 0, touchStartY = 0, touchEndX = 0, touchEndY = 0;
    
    document.addEventListener('touchstart', function(e) {
        if (!document.getElementById('lightboxOverlay').classList.contains('active')) return;
        touchStartX = e.changedTouches[0].screenX;
        touchStartY = e.changedTouches[0].screenY;
    }, { passive: true });
    
    document.addEventListener('touchend', function(e) {
        if (!document.getElementById('lightboxOverlay').classList.contains('active')) return;
        touchEndX = e.changedTouches[0].screenX;
        touchEndY = e.changedTouches[0].screenY;
        handleSwipe();
    }, { passive: true });
    
    function handleSwipe() {
        const diffX = touchEndX - touchStartX;
        const diffY = touchEndY - touchStartY;
        const minSwipeDistance = 50;
        if (Math.abs(diffX) < Math.abs(diffY)) return;
        if (Math.abs(diffX) < minSwipeDistance) return;
        if (lightboxFotos.length <= 1) return;
        
        const img = document.getElementById('lightboxImg');
        if (diffX > 0) {
            img.classList.add('swipe-right');
            setTimeout(() => { fotoAnterior(); img.classList.remove('swipe-right'); }, 200);
        } else {
            img.classList.add('swipe-left');
            setTimeout(() => { proximaFoto(); img.classList.remove('swipe-left'); }, 200);
        }
    }
    
    document.addEventListener('wheel', function(e) {
        if (document.getElementById('lightboxOverlay').classList.contains('active')) {
            e.preventDefault();
        }
    }, { passive: false });
    
    carregarAlbuns();
});