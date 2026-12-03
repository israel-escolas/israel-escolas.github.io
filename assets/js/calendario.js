/**
 * calendario.js
 * - Tabela acessível (role="grid") com navegação por setas, Home/End, PageUp/PageDown
 * - Eventos com intervalo (INICIO..FIM) aparecem em todos os dias do período
 * - Sem innerHTML com dados externos (evita injeção de HTML vinda da planilha)
 */
window.initCalendario = function () {
    'use strict';

    const $ = (id) => document.getElementById(id);

    const tituloMesEl = $('currentMonth');
    const corpoEl     = $('calendarioContainer');
    const tabelaEl    = $('calendarioTabela');
    const listaMesEl  = $('eventosLista');
    const listaModalEl = $('eventosListaMobile');
    const detalheEl   = $('detalheDia');
    const statusEl    = $('calendarioStatus');
    const prevBtn     = $('prevMonth');
    const nextBtn     = $('nextMonth');
    const todayBtn    = $('todayBtn');
    const btnMobile   = $('btnMobileEventos');
    const modal       = $('modalEventos');
    const modalTitulo = $('modalTitulo');
    const fecharModal = $('closeModalEventos');

    if (!tituloMesEl || !corpoEl) return;

    /* =====================================================
       DADOS
       ===================================================== */
    const TIPOS = {
        feriado:           'Feriado',
        ponto_facultativo: 'Ponto facultativo',
        recesso:           'Recesso',
        jornada:           'Jornada pedagógica',
        comemorativo:      'Data comemorativa',
        letivo_especial:   'Dia letivo acrescido',
        outro:             'Evento'
    };

const feriadosEscolares = [
        // ==================== CALENDÁRIO 2026 ====================
        { data: '2026-02-10', nome: 'Jornada Pedagógica', tipo: 'jornada', descricao: 'DIREC, Equipe Gestora e Equipe Pedagógica' },
        { data: '2026-02-11', nome: 'Jornada Pedagógica', tipo: 'jornada', descricao: 'DIREC, Equipe Gestora e Equipe Pedagógica' },
        { data: '2026-02-15', nome: 'Carnaval', tipo: 'feriado', descricao: 'Ponto facultativo' },
        { data: '2026-02-16', nome: 'Carnaval', tipo: 'feriado', descricao: 'Ponto facultativo' },
        { data: '2026-02-17', nome: 'Quarta-feira de Cinzas', tipo: 'ponto_facultativo', descricao: 'Ponto facultativo até 14h' },
        { data: '2026-02-18', nome: 'Jornada Pedagógica', tipo: 'jornada', descricao: 'Escola' },
        { data: '2026-02-19', nome: 'Jornada Pedagógica', tipo: 'jornada', descricao: 'Escola' },
        { data: '2026-04-02', nome: 'Quinta-feira Santa', tipo: 'feriado', descricao: 'Semana Santa' },
        { data: '2026-04-03', nome: 'Sexta-feira Santa', tipo: 'feriado', descricao: 'Paixão de Cristo' },
        { data: '2026-04-21', nome: 'Tiradentes', tipo: 'feriado', descricao: 'Feriado Nacional' },
        { data: '2026-04-25', nome: 'Jornada Pedagógica', tipo: 'jornada', descricao: 'Não considerar dia letivo' },
        { data: '2026-05-01', nome: 'Dia do Trabalho', tipo: 'feriado', descricao: 'Feriado Nacional' },
        { data: '2026-05-16', nome: 'Dia Letivo Acrescido', tipo: 'letivo_especial', descricao: 'Sábado letivo' },
        { data: '2026-06-04', nome: 'Corpus Christi', tipo: 'ponto_facultativo', descricao: 'Ponto facultativo' },
        { data: '2026-07-11', nome: 'Dia Letivo Acrescido', tipo: 'letivo_especial', descricao: 'Sábado letivo' },
        { inicio: '2026-07-13', fim: '2026-07-27', nome: 'Recesso Escolar', tipo: 'recesso', descricao: 'Recesso escolar (retorno em 27/07)' },
        { data: '2026-07-25', nome: 'Jornada Pedagógica', tipo: 'jornada', descricao: 'Não considerar dia letivo' },
        { data: '2026-08-11', nome: 'Dia do Estudante', tipo: 'comemorativo', descricao: 'Data comemorativa' },
        { data: '2026-08-22', nome: 'Dia Letivo Acrescido', tipo: 'letivo_especial', descricao: 'Sábado letivo' },
        { data: '2026-09-07', nome: 'Independência do Brasil', tipo: 'feriado', descricao: 'Feriado Nacional' },
        { data: '2026-09-12', nome: 'Dia Letivo Acrescido', tipo: 'letivo_especial', descricao: 'Sábado letivo' },
        { data: '2026-09-26', nome: 'Jornada Pedagógica', tipo: 'jornada', descricao: 'Não considerar dia letivo' },
        { data: '2026-10-03', nome: 'Mártires de Cunhaú e Uruaçu', tipo: 'feriado', descricao: 'Feriado Estadual RN' },
        { data: '2026-10-12', nome: 'Nossa Senhora Aparecida', tipo: 'feriado', descricao: 'Padroeira do Brasil' },
        { data: '2026-10-16', nome: 'Dia do Professor', tipo: 'comemorativo', descricao: 'Ponto facultativo' },
        { data: '2026-10-28', nome: 'Dia do Servidor Público', tipo: 'comemorativo', descricao: 'Ponto facultativo' },
        { data: '2026-11-02', nome: 'Finados', tipo: 'feriado', descricao: 'Feriado Nacional' },
        { data: '2026-11-07', nome: 'Dia Letivo Acrescido', tipo: 'letivo_especial', descricao: 'Sábado letivo' },
        { data: '2026-11-20', nome: 'Consciência Negra', tipo: 'feriado', descricao: 'Feriado Nacional' },
        { data: '2026-12-25', nome: 'Natal', tipo: 'feriado', descricao: 'Feriado Nacional' },

        // ==================== CALENDÁRIO 2027 (Portaria-SEI Nº 9561/2026) ====================
        // Fevereiro
        { inicio: '2027-02-01', fim: '2027-02-05', nome: 'Jornada Pedagógica', tipo: 'jornada', descricao: 'SEEC / UNDIME / DIREC, Equipe Gestora e Equipe Pedagógica' },
        { inicio: '2027-02-08', fim: '2027-02-09', nome: 'Carnaval', tipo: 'feriado', descricao: 'Feriado / Ponto facultativo' },
        { data: '2027-02-10', nome: 'Quarta-feira de Cinzas', tipo: 'ponto_facultativo', descricao: 'Quarta-feira de Cinzas' },
        { inicio: '2027-02-11', fim: '2027-02-12', nome: 'Jornada Pedagógica', tipo: 'jornada', descricao: 'Planejamento na Escola' },
        { data: '2027-02-15', nome: 'Início do 1º Bimestre / Ano Letivo', tipo: 'letivo_especial', descricao: 'Início das aulas (1º Bimestre e 1º Semestre EM/CEJA)' },

        // Março
        { inicio: '2027-03-25', fim: '2027-03-26', nome: 'Semana Santa', tipo: 'feriado', descricao: 'Feriado: Quinta e Sexta-feira Santa' },

        // Abril
        { data: '2027-04-21', nome: 'Tiradentes', tipo: 'feriado', descricao: 'Feriado Nacional' },
        { data: '2027-04-24', nome: 'Jornada Pedagógica', tipo: 'jornada', descricao: 'Não considerar dia letivo (hora atividade)' },
        { data: '2027-04-30', nome: 'Término do 1º Bimestre', tipo: 'outro', descricao: 'Encerramento do 1º Bimestre (52 dias letivos)' },

        // Maio
        { data: '2027-05-01', nome: 'Dia do Trabalho', tipo: 'feriado', descricao: 'Feriado Nacional' },
        { data: '2027-05-03', nome: 'Início do 2º Bimestre', tipo: 'letivo_especial', descricao: 'Início do 2º Bimestre letivo' },
        { data: '2027-05-27', nome: 'Corpus Christi', tipo: 'feriado', descricao: 'Corpus Christi' },

        // Junho e Julho (Recesso + 2º/3º Bimestre)
        { inicio: '2027-06-21', fim: '2027-07-05', nome: 'Recesso Escolar', tipo: 'recesso', descricao: 'Recesso escolar de meio de ano' },
        { data: '2027-07-23', nome: 'Término do 2º Bimestre', tipo: 'outro', descricao: 'Encerramento do 2º Bimestre (48 dias letivos) e 1º Semestre EM/CEJA' },
        { data: '2027-07-24', nome: 'Jornada Pedagógica', tipo: 'jornada', descricao: 'Não considerar dia letivo (hora atividade)' },
        { data: '2027-07-26', nome: 'Início do 3º Bimestre', tipo: 'letivo_especial', descricao: 'Início do 3º Bimestre letivo' },

        // Agosto
        { data: '2027-08-11', nome: 'Dia do Estudante', tipo: 'comemorativo', descricao: 'Data comemorativa' },
        { data: '2027-08-21', nome: 'Dia Letivo Acrescido', tipo: 'letivo_especial', descricao: 'Sábado letivo' },

        // Setembro
        { data: '2027-09-07', nome: 'Independência do Brasil', tipo: 'feriado', descricao: 'Feriado Nacional' },

        // Outubro
        { data: '2027-10-01', nome: 'Término do 3º Bimestre', tipo: 'outro', descricao: 'Encerramento do 3º Bimestre (48 dias letivos)' },
        { data: '2027-10-02', nome: 'Jornada Pedagógica', tipo: 'jornada', descricao: 'Não considerar dia letivo (hora atividade)' },
        { data: '2027-10-03', nome: 'Mártires de Cunhaú e Uruaçu', tipo: 'feriado', descricao: 'Feriado Estadual RN' },
        { data: '2027-10-04', nome: 'Início do 4º Bimestre', tipo: 'letivo_especial', descricao: 'Início do 4º Bimestre letivo' },
        { data: '2027-10-12', nome: 'Padroeira do Brasil', tipo: 'feriado', descricao: 'Feriado Nacional — Nossa Senhora Aparecida' },
        { data: '2027-10-15', nome: 'Dia do Professor', tipo: 'comemorativo', descricao: 'Data comemorativa escolar' },
        { data: '2027-10-28', nome: 'Dia do Funcionário Público', tipo: 'ponto_facultativo', descricao: 'Servidor Público' },

        // Novembro
        { data: '2027-11-02', nome: 'Finados', tipo: 'feriado', descricao: 'Feriado Nacional' },
        { data: '2027-11-15', nome: 'Proclamação da República', tipo: 'feriado', descricao: 'Feriado Nacional' },
        { data: '2027-11-20', nome: 'Dia da Consciência Negra', tipo: 'feriado', descricao: 'Feriado Nacional' },

        // Dezembro
        { data: '2027-12-21', nome: 'Término do 4º Bimestre', tipo: 'outro', descricao: 'Encerramento do 4º Bimestre (52 dias letivos — Total: 200 dias)' },
        { inicio: '2027-12-22', fim: '2027-12-23', nome: 'Exame Final', tipo: 'outro', descricao: 'Provas de Exame Final' },
        { data: '2027-12-25', nome: 'Natal', tipo: 'feriado', descricao: 'Feriado Nacional' },
        { data: '2027-12-27', nome: 'Resultado Final', tipo: 'outro', descricao: 'Divulgação do Resultado Final' }
    ];

    /* =====================================================
       AUXILIARES DE DATA E TEXTO
       ===================================================== */
    const pad = (n) => String(n).padStart(2, '0');
    const paraISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const capitalizar = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    const semAcento = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

    const fmtMesAno = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });
    const fmtLonga  = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

    function hoje() {
        const d = new Date();
        return new Date(d.getFullYear(), d.getMonth(), d.getDate());
    }

    /** Aceita "2026-02-10" (com ou sem hora) e "10/02/2026". */
    function parseData(valor) {
        if (!valor) return null;
        const s = String(valor).trim();
        let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
        m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
        if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
        return null;
    }

    const somarDias = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

    function somarMeses(d, n) {
        const alvo = new Date(d.getFullYear(), d.getMonth() + n, 1);
        const ultimo = new Date(alvo.getFullYear(), alvo.getMonth() + 1, 0).getDate();
        return new Date(alvo.getFullYear(), alvo.getMonth(), Math.min(d.getDate(), ultimo));
    }

    const mesmoMes = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();

    function normalizarTipo(tipo) {
        const k = semAcento(tipo).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
        return TIPOS[k] ? k : 'outro';
    }

    /** Cria um elemento sem usar innerHTML. */
    function el(tag, classe, texto, atributos) {
        const n = document.createElement(tag);
        if (classe) n.className = classe;
        if (texto != null) n.textContent = texto;
        if (atributos) Object.keys(atributos).forEach((k) => n.setAttribute(k, atributos[k]));
        return n;
    }

    /* =====================================================
       ESTADO
       ===================================================== */
    let mesVisivel  = new Date(hoje().getFullYear(), hoje().getMonth(), 1);
    let focoData    = hoje();     // dia que recebe o foco do teclado (roving tabindex)
    let selecionada = null;       // dia tocado/clicado (ISO)
    let eventos     = [];
    let ultimoFoco  = null;

    function focoPadrao() {
        const h = hoje();
        return mesmoMes(h, mesVisivel) ? h : new Date(mesVisivel.getFullYear(), mesVisivel.getMonth(), 1);
    }

    /* =====================================================
       EVENTOS
       ===================================================== */
    function normalizarEventos(lista) {
        return lista.map((e, i) => {
            if (!e) return null;
            const inicio = parseData(e.INICIO);
            if (!inicio) return null;
            let fim = parseData(e.FIM) || inicio;
            if (fim < inicio) fim = inicio;
            return {
                id: e.ID != null ? e.ID : `ev_${i}`,
                titulo: String(e.EVENTO || 'Evento'),
                inicio, fim,
                tipo: normalizarTipo(e.TIPO),
                descricao: String(e.DESCRICAO || '').trim()
            };
        }).filter(Boolean);
    }

    function adicionarFeriadosEscolares() {
        feriadosEscolares.forEach((f, idx) => {
            const inicio = parseData(f.inicio || f.data);
            if (!inicio) return;
            let fim = parseData(f.fim) || inicio;
            if (fim < inicio) fim = inicio;

            const duplicado = eventos.some((e) =>
                e.inicio.getTime() === inicio.getTime() && semAcento(e.titulo) === semAcento(f.nome));
            if (!duplicado) {
                eventos.push({
                    id: `escolar_${paraISO(inicio)}_${idx}`,
                    titulo: f.nome,
                    inicio,
                    fim,
                    tipo: normalizarTipo(f.tipo),
                    descricao: f.descricao || ''
                });
            }
        });
        eventos.sort((a, b) => a.inicio - b.inicio || a.titulo.localeCompare(b.titulo, 'pt-BR'));
    }

    /** Eventos que "passam" pelo dia (inclui dias do meio de um período). */
    function eventosNoDia(data) {
        const t = data.getTime();
        return eventos.filter((e) => t >= e.inicio.getTime() && t <= e.fim.getTime());
    }

    function eventosNoMes() {
        const ini = new Date(mesVisivel.getFullYear(), mesVisivel.getMonth(), 1).getTime();
        const fim = new Date(mesVisivel.getFullYear(), mesVisivel.getMonth() + 1, 0).getTime();
        return eventos.filter((e) => e.inicio.getTime() <= fim && e.fim.getTime() >= ini);
    }

    /* =====================================================
       CONSTRUÇÃO DO DOM
       ===================================================== */
    function rotuloDia(data, evs, ehHoje) {
        const base = capitalizar(fmtLonga.format(data)) + (ehHoje ? ', hoje' : '');
        if (!evs.length) return `${base}. Sem eventos.`;
        return `${base}. ${evs.map((e) => `${e.titulo} (${TIPOS[e.tipo]})`).join('; ')}.`;
    }

    function criarChips(evs) {
        const wrap = el('span', 'dia-eventos', null, { 'aria-hidden': 'true' });
        evs.slice(0, 3).forEach((e) => {
            const chip = el('span', `chip tipo-${e.tipo}`);
            chip.appendChild(el('span', 'marca'));
            chip.appendChild(el('span', 'chip-texto', e.titulo));
            wrap.appendChild(chip);
        });
        if (evs.length > 3) wrap.appendChild(el('span', 'mais', `+${evs.length - 3}`));
        return wrap;
    }

    function criarCelula(data, foraDoMes) {
        const td = el('td', 'dia-calendario');

        if (foraDoMes) {
            td.classList.add('outro-mes');
            td.appendChild(el('span', 'numero-dia', String(data.getDate()), { 'aria-hidden': 'true' }));
            return td;
        }

        const iso = paraISO(data);
        const evs = eventosNoDia(data);
        const ehHoje = iso === paraISO(hoje());

        if (ehHoje) td.classList.add('hoje');
        if (evs.length) td.classList.add('com-eventos');
        td.setAttribute('aria-selected', iso === selecionada ? 'true' : 'false');

        const btn = el('button', 'dia-btn', null, {
            type: 'button',
            'data-data': iso,
            tabindex: iso === paraISO(focoData) ? '0' : '-1',
            'aria-label': rotuloDia(data, evs, ehHoje)
        });
        if (ehHoje) btn.setAttribute('aria-current', 'date');

        btn.appendChild(el('span', 'numero-dia', String(data.getDate())));
        if (evs.length) btn.appendChild(criarChips(evs));

        td.appendChild(btn);
        return td;
    }

    function renderizarCalendario() {
        if (!mesmoMes(focoData, mesVisivel)) focoData = focoPadrao();

        tituloMesEl.textContent = capitalizar(fmtMesAno.format(mesVisivel));

        const ano = mesVisivel.getFullYear();
        const mes = mesVisivel.getMonth();
        const primeiroDiaSemana = new Date(ano, mes, 1).getDay();
        const diasNoMes = new Date(ano, mes + 1, 0).getDate();
        const semanas = Math.ceil((primeiroDiaSemana + diasNoMes) / 7);

        corpoEl.replaceChildren();
        let dia = 1 - primeiroDiaSemana;
        for (let s = 0; s < semanas; s++) {
            const tr = el('tr');
            for (let c = 0; c < 7; c++) {
                const data = new Date(ano, mes, dia++);
                tr.appendChild(criarCelula(data, data.getMonth() !== mes));
            }
            corpoEl.appendChild(tr);
        }
    }

    function textoPeriodo(e) {
        const a = e.inicio.toLocaleDateString('pt-BR');
        return e.fim.getTime() === e.inicio.getTime() ? a : `${a} a ${e.fim.toLocaleDateString('pt-BR')}`;
    }

    function criarItemEvento(e, opcoes) {
        const comData = !opcoes || opcoes.comData !== false;
        const li = el('li', `evento-item tipo-${e.tipo}`);

        li.appendChild(el('p', 'evento-titulo', e.titulo));

        if (comData) {
            const p = el('p', 'evento-data');
            p.appendChild(el('i', 'far fa-calendar', null, { 'aria-hidden': 'true' }));
            p.appendChild(document.createTextNode(' '));
            p.appendChild(el('time', null, textoPeriodo(e), { datetime: paraISO(e.inicio) }));
            li.appendChild(p);
        }

        const tipo = el('p', 'evento-tipo');
        tipo.appendChild(el('span', 'marca', null, { 'aria-hidden': 'true' }));
        tipo.appendChild(document.createTextNode(TIPOS[e.tipo]));
        li.appendChild(tipo);

        if (e.descricao) li.appendChild(el('p', 'evento-descricao', e.descricao));
        return li;
    }

    function renderizarListas() {
        const lista = eventosNoMes();
        [listaMesEl, listaModalEl].forEach((ul) => {
            if (!ul) return;
            ul.replaceChildren();
            if (!lista.length) {
                ul.appendChild(el('li', 'sem-eventos', 'Nenhum evento este mês.'));
            } else {
                lista.forEach((e) => ul.appendChild(criarItemEvento(e)));
            }
        });
        if (modalTitulo) modalTitulo.textContent = `Eventos de ${fmtMesAno.format(mesVisivel)}`;
    }

    /* ---------- detalhe do dia (região aria-live) ---------- */
    function resetarDetalhe() {
        if (!detalheEl) return;
        detalheEl.replaceChildren(el('p', 'detalhe-dica', 'Toque em um dia para ver os eventos.'));
    }

    function mostrarDetalhe(data) {
        if (!detalheEl) return;
        const evs = eventosNoDia(data);
        const itens = [el('h3', 'detalhe-titulo', capitalizar(fmtLonga.format(data)))];

        if (!evs.length) {
            itens.push(el('p', 'sem-eventos', 'Nenhum evento neste dia.'));
        } else {
            const ul = el('ul', 'eventos-lista');
            evs.forEach((e) => ul.appendChild(criarItemEvento(e, { comData: e.fim.getTime() !== e.inicio.getTime() })));
            itens.push(ul);
        }
        detalheEl.replaceChildren(...itens);
    }

    function renderizarTudo() {
        renderizarCalendario();
        renderizarListas();
    }

    function anunciarMes() {
        if (!statusEl) return;
        const n = eventosNoMes().length;
        statusEl.textContent =
            `${capitalizar(fmtMesAno.format(mesVisivel))}. ` +
            (n ? `${n} ${n === 1 ? 'evento' : 'eventos'} neste mês.` : 'Nenhum evento neste mês.');
    }

    /* =====================================================
       FOCO E SELEÇÃO
       ===================================================== */
    function atualizarTabindex() {
        const alvo = paraISO(focoData);
        corpoEl.querySelectorAll('.dia-btn').forEach((b) => {
            b.setAttribute('tabindex', b.dataset.data === alvo ? '0' : '-1');
        });
    }

    function marcarSelecionada() {
        corpoEl.querySelectorAll('.dia-btn').forEach((b) => {
            b.parentElement.setAttribute('aria-selected', b.dataset.data === selecionada ? 'true' : 'false');
        });
    }

    function focarDia() {
        const b = corpoEl.querySelector(`.dia-btn[data-data="${paraISO(focoData)}"]`);
        if (b) b.focus();
    }

    function irPara(data) {
        focoData = data;
        if (!mesmoMes(data, mesVisivel)) {
            mesVisivel = new Date(data.getFullYear(), data.getMonth(), 1);
            selecionada = null;
            resetarDetalhe();
            renderizarTudo();
            anunciarMes();
        } else {
            atualizarTabindex();
        }
        focarDia();
    }

    function mudarMes(n) {
        mesVisivel = new Date(mesVisivel.getFullYear(), mesVisivel.getMonth() + n, 1);
        focoData = focoPadrao();
        selecionada = null;
        resetarDetalhe();
        renderizarTudo();
        anunciarMes();
    }

    /* =====================================================
       EVENTOS DA INTERFACE
       (usa onclick/onkeydown = para não duplicar se a página for recarregada)
       ===================================================== */
    prevBtn.onclick = () => mudarMes(-1);
    nextBtn.onclick = () => mudarMes(1);
    todayBtn.onclick = () => {
        mesVisivel = new Date(hoje().getFullYear(), hoje().getMonth(), 1);
        focoData = hoje();
        selecionada = null;
        resetarDetalhe();
        renderizarTudo();
        anunciarMes();
    };

    corpoEl.onclick = (e) => {
        const btn = e.target.closest('.dia-btn');
        if (!btn) return;
        const data = parseData(btn.dataset.data);
        focoData = data;
        selecionada = btn.dataset.data;
        atualizarTabindex();
        marcarSelecionada();
        mostrarDetalhe(data);
    };

    corpoEl.onkeydown = (e) => {
        const btn = e.target.closest('.dia-btn');
        if (!btn) return;
        const atual = parseData(btn.dataset.data);
        let alvo = null;

        switch (e.key) {
            case 'ArrowLeft':  alvo = somarDias(atual, -1); break;
            case 'ArrowRight': alvo = somarDias(atual, 1); break;
            case 'ArrowUp':    alvo = somarDias(atual, -7); break;
            case 'ArrowDown':  alvo = somarDias(atual, 7); break;
            case 'Home':       alvo = somarDias(atual, -atual.getDay()); break;
            case 'End':        alvo = somarDias(atual, 6 - atual.getDay()); break;
            case 'PageUp':     alvo = somarMeses(atual, e.shiftKey ? -12 : -1); break;
            case 'PageDown':   alvo = somarMeses(atual, e.shiftKey ? 12 : 1); break;
            default: return;
        }
        e.preventDefault();
        irPara(alvo);
    };

    /* ---------- modal (celular) ---------- */
    if (btnMobile && modal) {
        btnMobile.onclick = () => {
            ultimoFoco = document.activeElement;
            if (typeof modal.showModal === 'function') modal.showModal();
            else modal.setAttribute('open', '');
        };
        const fechar = () => {
            if (typeof modal.close === 'function') modal.close();
            else modal.removeAttribute('open');
            if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
        };
        if (fecharModal) fecharModal.onclick = fechar;
        modal.onclick = (e) => { if (e.target === modal) fechar(); };   // clique no fundo escuro
    }

    /* =====================================================
       INÍCIO
       ===================================================== */
    async function init() {
        tabelaEl.setAttribute('aria-busy', 'true');
        resetarDetalhe();
        renderizarTudo();                       // já mostra o calendário enquanto carrega

        let remotos = [];
        if (typeof window.fetchData === 'function') {
            try {
                const r = await window.fetchData('EVENTOS', 'EVENTOS');
                if (Array.isArray(r)) remotos = r;
            } catch (erro) {
                console.warn('Calendário: não foi possível carregar EVENTOS.', erro);
            }
        }

        eventos = normalizarEventos(remotos);
        adicionarFeriadosEscolares();

        tabelaEl.removeAttribute('aria-busy');
        renderizarTudo();
    }

    init();
};