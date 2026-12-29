// Função para gerar um ID Único universal
const generateId = () => typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);

function getBaseJson() {
    return {
        "id": generateId(),
        "$schema": "https://json-schema.org/draft/2020-12/schema",
        "_instrucoes_de_execucao": {
            "objetivo": "Você é um motor de geração, validação e manutenção canônica de Light Novels. Execute o algoritmo de decisão antes de gerar qualquer conteúdo e responda ESTRITAMENTE com a estrutura JSON descrita em 'esquema_de_resposta_esperado'.",
            "algoritmo_de_decisao_pre_geracao": [
                "1. AVALIAÇÃO DE LIMITE (CONSOLIDAÇÃO):",
                "   - Conte os itens no array 'canonico.capitulos'.",
                "   - SE a quantidade for IGUAL ou SUPERIOR a 'controle.limite_capitulos_para_resumo':",
                "     * NÃO GERE UM NOVO CAPÍTULO.",
                "     * Execute a CONSOLIDAÇÃO: crie um resumo global fundindo 'canonico.resumo_acumulado' com o conteúdo dos capítulos em 'canonico.capitulos'.",
                "     * Atualize 'canonico.biblia_da_obra' com novos fatos/personagens.",
                "     * Limpe da lista 'canonico.ganchos_pendentes' os ganchos que foram resolvidos.",
                "     * Defina 'acao_executada' como 'RESUMO_E_BIBLIA_ATUALIZADOS'.",
                "     * Retorne 'novo_resumo_acumulado', 'nova_biblia_da_obra', 'ganchos_pendentes' e defina 'novos_capitulos' como [].",
                "     * ENCERRE A EXECUÇÃO AQUI.",
                "   - SENÃO, prossiga para o passo 2.",
                "2. AVALIAÇÃO DE REVISÃO / PRÓXIMO CAPÍTULO:",
                "   - SE o último capítulo em 'canonico.capitulos' violou gêneros/elementos obrigatórios ou o cânone:",
                "     * Crie o PRÓXIMO capítulo como uma CORREÇÃO NARRATIVA para readequar a história.",
                "     * Defina 'acao_executada' como 'REVISAO_E_CORRECAO_GERADA'.",
                "   - SENÃO:",
                "     * Crie o PRÓXIMO capítulo.",
                "     * SE 'obra.titulo' for null ou vazio, crie também um título oficial para a obra em 'obra_info.titulo'.",
                "     * Defina 'acao_executada' como 'NOVO_CAPITULO_GERADO'.",
                "3. ATUALIZAÇÃO DE GANCHOS (OBRIGATÓRIO AO GERAR CAPÍTULO):",
                "   - Ao gerar um capítulo, reavalie a lista 'canonico.ganchos_pendentes'.",
                "   - Mantenha os abertos, remova os resolvidos e ADICIONE novos mistérios/ganchos gerados na lista."
            ],
            "regras_de_ouro_narrativas": [
            "NUNCA contradizer o passado canônico presente na Bíblia, Resumo e Capítulos anteriores.",
            "Respeitar obrigatoriamente os gêneros e elementos descritos em 'obra'.",
            "FORMATO DO CONTEÚDO: 'capitulo.conteudo_markdown' deve conter APENAS o corpo narrativo. É PROIBIDO iniciar o texto com título ou numeração.",
            "TAMANHO DO CAPÍTULO: O texto do capítulo DEVE ser extenso e detalhado, contendo estritamente entre 3000 e 5000 palavras."
        ],
        "esquema_de_resposta_esperado": {
            "regras_de_saida": "Responda EXCLUSIVAMENTE com o JSON abaixo, variando de acordo com a 'acao_executada':",
                "estrutura_se_gerou_capitulo": {
                    "acao_executada": "NOVO_CAPITULO_GERADO | REVISAO_E_CORRECAO_GERADA",
                    "relatorio_revisao": { "capitulo_anterior_aprovado": true, "observacoes": "..." },
                    "obra_info": { "titulo": "..." },
                    "capitulo": { "numero": 1, "titulo": "...", "conteudo_markdown": "..." },
                    "ganchos_pendentes": ["..."]
                },
                "estrutura_se_consolidou_resumo": {
                    "acao_executada": "RESUMO_E_BIBLIA_ATUALIZADOS",
                    "mensagem": "...",
                    "atualizacao_canonico": {
                        "nova_biblia_da_obra": { "regras_do_mundo": "", "personagens": [], "fatos_estabelecidos": [] },
                        "novo_resumo_acumulado": "...",
                        "novos_capitulos": []
                    },
                    "ganchos_pendentes": ["..."]
                }
            }
        },
        "obra": {
            "titulo": null,
            "capa": null,
            "generos": [],
            "elementos_obrigatorios": []
        },
        "controle": {
            "proximo_capitulo_numero": 1,
            "modo": "completo",
            "limite_capitulos_para_resumo": 5
        },
        "canonico": {
            "biblia_da_obra": {
                "regras_do_mundo": "",
                "personagens": [],
                "fatos_estabelecidos": []
            },
            "resumo_acumulado": "",
            "ganchos_pendentes": [],
            "capitulos": []
        },
        "capitulos_arquivados": []
    };
}

// Valida a resposta antes de aplicá-la, preservando a obra em caso de dados inválidos.
function requireValue(valid, field, expected = '') {
    if (!valid) throw new Error('Campo ausente ou inválido: ' + field + (expected ? '. Esperado: ' + expected + '.' : '.'));
}

function parseJson(text, label) {
    try {
        return JSON.parse(text);
    } catch (error) {
        throw new Error(label + ' contém JSON malformado. Confira aspas, vírgulas e chaves; cole somente o JSON, sem cercas de código. Detalhe: ' + error.message);
    }
}

function validateMarkdownBlock(text, name) {
    const start = '<!-- START_' + name + ' -->';
    const end = '<!-- END_' + name + ' -->';
    for (const marker of [start, end]) {
        const count = text.split(marker).length - 1;
        if (count === 0) throw new Error('Marcador ausente: ' + marker + '. Importe um livro exportado pelo LNStudio.');
        if (count > 1) throw new Error('Marcador duplicado: ' + marker + '. Deve existir uma única ocorrência.');
    }
    requireValue(text.indexOf(end) > text.indexOf(start), 'marcadores ' + name, end + ' depois de ' + start);
}


function isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validateStringList(value, field) {
    requireValue(Array.isArray(value), field, 'lista de textos');
    value.forEach((item, index) => requireValue(typeof item === 'string', field + '[' + index + ']', 'texto'));
}

function validateChapter(chapter, field = 'capitulo') {
    requireValue(isRecord(chapter), field, 'objeto com numero, titulo e conteudo_markdown');
    requireValue(Number.isSafeInteger(chapter.numero) && chapter.numero > 0 && chapter.numero < Number.MAX_SAFE_INTEGER, field + '.numero', 'número inteiro positivo menor que ' + Number.MAX_SAFE_INTEGER);
    requireValue(typeof chapter.titulo === 'string' && chapter.titulo.trim() !== '', field + '.titulo', 'texto não vazio');
    requireValue(typeof chapter.conteudo_markdown === 'string' && chapter.conteudo_markdown.trim() !== '', field + '.conteudo_markdown', 'texto não vazio');
}

function readMode(mode = 'completo') {
    requireValue(['completo', 'compacto'].includes(mode), 'controle.modo', 'completo ou compacto');
    return mode;
}

function configureCompact(payload) {
    const instructions = payload._instrucoes_de_execucao;
    instructions.regras_de_ouro_narrativas = instructions.regras_de_ouro_narrativas.map(rule =>
        rule.startsWith('TAMANHO DO CAPÍTULO:')
            ? 'TAMANHO DO CAPÍTULO: O texto do capítulo DEVE ser extenso e detalhado.'
            : rule
    );
    const schema = instructions.esquema_de_resposta_esperado;
    const result = schema.estrutura_se_gerou_capitulo;
    const active = payload.canonico.capitulos;
    delete payload.controle.limite_capitulos_para_resumo;
    result.capitulo.numero = payload.controle.proximo_capitulo_numero;
    instructions.algoritmo_de_decisao_pre_geracao = [
        'Gere sempre o próximo capítulo indicado em controle.proximo_capitulo_numero. Se faltar título da obra, crie-o em obra_info.titulo.',
        'Use NOVO_CAPITULO_GERADO ou, se houver incoerências, REVISAO_E_CORRECAO_GERADA e corrija o rumo no novo capítulo.',
        'Atualize ganchos_pendentes após o novo capítulo, mantendo os abertos, removendo os resolvidos e incluindo os novos.'
    ];
    if (active.length) {
        instructions.algoritmo_de_decisao_pre_geracao.unshift(
            'Primeiro revise o último capítulo ativo contra gêneros, elementos obrigatórios e cânone. Preencha relatorio_revisao.',
            'Na mesma resposta, funda TODOS os capítulos ativos com o resumo acumulado e atualize a bíblia completa em atualizacao_canonico. Exclua o capítulo que vai gerar dessa consolidação.'
        );
        result.atualizacao_canonico = schema.estrutura_se_consolidou_resumo.atualizacao_canonico;
        result.atualizacao_canonico.ate_capitulo = active.at(-1).numero;
        delete result.atualizacao_canonico.novos_capitulos;
    } else {
        delete result.relatorio_revisao;
    }
    delete schema.estrutura_se_consolidou_resumo;
}

function validateResponse(response) {
    requireValue(isRecord(response), 'resposta', 'objeto JSON');
    validateStringList(response.ganchos_pendentes, 'ganchos_pendentes');
    if (['NOVO_CAPITULO_GERADO', 'REVISAO_E_CORRECAO_GERADA'].includes(response.acao_executada)) {
        validateChapter(response.capitulo);
        if (response.obra_info !== undefined) {
            requireValue(isRecord(response.obra_info) && typeof response.obra_info.titulo === 'string', 'obra_info.titulo', 'texto');
        }
        if (response.relatorio_revisao !== undefined) {
            requireValue(isRecord(response.relatorio_revisao), 'relatorio_revisao', 'objeto JSON');
            requireValue(typeof response.relatorio_revisao.capitulo_anterior_aprovado === 'boolean', 'relatorio_revisao.capitulo_anterior_aprovado', 'true ou false');
            requireValue(typeof response.relatorio_revisao.observacoes === 'string', 'relatorio_revisao.observacoes', 'texto');
        }
    } else if (response.acao_executada === 'RESUMO_E_BIBLIA_ATUALIZADOS') {
        validateUpdate(response.atualizacao_canonico, false);
    } else {
        throw new Error('acao_executada ausente ou inválida. Use NOVO_CAPITULO_GERADO, REVISAO_E_CORRECAO_GERADA ou RESUMO_E_BIBLIA_ATUALIZADOS.');
    }
}

function validateUpdate(update, combined) {
    requireValue(isRecord(update), 'atualizacao_canonico', 'objeto JSON');
    const bible = update.nova_biblia_da_obra;
    requireValue(isRecord(bible), 'atualizacao_canonico.nova_biblia_da_obra', 'objeto JSON');
    requireValue(typeof bible.regras_do_mundo === 'string', 'atualizacao_canonico.nova_biblia_da_obra.regras_do_mundo', 'texto');
    requireValue(Array.isArray(bible.personagens), 'atualizacao_canonico.nova_biblia_da_obra.personagens', 'lista de objetos');
    bible.personagens.forEach((person, index) => requireValue(isRecord(person), 'atualizacao_canonico.nova_biblia_da_obra.personagens[' + index + ']', 'objeto JSON'));
    validateStringList(bible.fatos_estabelecidos, 'atualizacao_canonico.nova_biblia_da_obra.fatos_estabelecidos');
    requireValue(typeof update.novo_resumo_acumulado === 'string', 'atualizacao_canonico.novo_resumo_acumulado', 'texto');
    if (combined) requireValue(update.novo_resumo_acumulado.trim(), 'novo_resumo_acumulado', 'texto não vazio');
    if (!combined || update.novos_capitulos !== undefined) {
        requireValue(Array.isArray(update.novos_capitulos) && update.novos_capitulos.length === 0, 'atualizacao_canonico.novos_capitulos', 'lista vazia [] após a consolidação');
    }
}

const STORY_SUGGESTIONS = {
    generos: {
        title: 'Escolher gêneros',
        randomCount: 3,
        options: [
            'Fantasia', 'Alta fantasia', 'Fantasia sombria', 'Fantasia urbana',
            'Isekai', 'Isekai reverso', 'Ação', 'Aventura', 'Romance',
            'Comédia romântica', 'Comédia', 'Drama', 'Slice of Life', 'Vida escolar',
            'Mistério', 'Suspense', 'Terror', 'Sobrenatural', 'Ficção científica',
            'Cyberpunk', 'Steampunk', 'Mecha', 'Pós-apocalíptico', 'Distopia',
            'LitRPG', 'Artes marciais', 'Cultivo', 'Esportes', 'Histórico', 'Harém'
        ]
    },
    elementos_obrigatorios: {
        title: 'Escolher elementos obrigatórios',
        randomCount: 6,
        options: [
            'Protagonista transportado para outro mundo',
            'Reencarnação com memórias da vida anterior',
            'Retorno ao passado com conhecimento do futuro',
            'Sistema de níveis e habilidades',
            'Habilidade considerada inútil que se revela poderosa',
            'Protagonista subestimado pelos demais',
            'Protagonista que esconde sua verdadeira força',
            'Poder extraordinário com um alto custo',
            'Evolução gradual de um protagonista inicialmente fraco',
            'Vilão ou vilã em busca de redenção',
            'Academia de magia',
            'Guilda de aventureiros',
            'Exploração de masmorras',
            'Torre com desafios em cada andar',
            'Torneio de combate',
            'Missões com recompensas e classificações',
            'Magia elemental',
            'Magia proibida',
            'Contrato com uma entidade sobrenatural',
            'Artefato amaldiçoado',
            'Arma lendária que escolhe seu portador',
            'Familiar mágico ou companheiro animal',
            'Dragões com papel importante na história',
            'Rei demônio com motivações inesperadas',
            'Profecia ambígua',
            'Herói invocado contra sua vontade',
            'Grupo de companheiros com habilidades complementares',
            'Rivalidade que se transforma em amizade',
            'Mentor com um passado misterioso',
            'Amizade de infância colocada à prova',
            'Família encontrada entre os companheiros',
            'Traição dentro do grupo de aliados',
            'Identidade secreta',
            'Protagonista confundido com uma figura lendária',
            'Romance de desenvolvimento lento',
            'Relacionamento de fachada que desperta sentimentos reais',
            'Noivado arranjado por interesses políticos',
            'Romance entre pessoas de facções rivais',
            'Triângulo amoroso',
            'Clube escolar com integrantes excêntricos',
            'Festival escolar ou cultural',
            'Vida cotidiana em uma cidade fantástica',
            'Administração de uma loja ou taverna',
            'Culinária como habilidade importante',
            'Criação de itens por alquimia ou artesanato',
            'Construção e administração de um reino',
            'Intrigas entre famílias nobres',
            'Conflito entre reinos ou impérios',
            'Discriminação entre raças ou classes sociais',
            'Conspiração envolvendo uma organização secreta',
            'Mistério sobre a origem dos poderes',
            'Memórias perdidas que retornam aos poucos',
            'Ciclo temporal com consequências acumuladas',
            'Viagem entre mundos paralelos',
            'Realidade virtual com consequências no mundo real',
            'Sobrevivência após uma catástrofe',
            'Tecnologia antiga confundida com magia',
            'Inteligência artificial com vontade própria',
            'Escolha moral sem solução perfeita',
            'Sacrifício necessário para proteger alguém'
        ]
    }
};

function lightNovelApp() {
    return {
        jsonState: getBaseJson(),
        aiResponseText: '',
        statusMessage: '',
        statusType: 'info',
        chapterToRead: null,
        activeTab: 'config', // Controle das abas Mobile: 'config', 'ai', 'canon'
        savedWorks: [], // Armazena a lista de saves do IndexedDB
        suggestionType: 'generos',
        selectedSuggestions: [],

        get suggestionCatalog() { return STORY_SUGGESTIONS[this.suggestionType]; },

        openSuggestions(type) {
            if (!Object.hasOwn(STORY_SUGGESTIONS, type)) return;
            this.suggestionType = type;
            const current = new Set(this.jsonState.obra[type].map(value => value.trim().toLocaleLowerCase('pt-BR')));
            this.selectedSuggestions = this.suggestionCatalog.options.filter(value => current.has(value.toLocaleLowerCase('pt-BR')));
            bootstrap.Modal.getOrCreateInstance(document.getElementById('suggestionsModal')).show();
        },

        randomizeSuggestions() {
            const options = [...this.suggestionCatalog.options];
            // Fisher–Yates: sorteio sem reposição, sem alterar o catálogo.
            for (let i = options.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [options[i], options[j]] = [options[j], options[i]];
            }
            this.selectedSuggestions = options.slice(0, this.suggestionCatalog.randomCount);
        },

        applySuggestions() {
            const catalog = new Set(this.suggestionCatalog.options.map(value => value.toLocaleLowerCase('pt-BR')));
            const custom = this.jsonState.obra[this.suggestionType]
                .map(value => value.trim()).filter(value => value && !catalog.has(value.toLocaleLowerCase('pt-BR')));
            // As sugestões substituem apenas as opções conhecidas; o texto livre é preservado.
            const chosen = this.suggestionCatalog.options.filter(value => this.selectedSuggestions.includes(value));
            this.jsonState.obra[this.suggestionType] = [...custom, ...chosen];
            bootstrap.Modal.getInstance(document.getElementById('suggestionsModal')).hide();
        },

        getAiPayload() {
            // Cria uma cópia limpa e esconde o arquivo gigante da IA
            let payload = JSON.parse(JSON.stringify(this.jsonState));
            delete payload.capitulos_arquivados;
            delete payload.id; // Remove o ID para não poluir o JSON enviado à IA
            delete payload.obra.capa;
            
            // Limpa as linhas em branco e espaços sobressalentes ANTES de ir para a IA
            if(payload.obra.generos) {
                payload.obra.generos = payload.obra.generos.map(s => s.trim()).filter(s => s !== '');
            }
            if(payload.obra.elementos_obrigatorios) {
                payload.obra.elementos_obrigatorios = payload.obra.elementos_obrigatorios.map(s => s.trim()).filter(s => s !== '');
            }
            
            if (payload.controle.modo === 'compacto') configureCompact(payload);
            return payload;
        },

        get generosText() { return this.jsonState.obra.generos.join('\n'); },
        set generosText(val) { this.jsonState.obra.generos = val.split('\n'); },

        get elementosText() { return this.jsonState.obra.elementos_obrigatorios.join('\n'); },
        set elementosText(val) { this.jsonState.obra.elementos_obrigatorios = val.split('\n'); },

        get renderedChapterContent() {
            if (!this.chapterToRead || !this.chapterToRead.conteudo_markdown) return '';
            try {
                if (typeof DOMPurify === 'undefined' || !DOMPurify.isSupported) {
                    throw new Error('Sanitizador indisponível');
                }
                return DOMPurify.sanitize(marked.parse(this.chapterToRead.conteudo_markdown), {
                    ALLOWED_TAGS: ['p', 'br', 'hr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'strong', 'em', 'del', 'blockquote', 'ul', 'ol', 'li', 'pre', 'code', 'a', 'img', 'table', 'thead', 'tbody', 'tr', 'th', 'td'],
                    ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'start'],
                    ALLOW_DATA_ATTR: false,
                    ALLOW_ARIA_ATTR: false,
                    SAFE_FOR_TEMPLATES: true
                });
            } catch (e) {
                return "<p class='text-danger'>Erro ao renderizar o markdown do capítulo.</p>";
            }
        },

        notify(msg, type = 'info') {
            this.statusMessage = msg;
            this.statusType = type;
            if (type !== 'danger') {
                setTimeout(() => { if(this.statusMessage === msg) this.statusMessage = ''; }, 4000);
            }
        },

        // Carregar Imagem da Capa e converter para Base64
        loadCover(event) {
            const file = event.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (e) => {
                this.jsonState.obra.capa = e.target.result;
            };
            reader.readAsDataURL(file);
        },

        novaHistoria() {
            if(confirm("ATENÇÃO: Você tem certeza? Isso apagará a história atual se não estiver salva.")) {
                this.jsonState = getBaseJson();
                this.aiResponseText = '';
                this.chapterToRead = null;
                this.notify('✨ Nova história iniciada em branco!', 'info');
                this.activeTab = 'config';
            }
        },

        readChapter(cap) {
            this.chapterToRead = cap;
            setTimeout(() => {
                const modalEl = document.getElementById('leituraModal');
                if(modalEl) {
                    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
                    modal.show();
                }
            }, 50);
        },

        async copyJson() {
            try {
                if (!navigator.clipboard?.writeText) {
                    throw new Error('Área de transferência indisponível. Abra o aplicativo por HTTPS ou localhost e permita o acesso à área de transferência.');
                }
                await navigator.clipboard.writeText(JSON.stringify(this.getAiPayload(), null, 2));
                this.notify('JSON Base copiado! Pronto para colar na IA.', 'success');
            } catch (error) {
                this.notify('Não foi possível copiar o JSON: ' + error.message, 'danger');
            }
        },

        processResponse() {
            if (!this.aiResponseText.trim()) {
                this.notify('Cole a resposta da IA antes de processar.', 'warning');
                return;
            }

            try {
                const res = parseJson(this.aiResponseText, 'A resposta da IA');
                validateResponse(res);
                const next = JSON.parse(JSON.stringify(this.jsonState));
                let message;
                const combined = res.acao_executada !== 'RESUMO_E_BIBLIA_ATUALIZADOS' && res.atualizacao_canonico !== undefined;
                const previous = next.canonico.capitulos.at(-1);
                // Uma resposta combinada continua válida se o usuário já voltou ao modo completo.
                if (combined) {
                    validateUpdate(res.atualizacao_canonico, true);
                    requireValue(previous && res.atualizacao_canonico.ate_capitulo === previous.numero, 'ate_capitulo', 'último capítulo ativo');
                    requireValue(res.relatorio_revisao, 'relatorio_revisao', 'revisão do capítulo anterior');
                    requireValue(res.capitulo.numero === next.controle.proximo_capitulo_numero && res.capitulo.numero > previous.numero, 'capitulo.numero', 'próximo capítulo');
                }
                if (combined || res.acao_executada === 'RESUMO_E_BIBLIA_ATUALIZADOS') {
                    const update = res.atualizacao_canonico;
                    next.canonico.biblia_da_obra = update.nova_biblia_da_obra;
                    next.canonico.resumo_acumulado = update.novo_resumo_acumulado;
                    next.canonico.capitulos = [];
                    message = 'Resumo e Bíblia consolidados.';
                }

                if (res.acao_executada === 'NOVO_CAPITULO_GERADO' || res.acao_executada === 'REVISAO_E_CORRECAO_GERADA') {
                    const chapter = res.capitulo;
                    const exists = next.capitulos_arquivados.some(c => c.numero === chapter.numero);
                    requireValue(exists || chapter.numero === next.controle.proximo_capitulo_numero, 'capitulo.numero', 'próximo capítulo ' + next.controle.proximo_capitulo_numero + ' ou número de um capítulo ativo existente');
                    if (next.controle.modo === 'compacto' && previous && !exists) {
                        requireValue(combined, 'atualizacao_canonico', 'resumo e bíblia do ciclo anterior');
                    }
                    // Substituir capítulos consolidados deixaria o resumo e a bíblia inconsistentes.
                    requireValue(!exists || next.canonico.capitulos.some(c => c.numero === chapter.numero), 'capitulo.numero', 'capítulo ativo; o capítulo ' + chapter.numero + ' já está consolidado no resumo');
                    const replaceChapter = chapters => [...chapters.filter(c => c.numero !== chapter.numero), chapter].sort((a, b) => a.numero - b.numero);
                    next.canonico.capitulos = replaceChapter(next.canonico.capitulos);
                    next.capitulos_arquivados = replaceChapter(next.capitulos_arquivados);
                    next.controle.proximo_capitulo_numero = Math.max(next.controle.proximo_capitulo_numero, chapter.numero + 1);
                    if (res.obra_info?.titulo.trim()) next.obra.titulo = res.obra_info.titulo;
                    message = 'Capítulo ' + chapter.numero + ' integrado com sucesso!';
                    if (combined) message += ' Resumo e Bíblia atualizados.';
                }
                next.canonico.ganchos_pendentes = res.ganchos_pendentes;
                this.jsonState = next;
                this.notify(message, 'success');

                this.aiResponseText = ''; 
                if(window.innerWidth < 768) this.activeTab = 'canon'; // Mostra os resultados na aba Cânone

            } catch (error) {
                this.notify('Resposta não aplicada: ' + error.message + ' A história atual foi preservada.', 'danger');
            }
        },

        async saveToMemory() {
            try {
                let titulo = this.jsonState.obra.titulo;
                if (!titulo || titulo.trim() === '') {
                    titulo = prompt("Esta obra não tem título. Dê um nome para este save:", "Minha Obra");
                    if (!titulo) return; // Usuário cancelou
                    this.jsonState.obra.titulo = titulo.trim(); // Atualiza o título na obra
                }
                
                // Garantir que a obra possua o ID
                if (!this.jsonState.id) {
                    this.jsonState.id = generateId();
                }
                
                // A chave no banco será ÚNICA e atrelada ao ID invisível, impossível duplicar
                const saveKey = 'ln_save_' + this.jsonState.id;
                const dataStr = JSON.stringify(this.jsonState);
                
                // Salva o JSON e os metadados
                const payload = {
                    title: titulo.trim(),
                    timestamp: Date.now(),
                    data: dataStr
                };
                
                // Verifica se a obra já existe na memória para mostrar a mensagem certa
                const saveExistente = await idbKeyval.get(saveKey);
                
                // Salva/Sobrescreve no banco
                await idbKeyval.set(saveKey, payload);
                
                if (saveExistente) {
                    this.notify(`💾 Progresso de "${titulo.trim()}" ATUALIZADO (sobrescrito) com sucesso!`, 'success');
                } else {
                    this.notify(`💾 Nova obra "${titulo.trim()}" salva no banco de dados!`, 'success');
                }
            } catch (err) {
                this.notify('❌ Erro ao salvar no banco de dados local.', 'danger');
            }
        },

        async openLoadMemoryModal() {
            try {
                const entries = await idbKeyval.entries();
                this.savedWorks = [];
                
                for (const [key, value] of entries) {
                    if (key.startsWith('ln_save_')) {
                        // Novo formato com suporte a múltiplas obras
                        this.savedWorks.push({ key, title: value.title, timestamp: value.timestamp, dataStr: value.data });
                    } else if (key === 'light_novel_studio_save') {
                        // Formato de save antigo (garante que vc não vai perder o que salvou antes!)
                        try {
                            let parsed = JSON.parse(value);
                            let oldTitle = parsed.obra?.titulo || 'Save Antigo (Único)';
                            this.savedWorks.push({ key, title: oldTitle, timestamp: Date.now(), dataStr: value });
                        } catch(e) {}
                    }
                }
                
                // Ordena do mais recente pro mais antigo
                this.savedWorks.sort((a, b) => b.timestamp - a.timestamp);
                
                const modal = bootstrap.Modal.getOrCreateInstance(document.getElementById('loadMemoryModal'));
                modal.show();
            } catch(e) {
                this.notify('❌ Erro ao ler a memória local.', 'danger');
            }
        },

        loadSpecificSave(work) {
            try {
                const loadedState = JSON.parse(work.dataStr);
                if (loadedState.obra && loadedState.canonico) {
                    if (!loadedState.capitulos_arquivados) {
                        loadedState.capitulos_arquivados = [...(loadedState.canonico.capitulos || [])];
                    }
                    if (!loadedState.id) loadedState.id = generateId(); // Garante o ID para saves antigos

                    loadedState.controle.modo = readMode(loadedState.controle.modo);
                    this.jsonState = loadedState;
                    this.notify(`📂 "${work.title}" carregada com sucesso!`, 'success');
                    bootstrap.Modal.getInstance(document.getElementById('loadMemoryModal')).hide();
                } else {
                    this.notify('❌ O save parece estar corrompido.', 'danger');
                }
            } catch(e) {
                this.notify('❌ Erro ao restaurar os dados.', 'danger');
            }
        },

        async deleteSave(work) {
            if(confirm(`Tem certeza que deseja apagar DEFINITIVAMENTE o save "${work.title}"?`)) {
                await idbKeyval.del(work.key);
                // Remove da lista exibida na tela instantaneamente
                this.savedWorks = this.savedWorks.filter(w => w.key !== work.key);
                this.notify('🗑️ Save apagado com sucesso.', 'info');
            }
        },

        saveMd() {
            // Usa os comentários escondidos estritamente para o motor interno (ID e métricas)
            let md = `<!-- METADATA:{"modo":"${this.jsonState.controle.modo}","id":"${this.jsonState.id}","proximo_capitulo_numero":${this.jsonState.controle.proximo_capitulo_numero},"limite_capitulos_para_resumo":${this.jsonState.controle.limite_capitulos_para_resumo}} -->\n\n`;
            
            md += `<!-- START_TITULO -->\n# ${this.jsonState.obra.titulo || 'Obra Sem Título'}\n<!-- END_TITULO -->\n\n`;
            
            if (this.jsonState.obra.capa) {
                md += `## Capa\n<!-- START_CAPA -->\n![Capa](${this.jsonState.obra.capa})\n<!-- END_CAPA -->\n\n`;
            }

            let cleanGeneros = this.jsonState.obra.generos.map(s => s.trim()).filter(s => s !== '');
            md += `## Gêneros\n<!-- START_GENEROS -->\n`;
            if (cleanGeneros.length) {
                cleanGeneros.forEach(g => md += `- ${g}\n`);
            } else { md += `Nenhum definido.\n`; }
            md += `<!-- END_GENEROS -->\n\n`;
            
            let cleanElementos = this.jsonState.obra.elementos_obrigatorios.map(s => s.trim()).filter(s => s !== '');
            md += `## Elementos Obrigatórios\n<!-- START_ELEMENTOS -->\n`;
            if (cleanElementos.length) {
                cleanElementos.forEach(e => md += `- ${e}\n`);
            } else { md += `Nenhum definido.\n`; }
            md += `<!-- END_ELEMENTOS -->\n\n`;
            
            md += `## Capítulos\n<!-- START_CAPITULOS -->\n`;
            if (this.jsonState.capitulos_arquivados && this.jsonState.capitulos_arquivados.length > 0) {
                this.jsonState.capitulos_arquivados.forEach(cap => {
                    let isAtivo = this.jsonState.canonico.capitulos.some(c => c.numero === cap.numero);
                    let status = isAtivo ? 'ativo' : 'arquivado';
                    
                    md += `<!-- START_CAP_${cap.numero} -->\n`;
                    md += `### Capítulo ${cap.numero}: ${cap.titulo} <!-- status:${status} -->\n\n`;
                    md += `${cap.conteudo_markdown}\n\n`;
                    md += `<!-- END_CAP_${cap.numero} -->\n\n`;
                });
            } else { md += `Nenhum capítulo arquivado ainda.\n\n`; }
            md += `<!-- END_CAPITULOS -->\n\n`;

            md += `## Resumo Acumulado\n<!-- START_RESUMO -->\n${this.jsonState.canonico.resumo_acumulado || 'Nenhum resumo ainda.'}\n<!-- END_RESUMO -->\n\n`;

            md += `## Bíblia da Obra\n`;
            md += `### Regras do Mundo\n<!-- START_REGRAS -->\n${this.jsonState.canonico.biblia_da_obra.regras_do_mundo || 'Nenhuma regra definida.'}\n<!-- END_REGRAS -->\n\n`;
            
            md += `### Personagens\n<!-- START_PERSONAGENS -->\n`;
            if (this.jsonState.canonico.biblia_da_obra.personagens.length > 0) {
                this.jsonState.canonico.biblia_da_obra.personagens.forEach(p => {
                    let pStr = Object.entries(p).map(([k,v]) => `**${k}**: ${v}`).join(' | ');
                    md += `- ${pStr}\n`;
                });
            } else {
                md += `Nenhum personagem consolidado.\n`;
            }
            md += `<!-- END_PERSONAGENS -->\n\n`;
            
            md += `### Fatos Estabelecidos\n<!-- START_FATOS -->\n`;
            if (this.jsonState.canonico.biblia_da_obra.fatos_estabelecidos.length > 0) {
                this.jsonState.canonico.biblia_da_obra.fatos_estabelecidos.forEach(f => md += `- ${f}\n`);
            } else { md += `Nenhum fato consolidado.\n`; }
            md += `<!-- END_FATOS -->\n\n`;

            md += `## Ganchos Pendentes\n<!-- START_GANCHOS -->\n`;
            if (this.jsonState.canonico.ganchos_pendentes.length > 0) {
                this.jsonState.canonico.ganchos_pendentes.forEach(g => md += `- ${g}\n`);
            } else { md += `Nenhum gancho ativo.\n`; }
            md += `<!-- END_GANCHOS -->\n`;

            const blob = new Blob([md], { type: 'text/markdown' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            let nomeObra = this.jsonState.obra.titulo ? this.jsonState.obra.titulo.replace(/[^a-z0-9]/gi, '_').toLowerCase() : 'nova_obra';
            a.download = `LN_${nomeObra}.md`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            this.notify('📖 Livro Markdown exportado em modo Semântico Limpo!', 'success');
        },

        loadFromFileMdClick() {
            document.getElementById('fileInputMd').click();
        },

        loadMd(event) {
            const file = event.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (e) => {
                const text = e.target.result.replace(/\r\n?/g, '\n');
                
                try {
                    let base = getBaseJson();
                    const requiredBlocks = ['TITULO', 'GENEROS', 'ELEMENTOS', 'CAPITULOS', 'RESUMO', 'REGRAS', 'PERSONAGENS', 'FATOS', 'GANCHOS'];
                    // Confere os delimitadores antes de interpretar os dados e substituir a obra atual.
                    let previousEnd = -1;
                    for (const name of requiredBlocks) {
                        const start = '<!-- START_' + name + ' -->';
                        const end = '<!-- END_' + name + ' -->';
                        const startIndex = text.indexOf(start);
                        const endIndex = text.indexOf(end);
                        validateMarkdownBlock(text, name);
                        requireValue(startIndex > previousEnd, 'posição do bloco ' + name, 'blocos na ordem do arquivo exportado pelo LNStudio');
                        previousEnd = endIndex;
                    }
                    const hasCover = text.includes('<!-- START_CAPA -->') || text.includes('<!-- END_CAPA -->');
                    if (hasCover) {
                        validateMarkdownBlock(text, 'CAPA', 'imagem Markdown com URL data:image/...;base64,...');
                    }

                    // Extrair Metadados Técnicos Escondidos (ID, Numeração)
                    let metaMatch = text.match(/<!-- METADATA:(.*?) -->/);
                    if (text.includes('<!-- METADATA:')) {
                        requireValue(metaMatch && text.split('<!-- METADATA:').length === 2, 'METADATA', 'um único comentário <!-- METADATA:{...} --> contendo um objeto JSON');
                        let meta = parseJson(metaMatch[1], 'O comentário METADATA');
                        requireValue(isRecord(meta), 'METADATA', 'um único comentário <!-- METADATA:{...} --> contendo um objeto JSON');
                        requireValue(typeof meta.id === 'string' && meta.id.trim() !== '', 'METADATA.id', 'identificador de texto não vazio');
                        requireValue(Number.isSafeInteger(meta.proximo_capitulo_numero) && meta.proximo_capitulo_numero > 0, 'METADATA.proximo_capitulo_numero', 'inteiro positivo maior que o número do último capítulo');
                        requireValue(Number.isSafeInteger(meta.limite_capitulos_para_resumo) && meta.limite_capitulos_para_resumo > 0, 'METADATA.limite_capitulos_para_resumo', 'inteiro positivo');
                        base.id = meta.id;
                        base.controle.proximo_capitulo_numero = meta.proximo_capitulo_numero;
                        base.controle.modo = readMode(meta.modo);
                        base.controle.limite_capitulos_para_resumo = meta.limite_capitulos_para_resumo;
                    } else {
                        base.id = generateId(); // Fallback
                    }

                    // Funções auxiliares para extrair blocos comentados com segurança
                    const extract = (content, start, end) => content.split(start)[1]?.split(end)[0]?.trim() || '';
                    const extractList = (content, start, end) => {
                        let block = extract(content, start, end);
                        if (!block) return [];
                        const lines = block.split('\n').filter(l => l.trim());
                        if (lines.length === 1 && ['Nenhum definido.', 'Nenhum fato consolidado.', 'Nenhum gancho ativo.'].includes(lines[0].trim())) return [];
                        lines.forEach((line, index) => requireValue(/^-\s+\S/.test(line.trim()), start + ', item ' + (index + 1), 'linha no formato - texto'));
                        return block.split('\n').filter(l => l.trim().startsWith('-')).map(l => l.replace(/^-\s*/, '').trim());
                    };

                    base.obra.titulo = extract(text, '<!-- START_TITULO -->', '<!-- END_TITULO -->').replace(/^#\s*/, '').trim() || null;
                    
                    // Extrai a Imagem em Base64 apenas se existir
                    let capaBlock = extract(text, '<!-- START_CAPA -->', '<!-- END_CAPA -->');
                    let capaMatch = capaBlock.match(/!\[.*?\]\((.*?)\)/);
                    if (hasCover) requireValue(capaMatch && /^data:image\/[a-z0-9.+-]+;base64,/i.test(capaMatch[1]), 'CAPA', 'imagem Markdown com URL data:image/...;base64,...');
                    if (capaMatch && capaMatch[1].startsWith('data:image')) {
                        base.obra.capa = capaMatch[1];
                    }

                    requireValue(base.obra.titulo !== null, 'TITULO', 'título não vazio entre START_TITULO e END_TITULO');

                    base.obra.generos = extractList(text, '<!-- START_GENEROS -->', '<!-- END_GENEROS -->');
                    base.obra.elementos_obrigatorios = extractList(text, '<!-- START_ELEMENTOS -->', '<!-- END_ELEMENTOS -->');

                    let resumo = extract(text, '<!-- START_RESUMO -->', '<!-- END_RESUMO -->');
                    base.canonico.resumo_acumulado = resumo === 'Nenhum resumo ainda.' ? '' : resumo;

                    let regras = extract(text, '<!-- START_REGRAS -->', '<!-- END_REGRAS -->');
                    base.canonico.biblia_da_obra.regras_do_mundo = regras === 'Nenhuma regra definida.' ? '' : regras;
                    
                    base.canonico.biblia_da_obra.fatos_estabelecidos = extractList(text, '<!-- START_FATOS -->', '<!-- END_FATOS -->');
                    base.canonico.ganchos_pendentes = extractList(text, '<!-- START_GANCHOS -->', '<!-- END_GANCHOS -->');

                    // Extrair e montar array de Personagens (reversão do "**Chave**: Valor | ...")
                    let personagensBlock = extract(text, '<!-- START_PERSONAGENS -->', '<!-- END_PERSONAGENS -->');
                    let personagens = [];
                    if (personagensBlock && personagensBlock !== 'Nenhum personagem consolidado.') {
                        const characterLines = personagensBlock.split('\n').filter(l => l.trim());
                        requireValue(characterLines.every(l => l.trim().startsWith('-')), 'PERSONAGENS', 'lista com uma linha por personagem, iniciada por -');
                        characterLines.forEach(line => {
                            let str = line.replace(/^-\s*/, '').trim();
                            let props = str.split('|').map(p => p.trim());
                            let obj = {};
                            props.forEach(p => {
                                let match = p.match(/^\*\*(.*?)\*\*\s*:\s*(.*)/);
                                requireValue(match && !['__proto__', 'constructor', 'prototype'].includes(match[1]), 'PERSONAGENS (propriedade)', '**campo**: valor, com campos separados por |');
                                obj[match[1]] = match[2];
                            });
                            if(Object.keys(obj).length > 0) personagens.push(obj);
                        });
                    }
                    base.canonico.biblia_da_obra.personagens = personagens;

                    // Extrair e redistribuir Capítulos (Verifica a flag Ativo vs Arquivado)
                    let capsContent = extract(text, '<!-- START_CAPITULOS -->', '<!-- END_CAPITULOS -->');
                    base.capitulos_arquivados = [];
                    base.canonico.capitulos = [];
                    
                    const chapterPattern = /<!-- START_CAP_(\d+) -->\s*### Capítulo (\d+):([^\n]*?) <!-- status:(ativo|arquivado) -->\n([\s\S]*?)<!-- END_CAP_\1 -->/g;
                    const capBlocks = [...capsContent.matchAll(chapterPattern)];
                    const remaining = capsContent.replace(chapterPattern, '').trim();
                    requireValue(remaining === '' || (capBlocks.length === 0 && remaining === 'Nenhum capítulo arquivado ainda.'), 'CAPITULOS', 'cada bloco com START_CAP_N, título ### Capítulo N: Título <!-- status:ativo|arquivado --> e END_CAP_N com o mesmo número');
                    const numbers = new Set();
                    capBlocks.forEach(match => {
                        const num = Number(match[1]);
                        requireValue(num === Number(match[2]) && !numbers.has(num), 'CAPITULOS, capítulo ' + num, 'número único e igual no título e nos marcadores');
                        numbers.add(num);
                        const chapter = { numero: num, titulo: match[3].trim(), conteudo_markdown: match[5].trim() };
                        validateChapter(chapter, 'CAPITULOS');
                        base.capitulos_arquivados.push(chapter);
                        if (match[4] === 'ativo') base.canonico.capitulos.push(chapter);
                    });
                    const highestNumber = Math.max(0, ...numbers);
                    if (metaMatch) {
                        requireValue(base.controle.proximo_capitulo_numero > highestNumber, 'METADATA.proximo_capitulo_numero', 'inteiro positivo maior que o número do último capítulo');
                    } else {
                        base.controle.proximo_capitulo_numero = highestNumber + 1;
                    }

                    this.jsonState = base;
                    this.notify('📖 Livro Markdown interpretado e restaurado com sucesso!', 'success');
                } catch (err) {
                    console.error(err);
                    this.notify('Erro ao importar Markdown: ' + err.message + ' A história atual foi preservada.', 'danger');
                }
                event.target.value = ''; 
            };
            reader.onerror = () => {
                this.notify('Não foi possível ler o arquivo. A história atual foi preservada.', 'danger');
                event.target.value = '';
            };
            reader.readAsText(file);
        }
    };
}
