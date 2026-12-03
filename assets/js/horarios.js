window.initHorarios = async function () {
    'use strict';

    const selectTurma      = document.getElementById('selectTurma');
    const containerInd     = document.getElementById('horariosContainer');
    const containerMat     = document.getElementById('geralMatutinoContainer');
    const containerVesp    = document.getElementById('geralVespertinoContainer');
    const btnDownload      = document.getElementById('btnDownload');
    const btnAbaMatutino   = document.getElementById('btnAbaMatutino');
    const btnAbaVespertino = document.getElementById('btnAbaVespertino');
    const abaMatutino      = document.getElementById('abaMatutino');
    const abaVespertino    = document.getElementById('abaVespertino');

    if (!selectTurma || !containerInd) return;

    // Horários fixos das 5 aulas por turno
    const FAIXAS_HORARIO = {
        MATUTINO: [
            '07:00 - 07:50',
            '07:50 - 08:40',
            '08:40 - 09:30',
            '09:50 - 10:40',
            '10:40 - 11:30'
        ],
        VESPERTINO: [
            '13:00 - 13:50',
            '13:50 - 14:40',
            '14:40 - 15:30',
            '15:50 - 16:40',
            '16:40 - 17:30'
        ]
    };

    const DIAS_ORDEM = [
        { key: 'SEGUNDA', label: 'Segunda-feira', curto: 'Segunda' },
        { key: 'TERCA',   label: 'Terça-feira',   curto: 'Terça' },
        { key: 'QUARTA',  label: 'Quarta-feira',  curto: 'Quarta' },
        { key: 'QUINTA',  label: 'Quinta-feira',  curto: 'Quinta' },
        { key: 'SEXTA',   label: 'Sexta-feira',   curto: 'Sexta' },
        { key: 'SABADO',  label: 'Sábado',        curto: 'Sábado' }
    ];

    const TURMAS_INFO = {
        '1_ANO_MAT':  { nome: '1ª Série - Matutino',  curto: '1ª Série', turnoPrincipal: 'MATUTINO' },
        '2_ANO_MAT':  { nome: '2ª Série - Matutino',  curto: '2ª Série', turnoPrincipal: 'MATUTINO' },
        '3_ANO_MAT':  { nome: '3ª Série - Matutino',  curto: '3ª Série', turnoPrincipal: 'MATUTINO' },
        '1_ANO_VESP': { nome: '1ª Série - Vespertino', curto: '1ª Série', turnoPrincipal: 'VESPERTINO' },
        '2_ANO_VESP': { nome: '2ª Série - Vespertino', curto: '2ª Série', turnoPrincipal: 'VESPERTINO' },
        '3_ANO_VESP': { nome: '3ª Série - Vespertino', curto: '3ª Série', turnoPrincipal: 'VESPERTINO' }
    };

    const TURMAS_MAT  = ['1_ANO_MAT', '2_ANO_MAT', '3_ANO_MAT'];
    const TURMAS_VESP = ['1_ANO_VESP', '2_ANO_VESP', '3_ANO_VESP'];

    let registrosHorarios = [];

    function norm(v) {
        return String(v || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toUpperCase()
            .trim();
    }

    function escapeHTML(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    // Formata "Geografia - Rubsomar" destacando disciplina e professor
    function formatarCelulaAula(texto) {
        const limpo = String(texto || '').trim();
        if (!limpo) return '<span class="aula-vazia">—</span>';

        const partes = limpo.split(/\s+-\s+/);
        if (partes.length >= 2) {
            const disc = escapeHTML(partes[0]);
            const prof = escapeHTML(partes.slice(1).join(' - '));
            return `<span class="disciplina">${disc}</span><span class="professor">${prof}</span>`;
        }
        return `<span class="disciplina">${escapeHTML(limpo)}</span>`;
    }

    // Busca todas as linhas da aba HORARIOS uma única vez
    async function carregarTodosHorarios() {
        try {
            let dados = [];
            if (typeof window.fetchData === 'function') {
                dados = await window.fetchData('HORARIOS', 'HORARIOS');
            }
            registrosHorarios = Array.isArray(dados) ? dados.map(r => ({
                turma: norm(r.TURMA),
                dia:   norm(r.DIA),
                turno: norm(r.TURNO),
                aulas: [
                    String(r.AULA1 || '').trim(),
                    String(r.AULA2 || '').trim(),
                    String(r.AULA3 || '').trim(),
                    String(r.AULA4 || '').trim(),
                    String(r.AULA5 || '').trim()
                ]
            })) : [];
        } catch (err) {
            console.error('Erro ao buscar aba HORARIOS:', err);
            registrosHorarios = [];
        }
    }

    function buscarLinha(turma, dia, turno) {
        return registrosHorarios.find(r => r.turma === turma && r.dia === dia && r.turno === turno) || null;
    }

    // Verifica se o sábado possui alguma aula preenchida em qualquer turma
    function sabadoTemAula(listaTurmas) {
        return registrosHorarios.some(r =>
            listaTurmas.includes(r.turma) &&
            r.dia === 'SABADO' &&
            r.aulas.some(a => a !== '')
        );
    }

    // =====================================================
    // 1. GRADE INDIVIDUAL DA TURMA SELECIONADA
    // =====================================================
    function renderizarGradeIndividual(turmaId) {
        const info = TURMAS_INFO[turmaId];
        if (!info) {
            mostrarMensagemSelecao();
            return;
        }

        const turnoPrin   = info.turnoPrincipal;
        const turnoContra = turnoPrin === 'MATUTINO' ? 'VESPERTINO' : 'MATUTINO';
        const linhasTurma = registrosHorarios.filter(r => r.turma === turmaId);

        if (linhasTurma.length === 0) {
            containerInd.innerHTML = '<div class="no-data">Nenhum horário cadastrado para esta turma na planilha.</div>';
            return;
        }

        const temSabado = linhasTurma.some(r => r.dia === 'SABADO' && r.aulas.some(a => a !== ''));
        const diasExibidos = temSabado ? DIAS_ORDEM : DIAS_ORDEM.filter(d => d.key !== 'SABADO');

        const registrosContra = linhasTurma.filter(r => r.turno === turnoContra);
        const temAulaNoContra = registrosContra.some(r => r.aulas.some(a => a !== ''));

        // --- VERSÃO DESKTOP (Tabela completa) ---
        let htmlDesktop = `
            <div class="table-container desktop-only-table">
                <table class="tabela-horarios">
                    <thead>
                        <tr>
                            <th>Aula / Horário</th>
                            ${diasExibidos.map(d => `<th>${d.curto}</th>`).join('')}
                        </tr>
                    </thead>
                    <tbody>
        `;

        FAIXAS_HORARIO[turnoPrin].forEach((faixa, idxAula) => {
            htmlDesktop += `<tr><td class="horario-cell"><strong>${idxAula + 1}ª Aula</strong><br><small>${faixa}</small></td>`;
            diasExibidos.forEach(d => {
                const reg = buscarLinha(turmaId, d.key, turnoPrin);
                const conteudo = reg ? reg.aulas[idxAula] : '';
                htmlDesktop += `<td>${formatarCelulaAula(conteudo)}</td>`;
            });
            htmlDesktop += `</tr>`;
        });

        if (registrosContra.length > 0) {
            const diasContraNomes = registrosContra
                .map(r => DIAS_ORDEM.find(d => d.key === r.dia)?.curto || r.dia)
                .join(', ');

            htmlDesktop += `
                <tr class="contraturno-banner-row">
                    <td colspan="${diasExibidos.length + 1}">
                        <i class="fas fa-exchange-alt"></i>
                        Contraturno (${turnoContra === 'VESPERTINO' ? 'Tarde' : 'Manhã'}) — Dia(s): <strong>${diasContraNomes}</strong>
                        ${!temAulaNoContra ? ' (Aguardando preenchimento na planilha)' : ''}
                    </td>
                </tr>
            `;

            FAIXAS_HORARIO[turnoContra].forEach((faixa, idxAula) => {
                htmlDesktop += `<tr class="contraturno-row"><td class="horario-cell"><strong>${idxAula + 1}ª Contra</strong><br><small>${faixa}</small></td>`;
                diasExibidos.forEach(d => {
                    const reg = buscarLinha(turmaId, d.key, turnoContra);
                    const conteudo = reg ? reg.aulas[idxAula] : '';
                    htmlDesktop += `<td>${formatarCelulaAula(conteudo)}</td>`;
                });
                htmlDesktop += `</tr>`;
            });
        }

        htmlDesktop += `</tbody></table></div>`;

        // --- VERSÃO CELULAR (Cards expansivos por DIA — apenas o 1º já aberto) ---
        let htmlMobile = `<div class="mobile-dias-grid">`;

        diasExibidos.forEach((d, idxDia) => {
            const regPrin   = buscarLinha(turmaId, d.key, turnoPrin);
            const regContra = buscarLinha(turmaId, d.key, turnoContra);
            const contraTemAlgo = regContra && regContra.aulas.some(a => a !== '');
            const abertoInicial = idxDia === 0;

            htmlMobile += `
                <article class="dia-card-mobile${abertoInicial ? ' is-open' : ''}">
                    <button type="button" class="dia-card-header" aria-expanded="${abertoInicial}">
                        <span class="dia-card-titulo">${d.label}</span>
                        <span class="dia-card-meta">
                            <small>${turnoPrin === 'MATUTINO' ? 'Manhã' : 'Tarde'}${contraTemAlgo ? ' + Contra' : ''}</small>
                            <i class="fas fa-chevron-down dia-card-chevron" aria-hidden="true"></i>
                        </span>
                    </button>
                    <ul class="dia-aulas-lista"${abertoInicial ? '' : ' hidden'}>
            `;

            FAIXAS_HORARIO[turnoPrin].forEach((faixa, idxAula) => {
                const aula = regPrin ? regPrin.aulas[idxAula] : '';
                htmlMobile += `
                    <li class="dia-aula-item">
                        <div class="dia-aula-tempo">
                            <strong>${idxAula + 1}ª Aula</strong>
                            <span>${faixa}</span>
                        </div>
                        <div class="dia-aula-conteudo">
                            ${formatarCelulaAula(aula)}
                        </div>
                    </li>
                `;
            });

            if (contraTemAlgo) {
                htmlMobile += `
                    <li class="dia-contraturno-divisor">
                        <i class="fas fa-exchange-alt"></i> Contraturno (${turnoContra === 'VESPERTINO' ? 'Tarde' : 'Manhã'})
                    </li>
                `;
                FAIXAS_HORARIO[turnoContra].forEach((faixa, idxAula) => {
                    const aula = regContra.aulas[idxAula];
                    if (!aula) return;
                    htmlMobile += `
                        <li class="dia-aula-item is-contraturno">
                            <div class="dia-aula-tempo">
                                <strong>${idxAula + 1}ª Contra</strong>
                                <span>${faixa}</span>
                            </div>
                            <div class="dia-aula-conteudo">
                                ${formatarCelulaAula(aula)}
                            </div>
                        </li>
                    `;
                });
            }

            htmlMobile += `</ul></article>`;
        });

        htmlMobile += `</div>`;

        containerInd.innerHTML = `
            <div class="grade-individual-header">
                <h3><i class="fas fa-chalkboard-teacher"></i> ${info.nome}</h3>
                <span class="badge-turno">${turnoPrin === 'MATUTINO' ? 'Turno Regular: Manhã' : 'Turno Regular: Tarde'}</span>
            </div>
            ${htmlDesktop}
            ${htmlMobile}
        `;

        // Liga o clique de expansão/recolhimento em cada card de dia
        containerInd.querySelectorAll('.dia-card-mobile .dia-card-header').forEach(btn => {
            btn.addEventListener('click', () => {
                const card = btn.closest('.dia-card-mobile');
                const lista = card ? card.querySelector('.dia-aulas-lista') : null;
                if (!card || !lista) return;

                const vaiAbrir = !card.classList.contains('is-open');
                card.classList.toggle('is-open', vaiAbrir);
                btn.setAttribute('aria-expanded', String(vaiAbrir));
                lista.hidden = !vaiAbrir;
            });
        });

        if (btnDownload) btnDownload.style.display = 'inline-flex';
    }

    // =====================================================
    // 2. VISÃO GERAL DINÂMICA (MATUTINO E VESPERTINO)
    // =====================================================
    function renderizarVisaoGeral(turnoAba, containerDestino) {
        if (!containerDestino) return;

        const isMatutino        = turnoAba === 'MATUTINO';
        const turmasRegulares   = isMatutino ? TURMAS_MAT : TURMAS_VESP;
        const turmasContraturno = isMatutino ? TURMAS_VESP : TURMAS_MAT;
        const faixas            = FAIXAS_HORARIO[turnoAba];
        const todasTurmasAba    = [...turmasRegulares, ...turmasContraturno];

        const diasExibidos = sabadoTemAula(todasTurmasAba)
            ? DIAS_ORDEM
            : DIAS_ORDEM.filter(d => d.key !== 'SABADO');

        let html = `
            <div class="table-container">
                <table class="tabela-horarios geral">
                    <thead>
                        <tr>
                            <th rowspan="2">Dia</th>
                            <th rowspan="2">Horário</th>
                            <th colspan="3">${isMatutino ? 'Matutino (Regular)' : 'Vespertino (Regular)'}</th>
                            <th colspan="3">${isMatutino ? 'Contraturno Vespertino (na Manhã)' : 'Contraturno Matutino (na Tarde)'}</th>
                        </tr>
                        <tr>
                            ${turmasRegulares.map(t => `<th>${TURMAS_INFO[t].curto}</th>`).join('')} ${turmasContraturno.map(t => `<th>${TURMAS_INFO[t].curto}</th>`).join('')}
                        </tr>
                    </thead>
                    <tbody>
        `;

        diasExibidos.forEach(d => {
            faixas.forEach((faixa, idxAula) => {
                html += `<tr>`;
                if (idxAula === 0) {
                    html += `<td rowspan="5" class="dia-cell">${d.key}</td>`;
                }
                html += `<td class="horario-cell">${idxAula + 1}ª • ${faixa}</td>`;

                turmasRegulares.forEach(tId => {
                    const reg = buscarLinha(tId, d.key, turnoAba);
                    const aula = reg ? reg.aulas[idxAula] : '';
                    html += `<td data-turma="${TURMAS_INFO[tId].nome}">${formatarCelulaAula(aula)}</td>`;
                });

                turmasContraturno.forEach(tId => {
                    const reg = buscarLinha(tId, d.key, turnoAba);
                    const aula = reg ? reg.aulas[idxAula] : '';
                    html += `<td class="celula-contraturno" data-turma="${TURMAS_INFO[tId].nome} (Contra)">${formatarCelulaAula(aula)}</td>`;
                });

                html += `</tr>`;
            });
        });

        html += `</tbody></table></div>`;
        containerDestino.innerHTML = html;
    }

    // =====================================================
    // CONTROLE DE ABAS E EVENTOS
    // =====================================================
    function mudarAba(aba) {
        const ehMat = aba === 'matutino';
        abaMatutino?.classList.toggle('active', ehMat);
        abaVespertino?.classList.toggle('active', !ehMat);
        btnAbaMatutino?.classList.toggle('active', ehMat);
        btnAbaVespertino?.classList.toggle('active', !ehMat);
    }

    btnAbaMatutino?.addEventListener('click', () => mudarAba('matutino'));
    btnAbaVespertino?.addEventListener('click', () => mudarAba('vespertino'));

    selectTurma.addEventListener('change', function () {
        if (!this.value) {
            mostrarMensagemSelecao();
            return;
        }
        renderizarGradeIndividual(this.value);
    });

    if (btnDownload) {
        btnDownload.addEventListener('click', () => {
            if (!selectTurma.value) return;
            window.print();
        });
    }

    function mostrarMensagemSelecao() {
        containerInd.innerHTML = `
            <div class="no-turma-selected">
                <i class="far fa-calendar-alt fa-3x"></i>
                <p>Selecione uma turma para visualizar os horários individuais.</p>
            </div>
        `;
        if (btnDownload) btnDownload.style.display = 'none';
    }

    // =====================================================
    // INICIALIZAÇÃO
    // =====================================================
    mostrarMensagemSelecao();
    await carregarTodosHorarios();
    renderizarVisaoGeral('MATUTINO', containerMat);
    renderizarVisaoGeral('VESPERTINO', containerVesp);
};