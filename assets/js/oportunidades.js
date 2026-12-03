// =========================================================
// OPORTUNIDADES.JS — Lê 100% da aba COMPETICOES da planilha
// Colunas: NOME | PRAZO | DATA | DESCRICAO | LOCAL |
//          LINK_REGULAMENTO | LINK_OFICIAL | OBS | FOTO
// =========================================================

window.initOportunidades = async function () {
    'use strict';

    // Coloque aqui o WhatsApp da secretaria (DDI + DDD + Número, só dígitos)
    const WHATSAPP_SECRETARIA = '5584999999999';

    const gridEl        = document.getElementById('oportunidadesGrid');
    const vazioEl       = document.getElementById('estadoVazio');
    const vazioTextoEl  = document.getElementById('estadoVazioTexto');
    const contadorEl    = document.getElementById('contadorResultados');
    const buscaInput    = document.getElementById('buscaOportunidade');
    const statusSelect  = document.getElementById('filtroStatus');
    const btnLimpar     = document.getElementById('btnLimparFiltros');
    const btnVerTodas   = document.getElementById('btnVerTodasOportunidades');
    const btnWppGeral   = document.getElementById('btnWhatsappGeral');

    const modalEl       = document.getElementById('oportunidadeModal');
    const modalClose    = document.getElementById('opModalClose');

    if (!gridEl) return;

    let todasCompeticoes = [];

    /* =====================================================
       UTILITÁRIOS DE LINK, IMAGEM, DATA E LEITURA DE COLUNA
       ===================================================== */
    function montarLinkWhatsapp(nomeCompeticao) {
        const numero = WHATSAPP_SECRETARIA.replace(/\D/g, '');
        const msg = nomeCompeticao
            ? `Olá! Gostaria de tirar uma dúvida sobre a competição "${nomeCompeticao}" divulgada no portal da escola.`
            : 'Olá! Gostaria de tirar uma dúvida sobre as competições divulgadas no portal da escola.';
        return `https://wa.me/${numero}?text=${encodeURIComponent(msg)}`;
    }

    function normalizarUrl(url) {
        const limpa = String(url || '').trim();
        if (!limpa) return '';
        if (/^https?:\/\//i.test(limpa)) return limpa;
        return `https://${limpa}`;
    }

    function formatarLinkFoto(valor) {
        const url = normalizarUrl(valor);
        if (!url) return '';

        // Converte links de compartilhamento do Google Drive para thumbnail direta
        const matchDrive = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?.*id=|thumbnail\?id=)([a-zA-Z0-9_-]+)/i)
                        || url.match(/docs\.google\.com\/.*\/d\/([a-zA-Z0-9_-]+)/i);

        if (matchDrive && matchDrive[1]) {
            return `https://drive.google.com/thumbnail?id=${matchDrive[1]}&sz=w900`;
        }

        return url;
    }

    function obterCampo(obj, candidatos) {
        if (!obj || typeof obj !== 'object') return '';
        const mapa = {};
        Object.keys(obj).forEach((k) => {
            const norm = k.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '_').trim().toUpperCase();
            mapa[norm] = obj[k];
        });
        for (const c of candidatos) {
            const cNorm = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '_').trim().toUpperCase();
            if (mapa[cNorm] !== undefined && mapa[cNorm] !== null && String(mapa[cNorm]).trim() !== '') {
                return String(mapa[cNorm]).trim();
            }
        }
        return '';
    }

    function parseData(valor) {
        if (!valor) return null;
        const s = String(valor).trim();

        let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
        if (m) {
            let ano = parseInt(m[3], 10);
            if (ano < 100) ano += 2000;
            return new Date(ano, parseInt(m[2], 10) - 1, parseInt(m[1], 10), 23, 59, 59);
        }

        m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (m) {
            return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10), 23, 59, 59);
        }

        const d = new Date(s);
        return isNaN(d.getTime()) ? null : d;
    }

    function formatarDataExibicao(valor) {
        const d = parseData(valor);
        if (!d) return valor ? String(valor) : 'A definir';
        return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    }

    function calcularStatus(prazoBruto) {
        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0);

        const fim = parseData(prazoBruto);

        if (fim && hoje > fim) {
            return { codigo: 'encerradas', classe: 'encerradas', rotulo: 'Encerrada', icone: 'fa-lock' };
        }

        if (fim) {
            const diffDias = Math.ceil((fim - hoje) / (1000 * 60 * 60 * 24));
            if (diffDias <= 7) {
                return {
                    codigo: 'abertas',
                    classe: 'urgente',
                    rotulo: diffDias <= 1 ? 'Último dia!' : `Encerra em ${diffDias} dias`,
                    icone: 'fa-fire'
                };
            }
        }

        return { codigo: 'abertas', classe: 'abertas', rotulo: 'Inscrições abertas', icone: 'fa-check-circle' };
    }

    if (btnWppGeral) {
        btnWppGeral.href = montarLinkWhatsapp('');
    }

    /* =====================================================
       BUSCA DIRETO DA ABA COMPETICOES NA PLANILHA
       ===================================================== */
    async function carregarCompeticoesDaPlanilha() {
        let registros = [];

        if (typeof window.fetchData === 'function') {
            for (const nomeAba of ['COMPETICOES', 'competicoes']) {
                try {
                    const dados = await window.fetchData('NEWS', nomeAba);
                    if (Array.isArray(dados) && dados.length > 0) {
                        registros = dados;
                        break;
                    }
                } catch (_) { /* tenta próxima variação */ }
            }
        }

        if (!registros.length && typeof WEBAPP_URL !== 'undefined') {
            try {
                const res = await fetch(`${WEBAPP_URL}?acao=getDados&aba=COMPETICOES`);
                const json = await res.json();
                if (Array.isArray(json)) registros = json;
            } catch (_) { /* segue vazio se falhar */ }
        }

        return registros
            .map((raw) => {
                const nome            = obterCampo(raw, ['NOME', 'TITULO', 'COMPETICAO']);
                const prazo           = obterCampo(raw, ['PRAZO', 'PRAZO_INSCRICAO', 'FIM']);
                const data            = obterCampo(raw, ['DATA', 'DATA_PROVA', 'DATA_EVENTO']);
                const descricao       = obterCampo(raw, ['DESCRICAO', 'RESUMO']);
                const local           = obterCampo(raw, ['LOCAL', 'ENDERECO']);
                const linkRegulamento = normalizarUrl(obterCampo(raw, ['LINK_REGULAMENTO', 'REGULAMENTO']));
                const linkOficial     = normalizarUrl(obterCampo(raw, ['LINK_OFICIAL', 'LINK_INSCRICAO', 'LINK', 'SITE']));
                const obs             = obterCampo(raw, ['OBS', 'OBSERVACOES', 'OBSERVACAO']);
                const foto            = formatarLinkFoto(obterCampo(raw, ['FOTO', 'IMAGEM', 'CAPA', 'BANNER', 'LINK_FOTO']));

                return {
                    nome,
                    prazo,
                    data,
                    descricao,
                    local,
                    linkRegulamento,
                    linkOficial,
                    obs,
                    foto,
                    _status: calcularStatus(prazo)
                };
            })
            .filter((item) => item.nome !== '');
    }

    function atualizarEstatisticas(lista) {
        let abertas = 0;
        let encerradas = 0;

        lista.forEach((item) => {
            if (item._status.codigo === 'encerradas') encerradas++;
            else abertas++;
        });

        const elAbertas    = document.getElementById('statAbertas');
        const elEncerradas = document.getElementById('statEncerradas');
        const elTotal      = document.getElementById('statTotal');

        if (elAbertas)    elAbertas.textContent    = abertas;
        if (elEncerradas) elEncerradas.textContent = encerradas;
        if (elTotal)      elTotal.textContent      = lista.length;
    }

    /* =====================================================
       MODAL DE DETALHES
       ===================================================== */
    function fecharModal() {
        if (!modalEl) return;
        if (typeof modalEl.close === 'function') modalEl.close();
        else modalEl.removeAttribute('open');
    }

    function abrirModal(item) {
        if (!modalEl) return;

        const capaBox = document.getElementById('opModalCapa');
        const capaImg = document.getElementById('opModalImg');
        if (capaBox && capaImg) {
            if (item.foto) {
                capaBox.hidden = false;
                capaImg.src = item.foto;
                capaImg.alt = item.nome;
                capaImg.onerror = () => { capaBox.hidden = true; };
            } else {
                capaBox.hidden = true;
                capaImg.removeAttribute('src');
            }
        }

        const badgesEl = document.getElementById('opModalBadges');
        if (badgesEl) {
            badgesEl.innerHTML = `
                <span class="op-badge-status ${item._status.classe}">
                    <i class="fas ${item._status.icone}" aria-hidden="true"></i> ${item._status.rotulo}
                </span>
            `;
        }

        document.getElementById('opModalTitulo').textContent = item.nome;
        document.getElementById('opModalDesc').textContent   = item.descricao || 'Sem descrição adicional.';
        document.getElementById('opModalPrazo').textContent  = item.prazo ? `Até ${formatarDataExibicao(item.prazo)}` : 'Consulte a página oficial';
        document.getElementById('opModalData').textContent   = item.data ? formatarDataExibicao(item.data) : 'A definir';

        const localBox = document.getElementById('opModalLocalBox');
        if (item.local) {
            localBox.style.display = '';
            document.getElementById('opModalLocal').textContent = item.local;
        } else {
            localBox.style.display = 'none';
        }

        const obsBox = document.getElementById('opModalObsBox');
        if (item.obs) {
            obsBox.style.display = '';
            document.getElementById('opModalObs').textContent = item.obs;
        } else {
            obsBox.style.display = 'none';
        }

        const btnOficial = document.getElementById('opModalLinkOficial');
        if (item.linkOficial) {
            btnOficial.href = item.linkOficial;
            btnOficial.style.display = 'inline-flex';
        } else {
            btnOficial.style.display = 'none';
        }

        const btnReg = document.getElementById('opModalLinkRegulamento');
        if (item.linkRegulamento) {
            btnReg.href = item.linkRegulamento;
            btnReg.style.display = 'inline-flex';
        } else {
            btnReg.style.display = 'none';
        }

        const btnWpp = document.getElementById('opModalWhatsapp');
        if (btnWpp) {
            btnWpp.href = montarLinkWhatsapp(item.nome);
        }

        if (typeof modalEl.showModal === 'function') modalEl.showModal();
        else modalEl.setAttribute('open', '');
    }

    if (modalClose) modalClose.onclick = fecharModal;
    if (modalEl) {
        modalEl.onclick = (e) => { if (e.target === modalEl) fecharModal(); };
    }

    /* =====================================================
       RENDERIZAÇÃO DOS CARDS
       ===================================================== */
    function renderizarCards() {
        const termo  = (buscaInput?.value || '').trim().toLowerCase();
        const status = statusSelect?.value || 'todos';

        const temFiltroAtivo = termo !== '' || status !== 'todos';
        if (btnLimpar) btnLimpar.hidden = !temFiltroAtivo;

        const filtradas = todasCompeticoes.filter((item) => {
            if (status !== 'todos' && item._status.codigo !== status) return false;

            if (termo) {
                const textoBusca = `${item.nome} ${item.descricao} ${item.local} ${item.obs}`.toLowerCase();
                if (!textoBusca.includes(termo)) return false;
            }
            return true;
        });

        if (contadorEl) {
            contadorEl.textContent = filtradas.length === 1
                ? '1 competição encontrada'
                : `${filtradas.length} competições encontradas`;
        }

        if (!filtradas.length) {
            gridEl.replaceChildren();
            if (vazioEl) vazioEl.hidden = false;
            if (vazioTextoEl && todasCompeticoes.length === 0) {
                vazioTextoEl.textContent = 'Ainda não há competições cadastradas na aba COMPETICOES da planilha.';
            }
            return;
        }

        if (vazioEl) vazioEl.hidden = true;
        const frag = document.createDocumentFragment();

        filtradas.forEach((item) => {
            const card = document.createElement('article');
            card.className = `op-card status-${item._status.classe} ${item.foto ? 'tem-foto' : ''}`;

            const prazoFmt = item.prazo ? `Até ${formatarDataExibicao(item.prazo)}` : 'Contínuo';
            const dataFmt  = item.data ? formatarDataExibicao(item.data) : 'A definir';
            const wppHref  = montarLinkWhatsapp(item.nome);

            card.innerHTML = `
                ${item.foto ? `
                    <div class="op-card-capa">
                        <img src="${item.foto}" alt="" loading="lazy" referrerpolicy="no-referrer">
                    </div>
                ` : ''}

                <div class="op-card-corpo">
                    <div class="op-card-top">
                        <span class="op-badge-status ${item._status.classe}">
                            <i class="fas ${item._status.icone}" aria-hidden="true"></i> ${item._status.rotulo}
                        </span>
                    </div>

                    <h3></h3>
                    <p class="op-resumo"></p>

                    <ul class="op-meta-lista">
                        <li><i class="fas fa-calendar-check" aria-hidden="true"></i> <span><strong>Prazo:</strong> ${prazoFmt}</span></li>
                        <li><i class="fas fa-calendar-day" aria-hidden="true"></i> <span><strong>Data:</strong> ${dataFmt}</span></li>
                        ${item.local ? `<li><i class="fas fa-map-marker-alt" aria-hidden="true"></i> <span class="op-local-txt"></span></li>` : ''}
                    </ul>

                    <div class="op-card-botoes-stack">
                        ${item.linkOficial ? `
                            <a href="${item.linkOficial}" target="_blank" rel="noopener noreferrer" class="btn-primario btn-card-full">
                                Ir para página oficial <i class="fas fa-external-link-alt" aria-hidden="true"></i>
                            </a>
                        ` : ''}

                        ${item.linkRegulamento ? `
                            <a href="${item.linkRegulamento}" target="_blank" rel="noopener noreferrer" class="btn-secundario btn-card-full">
                                <i class="fas fa-file-alt" aria-hidden="true"></i> Regulamento
                            </a>
                        ` : ''}

                        <a href="${wppHref}" target="_blank" rel="noopener noreferrer" class="btn-whatsapp btn-card-full">
                            <i class="fab fa-whatsapp" aria-hidden="true"></i> Tirar dúvida na secretaria
                        </a>

                        <button type="button" class="btn-detalhes btn-card-full">
                            Ver detalhes e observações
                        </button>
                    </div>
                </div>
            `;

            const imgEl = card.querySelector('.op-card-capa img');
            if (imgEl) {
                imgEl.alt = item.nome;
                imgEl.onerror = () => {
                    imgEl.closest('.op-card-capa')?.remove();
                    card.classList.remove('tem-foto');
                };
            }

            card.querySelector('h3').textContent = item.nome;
            card.querySelector('.op-resumo').textContent = item.descricao || '';
            if (item.local) {
                card.querySelector('.op-local-txt').innerHTML = `<strong>Local:</strong> `;
                card.querySelector('.op-local-txt').appendChild(document.createTextNode(item.local));
            }

            card.querySelector('.btn-detalhes').onclick = () => abrirModal(item);
            frag.appendChild(card);
        });

        gridEl.replaceChildren(frag);
    }

    /* =====================================================
       EVENTOS E INICIALIZAÇÃO
       ===================================================== */
    if (buscaInput)   buscaInput.oninput    = renderizarCards;
    if (statusSelect) statusSelect.onchange = renderizarCards;

    function resetarFiltros() {
        if (buscaInput)   buscaInput.value   = '';
        if (statusSelect) statusSelect.value = 'todos';
        renderizarCards();
    }

    if (btnLimpar)   btnLimpar.onclick   = resetarFiltros;
    if (btnVerTodas) btnVerTodas.onclick = resetarFiltros;

    const lista = await carregarCompeticoesDaPlanilha();
    const ordemStatus = { abertas: 1, encerradas: 2 };

    todasCompeticoes = lista.sort(
        (a, b) => (ordemStatus[a._status.codigo] || 9) - (ordemStatus[b._status.codigo] || 9)
    );

    const temAbertas = todasCompeticoes.some((i) => i._status.codigo === 'abertas');
    if (!temAbertas && statusSelect) statusSelect.value = 'todos';

    atualizarEstatisticas(todasCompeticoes);
    renderizarCards();
};