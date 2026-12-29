// Execute com npm test após npm ci.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
const plain = value => JSON.parse(JSON.stringify(value));

function setup() {
    let exported, copied;
    class Reader {
        readAsText(file) {
            if (file.fail) this.onerror();
            else this.onload({ target: { result: file.text } });
        }
    }
    const context = vm.createContext({
        console: { error() {} }, setTimeout() {}, FileReader: Reader, Blob,
        window: { innerWidth: 500 },
        navigator: { clipboard: { writeText(text) { copied = text; return Promise.resolve(); } } },
        URL: { createObjectURL(blob) { exported = blob; return 'blob:test'; }, revokeObjectURL() {} },
        document: { createElement() { return { style: {}, click() {} }; }, body: { appendChild() {}, removeChild() {} } }
    });
    vm.runInContext(source, context);
    const app = context.lightNovelApp();
    return {
        app, context, copied: () => copied,
        export: async () => { app.saveMd(); return exported.text(); },
        load: text => { const target = { files: [{ text }], value: 'selected' }; app.loadMd({ target }); assert.equal(target.value, ''); }
    };
}

function chapter(number = 1, action = 'NOVO_CAPITULO_GERADO') {
    return { acao_executada: action, obra_info: { titulo: 'Uma história' }, capitulo: { numero: number, titulo: 'Início', conteudo_markdown: 'O começo **da aventura**.' }, ganchos_pendentes: ['Um mistério'] };
}
function send(app, response) { app.aiResponseText = JSON.stringify(response); app.processResponse(); }
function consolidation() {
    return { acao_executada: 'RESUMO_E_BIBLIA_ATUALIZADOS', atualizacao_canonico: {
        nova_biblia_da_obra: { regras_do_mundo: '', personagens: [{ nome: 'Lia' }], fatos_estabelecidos: ['Um fato'] },
        novo_resumo_acumulado: '', novos_capitulos: []
    }, ganchos_pendentes: [] };
}

test('repeating or revising an active chapter replaces both copies without advancing numbering', () => {
    const { app } = setup();
    send(app, chapter());
    send(app, chapter());
    const revision = chapter(1, 'REVISAO_E_CORRECAO_GERADA');
    revision.capitulo.conteudo_markdown = 'Texto corrigido';
    send(app, revision);
    assert.equal(app.jsonState.canonico.capitulos.length, 1);
    assert.equal(app.jsonState.capitulos_arquivados.length, 1);
    assert.equal(app.jsonState.canonico.capitulos[0].conteudo_markdown, 'Texto corrigido');
    assert.equal(app.jsonState.controle.proximo_capitulo_numero, 2);
    send(app, chapter(2, 'REVISAO_E_CORRECAO_GERADA'));
    assert.equal(app.jsonState.controle.proximo_capitulo_numero, 3);
});

test('valid consolidation preserves archive, clears active chapters and accepts empty fields', () => {
    const { app } = setup(); send(app, chapter());
    app.jsonState.canonico.resumo_acumulado = 'Resumo anterior';
    send(app, consolidation());
    assert.equal(app.statusType, 'success');
    assert.equal(app.jsonState.capitulos_arquivados.length, 1);
    assert.equal(app.jsonState.canonico.capitulos.length, 0);
    assert.equal(app.jsonState.canonico.resumo_acumulado, '');
    assert.equal(app.jsonState.controle.proximo_capitulo_numero, 2);
});

const invalidResponses = [null, [], {}, { ...chapter(), capitulo: null }, { ...chapter(), ganchos_pendentes: 'inválido' },
    { ...chapter(), obra_info: { titulo: 12 } }, { ...chapter(), relatorio_revisao: [] },
    ...[0, -1, 1.5, '1', 10].map(numero => ({ ...chapter(), capitulo: { ...chapter().capitulo, numero } })),
    { ...chapter(), capitulo: { ...chapter().capitulo, conteudo_markdown: '' } },
    { ...chapter(), acao_executada: 'OUTRA' },
    { ...consolidation(), atualizacao_canonico: null },
    ...[
        { nova_biblia_da_obra: null }, { novo_resumo_acumulado: 12 }, { novos_capitulos: [chapter().capitulo] },
        { nova_biblia_da_obra: { regras_do_mundo: '', personagens: [null], fatos_estabelecidos: [] } }
    ].map(update => ({ ...consolidation(), atualizacao_canonico: { ...consolidation().atualizacao_canonico, ...update } }))
];
invalidResponses.forEach((response, index) => test(`invalid response ${index + 1} leaves state and input intact`, () => {
    const { app } = setup(); const before = JSON.stringify(app.jsonState);
    send(app, response);
    assert.equal(app.statusType, 'danger');
    assert.equal(JSON.stringify(app.jsonState), before);
    assert.equal(app.aiResponseText, JSON.stringify(response));
}));

test('malformed JSON and replacement of consolidated chapter preserve state', () => {
    const { app } = setup(); send(app, chapter()); send(app, consolidation());
    const before = JSON.stringify(app.jsonState);
    send(app, chapter());
    assert.equal(app.statusType, 'danger'); assert.equal(JSON.stringify(app.jsonState), before);
    app.aiResponseText = '{'; app.processResponse();
    assert.equal(app.statusType, 'danger'); assert.equal(JSON.stringify(app.jsonState), before);
});

test('clipboard matches preview payload, excludes large/internal fields and cleans lists', async () => {
    const env = setup(); const { app } = env;
    app.jsonState.obra.capa = 'data:image/png;base64,AAAA';
    app.jsonState.obra.generos = [' Fantasia ', '', '  '];
    app.jsonState.obra.elementos_obrigatorios = [' Magia ', ''];
    const before = JSON.stringify(app.jsonState);
    app.copyJson(); await Promise.resolve();
    assert.equal(env.copied(), JSON.stringify(app.getAiPayload(), null, 2));
    const copied = JSON.parse(env.copied());
    assert.equal(copied.id, undefined); assert.equal(copied.capitulos_arquivados, undefined); assert.equal(copied.obra.capa, undefined);
    assert.deepEqual(copied.obra.generos, ['Fantasia']);
    assert.deepEqual(copied.obra.elementos_obrigatorios, ['Magia']);
    assert.equal(JSON.stringify(app.jsonState), before);
    assert.match(html, /x-text="JSON.stringify\(getAiPayload\(\), null, 2\)"/);
});

test('export/import round trip preserves chapters, cover, canon and numbering with LF and CRLF', async () => {
    const env = setup(); send(env.app, chapter()); send(env.app, consolidation()); send(env.app, chapter(2));
    env.app.jsonState.obra.capa = 'data:image/png;base64,AAAA';
    env.app.jsonState.obra.generos = ['Nenhum herói comum'];
    const book = await env.export();
    for (const text of [book, book.replace(/\n/g, '\r\n')]) {
        const imported = setup(); imported.load(text);
        assert.equal(imported.app.statusType, 'success');
        assert.deepEqual(plain(imported.app.jsonState), plain(env.app.jsonState));
    }
    const legacy = setup(); legacy.load(book.replace(/<!-- METADATA:.*? -->/, ''));
    assert.equal(legacy.app.statusType, 'success');
    assert.equal(legacy.app.jsonState.controle.proximo_capitulo_numero, 3);
});

test('empty exported work can be imported', async () => {
    const env = setup(); const book = await env.export(); env.load(book);
    assert.equal(env.app.statusType, 'success');
    assert.equal(env.app.jsonState.capitulos_arquivados.length, 0);
});

test('incompatible or damaged Markdown never replaces open work', async () => {
    const env = setup(); send(env.app, chapter()); const book = await env.export();
    const badBooks = ['# Livro comum', '', book.replace('<!-- END_GANCHOS -->', ''),
        book.replace('<!-- END_CAP_1 -->', '<!-- END_CAP_2 -->'),
        book.replace('### Capítulo 1:', '### Capítulo 2:'),
        book.replace('status:ativo', 'status:outro'),
        book.replace('<!-- START_GENEROS -->', '<!-- START_GENEROS --><!-- START_GENEROS -->'),
        book.replace('"proximo_capitulo_numero":2', '"proximo_capitulo_numero":0'),
        book.replace('"proximo_capitulo_numero":2', '"proximo_capitulo_numero":1'),
        book.replace('<!-- METADATA:', '<!-- METADATA:broken'),
        book.replace('<!-- START_GANCHOS -->', '<!-- START_GANCHOS -->\ntexto sem lista'),
        book.replace('<!-- END_RESUMO -->', '<!-- END_RESUMO --><!-- START_CAPA -->')];
    const before = JSON.stringify(env.app.jsonState);
    for (const text of badBooks) {
        env.load(text);
        assert.equal(env.app.statusType, 'danger', text);
        assert.equal(JSON.stringify(env.app.jsonState), before);
    }
    env.app.loadMd({ target: { files: [{ fail: true }], value: 'selected' } });
    assert.equal(env.app.statusType, 'danger'); assert.equal(JSON.stringify(env.app.jsonState), before);
});

test('reader fails closed if sanitizer is unavailable', () => {
    const { app, context } = setup(); context.marked = { parse: text => text };
    app.chapterToRead = { conteudo_markdown: '<img src=x onerror=alert(1)>' };
    assert.doesNotMatch(app.renderedChapterContent, /<img/);
});

const sanitizerTools = { JSDOM: require('jsdom').JSDOM, purify: require('dompurify'), marked: require('marked').marked };
test('real sanitizer removes script, handlers, unsafe URLs and Alpine directives, preserving Markdown', () => {
    const { app, context } = setup(); const { JSDOM, purify, marked } = sanitizerTools;
    const dom = new JSDOM(''); context.DOMPurify = purify(dom.window); context.marked = marked;
    app.chapterToRead = { conteudo_markdown: '**Seguro**\n\n<script>alert(1)</script><img src=x onerror="alert(1)" x-init="alert(1)"><a href="javascript:alert(1)" @click="alert(1)">Link</a><p x-data="{}">Texto</p><svg onload="alert(1)"></svg>' };
    const rendered = app.renderedChapterContent;
    assert.match(rendered, /<strong>Seguro<\/strong>/);
    assert.doesNotMatch(rendered, /<script|onerror|x-init|javascript:|@click|x-data|<svg/i);
    dom.window.close();
});

test('only compact mode removes the word count from the chapter length rule', () => {
    const { app } = setup();
    const rule = () => app.getAiPayload()._instrucoes_de_execucao.regras_de_ouro_narrativas
        .find(text => text.startsWith('TAMANHO DO CAPÍTULO:'));
    const original = rule();
    assert.match(original, /entre 3000 e 5000 palavras/);
    app.jsonState.controle.modo = 'compacto';
    assert.equal(rule(), 'TAMANHO DO CAPÍTULO: O texto do capítulo DEVE ser extenso e detalhado.');
    app.jsonState.controle.modo = 'completo';
    assert.equal(rule(), original);
});

test('compact mode consolidates pending chapters once and preserves full archive across mode changes', () => {
    const { app } = setup();
    assert.equal(app.jsonState.controle.modo, 'completo');
    app.jsonState.controle.modo = 'compacto';
    const schema = () => app.getAiPayload()._instrucoes_de_execucao.esquema_de_resposta_esperado;
    assert.equal(schema().estrutura_se_gerou_capitulo.atualizacao_canonico, undefined);
    send(app, chapter());
    app.jsonState.controle.modo = 'completo';
    send(app, chapter(2));
    app.jsonState.controle.modo = 'compacto';
    assert.equal(schema().estrutura_se_consolidou_resumo, undefined);
    const update = schema().estrutura_se_gerou_capitulo.atualizacao_canonico;
    assert.equal(update.ate_capitulo, 2);
    update.novo_resumo_acumulado = 'Resumo até o segundo';
    const response = { ...chapter(3, 'REVISAO_E_CORRECAO_GERADA'), atualizacao_canonico: update,
        relatorio_revisao: { capitulo_anterior_aprovado: false, observacoes: 'Correção' } };
    const before = plain(app.jsonState);
    for (const invalid of [chapter(3), { ...response, relatorio_revisao: undefined },
        ...[{ ate_capitulo: 1 }, { novo_resumo_acumulado: ' ' }, { nova_biblia_da_obra: null }]
            .map(change => ({ ...response, atualizacao_canonico: { ...update, ...change } }))]) {
        send(app, invalid);
        assert.deepEqual(plain(app.jsonState), before);
    }
    send(app, response);
    assert.equal(app.getAiPayload().canonico.resumo_acumulado, update.novo_resumo_acumulado);
    assert.deepEqual(plain(app.getAiPayload().canonico.capitulos), [response.capitulo]);
    update.ate_capitulo = 3;
    app.jsonState.controle.modo = 'completo';
    send(app, { ...response, capitulo: chapter(4).capitulo });
    assert.ok(schema().estrutura_se_consolidou_resumo);
    assert.equal(app.getAiPayload().controle.limite_capitulos_para_resumo, 5);
    send(app, chapter(5));
    assert.deepEqual(plain(app.jsonState.canonico.capitulos).map(c => c.numero), [4, 5]);
    assert.equal(app.jsonState.capitulos_arquivados.length, 5);
});

test('mode survives Markdown and memory, with complete mode for older saves', async () => {
    const { app, context, export: exportMd } = setup();
    send(app, chapter());
    app.jsonState.controle.modo = 'compacto';
    const md = await exportMd();
    const target = setup();
    target.load(md);
    assert.equal(target.app.jsonState.controle.modo, 'compacto');
    target.load(md.replace('"modo":"compacto",', ''));
    assert.equal(target.app.jsonState.controle.modo, 'completo');
    let dataStr;
    context.idbKeyval = { get() {}, set(key, value) { dataStr = value.data; } };
    context.document.getElementById = () => ({});
    context.bootstrap = { Modal: { getInstance: () => ({ hide() {} }) } };
    await app.saveToMemory();
    app.jsonState.controle.modo = 'completo';
    app.loadSpecificSave({ dataStr });
    assert.equal(app.jsonState.controle.modo, 'compacto');
    const legacy = JSON.parse(dataStr);
    delete legacy.controle.modo;
    app.loadSpecificSave({ dataStr: JSON.stringify(legacy) });
    assert.equal(app.jsonState.controle.modo, 'completo');
});
