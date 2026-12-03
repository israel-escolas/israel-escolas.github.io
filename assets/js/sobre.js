/**
 * sobre.js
 * - Adaptado para arquitetura SPA (window.initSobre)
 * - Carrega professores da planilha ('HORARIOS', 'PROFESSORES') com cache local para filtragem instantânea
 * - Sem innerHTML com dados externos (proteção contra XSS)
 */
window.initSobre = function () {
    'use strict';

    const $ = (id) => document.getElementById(id);

    const professoresContainer = $('professoresContainer');
    const filtroDisciplina     = $('filtroDisciplina');
    const searchProfessor      = $('searchProfessor');
    const statusEl             = $('professoresStatus');
    const pageRoot             = document.querySelector('.sobre-page');

    if (!professoresContainer || !filtroDisciplina || !pageRoot) return;

    let professoresCache = [];

    function el(tag, classe, texto, atributos) {
        const n = document.createElement(tag);
        if (classe) n.className = classe;
        if (texto != null) n.textContent = texto;
        if (atributos) Object.keys(atributos).forEach((k) => n.setAttribute(k, atributos[k]));
        return n;
    }

    /* =====================================================
       FALLBACK NAS FOTOS DA DIRETORIA
       ===================================================== */
    function initDiretoriaFallbacks() {
        pageRoot.querySelectorAll('.diretoria-avatar').forEach((avatar) => {
            const img = avatar.querySelector('img');
            const iniciais = avatar.getAttribute('data-iniciais') || 'EC';
            if (!img) return;
            img.onerror = () => {
                avatar.textContent = iniciais;
            };
        });
    }

    /* =====================================================
       NORMALIZAÇÃO DE DADOS DOS PROFESSORES
       ===================================================== */
    function corrigirDisciplina(disciplina) {
        if (!disciplina) return '';
        const trim = String(disciplina).trim();
        if (!trim) return '';

        const correcoes = {
            'SOLCIOLOGIA': 'SOCIOLOGIA',
            'RADOSÍNIO LÓGICO': 'RACIOCÍNIO LÓGICO',
            'RADOSINIO LOGICO': 'RACIOCÍNIO LÓGICO',
            'RACIOCINIO LOGICO': 'RACIOCÍNIO LÓGICO',
            'REDIÇÃO': 'REDAÇÃO',
            'PORTUGUES': 'PORTUGUÊS',
            'MATEMATICA': 'MATEMÁTICA',
            'FISICA': 'FÍSICA',
            'CIENCIAS': 'CIÊNCIAS',
            'BIOLOGIA': 'BIOLOGIA',
            'HISTORIA': 'HISTÓRIA',
            'GEOGRAFIA': 'GEOGRAFIA',
            'FILOSOFIA': 'FILOSOFIA',
            'SOCIOLOGIA': 'SOCIOLOGIA',
            'ED. AMBIENTAL': 'EDUCAÇÃO AMBIENTAL',
            'ED AMBIENTAL': 'EDUCAÇÃO AMBIENTAL',
            'EDUCAÇÃO AMBIENTAL': 'EDUCAÇÃO AMBIENTAL',
            'LETRAS': 'LÍNGUA PORTUGUESA'
        };

        return correcoes[trim.toUpperCase()] || trim;
    }

    function formatarExperiencia(exp) {
        if (!exp) return '';
        const s = String(exp).trim();
        if (!s) return '';
        if (s.toLowerCase().includes('ano')) return s;
        const match = s.match(/\d+/);
        return match ? `${match[0]} anos de experiência na instituição.` : s;
    }

    function extrairDisciplinas(prof) {
        const lista = [];
        for (let i = 1; i <= 8; i++) {
            const chave = `DISCIPLINA 0${i}`;
            const corrigida = corrigirDisciplina(prof[chave]);
            if (corrigida && !lista.includes(corrigida)) {
                lista.push(corrigida);
            }
        }
        return lista;
    }

    function processarProfessores(listaBruta) {
        return listaBruta
            .filter((p) => (p.PROFESSORES && String(p.PROFESSORES).trim()) || (p.NOME && String(p.NOME).trim()))
            .map((prof) => {
                const nomeBruto = String(prof.NOME || prof.PROFESSORES || '').trim();
                const nomeUpper = nomeBruto.toUpperCase();

                const nomesFemininos = [
                    'MARIA', 'ANA', 'SOLANGE', 'CLARA', 'LUCIA', 'LÚCIA',
                    'SOFIA', 'JULIA', 'JÚLIA', 'BEATRIZ', 'LUIZA', 'CARLA',
                    'PATRICIA', 'PATRÍCIA', 'JOSEFA', 'CRISTIANY', 'SHEYLA', 'SOCORRO'
                ];
                const ehFeminino =
                    nomeUpper.startsWith('PROFª') ||
                    nomeUpper.includes(' PROFA') ||
                    nomesFemininos.some((n) => nomeUpper.includes(n));

                const titulo = ehFeminino ? 'Profª.' : 'Prof.';
                const nomeDisplay = nomeBruto.replace(/Profª?\.?\s*/i, '').trim();

                const partes = nomeDisplay.split(/\s+/).filter(Boolean);
                let iniciais = 'PR';
                if (partes.length >= 2) {
                    iniciais = (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
                } else if (partes.length === 1) {
                    iniciais = partes[0].slice(0, 2).toUpperCase();
                }

                let fotoUrl = '';
                if (prof.FOTO && String(prof.FOTO).trim() !== '' && typeof window.converterLinksDrive === 'function') {
                    const convertidas = window.converterLinksDrive(String(prof.FOTO));
                    if (convertidas && convertidas.length > 0) fotoUrl = convertidas[0];
                }

                return {
                    titulo,
                    nomeDisplay,
                    iniciais,
                    fotoUrl,
                    formacao: String(prof.FORMACAO || '').trim(),
                    experiencia: formatarExperiencia(prof.EXPERIENCIA),
                    disciplinas: extrairDisciplinas(prof)
                };
            });
    }

    /* =====================================================
       RENDERIZAÇÃO DOS CARDS DE PROFESSORES
       ===================================================== */
    function mostrarEstado(classe, icone, titulo, detalhe) {
        const box = el('div', classe);
        box.appendChild(el('i', `fas ${icone}`, null, { 'aria-hidden': 'true' }));
        box.appendChild(el('p', null, titulo));
        if (detalhe) {
            const pSub = el('p');
            pSub.appendChild(el('small', null, detalhe));
            box.appendChild(pSub);
        }
        professoresContainer.replaceChildren(box);
    }

    function criarCardProfessor(prof) {
        const card = el('article', 'professor-card');
        const areaPrincipal = prof.disciplinas[0] || '';
        const areaUpper = areaPrincipal.toUpperCase();

        if (/PORTUGUÊS|LITERATURA|REDAÇÃO|LETRAS|INGLÊS|ESPANHOL/.test(areaUpper)) {
            card.classList.add('professor-linguas');
        } else if (/MATEMÁTICA|FÍSICA|RACIOCÍNIO|QUÍMICA/.test(areaUpper)) {
            card.classList.add('professor-exatas');
        } else if (/HISTÓRIA|SOCIOLOGIA|FILOSOFIA|GEOGRAFIA/.test(areaUpper)) {
            card.classList.add('professor-humanas');
        } else if (/CIÊNCIAS|BIOLOGIA|AMBIENTAL/.test(areaUpper)) {
            card.classList.add('professor-ciencias');
        }

        // Cabeçalho do card
        const header = el('div', 'professor-header');
        const avatar = el('div', `professor-avatar ${prof.fotoUrl ? 'has-foto' : 'no-foto'}`);

        if (prof.fotoUrl) {
            const img = el('img', 'professor-foto-real', null, {
                src: prof.fotoUrl,
                alt: `${prof.titulo} ${prof.nomeDisplay}`,
                loading: 'lazy'
            });
            img.onerror = () => {
                avatar.classList.remove('has-foto');
                avatar.classList.add('no-foto');
                avatar.textContent = prof.iniciais;
            };
            avatar.appendChild(img);
        } else {
            avatar.textContent = prof.iniciais;
        }

        header.appendChild(avatar);
        header.appendChild(el('h3', 'professor-nome', `${prof.titulo} ${prof.nomeDisplay}`));
        if (areaPrincipal) {
            header.appendChild(el('p', 'professor-area', areaPrincipal));
        }
        card.appendChild(header);

        // Corpo com formação, experiência e disciplinas
        const info = el('div', 'professor-info');

        if (prof.formacao) {
            const formRow = el('div', 'professor-formacao');
            formRow.appendChild(el('i', 'fas fa-graduation-cap', null, { 'aria-hidden': 'true' }));
            formRow.appendChild(el('span', null, prof.formacao));
            info.appendChild(formRow);
        }

        if (prof.experiencia) {
            const expRow = el('div', 'professor-experiencia');
            expRow.appendChild(el('i', 'fas fa-calendar-alt', null, { 'aria-hidden': 'true' }));
            expRow.appendChild(el('span', null, prof.experiencia));
            info.appendChild(expRow);
        }

        if (prof.disciplinas.length > 0) {
            const discWrap = el('div', 'professor-disciplinas');
            const h4 = el('h4');
            h4.appendChild(el('i', 'fas fa-book', null, { 'aria-hidden': 'true' }));
            h4.appendChild(document.createTextNode(' Disciplinas:'));
            discWrap.appendChild(h4);

            const list = el('div', 'disciplinas-list');
            prof.disciplinas.forEach((d) => {
                const tag = el('span', 'disciplina-item');
                tag.appendChild(el('i', 'fas fa-check', null, { 'aria-hidden': 'true' }));
                tag.appendChild(document.createTextNode(' ' + d));
                list.appendChild(tag);
            });
            discWrap.appendChild(list);
            info.appendChild(discWrap);
        } else {
            info.appendChild(el('p', 'sem-disciplinas', 'Disciplinas não informadas'));
        }

        card.appendChild(info);
        return card;
    }

    function exibirProfessores(lista) {
        if (!lista.length) {
            mostrarEstado('sem-dados', 'fa-user-graduate', 'Nenhum professor encontrado com esse filtro.');
            if (statusEl) statusEl.textContent = 'Nenhum professor encontrado.';
            return;
        }

        const frag = document.createDocumentFragment();
        lista.forEach((prof) => frag.appendChild(criarCardProfessor(prof)));
        professoresContainer.replaceChildren(frag);

        if (statusEl) {
            statusEl.textContent = `${lista.length} ${lista.length === 1 ? 'professor exibido' : 'professores exibidos'}.`;
        }
    }

    /* =====================================================
       FILTRAGEM EM MEMÓRIA
       ===================================================== */
    function aplicarFiltros() {
        const discSel = filtroDisciplina.value;
        const termo = (searchProfessor ? searchProfessor.value : '').trim().toLowerCase();

        const filtrados = professoresCache.filter((prof) => {
            const bateDisc = discSel === 'all' || prof.disciplinas.includes(discSel);
            const bateNome = !termo || prof.nomeDisplay.toLowerCase().includes(termo);
            return bateDisc && bateNome;
        });

        exibirProfessores(filtrados);
    }

    filtroDisciplina.onchange = aplicarFiltros;
    if (searchProfessor) searchProfessor.oninput = aplicarFiltros;

    /* =====================================================
       CARREGAMENTO INICIAL
       ===================================================== */
    async function carregarProfessores() {
        mostrarEstado('loading', 'fa-spinner fa-spin', 'Carregando professores...');

        if (typeof window.fetchData !== 'function') {
            mostrarEstado('error', 'fa-exclamation-triangle', 'Serviço de dados indisponível no momento.');
            return;
        }

        try {
            const dados = await window.fetchData('HORARIOS', 'PROFESSORES');
            if (!Array.isArray(dados) || dados.length === 0) {
                mostrarEstado('sem-dados', 'fa-user-graduate', 'Nenhum professor cadastrado.', 'Adicione professores na aba PROFESSORES da planilha HORARIOS.');
                return;
            }

            professoresCache = processarProfessores(dados);

            const disciplinasUnicas = new Set();
            professoresCache.forEach((p) => p.disciplinas.forEach((d) => disciplinasUnicas.add(d)));

            const fragOpts = document.createDocumentFragment();
            fragOpts.appendChild(el('option', null, 'Todas as disciplinas', { value: 'all' }));
            Array.from(disciplinasUnicas)
                .sort((a, b) => a.localeCompare(b, 'pt-BR'))
                .forEach((d) => fragOpts.appendChild(el('option', null, d, { value: d })));
            filtroDisciplina.replaceChildren(fragOpts);

            exibirProfessores(professoresCache);
        } catch (error) {
            console.error('Sobre: erro ao carregar professores:', error);
            mostrarEstado('error', 'fa-exclamation-triangle', 'Erro ao carregar professores.', error.message || 'Verifique a conexão ou a estrutura dos dados.');
        }
    }

    initDiretoriaFallbacks();
    carregarProfessores();
};