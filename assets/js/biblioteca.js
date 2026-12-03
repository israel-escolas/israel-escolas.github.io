// =========================================================
// BIBLIOTECA.JS — Catálogo Interativo + Auth Pontual na Aba USUARIOS
// =========================================================

window.initBiblioteca = async function () {
    'use strict';
    const GOOGLE_CLIENT_ID = '226316210091-1aqk6kmc04ps4fsco8fq358iguthflm3.apps.googleusercontent.com';

    // Usa as URLs do config.js antigo se existirem, ou fallback para WEBAPP_URL
    const URL_LIVROS = 'https://script.google.com/macros/s/AKfycbxo61TuWCo-538Q6EaWJGYw748RZzB6u2CDQ07CNbH6hdgBLQUowIhOMjAPm58aknE/exec';
    const URL_EMP    = 'https://script.google.com/macros/s/AKfycbxjyfir-xM--j2QotMZ-PSM-X9t96EPh496OyhqThfLD3lXnTQM7gMp9J3DMra0nLg8/exec';


    const statusMsg        = document.getElementById('bibStatusMsg');
    const inputBusca       = document.getElementById('bibInputBusca');
    const selectCategoria  = document.getElementById('bibSelectCategoria');
    const btnAtualizar     = document.getElementById('btnAtualizarAcervo');
    const contadorLivrosEl = document.getElementById('bibContadorLivros');
    const gridAcervoEl     = document.getElementById('bibGridAcervo');

    // Aba Empréstimos
    const filtroStatusEmp  = document.getElementById('filtroStatusEmp');
    const buscaEmpInput    = document.getElementById('buscaEmprestimoInput');
    const listaEmpEl       = document.getElementById('listaEmprestimosBib');

    // Modal 1: Detalhes do Livro
    const modalDetalhes    = document.getElementById('modalDetalhesLivro');
    const btnFecharDet     = document.getElementById('btnFecharDetalhesLivro');
    const btnAbrirFormEmp  = document.getElementById('btnAbrirFormEmprestimo');

    // Modal 2: Formulário de Empréstimo
    const modalFormEmp     = document.getElementById('modalFormEmprestimo');
    const btnFecharFormEmp = document.getElementById('btnFecharFormEmprestimo');
    const btnCancelarForm  = document.getElementById('btnCancelarFormEmp');
    const formEmp          = document.getElementById('formEmprestimoBib');
    const empLivroTitulo   = document.getElementById('empLivroTitulo');
    const empDispInfo      = document.getElementById('empDispInfo');
    const empTurma         = document.getElementById('empTurma');
    const empEstudante     = document.getElementById('empEstudante');
    const listaEstudantes  = document.getElementById('bibListaEstudantes');
    const empDataRetirada  = document.getElementById('empDataRetirada');
    const empDataPrevista  = document.getElementById('empDataPrevista');
    const empObservacoes   = document.getElementById('empObservacoes');
    const btnConfirmarEmp  = document.getElementById('btnConfirmarEmp');
    const empFeedback      = document.getElementById('empFeedback');

    // Modal 3: Autenticação Pontual (USUARIOS)
    const modalAuthAcao    = document.getElementById('modalAuthAcao');
    const btnFecharAuth    = document.getElementById('btnFecharAuthAcao');
    const authDescricao    = document.getElementById('authAcaoDescricao');
    const authGoogleWrap   = document.getElementById('authGoogleBtnContainer');
    const authFeedback     = document.getElementById('authAcaoFeedback');

    if (!gridAcervoEl) return;

    let acervoCache        = [];
    let emprestimosCache   = [];
    let turmasDisponiveis  = [];
    let estudantesPorTurma = {};
    let livroSelecionado   = null;
    let acaoPendenteAuth   = null; // Callback executado SOMENTE após validar o usuário

    function mostrarMensagem(el, tipo, texto) {
        if (!el) return;
        el.className = `bib-msg ${tipo}`;
        el.textContent = texto;
    }

    // =====================================================
    // ABAS
    // =====================================================
    function ativarAba(tabId) {
        document.querySelectorAll('.bib-tab').forEach(btn => {
            btn.classList.toggle('ativo', btn.dataset.tab === tabId);
        });
        document.querySelectorAll('.bib-tab-painel').forEach(painel => {
            painel.hidden = (painel.id !== tabId);
        });

        if (tabId === 'tabEmprestimos') {
            carregarEmprestimos();
        }
    }

    document.querySelectorAll('.bib-tab').forEach(btn => {
        btn.addEventListener('click', () => ativarAba(btn.dataset.tab));
    });

    // =====================================================
    // 1. ACERVO DE LIVROS
    // =====================================================
    async function carregarAcervo() {
        gridAcervoEl.innerHTML = '<p class="bib-vazio"><i class="fas fa-spinner fa-pulse"></i> Carregando catálogo da biblioteca...</p>';

        try {
            const res = await fetch(`${URL_LIVROS}?action=getAllBooks`);
            const resultado = await res.json();

            if (!resultado.success) {
                throw new Error(resultado.error || 'Erro ao buscar livros');
            }

            acervoCache = Array.isArray(resultado.data) ? resultado.data : [];
            preencherCategorias(acervoCache);
            filtrarERenderizarAcervo();
        } catch (err) {
            console.error('Erro ao carregar acervo:', err);
            gridAcervoEl.innerHTML = '<p class="bib-vazio">Não foi possível carregar o acervo. Verifique a conexão com a API.</p>';
        }
    }

    function preencherCategorias(lista) {
        if (!selectCategoria) return;
        const atual = selectCategoria.value;
        const cats = [...new Set(
            lista.map(l => String(l.categoria || l.CATEGORIA || '').trim()).filter(Boolean)
        )].sort((a, b) => a.localeCompare(b, 'pt-BR'));

        selectCategoria.innerHTML = '<option value="">Todas as categorias</option>' +
            cats.map(c => `<option value="${c}">${c}</option>`).join('');
        selectCategoria.value = atual;
    }

    function converterCapaDrive(urlString) {
        if (!urlString || String(urlString).trim() === '') return '';
        const primeiraUrl = String(urlString).split(',')[0].trim();
        const match = primeiraUrl.match(/\/d\/([a-zA-Z0-9_-]+)/) || primeiraUrl.match(/id=([a-zA-Z0-9_-]+)/);
        return match ? `https://lh3.googleusercontent.com/d/${match[1]}` : primeiraUrl;
    }

    function filtrarERenderizarAcervo() {
        const termo = (inputBusca?.value || '').trim().toLowerCase();
        const cat   = (selectCategoria?.value || '').trim().toLowerCase();

        const filtrados = acervoCache.filter(livro => {
            const titulo = String(livro.titulo || livro.TITULO || '').toLowerCase();
            const autor  = String(livro.autor || livro.AUTOR || '').toLowerCase();
            const cbl    = String(livro.cbl || livro.CBL || '').toLowerCase();
            const categ  = String(livro.categoria || livro.CATEGORIA || '').trim().toLowerCase();

            if (termo && !titulo.includes(termo) && !autor.includes(termo) && !cbl.includes(termo)) {
                return false;
            }
            if (cat && categ !== cat) return false;
            return true;
        });

        if (contadorLivrosEl) {
            contadorLivrosEl.textContent = `Exibindo ${filtrados.length} de ${acervoCache.length} títulos — clique em um livro para ver detalhes`;
        }

        if (filtrados.length === 0) {
            gridAcervoEl.innerHTML = '<p class="bib-vazio">Nenhum livro encontrado com os filtros selecionados.</p>';
            return;
        }

        gridAcervoEl.innerHTML = filtrados.map((livro, idx) => {
            const titulo    = livro.titulo || livro.TITULO || 'Sem título';
            const autor     = livro.autor || livro.AUTOR || 'Autor não informado';
            const categoria = livro.categoria || livro.CATEGORIA || 'Geral';
            const ano       = livro.ano || livro.ANO || '';
            const qtd       = Number(livro.quantidade ?? livro.QUANTIDADE ?? 0);
            const capa      = converterCapaDrive(livro.link || livro.LINK || '');

            return `
                <article class="livro-card" data-idx="${idx}" tabindex="0" role="button" aria-label="Ver detalhes de ${titulo}">
                    <div class="livro-capa">
                        ${capa
                            ? `<img src="${capa}" alt="Capa de ${titulo}" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none'">`
                            : `<div class="livro-capa-placeholder"><i class="fas fa-book"></i></div>`
                        }
                        <span class="livro-status-pill ${qtd > 0 ? 'disp' : 'esgotado'}">
                            ${qtd} exemplar(es)
                        </span>
                    </div>

                    <div class="livro-info">
                        <span class="livro-cat">${categoria} ${ano ? `• ${ano}` : ''}</span>
                        <h3>${titulo}</h3>
                        <p class="livro-autor">${autor}</p>
                    </div>
                </article>
            `;
        }).join('');

        gridAcervoEl.querySelectorAll('.livro-card').forEach(card => {
            const abrir = () => abrirModalDetalhesLivro(filtrados[Number(card.dataset.idx)]);
            card.addEventListener('click', abrir);
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    abrir();
                }
            });
        });
    }

    inputBusca?.addEventListener('input', filtrarERenderizarAcervo);
    selectCategoria?.addEventListener('change', filtrarERenderizarAcervo);
    btnAtualizar?.addEventListener('click', carregarAcervo);

    // =====================================================
    // 2. MODAL INTERATIVO DE DETALHES DO LIVRO
    // =====================================================
    function abrirModalDetalhesLivro(livro) {
        if (!livro || !modalDetalhes) return;
        livroSelecionado = livro;

        const titulo    = livro.titulo || livro.TITULO || 'Sem título';
        const autor     = livro.autor || livro.AUTOR || 'Não informado';
        const categoria = livro.categoria || livro.CATEGORIA || 'Geral';
        const cbl       = livro.cbl || livro.CBL || 'Não informado';
        const editora   = livro.editora || livro.EDITORA || 'Não informada';
        const ano       = livro.ano || livro.ANO || 'N/A';
        const edicao    = livro.edicao || livro.EDICAO || '1';
        const qtd       = Number(livro.quantidade ?? livro.QUANTIDADE ?? 0);
        const capa      = converterCapaDrive(livro.link || livro.LINK || '');

        document.getElementById('detalheLivroCategoria').textContent = categoria;
        document.getElementById('detalheLivroTitulo').textContent    = titulo;
        document.getElementById('detalheLivroAutor').textContent     = `Por ${autor}`;
        document.getElementById('detalheLivroCbl').textContent       = cbl;
        document.getElementById('detalheLivroEditora').textContent   = editora;
        document.getElementById('detalheLivroAnoEdicao').textContent = `${ano} (${edicao}ª ed.)`;
        document.getElementById('detalheLivroQtd').textContent       = `${qtd} exemplar(es) no acervo`;

        const capaBox = document.getElementById('detalheLivroCapaBox');
        capaBox.innerHTML = capa
            ? `<img src="${capa}" alt="Capa de ${titulo}" referrerpolicy="no-referrer">`
            : `<i class="fas fa-book" style="font-size:3.5rem; color:#94a3b8;"></i>`;

        modalDetalhes.hidden = false;
    }

    btnFecharDet?.addEventListener('click', () => { modalDetalhes.hidden = true; });
    modalDetalhes?.addEventListener('click', (e) => {
        if (e.target === modalDetalhes) modalDetalhes.hidden = true;
    });

    // =====================================================
    // 3. MODAL DE FORMULÁRIO DE EMPRÉSTIMO
    // =====================================================
    btnAbrirFormEmp?.addEventListener('click', async () => {
        if (!livroSelecionado) return;
        modalDetalhes.hidden = true;

        const titulo = livroSelecionado.titulo || livroSelecionado.TITULO || '';
        empLivroTitulo.value = titulo;
        empFeedback.className = 'bib-msg';
        empObservacoes.value = '';

        const hoje = new Date();
        const dev  = new Date();
        dev.setDate(dev.getDate() + 15);
        empDataRetirada.value = hoje.toISOString().split('T')[0];
        empDataPrevista.value = dev.toISOString().split('T')[0];

        empEstudante.value = '';
        empEstudante.disabled = true;
        empEstudante.placeholder = 'Selecione a turma primeiro';

        modalFormEmp.hidden = false;

        if (turmasDisponiveis.length === 0) {
            carregarTurmas();
        } else {
            empTurma.value = '';
        }

        // Verifica disponibilidade em segundo plano (igual ao acervo.js antigo)
        empDispInfo.style.color = '#64748b';
        empDispInfo.textContent = 'Verificando disponibilidade...';
        btnConfirmarEmp.disabled = false;

        try {
            const res = await fetch(`${URL_EMP}?action=checkDisponibilidade&livro=${encodeURIComponent(titulo)}`);
            const resp = await res.json();

            if (!resp.disponivel) {
                empDispInfo.style.color = '#dc2626';
                empDispInfo.textContent = `❌ Indisponível (todos os ${resp.quantidadeTotal} exemplares estão emprestados)`;
                btnConfirmarEmp.disabled = true;
            } else {
                empDispInfo.style.color = '#16a34a';
                empDispInfo.textContent = `✅ ${resp.disponiveis} de ${resp.quantidadeTotal} exemplar(es) disponível(is)`;
            }
        } catch (_) {
            empDispInfo.textContent = '';
        }
    });

    function fecharModalFormEmprestimo() {
        modalFormEmp.hidden = true;
    }

    btnFecharFormEmp?.addEventListener('click', fecharModalFormEmprestimo);
    btnCancelarForm?.addEventListener('click', fecharModalFormEmprestimo);
    modalFormEmp?.addEventListener('click', (e) => {
        if (e.target === modalFormEmp) fecharModalFormEmprestimo();
    });

    async function carregarTurmas() {
        try {
            const res = await fetch(`${URL_EMP}?action=getTurmas`);
            const resp = await res.json();
            if (resp.success && Array.isArray(resp.data)) {
                turmasDisponiveis = resp.data;
                empTurma.innerHTML = '<option value="">Selecione a turma...</option>' +
                    turmasDisponiveis.map(t => `<option value="${t}">${t}</option>`).join('');
            }
        } catch (err) {
            empTurma.innerHTML = '<option value="">Erro ao carregar turmas</option>';
        }
    }

    empTurma?.addEventListener('change', async () => {
        const turma = empTurma.value;
        if (!turma) {
            empEstudante.value = '';
            empEstudante.disabled = true;
            empEstudante.placeholder = 'Selecione a turma primeiro';
            return;
        }

        empEstudante.disabled = true;
        empEstudante.placeholder = 'Carregando estudantes...';

        try {
            let lista = estudantesPorTurma[turma];
            if (!lista) {
                const res = await fetch(`${URL_EMP}?action=getEstudantes&turma=${encodeURIComponent(turma)}`);
                const resp = await res.json();
                lista = resp.success ? resp.data : [];
                estudantesPorTurma[turma] = lista;
            }

            listaEstudantes.innerHTML = lista.map(est => `<option value="${est.nome}">`).join('');
            empEstudante.disabled = false;
            empEstudante.placeholder = 'Digite ou selecione o estudante';
            empEstudante.focus();
        } catch (err) {
            console.error('Erro ao carregar estudantes:', err);
        }
    });

    // =====================================================
    // 4. VERIFICAÇÃO PONTUAL COM GOOGLE (ABA USUARIOS)
    // =====================================================
    function carregarScriptGoogle() {
        if (window.google?.accounts?.id) return Promise.resolve(true);
        return new Promise((resolve) => {
            const script = document.createElement('script');
            script.src = 'https://accounts.google.com/gsi/client';
            script.async = true;
            script.defer = true;
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.head.appendChild(script);
        });
    }

    async function solicitarVerificacaoUsuario(descricaoTexto, callbackAutorizado) {
        acaoPendenteAuth = callbackAutorizado;
        authDescricao.innerHTML = descricaoTexto;
        authFeedback.className = 'bib-msg';
        modalAuthAcao.hidden = false;

        const ok = await carregarScriptGoogle();
        if (!ok || !window.google?.accounts?.id) {
            mostrarMensagem(authFeedback, 'erro', 'Não foi possível carregar o login do Google.');
            return;
        }

        // Garante que sempre peça para escolher a conta e não mantenha sessão ativa
        window.google.accounts.id.disableAutoSelect();

        window.google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            auto_select: false,
            callback: async (response) => {
                mostrarMensagem(authFeedback, 'carregando', 'Verificando e-mail na aba USUARIOS...');

                try {
                    const url = `${WEBAPP_URL}?acao=loginGoogle&token=${encodeURIComponent(response.credential)}&turma=EQUIPE`;
                    const res = await fetch(url);
                    const data = await res.json();

                    if (!data.autorizado || !data.usuario) {
                        mostrarMensagem(
                            authFeedback,
                            'erro',
                            data.erro || 'Acesso negado: seu e-mail não está cadastrado na aba USUARIOS.'
                        );
                        window.google.accounts.id.disableAutoSelect();
                        return;
                    }

                    // Executa a ação (empréstimo ou devolução) passando os dados do responsável
                    const fn = acaoPendenteAuth;
                    acaoPendenteAuth = null;
                    modalAuthAcao.hidden = true;

                    if (typeof fn === 'function') {
                        await fn(data.usuario);
                    }

                    // Encerra imediatamente a sessão após salvar
                    window.google.accounts.id.disableAutoSelect();
                } catch (err) {
                    console.error('Erro na verificação:', err);
                    mostrarMensagem(authFeedback, 'erro', 'Erro ao validar usuário com o servidor.');
                }
            }
        });

        authGoogleWrap.innerHTML = '';
        window.google.accounts.id.renderButton(authGoogleWrap, {
            theme: 'filled_blue',
            size: 'large',
            text: 'continue_with',
            shape: 'pill',
            locale: 'pt-BR'
        });
    }

    btnFecharAuth?.addEventListener('click', () => {
        modalAuthAcao.hidden = true;
        acaoPendenteAuth = null;
    });

    // Submit do Formulário de Empréstimo -> Abre verificação Google
    if (formEmp) {
        formEmp.onsubmit = (e) => {
            e.preventDefault();

            const livro          = empLivroTitulo.value.trim();
            const turma          = empTurma.value;
            const estudante      = empEstudante.value.trim();
            const dataEmprestimo = empDataRetirada.value;
            const dataDevolucao  = empDataPrevista.value;
            const observacoes    = empObservacoes.value.trim();

            if (!livro || !turma || !estudante || !dataEmprestimo || !dataDevolucao) {
                mostrarMensagem(empFeedback, 'erro', 'Preencha todos os campos obrigatórios.');
                return;
            }

            if (new Date(dataDevolucao) <= new Date(dataEmprestimo)) {
                mostrarMensagem(empFeedback, 'erro', 'A data de devolução deve ser posterior ao empréstimo.');
                return;
            }

            // Solicita autenticação pontual na aba USUARIOS
            solicitarVerificacaoUsuario(
                `Confirme sua identidade institucional (aba <strong>USUARIOS</strong>) para registrar o empréstimo de <strong>"${livro}"</strong> para <strong>${estudante}</strong>.`,
                async (usuarioAutorizado) => {
                    btnConfirmarEmp.disabled = true;
                    mostrarMensagem(empFeedback, 'carregando', 'Salvando empréstimo...');

                    const obsComResponsavel = observacoes
                        ? `${observacoes} | Autorizado por: ${usuarioAutorizado.nome} (${usuarioAutorizado.email})`
                        : `Autorizado por: ${usuarioAutorizado.nome} (${usuarioAutorizado.email})`;

                    try {
                        const res = await fetch(URL_EMP, {
                            method: 'POST',
                            body: JSON.stringify({
                                action: 'addEmprestimo',
                                livro: livro,
                                estudante: estudante,
                                turma: turma,
                                data_emprestimo: dataEmprestimo,
                                data_devolucao: dataDevolucao,
                                observacoes: obsComResponsavel
                            })
                        });

                        const resp = await res.json();
                        if (!resp.success) {
                            mostrarMensagem(empFeedback, 'erro', resp.error || 'Erro ao salvar empréstimo.');
                            btnConfirmarEmp.disabled = false;
                            return;
                        }

                        fecharModalFormEmprestimo();
                        mostrarMensagem(
                            statusMsg,
                            'sucesso',
                            `✅ Empréstimo registrado por ${usuarioAutorizado.nome}! Sessão encerrada por segurança.`
                        );
                        await carregarAcervo();
                    } catch (err) {
                        console.error('Erro ao salvar empréstimo:', err);
                        mostrarMensagem(empFeedback, 'erro', 'Erro de conexão ao salvar empréstimo.');
                    } finally {
                        btnConfirmarEmp.disabled = false;
                    }
                }
            );
        };
    }

    // =====================================================
    // 5. HISTÓRICO E DEVOLUÇÃO DE EMPRÉSTIMOS
    // =====================================================
    async function carregarEmprestimos() {
        if (!listaEmpEl) return;
        listaEmpEl.innerHTML = '<p class="bib-vazio"><i class="fas fa-spinner fa-pulse"></i> Carregando empréstimos...</p>';

        try {
            const res = await fetch(`${URL_EMP}?action=getEmprestimos&status=todos`);
            const resp = await res.json();

            if (!resp.success) {
                listaEmpEl.innerHTML = `<p class="bib-vazio">${resp.error || 'Erro ao carregar empréstimos.'}</p>`;
                return;
            }

            const hoje = new Date();
            hoje.setHours(0, 0, 0, 0);

            emprestimosCache = (Array.isArray(resp.data) ? resp.data : []).map(item => {
                const statusRaw = String(item.STATUS || item.status || '').toUpperCase();
                const devReal   = item['DATA DEVOLUCAO REAL'] || item.dataDevolucaoReal || '';
                const dataPrev  = item['DATA DEVOLUCAO'] || item.data_devolucao || item.dataDevolucao || '';

                let statusNorm = 'ATIVO';
                if (statusRaw === 'DEVOLVIDO' || devReal) {
                    statusNorm = 'DEVOLVIDO';
                } else if (dataPrev) {
                    const d = new Date(dataPrev);
                    d.setHours(0, 0, 0, 0);
                    if (hoje > d) statusNorm = 'ATRASADO';
                }

                return {
                    id: item.ID || item.id,
                    livro: item.LIVRO || item.livro || '',
                    estudante: item.ESTUDANTE || item.estudante || '',
                    turma: item.TURMA || item.turma || '',
                    dataEmprestimo: item['DATA EMPRESTIMO'] || item.data_emprestimo || item.dataEmprestimo || '',
                    dataDevolucao: dataPrev,
                    observacoes: item.OBSERVACOES || item.observacoes || '',
                    status: statusNorm
                };
            }).reverse();

            atualizarStatsEmprestimos(emprestimosCache);
            renderizarListaEmprestimos();
        } catch (err) {
            console.error('Erro ao carregar empréstimos:', err);
            listaEmpEl.innerHTML = '<p class="bib-vazio">Erro ao carregar empréstimos.</p>';
        }
    }

    function atualizarStatsEmprestimos(lista) {
        const hojeStr = new Date().toISOString().split('T')[0];
        const ativos    = lista.filter(e => e.status === 'ATIVO' || e.status === 'ATRASADO').length;
        const atrasados = lista.filter(e => e.status === 'ATRASADO').length;
        const hojeCount = lista.filter(e => String(e.dataEmprestimo).startsWith(hojeStr)).length;

        document.getElementById('statEmpAtivos').textContent    = ativos;
        document.getElementById('statEmpHoje').textContent      = hojeCount;
        document.getElementById('statEmpAtrasados').textContent = atrasados;
        document.getElementById('statEmpTotal').textContent     = lista.length;
    }

    function formatarData(val) {
        if (!val) return 'N/A';
        const iso = String(val).match(/^(\d{4})-(\d{2})-(\d{2})/);
        return iso ? `${iso[3]}/${iso[2]}/${iso[1]}` : String(val);
    }

    function renderizarListaEmprestimos() {
        const statusFiltro = filtroStatusEmp?.value || 'todos';
        const termo        = (buscaEmpInput?.value || '').trim().toLowerCase();

        const filtrados = emprestimosCache.filter(item => {
            if (statusFiltro !== 'todos' && item.status !== statusFiltro) return false;
            if (termo) {
                const alvo = `${item.livro} ${item.estudante} ${item.turma}`.toLowerCase();
                if (!alvo.includes(termo)) return false;
            }
            return true;
        });

        if (filtrados.length === 0) {
            listaEmpEl.innerHTML = '<p class="bib-vazio">Nenhum empréstimo encontrado para este filtro.</p>';
            return;
        }

        listaEmpEl.innerHTML = filtrados.map(item => {
            const devolvido = item.status === 'DEVOLVIDO';
            const atrasado  = item.status === 'ATRASADO';

            return `
                <div class="emp-item ${devolvido ? 'devolvido' : ''}">
                    <div class="emp-item-topo">
                        <span class="emp-status-tag ${devolvido ? 'ok' : 'aberto'}" style="${atrasado ? 'background:#fee2e2; color:#dc2626;' : ''}">
                            ${devolvido ? 'Devolvido' : (atrasado ? 'Atrasado' : 'Em andamento')}
                        </span>
                        <small>Retirada: ${formatarData(item.dataEmprestimo)}</small>
                    </div>

                    <h4>${item.livro}</h4>
                    <p class="emp-leitor"><i class="fas fa-user-graduate"></i> <strong>${item.estudante}</strong> • ${item.turma}</p>
                    ${item.observacoes ? `<small style="color:#64748b; display:block; margin-bottom:0.4rem;">${item.observacoes}</small>` : ''}

                    <div class="emp-item-rodape">
                        <span>Devolução prevista: <strong>${formatarData(item.dataDevolucao)}</strong></span>

                        ${!devolvido && item.id ? `
                            <button type="button" class="btn-devolver-livro" data-id="${item.id}" data-livro="${item.livro.replace(/"/g, '&quot;')}">
                                <i class="fas fa-undo-alt"></i> Registrar Devolução
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
        }).join('');

        listaEmpEl.querySelectorAll('.btn-devolver-livro').forEach(btn => {
            btn.addEventListener('click', () => {
                const id    = btn.dataset.id;
                const livro = btn.dataset.livro;

                solicitarVerificacaoUsuario(
                    `Confirme sua identidade (aba <strong>USUARIOS</strong>) para dar baixa na devolução do livro <strong>"${livro}"</strong>.`,
                    async (usuarioAutorizado) => {
                        btn.disabled = true;
                        btn.innerHTML = '<i class="fas fa-spinner fa-pulse"></i> Salvando...';

                        try {
                            const res = await fetch(URL_EMP, {
                                method: 'POST',
                                body: JSON.stringify({
                                    action: 'devolverLivro',
                                    id: id
                                })
                            });

                            const resp = await res.json();
                            if (!resp.success) {
                                mostrarMensagem(statusMsg, 'erro', resp.error || 'Erro ao devolver livro.');
                                btn.disabled = false;
                                btn.innerHTML = '<i class="fas fa-undo-alt"></i> Registrar Devolução';
                                return;
                            }

                            mostrarMensagem(
                                statusMsg,
                                'sucesso',
                                `✅ Devolução confirmada por ${usuarioAutorizado.nome}! Sessão encerrada.`
                            );
                            await Promise.all([carregarAcervo(), carregarEmprestimos()]);
                        } catch (err) {
                            mostrarMensagem(statusMsg, 'erro', 'Erro de conexão ao registrar devolução.');
                            btn.disabled = false;
                        }
                    }
                );
            });
        });
    }

    filtroStatusEmp?.addEventListener('change', renderizarListaEmprestimos);
    buscaEmpInput?.addEventListener('input', renderizarListaEmprestimos);

    // =====================================================
    // INICIALIZAÇÃO
    // =====================================================
    await carregarAcervo();
};