// =========================================================
// PORTAL.JS — Área Dinâmica do Estudante + Professor / Gestor
// Integrado com FAILURE_SYSTEM (Atestados) e UPLOAD_IMAGE
// =========================================================

window.initPortal = async function () {
    'use strict';

    const GOOGLE_CLIENT_ID = '226316210091-1aqk6kmc04ps4fsco8fq358iguthflm3.apps.googleusercontent.com';
    const STORAGE_KEY      = 'portal_mariana_sessao_v5';

    // Endpoints oficiais de Atestados e Upload de Arquivos + ID da Pasta no Drive
    const FAILURE_SYSTEM_URL = 'https://script.google.com/macros/s/AKfycbzqG--WPruWDk_IeJv7cByXKgGT7MF1-TKHyi0gD_2MvU-CHkOoPQGkBlCPY76S-Vw/exec';
    const UPLOAD_IMAGE_URL   = 'https://script.google.com/macros/s/AKfycbxdJNG-QIXAZL2SYUO4bwkmdcJmujWXaUFqXcCGX5_XkqsY7qywl1AcgCOYk2m0Y5E/exec';
    const PASTA_ATESTADOS_ID = '1hp-uuqN3Tp92ctHv43zpbjqhVZwJxcIF';

    const loginBox     = document.getElementById('portalLoginBox');
    const dashboardBox = document.getElementById('portalDashboard');
    const turmaSelect  = document.getElementById('selectTurmaLogin');
    const btnContainer = document.getElementById('googleBtnContainer');
    const statusMsg    = document.getElementById('portalStatusMsg');
    const btnLogout    = document.getElementById('btnLogoutPortal');

    // Elementos Estudante
    const areaDinamicaAluno = document.getElementById('alunoAreaDinamica');
    const formJust          = document.getElementById('formJustificativa');
    const btnEnviar         = document.getElementById('btnEnviarJust');
    const justFeedback      = document.getElementById('justFeedback');
    const listaHistEl       = document.getElementById('listaMinhasJustificativas');
    const fichaConteudoEl   = document.getElementById('conteudoFichaAluno');

    // Elementos Professor / Gestor
    const equipeResumoEl        = document.getElementById('equipePerfilResumo');
    const fichaFuncionalEl      = document.getElementById('conteudoFichaFuncional');
    const gridDiasSemanaEl      = document.getElementById('gridDiasSemana');
    const calSemanaLabelEl      = document.getElementById('calSemanaLabel');
    const diaTituloEl           = document.getElementById('diaSelecionadoTitulo');
    const diaTotalEl            = document.getElementById('diaSelecionadoTotal');
    const listaDiaEl            = document.getElementById('listaJustificativasDia');

    // Lançamento de Justificativa pela Equipe
    const btnAbrirFormJustEq    = document.getElementById('btnAbrirFormJustEquipe');
    const btnFecharFormJustEq   = document.getElementById('btnFecharFormJustEquipe');
    const boxFormJustEq         = document.getElementById('boxFormJustEquipe');
    const formJustEq            = document.getElementById('formJustEquipe');
    const eqJustTurma           = document.getElementById('eqJustTurma');
    const eqJustAluno           = document.getElementById('eqJustAluno');
    const eqJustFeedback        = document.getElementById('eqJustFeedback');
    const btnEnviarJustEq       = document.getElementById('btnEnviarJustEquipe');

    // Consulta de Fichas (Equipe)
    const selectTurmaConsulta   = document.getElementById('selectTurmaConsulta');
    const inputFiltroAluno      = document.getElementById('inputFiltroAluno');
    const listaAlunosBox        = document.getElementById('listaAlunosTurmaBox');
    const fichaConsultaResEl    = document.getElementById('fichaAlunoSelecionadoBox');

    // Corpo Docente (Gestão)
    const listaDocentesEl       = document.getElementById('listaCorpoDocente');

    if (!loginBox || !dashboardBox) return;

    const ROTULOS_TURMAS = {
        DADOS_1_MAT: { serie: '1º Ano', turno: 'Matutino',   padraoAtestado: '1º ANO MATUTINO' },
        DADOS_1_VES: { serie: '1º Ano', turno: 'Vespertino', padraoAtestado: '1º ANO VESPERTINO' },
        DADOS_2_MAT: { serie: '2º Ano', turno: 'Matutino',   padraoAtestado: '2º ANO MATUTINO' },
        DADOS_2_VES: { serie: '2º Ano', turno: 'Vespertino', padraoAtestado: '2º ANO VESPERTINO' },
        DADOS_3_MAT: { serie: '3º Ano', turno: 'Matutino',   padraoAtestado: '3º ANO MATUTINO' },
        DADOS_3_VES: { serie: '3º Ano', turno: 'Vespertino', padraoAtestado: '3º ANO VESPERTINO' }
    };

    let usuarioAtual = null;
    let fichaCache   = null;
    let todasJustificativasCache = [];
    let alunosTurmaCache = [];
    let equipeDocenteCache = null;
    let dataReferenciaSemana = new Date();
    let dataSelecionadaISO   = toISODate(new Date());

    function mostrarMensagem(el, tipo, texto) {
        if (!el) return;
        el.className = `portal-msg ${tipo}`;
        el.textContent = texto;
    }

    function ehPerfilEquipe(perfil) {
        return perfil === 'professor' || perfil === 'gestor';
    }

    function ehPerfilGestor(perfil) {
        return perfil === 'gestor';
    }

    // =====================================================
    // UTILITÁRIOS DE DATA, TEXTO E NORMALIZAÇÃO
    // =====================================================
    function toISODate(date) {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    function somarDiasISO(isoInicio, qtdDias) {
        const [y, m, d] = isoInicio.split('-').map(Number);
        const dt = new Date(y, m - 1, d + Math.max(0, (Number(qtdDias) || 1) - 1));
        return toISODate(dt);
    }

    function calcularQtdDias(inicioISO, fimISO) {
        if (!inicioISO) return 1;
        if (!fimISO || fimISO <= inicioISO) return 1;
        const [y1, m1, d1] = inicioISO.split('-').map(Number);
        const [y2, m2, d2] = fimISO.split('-').map(Number);
        const t1 = new Date(y1, m1 - 1, d1).getTime();
        const t2 = new Date(y2, m2 - 1, d2).getTime();
        return Math.max(1, Math.round((t2 - t1) / 86400000) + 1);
    }

    function normalizarDataPlanilha(valor) {
        if (!valor) return '';
        if (valor instanceof Date && !isNaN(valor.getTime())) return toISODate(valor);
        const str = String(valor).trim();

        const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;

        const brMatch = str.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
        if (brMatch) return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`;

        const parsed = new Date(str);
        if (!isNaN(parsed.getTime())) {
            return toISODate(parsed);
        }

        return '';
    }

    function formatarTurmaParaAtestado(usuarioOuChave) {
        if (typeof usuarioOuChave === 'string' && ROTULOS_TURMAS[usuarioOuChave]) {
            return ROTULOS_TURMAS[usuarioOuChave].padraoAtestado;
        }
        if (usuarioOuChave?.turmaChave && ROTULOS_TURMAS[usuarioOuChave.turmaChave]) {
            return ROTULOS_TURMAS[usuarioOuChave.turmaChave].padraoAtestado;
        }
        const bruto = `${usuarioOuChave?.serie || ''} ${usuarioOuChave?.turno || ''}`.toUpperCase();
        if (/1.*MAT/.test(bruto)) return '1º ANO MATUTINO';
        if (/1.*VES/.test(bruto)) return '1º ANO VESPERTINO';
        if (/2.*MAT/.test(bruto)) return '2º ANO MATUTINO';
        if (/2.*VES/.test(bruto)) return '2º ANO VESPERTINO';
        if (/3.*MAT/.test(bruto)) return '3º ANO MATUTINO';
        if (/3.*VES/.test(bruto)) return '3º ANO VESPERTINO';
        return bruto.trim() || 'ESTUDANTE';
    }

    function formatarLinkFotoDrive(valor) {
        const url = String(valor || '').trim();
        if (!url) return '';
        const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/) || url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
        if (match && match[1]) {
            return `https://drive.google.com/thumbnail?id=${match[1]}&sz=w400`;
        }
        return url;
    }

    function escapeHTML(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function parearCursosComAnos(cursosRaw, anosRaw) {
        if (Array.isArray(cursosRaw)) return cursosRaw;
        const cursos = String(cursosRaw || '').split(',').map(s => s.trim()).filter(Boolean);
        const anos   = String(anosRaw || '').split(',').map(s => s.trim()).filter(Boolean);
        return cursos.map((curso, idx) => ({ curso, ano: anos[idx] || '' }));
    }

    // Lê campos independentemente de maiúsculas, minúsculas ou acentos
    function obterValorColuna(obj, chavesCandidatas) {
        if (!obj || typeof obj !== 'object') return '';
        const mapa = {};
        Object.keys(obj).forEach(k => {
            const limpa = k.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();
            mapa[limpa] = obj[k];
        });
        for (const c of chavesCandidatas) {
            const cLimpa = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();
            if (mapa[cLimpa] !== undefined && mapa[cLimpa] !== null && String(mapa[cLimpa]).trim() !== '') {
                return mapa[cLimpa];
            }
        }
        return '';
    }

    // Normaliza cada registro vindo do FAILURE_SYSTEM
    function normalizarRegistroAtestado(raw, indexNaPlanilha) {
        const inicioBruto = obterValorColuna(raw, ['Datainicio', 'Data Inicio', 'Data_Inicio', 'Inicio', 'Data']);
        const fimBruto    = obterValorColuna(raw, ['Datafim', 'Data Fim', 'Data_Fim', 'Fim', 'Termino']);

        const inicioISO = normalizarDataPlanilha(inicioBruto);
        const fimISO    = normalizarDataPlanilha(fimBruto) || inicioISO;
        const diasBruto = obterValorColuna(raw, ['Dias', 'QtdDias', 'Duracao']);
        const qtdDias   = diasBruto ? Math.max(1, Number(diasBruto)) : calcularQtdDias(inicioISO, fimISO);

        return {
            _linha:        indexNaPlanilha + 2,
            NOME:          String(obterValorColuna(raw, ['Nome', 'Estudante', 'Aluno', 'Funcionario']) || 'Estudante'),
            TURMA:         String(obterValorColuna(raw, ['Turma', 'Serie', 'Grupo']) || ''),
            DATA_INICIO:   inicioISO,
            DATA_FIM:      fimISO,
            DIAS:          qtdDias,
            JUSTIFICATIVA: String(obterValorColuna(raw, ['Motivo', 'Justificativa', 'Descricao']) || ''),
            OBS:           String(obterValorColuna(raw, ['Observacoes', 'Obs', 'Observacao']) || ''),
            LINK:          String(obterValorColuna(raw, ['Link', 'Arquivo', 'Url', 'Comprovante']) || ''),
            NOME_ARQUIVO:  String(obterValorColuna(raw, ['NomeArquivo', 'Nome_Arquivo']) || ''),
            STATUS:        String(obterValorColuna(raw, ['Status', 'Situacao']) || 'Pendente'),
            TIPO:          String(obterValorColuna(raw, ['Tipo']) || 'Aluno')
        };
    }

    function justificativaCobreDia(item, alvoISO) {
        if (!item.DATA_INICIO) return false;
        const fim = item.DATA_FIM || item.DATA_INICIO;
        return alvoISO >= item.DATA_INICIO && alvoISO <= fim;
    }

    // =====================================================
    // UPLOAD DE ARQUIVO VIA UPLOAD_IMAGE NA PASTA ATESTADOS
    // =====================================================
    function fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('Falha ao ler o arquivo selecionado.'));
            reader.readAsDataURL(file);
        });
    }

    async function enviarArquivoParaUploadImage(file, nomePessoa) {
        if (!file) return { link: '', nomeArquivo: '' };

        if (file.size > 10 * 1024 * 1024) {
            throw new Error('O arquivo ultrapassa o limite de 10 MB.');
        }

        const extensoesPermitidas = ['.pdf', '.jpg', '.jpeg', '.png'];
        const nomeLower = file.name.toLowerCase();
        if (!extensoesPermitidas.some(ext => nomeLower.endsWith(ext))) {
            throw new Error('Formato não permitido! Use PDF, JPG ou PNG.');
        }

        const base64Completo = await fileToBase64(file);
        const base64Puro     = base64Completo.split(',')[1] || base64Completo;

        const agora = new Date();
        const timestamp = agora.getFullYear() +
            String(agora.getMonth() + 1).padStart(2, '0') +
            String(agora.getDate()).padStart(2, '0') + '_' +
            String(agora.getHours()).padStart(2, '0') +
            String(agora.getMinutes()).padStart(2, '0') +
            String(agora.getSeconds()).padStart(2, '0');

        const nomeLimpo   = (nomePessoa || 'ESTUDANTE').replace(/\s+/g, '_').toUpperCase().replace(/[^A-Z0-9_]/g, '');
        const extensao    = file.name.split('.').pop().toLowerCase();
        const nomeArquivo = `${timestamp}_${nomeLimpo}.${extensao}`;

        const pastaDestinoId = (typeof PASTAS_DRIVE !== 'undefined' && PASTAS_DRIVE.ATESTADOS)
            ? PASTAS_DRIVE.ATESTADOS
            : PASTA_ATESTADOS_ID;

        const formData = new FormData();
        formData.append('data', base64Puro);
        formData.append('name', nomeArquivo);
        formData.append('mime', file.type || 'application/octet-stream');
        formData.append('folderId', pastaDestinoId);

        const response  = await fetch(UPLOAD_IMAGE_URL, { method: 'POST', body: formData });
        const resultado = await response.json();

        if (resultado.url || resultado.fileId) {
            const link = resultado.url || `https://drive.google.com/file/d/${resultado.fileId}/view`;
            return { link, nomeArquivo };
        }

        throw new Error(resultado.error || 'Falha ao enviar o anexo para a pasta de atestados no Google Drive.');
    }

    async function buscarTodosAtestadosDoFailureSystem() {
        const response  = await fetch(FAILURE_SYSTEM_URL);
        const resultado = await response.json();

        console.log('[DIAGNÓSTICO FAILURE_SYSTEM GET]:', resultado);

        const listaBruta = Array.isArray(resultado)
            ? resultado
            : (resultado.data || resultado.registros || resultado.atestados || resultado.rows || []);

        if (!Array.isArray(listaBruta)) {
            throw new Error(resultado.error || 'Não foi possível ler os registros da planilha de atestados.');
        }

        const normalizados = listaBruta.map((item, idx) => normalizarRegistroAtestado(item, idx));
        console.log('[DIAGNÓSTICO NORMALIZADOS]:', normalizados);
        return normalizados;
    }

    // =====================================================
    // NAVEGAÇÃO DINÂMICA DA ÁREA DO ESTUDANTE
    // =====================================================
    function abrirPainelEstudante(alvoId) {
        if (!areaDinamicaAluno || ehPerfilEquipe(usuarioAtual?.perfil)) return;

        document.querySelectorAll('.acao-btn').forEach(btn => {
            btn.classList.toggle('ativo', btn.dataset.alvo === alvoId);
        });

        document.querySelectorAll('.view-painel').forEach(painel => {
            painel.hidden = (painel.id !== alvoId);
        });

        areaDinamicaAluno.hidden = false;

        if (alvoId === 'viewJustificar') {
            const inputData = document.getElementById('justData');
            if (inputData && !inputData.value) {
                inputData.value = toISODate(new Date());
            }
        } else if (alvoId === 'viewHistorico') {
            carregarHistoricoJustificativas(usuarioAtual.nome);
        } else if (alvoId === 'viewFicha') {
            carregarFichaEstudante();
        }
    }

    function fecharPaineisEstudante() {
        if (areaDinamicaAluno) areaDinamicaAluno.hidden = true;
        document.querySelectorAll('.acao-btn').forEach(btn => btn.classList.remove('ativo'));
        document.querySelectorAll('.view-painel').forEach(p => p.hidden = true);
    }

    document.querySelectorAll('.acao-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const alvo = btn.dataset.alvo;
            if (btn.classList.contains('ativo')) {
                fecharPaineisEstudante();
            } else {
                abrirPainelEstudante(alvo);
            }
        });
    });

    document.querySelectorAll('.btn-fechar-view').forEach(btn => {
        btn.addEventListener('click', fecharPaineisEstudante);
    });

    // =====================================================
    // RENDERIZAÇÃO DE FICHA CADASTRAL DO ESTUDANTE
    // =====================================================
    function obterCampoFicha(ficha, candidatos) {
        const mapa = {};
        Object.keys(ficha).forEach(k => {
            mapa[k.trim().toUpperCase()] = ficha[k];
        });
        for (const c of candidatos) {
            const val = mapa[c.toUpperCase()];
            if (val !== undefined && val !== null && String(val).trim() !== '') {
                return String(val).trim();
            }
        }
        return '';
    }

    function classificarCampoFicha(chaveUpper) {
        if (/E-?MAIL|TELEFONE|CELULAR|WHATSAPP|ENDERE[CÇ]O|BAIRRO|CIDADE|CEP|RUA/.test(chaveUpper)) return 'contato';
        if (/M[ÃA]E|PAI|RESPONS[ÁA]VEL|FILIA[CÇ][ÃA]O/.test(chaveUpper)) return 'familia';
        if (/MATR[ÍI]CULA|S[ÉE]RIE|TURMA|TURNO|SITUA[CÇ][ÃA]O|INEP|NIS|BOLSA|TRANSPORTE/.test(chaveUpper)) return 'escolar';
        return 'pessoal';
    }

    function iconeParaCampo(chaveUpper) {
        if (/E-?MAIL/.test(chaveUpper)) return 'fa-envelope';
        if (/TELEFONE|CELULAR|WHATSAPP|CONTATO/.test(chaveUpper)) return 'fa-phone';
        if (/ENDERE[CÇ]O|BAIRRO|CIDADE|CEP|RUA|NUMERO|CITY/.test(chaveUpper)) return 'fa-map-marker-alt';
        if (/DATA|NASCIMENTO|ADMISSAO|EMISSAO/.test(chaveUpper)) return 'fa-calendar-alt';
        if (/CPF|RG|CERTID[ÃA]O|INEP|NIS|PIS|TITULO|RESERVISTA|CARTEIRA/.test(chaveUpper)) return 'fa-id-card';
        if (/M[ÃA]E|PAI|RESPONS[ÁA]VEL|CONJUGE/.test(chaveUpper)) return 'fa-user-friends';
        if (/MATR[ÍI]CULA|S[ÉE]RIE|TURMA|TURNO|CARGO|FUNCAO|VINCULO/.test(chaveUpper)) return 'fa-graduation-cap';
        return 'fa-info-circle';
    }

    function formatarValorCampo(chaveUpper, valorBruto) {
        if (/DATA|NASCIMENTO|ADMISSAO|EMISSAO/.test(chaveUpper)) {
            const iso = normalizarDataPlanilha(valorBruto);
            if (iso) {
                const [y, m, d] = iso.split('-');
                return `${d}/${m}/${y}`;
            }
        }
        return String(valorBruto).trim();
    }

    function montarHtmlFichaCadastral(ficha, fallbackFoto, fallbackNome, fallbackTurma) {
        const linkFotoBruto = obterCampoFicha(ficha, ['FOTO', 'FOTOURL', 'IMAGEM']);
        const fotoFinal = formatarLinkFotoDrive(linkFotoBruto) || fallbackFoto || 'assets/img/LOGO3.png';

        const nomeAluno  = obterCampoFicha(ficha, ['NOME CIVIL', 'NOME', 'ESTUDANTE']) || fallbackNome || 'Estudante';
        const turmaLabel = obterCampoFicha(ficha, ['TURMAROTULO']) || fallbackTurma || '';
        const situacao   = obterCampoFicha(ficha, ['SITUAÇÃO', 'SITUACAO']) || 'Cursando';
        const matricula  = obterCampoFicha(ficha, ['MATRÍCULA', 'MATRICULA', 'RA', 'CÓDIGO']);

        const ignorar = new Set([
            'FOTO', 'FOTOURL', 'IMAGEM', 'TURMAROTULO', 'TOKEN', 'PERFIL', 'AUTORIZADO', 'SUCESSO',
            'NOME CIVIL', 'NOME', 'ESTUDANTE', 'SITUAÇÃO', 'SITUACAO'
        ]);

        const grupos = {
            escolar: { titulo: 'Dados Escolares', icone: 'fa-school', itens: [] },
            pessoal: { titulo: 'Documentos & Dados Pessoais', icone: 'fa-user', itens: [] },
            contato: { titulo: 'Contato & Endereço', icone: 'fa-address-book', itens: [] },
            familia: { titulo: 'Filiação & Responsáveis', icone: 'fa-users', itens: [] }
        };

        const vistos = new Set();
        Object.keys(ficha).forEach(k => {
            const norm = k.trim().toUpperCase();
            if (ignorar.has(norm) || vistos.has(norm)) return;

            const val = ficha[k];
            if (val === null || val === undefined || String(val).trim() === '') return;
            if (/^https?:\/\/drive\.google\.com/i.test(String(val).trim())) return;

            vistos.add(norm);
            const valorFormatado = formatarValorCampo(norm, val);
            const categoria = classificarCampoFicha(norm);
            const copiavel = /MATR[ÍI]CULA|CPF|INEP|NIS|E-?MAIL|TELEFONE|CELULAR/.test(norm);

            grupos[categoria].itens.push({
                label: norm,
                valor: valorFormatado,
                icone: iconeParaCampo(norm),
                copiavel
            });
        });

        const gruposHtml = Object.values(grupos)
            .filter(g => g.itens.length > 0)
            .map(grupo => `
                <section class="ficha-secao">
                    <h4 class="ficha-secao-titulo">
                        <i class="fas ${grupo.icone}" aria-hidden="true"></i>
                        <span>${grupo.titulo}</span>
                    </h4>
                    <div class="ficha-grid">
                        ${grupo.itens.map(item => `
                            <div class="ficha-campo">
                                <div class="ficha-campo-topo">
                                    <span class="ficha-label">
                                        <i class="fas ${item.icone}" aria-hidden="true"></i> ${escapeHTML(item.label)}
                                    </span>
                                    ${item.copiavel ? `
                                        <button type="button" class="btn-copiar-dado" data-copiar="${escapeHTML(item.valor)}" title="Copiar ${escapeHTML(item.label)}">
                                            <i class="far fa-copy"></i>
                                        </button>
                                    ` : ''}
                                </div>
                                <strong class="ficha-valor">${escapeHTML(item.valor)}</strong>
                            </div>
                        `).join('')}
                    </div>
                </section>
            `).join('');

        return `
            <div class="ficha-hero-card">
                <div class="ficha-foto-wrapper">
                    <img
                        src="${escapeHTML(fotoFinal)}"
                        alt="Foto de ${escapeHTML(nomeAluno)}"
                        class="ficha-foto-img"
                        referrerpolicy="no-referrer"
                        onerror="this.onerror=null;this.src='assets/img/LOGO3.png';"
                    >
                </div>
                <div class="ficha-hero-info">
                    <div class="ficha-hero-badges">
                        <span class="ficha-status-pill">${escapeHTML(situacao)}</span>
                        ${turmaLabel ? `<span class="ficha-turma-pill"><i class="fas fa-graduation-cap"></i> ${escapeHTML(turmaLabel)}</span>` : ''}
                    </div>
                    <h4>${escapeHTML(nomeAluno)}</h4>
                    ${matricula ? `<p class="ficha-matricula-linha">Matrícula: <strong>${escapeHTML(matricula)}</strong></p>` : ''}
                </div>
            </div>
            <div class="ficha-secoes-lista">
                ${gruposHtml || '<p class="historico-vazio">Nenhum dado adicional registrado na ficha.</p>'}
            </div>
        `;
    }

    function ativarBotoesCopiar(container) {
        if (!container) return;
        container.querySelectorAll('.btn-copiar-dado').forEach(btn => {
            btn.addEventListener('click', async () => {
                const texto = btn.dataset.copiar || '';
                if (!texto) return;
                try {
                    await navigator.clipboard.writeText(texto);
                    btn.innerHTML = '<i class="fas fa-check"></i>';
                    btn.classList.add('copiado');
                    setTimeout(() => {
                        btn.innerHTML = '<i class="far fa-copy"></i>';
                        btn.classList.remove('copiado');
                    }, 1500);
                } catch (_) {}
            });
        });
    }

    async function carregarFichaEstudante() {
        if (!fichaConteudoEl || !usuarioAtual) return;

        if (fichaCache) {
            fichaConteudoEl.innerHTML = montarHtmlFichaCadastral(fichaCache, usuarioAtual.foto, usuarioAtual.nome, usuarioAtual.turmaRotulo);
            ativarBotoesCopiar(fichaConteudoEl);
            return;
        }

        fichaConteudoEl.innerHTML = '<p class="historico-vazio"><i class="fas fa-spinner fa-pulse"></i> Buscando dados na secretaria...</p>';

        try {
            const params = new URLSearchParams({
                acao: 'minhaFicha',
                token: usuarioAtual.token || '',
                turma: usuarioAtual.turmaChave || ''
            });

            const res = await fetch(`${WEBAPP_URL}?${params.toString()}`);
            const dados = await res.json();

            if (dados.error) {
                if (/token|expir|inválid|autoriz/i.test(dados.error)) {
                    fichaConteudoEl.innerHTML = `
                        <p class="historico-vazio">
                            Sua sessão de segurança expirou. Clique em <strong>Sair</strong> no topo e entre novamente com o Google.
                        </p>`;
                    return;
                }
                fichaConteudoEl.innerHTML = `<p class="historico-vazio">${escapeHTML(dados.error)}</p>`;
                return;
            }

            fichaCache = dados;
            fichaConteudoEl.innerHTML = montarHtmlFichaCadastral(dados, usuarioAtual.foto, usuarioAtual.nome, usuarioAtual.turmaRotulo);
            ativarBotoesCopiar(fichaConteudoEl);
        } catch (err) {
            console.error('Erro ao buscar ficha:', err);
            fichaConteudoEl.innerHTML = '<p class="historico-vazio">Erro ao carregar sua ficha cadastral.</p>';
        }
    }

    // =====================================================
    // HISTÓRICO DE JUSTIFICATIVAS DO ESTUDANTE (VIA FAILURE_SYSTEM)
    // =====================================================
    async function carregarHistoricoJustificativas(nomeAluno) {
        if (!listaHistEl || !nomeAluno) return;
        listaHistEl.innerHTML = '<p class="historico-vazio"><i class="fas fa-spinner fa-pulse"></i> Carregando registros...</p>';

        try {
            const todos = await buscarTodosAtestadosDoFailureSystem();
            const alvoNorm = nomeAluno.trim().toUpperCase();
            const lista = todos
                .filter(r => r.NOME.trim().toUpperCase() === alvoNorm)
                .sort((a, b) => b.DATA_INICIO.localeCompare(a.DATA_INICIO));

            if (lista.length === 0) {
                listaHistEl.innerHTML = '<p class="historico-vazio">Nenhuma justificativa enviada até o momento.</p>';
                return;
            }

            listaHistEl.innerHTML = lista.map((item) => {
                const diasTxt = item.DIAS > 1 ? `${item.DIAS} dias` : '1 dia';
                const dataFmt = item.DATA_INICIO ? item.DATA_INICIO.split('-').reverse().join('/') : '';

                return `
                    <div class="historico-item">
                        <div class="historico-item-top">
                            <span><i class="fas fa-calendar-day"></i> ${escapeHTML(dataFmt)} • ${escapeHTML(item.STATUS)}</span>
                            <span>${escapeHTML(diasTxt)}</span>
                        </div>
                        <strong>${escapeHTML(item.JUSTIFICATIVA)}</strong>
                        ${item.OBS ? `<p>${escapeHTML(item.OBS)}</p>` : ''}
                        ${item.LINK ? `
                            <a href="${escapeHTML(item.LINK)}" target="_blank" rel="noopener noreferrer" class="btn-ver-comprovante">
                                <i class="fas fa-paperclip"></i> Ver Comprovante Anexado
                            </a>
                        ` : ''}
                    </div>
                `;
            }).join('');
        } catch (err) {
            console.error('Erro ao buscar histórico:', err);
            listaHistEl.innerHTML = '<p class="historico-vazio">Não foi possível carregar o histórico agora.</p>';
        }
    }

    // =====================================================
    // ÁREA DO PROFESSOR & GESTOR — RESUMO E FICHA FUNCIONAL
    // =====================================================
    function renderizarResumoProfissional(usuario) {
        if (!equipeResumoEl) return;

        const ficha = usuario.fichaFuncional || {};
        const temFormacao   = Boolean(usuario.formacao);
        const temTempo      = Boolean(usuario.tempo);
        const disciplinas   = Array.isArray(usuario.disciplinas) ? usuario.disciplinas : [];
        const graduacoes    = parearCursosComAnos(usuario.graduacoes || ficha.GRADUACAO, ficha.CONCLUSAO);
        const posGraduacoes = parearCursosComAnos(usuario.posGraduacoes || ficha.POS, ficha.CONCLUSAOPOS);

        if (!temFormacao && !temTempo && disciplinas.length === 0 && graduacoes.length === 0 && posGraduacoes.length === 0) {
            equipeResumoEl.hidden = true;
            return;
        }

        const tempoFormatado = temTempo
            ? (/ano/i.test(String(usuario.tempo)) ? usuario.tempo : `${usuario.tempo} ${Number(usuario.tempo) === 1 ? 'ano' : 'anos'} de experiência`)
            : '';

        equipeResumoEl.hidden = false;
        equipeResumoEl.innerHTML = `
            <div class="equipe-prof-dados">
                ${temFormacao ? `
                    <div class="equipe-meta-item">
                        <i class="fas fa-user-graduate" aria-hidden="true"></i>
                        <div>
                            <small>Área de Formação</small>
                            <strong>${escapeHTML(usuario.formacao)}</strong>
                        </div>
                    </div>
                ` : ''}
                ${tempoFormatado ? `
                    <div class="equipe-meta-item">
                        <i class="fas fa-award" aria-hidden="true"></i>
                        <div>
                            <small>Tempo de Atuação</small>
                            <strong>${escapeHTML(tempoFormatado)}</strong>
                        </div>
                    </div>
                ` : ''}
            </div>

            ${graduacoes.length > 0 ? `
                <div class="equipe-disciplinas-box">
                    <span class="equipe-disc-label"><i class="fas fa-graduation-cap"></i> Graduação:</span>
                    <div class="equipe-disc-chips">
                        ${graduacoes.map(g => `
                            <span class="formacao-chip">
                                ${escapeHTML(g.curso)}
                                ${g.ano ? `<span class="ano-pill">${escapeHTML(g.ano)}</span>` : ''}
                            </span>
                        `).join('')}
                    </div>
                </div>
            ` : ''}

            ${posGraduacoes.length > 0 ? `
                <div class="equipe-disciplinas-box">
                    <span class="equipe-disc-label"><i class="fas fa-certificate"></i> Pós-Graduação:</span>
                    <div class="equipe-disc-chips">
                        ${posGraduacoes.map(p => `
                            <span class="formacao-chip pos">
                                ${escapeHTML(p.curso)}
                                ${p.ano ? `<span class="ano-pill">${escapeHTML(p.ano)}</span>` : ''}
                            </span>
                        `).join('')}
                    </div>
                </div>
            ` : ''}

            ${disciplinas.length > 0 ? `
                <div class="equipe-disciplinas-box">
                    <span class="equipe-disc-label"><i class="fas fa-book-open"></i> Disciplinas:</span>
                    <div class="equipe-disc-chips">
                        ${disciplinas.map(d => `<span class="disc-chip">${escapeHTML(d)}</span>`).join('')}
                    </div>
                </div>
            ` : ''}
        `;
    }

    function renderizarFichaFuncionalServidor(usuario) {
        if (!fichaFuncionalEl) return;

        const ficha = usuario.fichaFuncional || {};
        const fotoFinal = formatarLinkFotoDrive(ficha.FOTO || usuario.foto) || 'assets/img/LOGO3.png';
        const graduacoes    = parearCursosComAnos(usuario.graduacoes || ficha.GRADUACAO, ficha.CONCLUSAO);
        const posGraduacoes = parearCursosComAnos(usuario.posGraduacoes || ficha.POS, ficha.CONCLUSAOPOS);

        const ignorar = new Set([
            'FOTO', 'NOME', 'PERFIL', 'STATUS',
            'GRADUACAO', 'CONCLUSAO', 'POS', 'CONCLUSAOPOS', 'DISCIPLINAS'
        ]);

        const grupos = {
            funcional: { titulo: 'Dados Funcionais & Lotação', icone: 'fa-briefcase', itens: [] },
            pessoal:   { titulo: 'Dados Pessoais & Filiação',  icone: 'fa-user',      itens: [] },
            docs:      { titulo: 'Documentação',               icone: 'fa-id-card',   itens: [] },
            contato:   { titulo: 'Endereço & Contato',         icone: 'fa-map-marked-alt', itens: [] },
            bancario:  { titulo: 'Dados Bancários',            icone: 'fa-university', itens: [] }
        };

        Object.keys(ficha).forEach(k => {
            const norm = k.trim().toUpperCase();
            if (ignorar.has(norm)) return;

            const val = ficha[k];
            if (val === null || val === undefined || String(val).trim() === '') return;

            const valorFormatado = formatarValorCampo(norm, val);
            const copiavel = /MATRICULA|CPF|RG|PIS|TITULO|EMAIL|CONTATO|CEP|CONTA|AGENCIA/.test(norm);

            let cat = 'pessoal';
            if (/MATRICULA|VINCULO|CARGA|ADMISSAO|CARGO|FUNCAO|SEGMENTO|HABILITACAO|LOCAL|FORMACAO|TEMPO/.test(norm)) {
                cat = 'funcional';
            } else if (/CPF|RG|ORGAO|EMISSAO|PIS|TITULO|ZONA|SECAO|RESERVISTA|CARTEIRA|SERIE|UF/.test(norm)) {
                cat = 'docs';
            } else if (/ENDERECO|NUMERO|BAIRRO|CEP|CIDADE|CITY|CONTATO|EMAIL/.test(norm)) {
                cat = 'contato';
            } else if (/CONTA|AGENCIA/.test(norm)) {
                cat = 'bancario';
            }

            grupos[cat].itens.push({
                label: norm,
                valor: valorFormatado,
                icone: iconeParaCampo(norm),
                copiavel,
                sensivel: cat === 'bancario'
            });
        });

        const formacaoHtml = (graduacoes.length > 0 || posGraduacoes.length > 0) ? `
            <section class="ficha-secao">
                <h4 class="ficha-secao-titulo">
                    <i class="fas fa-graduation-cap" aria-hidden="true"></i>
                    <span>Formação Acadêmica (Cursos &amp; Conclusão)</span>
                </h4>
                <div class="formacao-timeline-grid">
                    ${graduacoes.map(g => `
                        <div class="formacao-card-item">
                            <span class="formacao-tipo">Graduação</span>
                            <strong>${escapeHTML(g.curso)}</strong>
                            ${g.ano ? `<small><i class="far fa-calendar-check"></i> Conclusão: ${escapeHTML(g.ano)}</small>` : ''}
                        </div>
                    `).join('')}
                    ${posGraduacoes.map(p => `
                        <div class="formacao-card-item is-pos">
                            <span class="formacao-tipo">Pós-Graduação</span>
                            <strong>${escapeHTML(p.curso)}</strong>
                            ${p.ano ? `<small><i class="far fa-calendar-check"></i> Conclusão: ${escapeHTML(p.ano)}</small>` : ''}
                        </div>
                    `).join('')}
                </div>
            </section>
        ` : '';

        const secoesHtml = Object.entries(grupos)
            .filter(([, g]) => g.itens.length > 0)
            .map(([chaveGrupo, grupo]) => {
                const ehBancario = chaveGrupo === 'bancario';
                return `
                    <section class="ficha-secao">
                        <div class="ficha-secao-header-row">
                            <h4 class="ficha-secao-titulo" style="border:0; margin:0; padding:0;">
                                <i class="fas ${grupo.icone}" aria-hidden="true"></i>
                                <span>${grupo.titulo}</span>
                            </h4>
                            ${ehBancario ? `
                                <button type="button" class="btn-revelar-bancario" id="btnRevelarBancario">
                                    <i class="far fa-eye"></i> Mostrar dados
                                </button>
                            ` : ''}
                        </div>
                        <div class="ficha-grid ${ehBancario ? 'dados-ocultos' : ''}" ${ehBancario ? 'id="gridDadosBancarios"' : ''}>
                            ${grupo.itens.map(item => `
                                <div class="ficha-campo">
                                    <div class="ficha-campo-topo">
                                        <span class="ficha-label">
                                            <i class="fas ${item.icone}" aria-hidden="true"></i> ${escapeHTML(item.label)}
                                        </span>
                                        ${item.copiavel ? `
                                            <button type="button" class="btn-copiar-dado" data-copiar="${escapeHTML(item.valor)}" title="Copiar ${escapeHTML(item.label)}">
                                                <i class="far fa-copy"></i>
                                            </button>
                                        ` : ''}
                                    </div>
                                    <strong class="ficha-valor ${item.sensivel ? 'valor-sensivel' : ''}">${escapeHTML(item.valor)}</strong>
                                </div>
                            `).join('')}
                        </div>
                    </section>
                `;
            }).join('');

        fichaFuncionalEl.innerHTML = `
            <div class="ficha-hero-card">
                <div class="ficha-foto-wrapper">
                    <img src="${escapeHTML(fotoFinal)}" alt="Foto de ${escapeHTML(usuario.nome)}" class="ficha-foto-img" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='assets/img/LOGO3.png';">
                </div>
                <div class="ficha-hero-info">
                    <div class="ficha-hero-badges">
                        <span class="ficha-status-pill">${escapeHTML(usuario.status || 'Ativo')}</span>
                        <span class="ficha-turma-pill"><i class="fas fa-user-tie"></i> ${escapeHTML(usuario.turmaRotulo || 'Equipe')}</span>
                    </div>
                    <h4>${escapeHTML(usuario.nome)}</h4>
                    ${ficha.MATRICULA ? `<p class="ficha-matricula-linha">Matrícula: <strong>${escapeHTML(ficha.MATRICULA)}</strong></p>` : ''}
                </div>
            </div>
            <div class="ficha-secoes-lista">
                ${formacaoHtml}
                ${secoesHtml}
            </div>
        `;

        ativarBotoesCopiar(fichaFuncionalEl);

        const btnRevelar = document.getElementById('btnRevelarBancario');
        const gridBanc   = document.getElementById('gridDadosBancarios');
        if (btnRevelar && gridBanc) {
            btnRevelar.addEventListener('click', () => {
                const oculto = gridBanc.classList.toggle('dados-ocultos');
                btnRevelar.innerHTML = oculto
                    ? '<i class="far fa-eye"></i> Mostrar dados'
                    : '<i class="far fa-eye-slash"></i> Ocultar dados';
            });
        }
    }

    // Controle de Abas da Equipe
    document.querySelectorAll('.equipe-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            if (!ehPerfilEquipe(usuarioAtual?.perfil)) return;

            const alvoTab = btn.dataset.tab;
            if (alvoTab === 'tabCorpoDocente' && !ehPerfilGestor(usuarioAtual?.perfil)) return;

            document.querySelectorAll('.equipe-tab-btn').forEach(b => {
                b.classList.toggle('ativo', b === btn);
            });
            document.querySelectorAll('.equipe-tab-painel').forEach(p => {
                p.hidden = (p.id !== alvoTab);
            });

            if (alvoTab === 'tabCorpoDocente') {
                carregarCorpoDocenteGestao();
            }
        });
    });

    // =====================================================
    // LANÇAMENTO DE JUSTIFICATIVA PELA EQUIPE (VIA FAILURE_SYSTEM)
    // =====================================================
    if (btnAbrirFormJustEq && boxFormJustEq) {
        btnAbrirFormJustEq.addEventListener('click', () => {
            boxFormJustEq.hidden = !boxFormJustEq.hidden;
            const inputData = document.getElementById('eqJustData');
            if (inputData && !inputData.value) {
                inputData.value = dataSelecionadaISO || toISODate(new Date());
            }
        });
    }

    if (btnFecharFormJustEq && boxFormJustEq) {
        btnFecharFormJustEq.addEventListener('click', () => {
            boxFormJustEq.hidden = true;
        });
    }

    if (eqJustTurma && eqJustAluno) {
        eqJustTurma.addEventListener('change', async function () {
            const turma = this.value;
            if (!turma || !ehPerfilEquipe(usuarioAtual?.perfil)) {
                eqJustAluno.innerHTML = '<option value="">Selecione a turma primeiro...</option>';
                eqJustAluno.disabled = true;
                return;
            }

            eqJustAluno.disabled = true;
            eqJustAluno.innerHTML = '<option value="">Carregando estudantes...</option>';

            try {
                const url = `${WEBAPP_URL}?acao=listarAlunosTurma&token=${encodeURIComponent(usuarioAtual.token)}&turma=${encodeURIComponent(turma)}`;
                const res = await fetch(url);
                const lista = await res.json();

                if (!Array.isArray(lista) || lista.length === 0) {
                    eqJustAluno.innerHTML = '<option value="">Nenhum estudante encontrado</option>';
                    return;
                }

                eqJustAluno.innerHTML = '<option value="">-- Selecione o estudante --</option>' +
                    lista.map(a => `<option value="${escapeHTML(a.nome)}">${escapeHTML(a.nome)}</option>`).join('');
                eqJustAluno.disabled = false;
            } catch (_) {
                eqJustAluno.innerHTML = '<option value="">Erro ao carregar lista</option>';
            }
        });
    }

    if (formJustEq) {
        formJustEq.onsubmit = async (e) => {
            e.preventDefault();
            if (!usuarioAtual || !ehPerfilEquipe(usuarioAtual.perfil)) return;

            const turmaVal   = eqJustTurma?.value || '';
            const alunoVal   = eqJustAluno?.value || '';
            const dataVal    = document.getElementById('eqJustData')?.value || '';
            const diasVal    = document.getElementById('eqJustDias')?.value || '1';
            const motivoVal  = document.getElementById('eqJustMotivo')?.value || '';
            const obsVal     = document.getElementById('eqJustObs')?.value || '';
            const arquivoEl  = document.getElementById('eqJustArquivo');
            const arquivoObj = arquivoEl?.files?.[0] || null;

            if (!turmaVal || !alunoVal || !dataVal || !motivoVal) {
                mostrarMensagem(eqJustFeedback, 'erro', 'Selecione a turma, o estudante, a data e o motivo.');
                return;
            }

            const turmaPadrao = formatarTurmaParaAtestado(turmaVal);
            const dataFimVal  = somarDiasISO(dataVal, diasVal);
            const obsComAssinatura = obsVal
                ? `${obsVal} [Registrado por: ${usuarioAtual.nome}]`
                : `Registrado por: ${usuarioAtual.nome}`;

            if (btnEnviarJustEq) btnEnviarJustEq.disabled = true;
            mostrarMensagem(eqJustFeedback, 'carregando', arquivoObj ? 'Enviando comprovante para a pasta de Atestados...' : 'Registrando justificativa...');

            try {
                let linkArquivo = '';
                let nomeArquivo = '';

                if (arquivoObj) {
                    const uploadRes = await enviarArquivoParaUploadImage(arquivoObj, alunoVal);
                    linkArquivo = uploadRes.link;
                    nomeArquivo = uploadRes.nomeArquivo;
                }

                const novoRegistro = {
                    Nome: alunoVal,
                    Turma: turmaPadrao,
                    Motivo: motivoVal,
                    Observações: obsComAssinatura,
                    Datainicio: dataVal,
                    Datafim: dataFimVal,
                    Link: linkArquivo,
                    Status: 'Aprovado',
                    NomeArquivo: nomeArquivo,
                    Tipo: 'Aluno'
                };

                const res = await fetch(FAILURE_SYSTEM_URL, {
                    method: 'POST',
                    body: JSON.stringify({ action: 'adicionar', dados: novoRegistro })
                });

                const resposta = await res.json();
                if (!resposta.success) {
                    mostrarMensagem(eqJustFeedback, 'erro', resposta.error || 'Não foi possível salvar na planilha.');
                    return;
                }

                mostrarMensagem(eqJustFeedback, 'sucesso', 'Justificativa registrada com sucesso!');
                formJustEq.reset();
                document.getElementById('eqJustDias').value = '1';
                eqJustAluno.innerHTML = '<option value="">Selecione a turma primeiro...</option>';
                eqJustAluno.disabled = true;

                dataSelecionadaISO = dataVal;
                await inicializarQuadroProfessor();
            } catch (err) {
                mostrarMensagem(eqJustFeedback, 'erro', err.message || 'Falha de conexão ao registrar.');
            } finally {
                if (btnEnviarJustEq) btnEnviarJustEq.disabled = false;
            }
        };
    }

    // =====================================================
    // QUADRO SEMANAL DE JUSTIFICATIVAS (LÊ DO FAILURE_SYSTEM)
    // =====================================================
    async function inicializarQuadroProfessor() {
        if (!usuarioAtual?.token || !ehPerfilEquipe(usuarioAtual.perfil)) return;
        listaDiaEl.innerHTML = '<p class="historico-vazio"><i class="fas fa-spinner fa-pulse"></i> Sincronizando justificativas...</p>';

        try {
            todasJustificativasCache = await buscarTodosAtestadosDoFailureSystem();
            renderizarSemana();
        } catch (err) {
            console.error('Erro ao carregar justificativas da escola:', err);
            listaDiaEl.innerHTML = `<p class="historico-vazio">${escapeHTML(err.message || 'Não foi possível carregar o quadro semanal.')}</p>`;
        }
    }

    function obterDiasUteisDaSemana(dataBase) {
        const dt = new Date(dataBase.getFullYear(), dataBase.getMonth(), dataBase.getDate());
        const diaSemana = dt.getDay();
        const diffParaSegunda = diaSemana === 0 ? -6 : 1 - diaSemana;
        const segunda = new Date(dt);
        segunda.setDate(dt.getDate() + diffParaSegunda);

        const nomesDias = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'];
        const dias = [];

        for (let i = 0; i < 5; i++) {
            const d = new Date(segunda);
            d.setDate(segunda.getDate() + i);
            dias.push({
                nome: nomesDias[i],
                data: d,
                iso: toISODate(d),
                diaNum: String(d.getDate()).padStart(2, '0'),
                mesNum: String(d.getMonth() + 1).padStart(2, '0')
            });
        }
        return dias;
    }

    function renderizarSemana() {
        const dias = obterDiasUteisDaSemana(dataReferenciaSemana);
        const hojeISO = toISODate(new Date());

        if (calSemanaLabelEl) {
            calSemanaLabelEl.textContent = `Semana de ${dias[0].diaNum}/${dias[0].mesNum} a ${dias[4].diaNum}/${dias[4].mesNum}/${dias[4].data.getFullYear()}`;
        }

        if (!dias.some(d => d.iso === dataSelecionadaISO)) {
            const hojeNaSemana = dias.find(d => d.iso === hojeISO);
            dataSelecionadaISO = hojeNaSemana ? hojeNaSemana.iso : dias[0].iso;
        }

        gridDiasSemanaEl.innerHTML = dias.map(dia => {
            const qtd = todasJustificativasCache.filter(item => justificativaCobreDia(item, dia.iso)).length;
            const ativo = dia.iso === dataSelecionadaISO ? 'ativo' : '';
            const ehHoje = dia.iso === hojeISO ? 'hoje' : '';

            return `
                <button type="button" class="dia-semana-card ${ativo} ${ehHoje}" data-iso="${dia.iso}">
                    <span class="dia-nome">${dia.nome}</span>
                    <strong class="dia-numero">${dia.diaNum}/${dia.mesNum}</strong>
                    <span class="dia-contador ${qtd > 0 ? 'tem-falta' : ''}">
                        ${qtd === 0 ? 'Nenhuma' : `${qtd} ${qtd === 1 ? 'aluno' : 'alunos'}`}
                    </span>
                </button>
            `;
        }).join('');

        gridDiasSemanaEl.querySelectorAll('.dia-semana-card').forEach(card => {
            card.addEventListener('click', () => {
                dataSelecionadaISO = card.dataset.iso;
                renderizarSemana();
            });
        });

        renderizarListaDoDia(dataSelecionadaISO);
    }

    function renderizarListaDoDia(iso) {
        const [y, m, d] = iso.split('-');
        if (diaTituloEl) diaTituloEl.textContent = `Registros em ${d}/${m}/${y}`;

        const doDia = todasJustificativasCache.filter(item => justificativaCobreDia(item, iso));
        if (diaTotalEl) {
            diaTotalEl.textContent = `${doDia.length} ${doDia.length === 1 ? 'registro' : 'registros'}`;
        }

        if (doDia.length === 0) {
            listaDiaEl.innerHTML = '<p class="historico-vazio">Nenhuma justificativa de falta registrada para este dia.</p>';
            return;
        }

        const podeExcluir = ehPerfilGestor(usuarioAtual?.perfil);

        listaDiaEl.innerHTML = doDia.map(item => {
            const diasTxt = item.DIAS > 1 ? `${item.DIAS} dias` : '1 dia';

            return `
                <div class="dia-aluno-card">
                    <div class="dia-aluno-topo">
                        <div>
                            <h4>${escapeHTML(item.NOME)}</h4>
                            <span class="dia-aluno-turma">${escapeHTML(item.TURMA)} • ${escapeHTML(item.STATUS)}</span>
                        </div>
                        <span class="dia-aluno-dias">${escapeHTML(diasTxt)}</span>
                    </div>
                    <div class="dia-aluno-motivo">
                        <i class="fas fa-notes-medical"></i> <strong>${escapeHTML(item.JUSTIFICATIVA)}</strong>
                    </div>
                    ${item.OBS ? `<p class="dia-aluno-obs">${escapeHTML(item.OBS)}</p>` : ''}
                    <div class="dia-aluno-acoes">
                        ${item.LINK ? `
                            <a href="${escapeHTML(item.LINK)}" target="_blank" rel="noopener noreferrer" class="btn-ver-comprovante">
                                <i class="fas fa-file-image"></i> Abrir Atestado
                            </a>
                        ` : '<span></span>'}
                        ${podeExcluir && item._linha ? `
                            <button type="button" class="btn-excluir-just" data-linha="${item._linha}" title="Excluir registro">
                                <i class="fas fa-trash-alt"></i> Excluir
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
        }).join('');

        if (podeExcluir) {
            listaDiaEl.querySelectorAll('.btn-excluir-just').forEach(btn => {
                btn.addEventListener('click', async () => {
                    const linha = Number(btn.dataset.linha);
                    if (!linha || !confirm('Deseja realmente excluir esta justificativa da planilha?')) return;

                    btn.disabled = true;
                    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Excluindo...';

                    try {
                        const res = await fetch(FAILURE_SYSTEM_URL, {
                            method: 'DELETE',
                            body: JSON.stringify({ linha })
                        });
                        const resp = await res.json();
                        if (resp.success) {
                            await inicializarQuadroProfessor();
                        } else {
                            alert(resp.error || 'Não foi possível excluir.');
                            btn.disabled = false;
                            btn.innerHTML = '<i class="fas fa-trash-alt"></i> Excluir';
                        }
                    } catch (_) {
                        alert('Erro de conexão ao excluir registro.');
                        btn.disabled = false;
                        btn.innerHTML = '<i class="fas fa-trash-alt"></i> Excluir';
                    }
                });
            });
        }
    }

    document.getElementById('btnSemanaAnt')?.addEventListener('click', () => {
        dataReferenciaSemana.setDate(dataReferenciaSemana.getDate() - 7);
        renderizarSemana();
    });

    document.getElementById('btnSemanaProx')?.addEventListener('click', () => {
        dataReferenciaSemana.setDate(dataReferenciaSemana.getDate() + 7);
        renderizarSemana();
    });

    document.getElementById('btnSemanaAtual')?.addEventListener('click', () => {
        dataReferenciaSemana = new Date();
        dataSelecionadaISO = toISODate(new Date());
        renderizarSemana();
    });

    // =====================================================
    // CONSULTA DE FICHAS DOS ESTUDANTES (EQUIPE)
    // =====================================================
    if (selectTurmaConsulta) {
        selectTurmaConsulta.addEventListener('change', async function () {
            const turma = this.value;
            fichaConsultaResEl.innerHTML = '';
            alunosTurmaCache = [];

            if (!turma || !ehPerfilEquipe(usuarioAtual?.perfil)) {
                listaAlunosBox.innerHTML = '';
                if (inputFiltroAluno) {
                    inputFiltroAluno.value = '';
                    inputFiltroAluno.disabled = true;
                }
                return;
            }

            listaAlunosBox.innerHTML = '<p class="historico-vazio"><i class="fas fa-spinner fa-pulse"></i> Carregando lista da turma...</p>';

            try {
                const url = `${WEBAPP_URL}?acao=listarAlunosTurma&token=${encodeURIComponent(usuarioAtual.token)}&turma=${encodeURIComponent(turma)}`;
                const res = await fetch(url);
                const dados = await res.json();

                if (dados.error) {
                    listaAlunosBox.innerHTML = `<p class="historico-vazio">${escapeHTML(dados.error)}</p>`;
                    return;
                }

                alunosTurmaCache = Array.isArray(dados) ? dados : [];
                if (inputFiltroAluno) {
                    inputFiltroAluno.disabled = false;
                    inputFiltroAluno.value = '';
                }
                renderizarBotoesAlunosTurma(turma, alunosTurmaCache);
            } catch (err) {
                console.error('Erro ao listar alunos da turma:', err);
                listaAlunosBox.innerHTML = '<p class="historico-vazio">Erro ao carregar estudantes da turma.</p>';
            }
        });
    }

    if (inputFiltroAluno) {
        inputFiltroAluno.addEventListener('input', function () {
            const termo = this.value.trim().toLowerCase();
            const filtrados = alunosTurmaCache.filter(a => a.nome.toLowerCase().includes(termo));
            renderizarBotoesAlunosTurma(selectTurmaConsulta.value, filtrados);
        });
    }

    function renderizarBotoesAlunosTurma(turma, lista) {
        if (!lista || lista.length === 0) {
            listaAlunosBox.innerHTML = '<p class="historico-vazio">Nenhum estudante encontrado.</p>';
            return;
        }

        listaAlunosBox.innerHTML = lista.map(aluno => `
            <button type="button" class="aluno-chip-btn" data-nome="${escapeHTML(aluno.nome)}">
                <img src="${escapeHTML(formatarLinkFotoDrive(aluno.foto) || 'assets/img/LOGO3.png')}"
                     alt=""
                     referrerpolicy="no-referrer"
                     onerror="this.onerror=null;this.src='assets/img/LOGO3.png';">
                <span>${escapeHTML(aluno.nome)}</span>
            </button>
        `).join('');

        listaAlunosBox.querySelectorAll('.aluno-chip-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                listaAlunosBox.querySelectorAll('.aluno-chip-btn').forEach(b => b.classList.remove('ativo'));
                btn.classList.add('ativo');

                const nomeAluno = btn.dataset.nome;
                fichaConsultaResEl.innerHTML = '<p class="historico-vazio"><i class="fas fa-spinner fa-pulse"></i> Abrindo ficha do estudante...</p>';

                try {
                    const params = new URLSearchParams({
                        acao: 'fichaAluno',
                        token: usuarioAtual.token,
                        turma,
                        nome: nomeAluno
                    });
                    const res = await fetch(`${WEBAPP_URL}?${params.toString()}`);
                    const ficha = await res.json();

                    if (ficha.error) {
                        fichaConsultaResEl.innerHTML = `<p class="historico-vazio">${escapeHTML(ficha.error)}</p>`;
                        return;
                    }

                    fichaConsultaResEl.innerHTML = montarHtmlFichaCadastral(ficha, '', nomeAluno, '');
                    ativarBotoesCopiar(fichaConsultaResEl);
                } catch (_) {
                    fichaConsultaResEl.innerHTML = '<p class="historico-vazio">Erro ao abrir ficha do estudante.</p>';
                }
            });
        });
    }

    // =====================================================
    // CORPO DOCENTE (EXCLUSIVO GESTOR)
    // =====================================================
    async function carregarCorpoDocenteGestao() {
        if (!listaDocentesEl || !ehPerfilGestor(usuarioAtual?.perfil)) return;

        if (equipeDocenteCache) {
            renderizarListaDocentes(equipeDocenteCache);
            return;
        }

        listaDocentesEl.innerHTML = '<p class="historico-vazio"><i class="fas fa-spinner fa-pulse"></i> Carregando equipe escolar...</p>';

        try {
            const url = `${WEBAPP_URL}?acao=listarEquipeDocente&token=${encodeURIComponent(usuarioAtual.token)}`;
            const res = await fetch(url);
            const dados = await res.json();

            if (dados.error) {
                listaDocentesEl.innerHTML = `<p class="historico-vazio">${escapeHTML(dados.error)}</p>`;
                return;
            }

            equipeDocenteCache = Array.isArray(dados) ? dados : [];
            renderizarListaDocentes(equipeDocenteCache);
        } catch (_) {
            listaDocentesEl.innerHTML = '<p class="historico-vazio">Não foi possível carregar a lista da equipe.</p>';
        }
    }

    function renderizarListaDocentes(lista) {
        if (!lista || lista.length === 0) {
            listaDocentesEl.innerHTML = '<p class="historico-vazio">Nenhum membro cadastrado na aba PROFESSORES.</p>';
            return;
        }

        listaDocentesEl.innerHTML = lista.map(doc => {
            const foto = formatarLinkFotoDrive(doc.foto) || 'assets/img/LOGO3.png';
            const isGestor = doc.perfil === 'gestor';
            const tempoTxt = doc.tempo ? (/ano/i.test(String(doc.tempo)) ? doc.tempo : `${doc.tempo} anos`) : '';
            const grads = Array.isArray(doc.graduacoes) ? doc.graduacoes : [];

            return `
                <article class="docente-card">
                    <div class="docente-topo">
                        <img src="${escapeHTML(foto)}" alt="${escapeHTML(doc.nome)}" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='assets/img/LOGO3.png';">
                        <div>
                            <span class="docente-badge ${isGestor ? 'is-gestor' : ''}">${isGestor ? 'Gestor(a)' : 'Professor(a)'}</span>
                            <h4>${escapeHTML(doc.nome)}</h4>
                            <small>${escapeHTML(doc.email)}</small>
                        </div>
                    </div>
                    ${grads.length > 0 ? `
                        <p class="docente-info"><i class="fas fa-graduation-cap"></i> ${grads.map(g => `${escapeHTML(g.curso)}${g.ano ? ` (${escapeHTML(g.ano)})` : ''}`).join(', ')}</p>
                    ` : (doc.formacao ? `<p class="docente-info"><i class="fas fa-graduation-cap"></i> ${escapeHTML(doc.formacao)}</p>` : '')}
                    ${tempoTxt ? `<p class="docente-info"><i class="fas fa-clock"></i> ${escapeHTML(tempoTxt)}</p>` : ''}
                    ${doc.disciplinas?.length ? `
                        <div class="equipe-disc-chips" style="margin-top:0.5rem;">
                            ${doc.disciplinas.map(d => `<span class="disc-chip">${escapeHTML(d)}</span>`).join('')}
                        </div>
                    ` : ''}
                </article>
            `;
        }).join('');
    }

    // =====================================================
    // EXIBE O PAINEL APÓS LOGIN VALIDADO (SEGURANÇA POR PERFIL)
    // =====================================================
    function exibirPainel(usuario) {
        usuarioAtual = usuario;
        loginBox.hidden = true;
        dashboardBox.hidden = false;

        const fotoEl               = document.getElementById('userFoto');
        const badgeEl              = document.getElementById('userPerfilBadge');
        const nomeEl               = document.getElementById('userNome');
        const detEl                = document.getElementById('userDetalhes');
        const pAluno               = document.getElementById('painelAluno');
        const pProf                = document.getElementById('painelProfessor');
        const btnPlanilhaGeral     = document.getElementById('btnPlanilhaGestao');
        const btnPlanilhaAtestados = document.getElementById('btnPlanilhaAtestados');
        const btnTabGestao         = document.getElementById('btnTabGestaoEquipe');

        if (fotoEl) {
            const fotoPronta = formatarLinkFotoDrive(usuario.foto);
            fotoEl.src = fotoPronta || 'assets/img/LOGO3.png';
            fotoEl.onerror = () => { fotoEl.src = 'assets/img/LOGO3.png'; };
        }
        if (nomeEl) nomeEl.textContent = usuario.nome;

        const ehGestor = ehPerfilGestor(usuario.perfil);
        const ehEquipe = ehPerfilEquipe(usuario.perfil);

        if (badgeEl) {
            badgeEl.textContent = ehGestor ? 'Gestor(a)' : (ehEquipe ? 'Professor(a)' : 'Estudante');
            badgeEl.classList.toggle('professor', ehEquipe);
        }

        if (detEl) {
            detEl.textContent = ehEquipe
                ? `${usuario.turmaRotulo || 'Equipe Escolar'} • ${usuario.email}`
                : `${usuario.turmaRotulo || usuario.serie} • ${usuario.email}`;
        }

        if (!ehGestor) {
            btnPlanilhaGeral?.remove();
            btnPlanilhaAtestados?.remove();
            btnTabGestao?.remove();
            document.getElementById('tabCorpoDocente')?.remove();
        } else {
            if (btnPlanilhaGeral)     btnPlanilhaGeral.hidden     = false;
            if (btnPlanilhaAtestados) btnPlanilhaAtestados.hidden = false;
            if (btnTabGestao)         btnTabGestao.hidden         = false;
        }

        if (ehEquipe) {
            pAluno?.remove();
            if (pProf) pProf.hidden = false;
            renderizarResumoProfissional(usuario);
            renderizarFichaFuncionalServidor(usuario);
            inicializarQuadroProfessor();
        } else {
            pProf?.remove();
            if (pAluno) pAluno.hidden = false;
            fecharPaineisEstudante();
        }
    }

    function sair() {
        usuarioAtual = null;
        fichaCache = null;
        todasJustificativasCache = [];
        equipeDocenteCache = null;
        sessionStorage.removeItem(STORAGE_KEY);
        if (window.google?.accounts?.id) {
            window.google.accounts.id.disableAutoSelect();
        }
        location.reload();
    }

    if (btnLogout) btnLogout.onclick = sair;

    // =====================================================
    // ENVIO DO FORMULÁRIO DE JUSTIFICATIVA DO ESTUDANTE
    // =====================================================
    if (formJust) {
        formJust.onsubmit = async (e) => {
            e.preventDefault();
            if (!usuarioAtual || ehPerfilEquipe(usuarioAtual.perfil)) return;

            const dataVal    = document.getElementById('justData')?.value || '';
            const diasVal    = document.getElementById('justDias')?.value || '1';
            const motivoVal  = document.getElementById('justMotivo')?.value || '';
            const obsVal     = document.getElementById('justObs')?.value || '';
            const arquivoEl  = document.getElementById('justArquivo');
            const arquivoObj = arquivoEl?.files?.[0] || null;

            if (!dataVal || !motivoVal) {
                mostrarMensagem(justFeedback, 'erro', 'Informe a data e o motivo da falta.');
                return;
            }

            if (btnEnviar) btnEnviar.disabled = true;
            mostrarMensagem(justFeedback, 'carregando', arquivoObj ? 'Enviando comprovante para a pasta de Atestados...' : 'Registrando justificativa...');

            try {
                let linkArquivo = '';
                let nomeArquivo = '';

                if (arquivoObj) {
                    const uploadRes = await enviarArquivoParaUploadImage(arquivoObj, usuarioAtual.nome);
                    linkArquivo = uploadRes.link;
                    nomeArquivo = uploadRes.nomeArquivo;
                }

                const dataFimVal  = somarDiasISO(dataVal, diasVal);
                const turmaPadrao = formatarTurmaParaAtestado(usuarioAtual);

                const novoRegistro = {
                    Nome: usuarioAtual.nome,
                    Turma: turmaPadrao,
                    Motivo: motivoVal,
                    Observações: obsVal,
                    Datainicio: dataVal,
                    Datafim: dataFimVal,
                    Link: linkArquivo,
                    Status: 'Pendente',
                    NomeArquivo: nomeArquivo,
                    Tipo: 'Aluno'
                };

                const res = await fetch(FAILURE_SYSTEM_URL, {
                    method: 'POST',
                    body: JSON.stringify({ action: 'adicionar', dados: novoRegistro })
                });

                const resposta = await res.json();
                if (!resposta.success) {
                    mostrarMensagem(justFeedback, 'erro', resposta.error || 'Não foi possível salvar.');
                    return;
                }

                mostrarMensagem(justFeedback, 'sucesso', 'Justificativa registrada com sucesso!');
                formJust.reset();
                document.getElementById('justDias').value = '1';
            } catch (err) {
                console.error('Erro ao enviar justificativa:', err);
                mostrarMensagem(justFeedback, 'erro', err.message || 'Falha de conexão ao enviar justificativa.');
            } finally {
                if (btnEnviar) btnEnviar.disabled = false;
            }
        };
    }

    // =====================================================
    // RESTAURA SESSÃO OU INICIALIZA BOTÃO GOOGLE
    // =====================================================
    const sessaoSalva = sessionStorage.getItem(STORAGE_KEY);
    if (sessaoSalva) {
        try {
            exibirPainel(JSON.parse(sessaoSalva));
            return;
        } catch (_) {
            sessionStorage.removeItem(STORAGE_KEY);
        }
    }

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

    async function handleCredentialResponse(response) {
        const turmaEscolhida = turmaSelect ? turmaSelect.value : '';
        mostrarMensagem(statusMsg, 'carregando', 'Conferindo seu e-mail no cadastro da escola...');

        try {
            const url = `${WEBAPP_URL}?acao=loginGoogle&token=${encodeURIComponent(response.credential)}&turma=${encodeURIComponent(turmaEscolhida)}`;
            const res = await fetch(url);
            const data = await res.json();

            if (!data.autorizado) {
                mostrarMensagem(statusMsg, 'erro', data.erro || 'Acesso não autorizado.');
                return;
            }

            const usuarioComToken = { ...data.usuario, token: response.credential };
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify(usuarioComToken));
            exibirPainel(usuarioComToken);
        } catch (erro) {
            console.error('Erro no login Google:', erro);
            mostrarMensagem(statusMsg, 'erro', 'Erro ao conectar com o servidor da escola.');
        }
    }

    const carregou = await carregarScriptGoogle();
    if (!carregou || !window.google?.accounts?.id) {
        mostrarMensagem(statusMsg, 'erro', 'Não foi possível carregar o login do Google.');
        return;
    }

    window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleCredentialResponse
    });

    if (btnContainer) {
        btnContainer.innerHTML = '';
        window.google.accounts.id.renderButton(btnContainer, {
            theme: 'outline',
            size: 'large',
            text: 'signin_with',
            shape: 'pill',
            locale: 'pt-BR'
        });
    }
};