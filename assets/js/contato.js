// =========================================================
// CONTATO.JS — Compatível com SPA (window.initContato)
// =========================================================

window.initContato = async function () {
    'use strict';

    const TELEFONE_WHATSAPP = '5584999746224';
    const LAT = -6.415931806025811;
    const LNG = -38.386494279584966;

    /* =====================================================
       1. STATUS DINÂMICO DO HORÁRIO DE ATENDIMENTO
       ===================================================== */
    function atualizarStatusAtendimento() {
        const badge = document.getElementById('statusAtendimento');
        if (!badge) return;

        const agora = new Date();
        const dia = agora.getDay(); // 0 = Dom, 6 = Sáb
        const minutos = agora.getHours() * 60 + agora.getMinutes();

        const diaUtil = dia >= 1 && dia <= 5;
        const dentroHorario = minutos >= (7 * 60) && minutos <= (17 * 60 + 15);
        const aberto = diaUtil && dentroHorario;

        badge.classList.toggle('aberto', aberto);
        badge.classList.toggle('fechado', !aberto);
        badge.innerHTML = aberto
            ? '<i class="fas fa-circle" aria-hidden="true"></i> Secretaria aberta agora (07h00 às 17h15)'
            : '<i class="fas fa-circle" aria-hidden="true"></i> Atendimento presencial: Seg a Sex, 07h00 às 17h15';
    }
    atualizarStatusAtendimento();

    /* =====================================================
       2. BOTÕES DE COPIAR RÁPIDO & ROLAGEM AO MAPA
       ===================================================== */
    document.querySelectorAll('.contato-page [data-copy]').forEach((btn) => {
        btn.onclick = async () => {
            const texto = btn.getAttribute('data-copy');
            if (!texto) return;

            try {
                await navigator.clipboard.writeText(texto);
                const htmlOriginal = btn.innerHTML;
                btn.classList.add('copiado');
                btn.innerHTML = '<i class="fas fa-check" aria-hidden="true"></i> Copiado!';
                setTimeout(() => {
                    btn.classList.remove('copiado');
                    btn.innerHTML = htmlOriginal;
                }, 2000);
            } catch (_) { /* fallback silencioso */ }
        };
    });

    const btnIrMapa = document.getElementById('btnIrMapa');
    if (btnIrMapa) {
        btnIrMapa.onclick = (e) => {
            e.preventDefault();
            document.getElementById('mapaEscola')?.scrollIntoView({ behavior: 'smooth' });
        };
    }

    /* =====================================================
       3. FAQ INTERATIVO (ACORDEÃO)
       ===================================================== */
    const faqItems = Array.from(document.querySelectorAll('.faq-item'));
    faqItems.forEach((item) => {
        const btn = item.querySelector('.faq-pergunta');
        if (!btn) return;

        btn.onclick = () => {
            const estavaAtivo = item.classList.contains('active');
            faqItems.forEach((outro) => {
                outro.classList.remove('active');
                outro.querySelector('.faq-pergunta')?.setAttribute('aria-expanded', 'false');
            });

            if (!estavaAtivo) {
                item.classList.add('active');
                btn.setAttribute('aria-expanded', 'true');
            }
        };
    });

    /* =====================================================
       4. FORMULÁRIO INTELIGENTE (WHATSAPP + COPIAR TEXTO)
       ===================================================== */
    const formContato      = document.getElementById('formContato');
    const feedbackEl       = document.getElementById('contatoFeedback');
    const inputTelefone    = document.getElementById('telefone');
    const selectAssunto    = document.getElementById('assunto');
    const textareaMensagem = document.getElementById('mensagem');
    const charCounter      = document.getElementById('charCounter');
    const btnCopiarMsg     = document.getElementById('btnCopiarMensagem');

    const MODELOS_ASSUNTO = {
        'Matrícula / Transferência': 'Olá! Gostaria de obter informações sobre prazos e documentos para matrícula/transferência.',
        'Declaração / Histórico Escolar': 'Olá! Gostaria de solicitar a emissão de declaração escolar / histórico escolar.',
        'Contato com Coordenação / Professor': 'Olá! Gostaria de agendar um atendimento com a coordenação pedagógica.'
    };

    function mostrarFeedback(tipo, texto) {
        if (!feedbackEl) return;
        feedbackEl.className = `contato-feedback ${tipo}`;
        feedbackEl.textContent = texto;
    }

    function montarTextoWhatsApp() {
        const nome       = document.getElementById('nome')?.value.trim() || '';
        const email      = document.getElementById('email')?.value.trim() || '';
        const telefone   = inputTelefone?.value.trim() || '';
        const assunto    = selectAssunto?.value || '';
        const mensagem   = textareaMensagem?.value.trim() || '';
        const newsletter = document.getElementById('newsletter')?.checked ? 'Sim' : 'Não';

        return (
            `📩 *Novo contato pelo site*\n` +
            `🏫 *Escola Estadual Mariana Cavalcanti*\n\n` +
            `👤 *Nome:* ${nome}\n` +
            `📧 *E-mail:* ${email || 'Não informado'}\n` +
            `📞 *Telefone:* ${telefone || 'Não informado'}\n` +
            `🏷️ *Assunto:* ${assunto}\n` +
            `🔔 *Receber avisos:* ${newsletter}\n\n` +
            `💬 *Mensagem:*\n${mensagem}`
        );
    }

    if (inputTelefone) {
        inputTelefone.oninput = (e) => {
            let v = e.target.value.replace(/\D/g, '').slice(0, 11);
            if (v.length > 10)      v = v.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
            else if (v.length > 6)  v = v.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3');
            else if (v.length > 2)  v = v.replace(/(\d{2})(\d{0,5})/, '($1) $2');
            else if (v.length > 0)  v = `(${v}`;
            e.target.value = v;
        };
    }

    if (textareaMensagem && charCounter) {
        const atualizarContador = () => {
            charCounter.textContent = `${textareaMensagem.value.length} / 600`;
        };
        textareaMensagem.oninput = atualizarContador;
        atualizarContador();
    }

    if (selectAssunto && textareaMensagem) {
        selectAssunto.onchange = () => {
            const sugestao = MODELOS_ASSUNTO[selectAssunto.value];
            const atual = textareaMensagem.value.trim();
            const ehModeloAnterior = Object.values(MODELOS_ASSUNTO).includes(atual);

            if (sugestao && (!atual || ehModeloAnterior)) {
                textareaMensagem.value = sugestao;
                textareaMensagem.dispatchEvent(new Event('input'));
            }
        };
    }

    if (btnCopiarMsg) {
        btnCopiarMsg.onclick = async () => {
            const nome = document.getElementById('nome')?.value.trim();
            const assunto = selectAssunto?.value;
            const mensagem = textareaMensagem?.value.trim();

            if (!nome || !assunto || !mensagem) {
                mostrarFeedback('erro', 'Preencha Nome, Assunto e Mensagem antes de copiar.');
                return;
            }

            try {
                await navigator.clipboard.writeText(montarTextoWhatsApp());
                mostrarFeedback('sucesso', 'Mensagem copiada! Agora você pode colar no WhatsApp ou e-mail.');
            } catch (_) {
                mostrarFeedback('erro', 'Não foi possível copiar automaticamente.');
            }
        };
    }

    if (formContato) {
        formContato.onsubmit = (e) => {
            e.preventDefault();

            const nome     = document.getElementById('nome')?.value.trim();
            const assunto  = selectAssunto?.value;
            const mensagem = textareaMensagem?.value.trim();

            if (!nome || !assunto || !mensagem) {
                mostrarFeedback('erro', 'Por favor, preencha os campos obrigatórios: Nome, Assunto e Mensagem.');
                return;
            }

            const textoCodificado = encodeURIComponent(montarTextoWhatsApp());
            window.open(`https://wa.me/${TELEFONE_WHATSAPP}?text=${textoCodificado}`, '_blank', 'noopener');

            mostrarFeedback('sucesso', 'Redirecionando para o WhatsApp da escola...');
            formContato.reset();
            if (charCounter) charCounter.textContent = '0 / 600';
        };
    }

    /* =====================================================
       5. MAPA LEAFLET (CARREGAMENTO SOB DEMANDA + CAMADAS)
       ===================================================== */
    async function garantirLeaflet() {
        if (window.L) return true;

        if (!document.querySelector('link[href*="leaflet.css"]')) {
            const css = document.createElement('link');
            css.rel = 'stylesheet';
            css.href = 'https://unpkg.com/leaflet/dist/leaflet.css';
            document.head.appendChild(css);
        }

        return new Promise((resolve) => {
            const script = document.createElement('script');
            script.src = 'https://unpkg.com/leaflet/dist/leaflet.js';
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.head.appendChild(script);
        });
    }

    const mapContainer = document.getElementById('map');
    if (mapContainer && await garantirLeaflet()) {
        // Evita erro de reinicialização ao voltar para a página no SPA
        if (mapContainer._leaflet_id) {
            mapContainer._leaflet_id = null;
            mapContainer.innerHTML = '';
        }

        const map = L.map('map').setView([LAT, LNG], 18);

        const camadaSatelite = L.layerGroup([
            L.tileLayer('https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
                attribution: '&copy; Google Maps',
                maxZoom: 20,
                maxNativeZoom: 19
            }),
            L.tileLayer('https://mt1.google.com/vt/lyrs=h&x={x}&y={y}&z={z}', {
                maxZoom: 20,
                maxNativeZoom: 19,
                opacity: 0.75
            })
        ]);

        const camadaRuas = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap',
            maxZoom: 19
        });

        camadaSatelite.addTo(map);

        const schoolIcon = L.divIcon({
            html: '<img src="/assets/img/LOGO.png" class="marker-logo" alt="Escola Mariana Cavalcanti">',
            className: 'custom-marker',
            iconSize: [45, 45],
            iconAnchor: [22, 45],
            popupAnchor: [0, -45]
        });

        const marker = L.marker([LAT, LNG], { icon: schoolIcon }).addTo(map);
        marker.bindPopup(`
            <div style="text-align:center; min-width:190px;">
                <img src="/assets/img/LOGO.png" alt="Logo" style="width:42px; height:42px; margin:0 auto 6px;"><br>
                <strong style="color:#071d41;">Escola Estadual Mariana Cavalcanti</strong><br>
                <span style="font-size:12px; color:#555;">Av. Senhora Santana, 09 - Centro<br>Luís Gomes - RN</span><br>
                <a href="https://maps.google.com/maps?q=${LAT},${LNG}&z=19&t=k" target="_blank" rel="noopener noreferrer" style="color:#1351b4; font-weight:600; display:inline-block; margin-top:6px;">
                    Abrir no Google Maps
                </a>
            </div>
        `);

        // Botões de troca de camada (Satélite / Ruas)
        const botoesCamada = document.querySelectorAll('.btn-mapa[data-layer]');
        botoesCamada.forEach((btn) => {
            btn.onclick = () => {
                botoesCamada.forEach((b) => b.classList.remove('active'));
                btn.classList.add('active');

                if (btn.dataset.layer === 'ruas') {
                    map.removeLayer(camadaSatelite);
                    camadaRuas.addTo(map);
                } else {
                    map.removeLayer(camadaRuas);
                    camadaSatelite.addTo(map);
                }
            };
        });

        // Botão centralizar na escola
        const btnCentralizar = document.getElementById('btnCentralizarMapa');
        if (btnCentralizar) {
            btnCentralizar.onclick = () => {
                map.setView([LAT, LNG], 18, { animate: true });
                marker.openPopup();
            };
        }

        setTimeout(() => map.invalidateSize(), 200);
    }
};

// Compatibilidade caso a página seja aberta fora do SPA
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        if (document.getElementById('formContato') || document.getElementById('map')) {
            window.initContato();
        }
    });
}