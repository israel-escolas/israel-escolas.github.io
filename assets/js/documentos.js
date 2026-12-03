// =========================================================
// documentos.js — Solicitação de Documentos via WhatsApp
// =========================================================

window.initDocumentos = async function () {
    'use strict';

    // Número padrão do WhatsApp da Secretaria (55 + DDD + Número)
    // Se houver telefone cadastrado na aba CONFIG da planilha, ele substitui automaticamente
    let whatsappSecretaria = '5584999746224';

    const cardsLista     = document.getElementById('docsCardsLista');
    const docTipoInput   = document.getElementById('docTipoInput');
    const resumoNome     = document.getElementById('resumoDocNome');
    const resumoPrazo    = document.getElementById('resumoDocPrazo');
    const resumoReq      = document.getElementById('resumoDocReq');

    const form           = document.getElementById('formSolicitacaoDoc');
    const cpfInput       = document.getElementById('docCpf');
    const solicitanteSel = document.getElementById('docSolicitante');
    const campoResp      = document.getElementById('campoNomeResponsavel');
    const inputResp      = document.getElementById('docNomeResponsavel');

    if (!form || !cardsLista) return;

    // Tenta buscar o número oficial do WhatsApp na aba CONFIG da planilha
    if (typeof window.fetchData === 'function') {
        try {
            const cfg = await window.fetchData('CONFIG', 'CONFIG');
            if (Array.isArray(cfg) && cfg.length > 0) {
                const itemTel = cfg.find(r =>
                    String(r.CHAVE || r.chave || r.CAMPO || '').toUpperCase().includes('WHATSAPP') ||
                    String(r.CHAVE || r.chave || r.CAMPO || '').toUpperCase().includes('TELEFONE')
                );
                const rawTel = itemTel ? (itemTel.VALOR || itemTel.valor) : (cfg[0].WHATSAPP || cfg[0].TELEFONE);
                const apenasDigitos = String(rawTel || '').replace(/\D/g, '');
                if (apenasDigitos.length >= 10) {
                    whatsappSecretaria = apenasDigitos.startsWith('55') ? apenasDigitos : `55${apenasDigitos}`;
                }
            }
        } catch (_) { /* mantém número padrão */ }
    }

    // Seleção interativa dos cards de documento
    cardsLista.querySelectorAll('.doc-opcao-card').forEach(card => {
        card.addEventListener('click', () => {
            cardsLista.querySelectorAll('.doc-opcao-card').forEach(c => c.classList.remove('active'));
            card.classList.add('active');

            const doc   = card.dataset.doc || '';
            const prazo = card.dataset.prazo || 'Até 15 dias úteis';
            const req   = card.dataset.requisitos || '';

            if (docTipoInput) docTipoInput.value = doc;
            if (resumoNome)   resumoNome.textContent = doc;
            if (resumoPrazo)  resumoPrazo.textContent = prazo;
            if (resumoReq) {
                resumoReq.innerHTML = `<i class="fas fa-info-circle"></i> ${req}`;
            }

            // Rola suavemente até o formulário em telas menores
            if (window.innerWidth <= 920) {
                document.querySelector('.docs-form-wrapper')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });

    // Máscara de CPF
    cpfInput?.addEventListener('input', (e) => {
        let v = e.target.value.replace(/\D/g, '').slice(0, 11);
        v = v.replace(/(\d{3})(\d)/, '$1.$2');
        v = v.replace(/(\d{3})(\d)/, '$1.$2');
        v = v.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
        e.target.value = v;
    });

    // Exibe campo de responsável se não for o próprio estudante
    solicitanteSel?.addEventListener('change', () => {
        const ehResponsavel = solicitanteSel.value !== 'O próprio estudante';
        if (campoResp) campoResp.hidden = !ehResponsavel;
        if (inputResp) inputResp.required = ehResponsavel;
    });

    function formatarDataBR(iso) {
        if (!iso) return '';
        const [ano, mes, dia] = iso.split('-');
        return `${dia}/${mes}/${ano}`;
    }

    // Monta mensagem formatada e abre o WhatsApp
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const documento    = docTipoInput?.value || 'Documento Escolar';
        const prazo        = resumoPrazo?.textContent || 'Até 15 dias úteis';
        const nome         = document.getElementById('docNomeEstudante').value.trim();
        const nascimento   = formatarDataBR(document.getElementById('docDataNascimento').value);
        const cpf          = cpfInput?.value.trim() || 'Não informado';
        const situacao     = document.getElementById('docSituacao').value;
        const turmaAno     = document.getElementById('docTurmaAno').value.trim();
        const solicitante  = solicitanteSel.value;
        const nomeResp     = inputResp?.value.trim() || '';
        const observacoes  = document.getElementById('docObservacoes').value.trim();

        const linhas = [
            `*SOLICITAÇÃO DE DOCUMENTO ESCOLAR*`,
            `_E.E. Mariana Cavalcanti_`,
            ``,
            `*Documento:* ${documento}`,
            `*Prazo informado:* ${prazo}`,
            `-----------------------------------`,
            `*Estudante:* ${nome}`,
            `*Data de Nascimento:* ${nascimento}`,
            `*CPF:* ${cpf}`,
            `*Situação:* ${situacao}`,
            `*Turma / Ano:* ${turmaAno}`,
            `*Solicitante:* ${solicitante}`
        ];

        if (nomeResp) {
            linhas.push(`*Responsável Legal:* ${nomeResp}`);
        }
        if (observacoes) {
            linhas.push(`*Finalidade / Obs.:* ${observacoes}`);
        }

        linhas.push(``, `Ciente do prazo de entrega e da apresentação de documento oficial com foto na retirada.`);

        const textoCodificado = encodeURIComponent(linhas.join('\n'));
        const urlWhatsApp = `https://wa.me/${whatsappSecretaria}?text=${textoCodificado}`;

        window.open(urlWhatsApp, '_blank', 'noopener,noreferrer');
    });
};