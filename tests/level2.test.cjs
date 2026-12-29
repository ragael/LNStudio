const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { JSDOM, requestInterceptor, VirtualConsole } = require('jsdom');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const source = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');
const manifest = require('../package.json');
const lock = require('../package-lock.json');

function appFixture() {
    const scheduled = [];
    const context = vm.createContext({
        setTimeout(callback) { scheduled.push(callback); }, window: { innerWidth: 1000 },
        navigator: {}, console: { error() {} },
        FileReader: class { readAsText(file) { this.onload({ target: { result: file.text } }); } }
    });
    vm.runInContext(source, context);
    return { app: context.lightNovelApp(), context, scheduled };
}

test('all external assets have exact versions matching package.json and lockfile', () => {
    const cdnUrls = [...html.matchAll(/(?:src|href)="(https:\/\/cdn\.jsdelivr\.net\/npm\/([\w-]+)@([^/]+)\/[^\"]+)"/g)];
    assert.equal(cdnUrls.length, 6);
    for (const [, url, name, version] of cdnUrls) {
        assert.match(version, /^\d+\.\d+\.\d+$/);
        assert.equal(manifest.dependencies[name], version, url);
        assert.equal(lock.packages['node_modules/' + name].version, version);
        const relativePath = url.split('@' + version + '/')[1];
        assert.ok(fs.existsSync(path.join(root, 'node_modules', name, relativePath)), url);
    }
    assert.equal(lock.packages['node_modules/jsdom'].version, manifest.devDependencies.jsdom);
});

test('HTML references separate styles and app, deferring app initialization before Alpine', () => {
    assert.doesNotMatch(html, /<style\b|\sstyle=|<script>/i);
    assert.match(html, /href="css\/styles.css"/);
    assert.match(html, /<script defer src="js\/app.js"><\/script>/);
    assert.ok(html.indexOf('src="js/app.js"') < html.indexOf('alpinejs@'));
    const css = fs.readFileSync(path.join(root, 'css/styles.css'), 'utf8');
    assert.match(css, /@media/);
    assert.match(css, /\[x-cloak\]/);
});

test('invalid JSON identifies the failing nested path and expected value', () => {
    const { app } = appFixture();
    app.aiResponseText = JSON.stringify({ acao_executada: 'NOVO_CAPITULO_GERADO', ganchos_pendentes: [], capitulo: { numero: 1, titulo: 'Teste', conteudo_markdown: 12 } });
    app.processResponse();
    assert.match(app.statusMessage, /capitulo\.conteudo_markdown/);
    assert.match(app.statusMessage, /texto não vazio/);
    assert.match(app.statusMessage, /preservada/);
    app.aiResponseText = '{'; app.processResponse();
    assert.match(app.statusMessage, /JSON malformado/);
    app.aiResponseText = JSON.stringify({ acao_executada: 'NOVO_CAPITULO_GERADO', ganchos_pendentes: ['ok', 3] });
    app.processResponse();
    assert.match(app.statusMessage, /ganchos_pendentes\[1\]/);
});

test('Markdown errors identify the exact missing, duplicated or reversed delimiter', () => {
    const { context } = appFixture();
    assert.throws(() => context.validateMarkdownBlock('<!-- START_TITULO -->', 'TITULO'), /Marcador ausente: <!-- END_TITULO -->/);
    assert.throws(() => context.validateMarkdownBlock('<!-- START_TITULO --><!-- START_TITULO --><!-- END_TITULO -->', 'TITULO'), /Marcador duplicado: <!-- START_TITULO -->/);
    assert.throws(() => context.validateMarkdownBlock('<!-- END_TITULO --><!-- START_TITULO -->', 'TITULO'), /END_TITULO.*depois de.*START_TITULO/);
});

test('errors remain visible until dismissed while success messages still expire', () => {
    const { app, scheduled } = appFixture();
    app.notify('Sucesso', 'success');
    assert.equal(scheduled.length, 1);
    app.notify('Erro persistente', 'danger');
    assert.equal(scheduled.length, 1);
    scheduled[0]();
    assert.equal(app.statusMessage, 'Erro persistente');
});

test('unavailable and denied clipboard access report actionable errors without throwing', async () => {
    const { app, context } = appFixture();
    await app.copyJson();
    assert.equal(app.statusType, 'danger');
    assert.match(app.statusMessage, /HTTPS ou localhost/);
    context.navigator.clipboard = { writeText() { return Promise.reject(new Error('Permissão negada')); } };
    await app.copyJson();
    assert.match(app.statusMessage, /Permissão negada/);
});

// Exercise the real script order and Alpine bindings without relying on CDN/network availability.
test('complete page loads real dependencies, processes input and renders sanitized chapters', { timeout: 10000 }, async () => {
    const errors = [];
    const localAssets = requestInterceptor(request => {
        const url = request.url;
        if (url.startsWith('https://fonts.googleapis.com/')) return new Response('', { headers: { 'Content-Type': 'text/css' } });
        const cdn = url.match(/^https:\/\/cdn\.jsdelivr\.net\/npm\/([\w-]+)@([\d.]+)\/(.+)$/);
        let file;
        if (cdn) file = path.join(root, 'node_modules', cdn[1], cdn[3]);
        else if (url.startsWith('https://lnstudio.test/')) file = path.join(root, new URL(url).pathname);
        else throw new Error('Recurso inesperado: ' + url);
        return new Response(fs.readFileSync(file), { headers: { 'Content-Type': file.endsWith('.css') ? 'text/css' : 'application/javascript' } });
    });
    const virtualConsole = new VirtualConsole();
    virtualConsole.on('jsdomError', error => errors.push(error.message));
    virtualConsole.on('error', (...args) => errors.push(args.join(' ')));
    const dom = new JSDOM(html, { url: 'https://lnstudio.test/', resources: { interceptors: [localAssets] }, runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole });
    try {
        await new Promise((resolve, reject) => {
            if (dom.window.document.readyState === 'complete') return resolve();
            const timeout = setTimeout(() => reject(new Error('Carga incompleta: ' + errors.join('; '))), 5000);
            dom.window.addEventListener('load', () => { clearTimeout(timeout); resolve(); }, { once: true });
        });
        const { window } = dom;
        await window.Alpine.nextTick();
        const appElement = window.document.querySelector('#alpine-app');
        const app = window.Alpine.$data(appElement);
        // Exercise both picker contexts and real Bootstrap modal events.
        const picker = window.document.getElementById('suggestionsModal');
        const modalAction = async (button, event) => {
            const done = new Promise(resolve => picker.addEventListener(event, resolve, { once: true }));
            button.click();
            await done;
            await window.Alpine.nextTick();
        };
        const genresButton = window.document.querySelector('[aria-label="Escolher gêneros"]');
        const elementsButton = window.document.querySelector('[aria-label="Escolher elementos obrigatórios"]');
        app.jsonState.obra.generos = ['Meu gênero personalizado'];
        await modalAction(genresButton, 'shown.bs.modal');
        assert.equal(picker.querySelectorAll('input[type="checkbox"]').length, 30);
        window.document.getElementById('randomizeSuggestions').click();
        await window.Alpine.nextTick();
        assert.equal(picker.querySelectorAll('input:checked').length, 3);
        assert.equal(app.jsonState.obra.generos.length, 1);
        await modalAction(picker.querySelector('[data-bs-dismiss="modal"]'), 'hidden.bs.modal');
        assert.equal(app.jsonState.obra.generos.length, 1);

        await modalAction(elementsButton, 'shown.bs.modal');
        assert.equal(picker.querySelectorAll('input[type="checkbox"]').length, 60);
        window.document.getElementById('randomizeSuggestions').click();
        await window.Alpine.nextTick();
        assert.equal(picker.querySelectorAll('input:checked').length, 6);
        await modalAction(window.document.getElementById('applySuggestions'), 'hidden.bs.modal');
        assert.equal(app.jsonState.obra.elementos_obrigatorios.length, 6);

        await modalAction(genresButton, 'shown.bs.modal');
        assert.equal(picker.querySelectorAll('input:checked').length, 0);
        const checkbox = picker.querySelector('input[type="checkbox"]');
        checkbox.click();
        await window.Alpine.nextTick();
        assert.equal(app.selectedSuggestions.length, 1);
        window.document.getElementById('randomizeSuggestions').click();
        await window.Alpine.nextTick();
        await modalAction(window.document.getElementById('applySuggestions'), 'hidden.bs.modal');
        assert.equal(app.jsonState.obra.generos.length, 4);
        assert.ok(app.jsonState.obra.generos.includes('Meu gênero personalizado'));
        assert.equal(window.document.getElementById('genresInput').value.split('\n').length, 4);
        const title = window.document.querySelector('[x-model="jsonState.obra.titulo"]');
        title.value = 'Teste da interface'; title.dispatchEvent(new window.Event('input', { bubbles: true }));
        assert.equal(app.jsonState.obra.titulo, 'Teste da interface');
        const input = window.document.querySelector('[x-model="aiResponseText"]');
        input.value = JSON.stringify({ acao_executada: 'NOVO_CAPITULO_GERADO', capitulo: { numero: 1, titulo: 'Capítulo de teste', conteudo_markdown: '**Texto seguro** <img src=x onerror="alert(1)" x-init="alert(1)">' }, ganchos_pendentes: [] });
        input.dispatchEvent(new window.Event('input', { bubbles: true }));
        window.document.querySelector('[\\@click\\.prevent="processResponse()"]').click();
        await window.Alpine.nextTick();
        assert.equal(app.jsonState.controle.proximo_capitulo_numero, 2);
        assert.equal(app.jsonState.capitulos_arquivados.length, 1);
        assert.equal(app.activeTab, 'config'); // Desktop keeps the current tab.
        assert.match(window.document.body.textContent, /Capítulo de teste/);
        app.readChapter(app.jsonState.capitulos_arquivados[0]);
        await window.Alpine.nextTick();
        const reader = window.document.querySelector('[x-html="renderedChapterContent"]');
        assert.match(reader.innerHTML, /<strong>Texto seguro<\/strong>/);
        assert.doesNotMatch(reader.innerHTML, /onerror|x-init/);
        app.aiResponseText = '{}'; app.processResponse();
        await window.Alpine.nextTick();
        const alert = window.document.querySelector('[role="alert"]');
        assert.equal(alert.hasAttribute('x-cloak'), false);
        assert.notEqual(alert.style.display, 'none');
        assert.deepEqual(errors, []);
    } finally {
        dom.window.close();
    }
});
