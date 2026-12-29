const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../js/app.js'), 'utf8');

function fixture() {
    let shown = 0, hidden = 0;
    const modal = { show() { shown++; }, hide() { hidden++; } };
    const context = vm.createContext({
        document: { getElementById(id) { assert.equal(id, 'suggestionsModal'); return {}; } },
        bootstrap: { Modal: { getOrCreateInstance() { return modal; }, getInstance() { return modal; } } }
    });
    vm.runInContext(source, context);
    return { app: context.lightNovelApp(), shown: () => shown, hidden: () => hidden };
}

test('catalogs provide exactly 30 genres and 60 distinct elements', () => {
    const { app } = fixture();
    for (const [kind, count] of [['generos', 30], ['elementos_obrigatorios', 60]]) {
        app.openSuggestions(kind);
        assert.equal(app.suggestionCatalog.options.length, count);
        assert.equal(new Set(app.suggestionCatalog.options).size, count);
        assert.ok(app.suggestionCatalog.options.every(option => typeof option === 'string' && option.trim()));
    }
});

test('random selection contains exactly 3 genres or 6 elements without modifying the work or catalogs', () => {
    const { app } = fixture();
    for (const [kind, count] of [['generos', 3], ['elementos_obrigatorios', 6]]) {
        app.openSuggestions(kind);
        const original = JSON.stringify(app.suggestionCatalog.options);
        const work = JSON.stringify(app.jsonState);
        for (let iteration = 0; iteration < 30; iteration++) {
            app.randomizeSuggestions();
            assert.equal(app.selectedSuggestions.length, count);
            assert.equal(new Set(app.selectedSuggestions).size, count);
            assert.ok(app.selectedSuggestions.every(value => app.suggestionCatalog.options.includes(value)));
        }
        assert.equal(JSON.stringify(app.jsonState), work);
        assert.equal(JSON.stringify(app.suggestionCatalog.options), original);
    }
});

test('reopening discards unconfirmed changes and preselects existing options ignoring case and whitespace', () => {
    const env = fixture(), { app } = env;
    app.jsonState.obra.generos = [' fantasia ', 'AÇÃO', 'Gênero personalizado'];
    const original = JSON.stringify(app.jsonState);
    app.openSuggestions('generos');
    assert.deepEqual(Array.from(app.selectedSuggestions), ['Fantasia', 'Ação']);
    app.randomizeSuggestions();
    app.openSuggestions('generos');
    assert.deepEqual(Array.from(app.selectedSuggestions), ['Fantasia', 'Ação']);
    assert.equal(JSON.stringify(app.jsonState), original);
    assert.equal(env.shown(), 2);
});

test('applying replaces catalog choices, preserves custom text and updates the AI payload', () => {
    const env = fixture(), { app } = env;
    app.jsonState.obra.generos = [' fantasia ', 'Gênero personalizado', 'Romance'];
    app.jsonState.obra.elementos_obrigatorios = ['Meu elemento'];
    app.openSuggestions('generos');
    app.selectedSuggestions = ['Ação', 'Ação', 'Aventura'];
    app.applySuggestions();
    assert.deepEqual(Array.from(app.jsonState.obra.generos), ['Gênero personalizado', 'Ação', 'Aventura']);
    assert.deepEqual(Array.from(app.getAiPayload().obra.generos), ['Gênero personalizado', 'Ação', 'Aventura']);
    assert.deepEqual(Array.from(app.jsonState.obra.elementos_obrigatorios), ['Meu elemento']);
    assert.equal(env.hidden(), 1);
    assert.equal(app.jsonState.selectedSuggestions, undefined);
});

test('selection can be empty, and applying does not remove custom elements', () => {
    const { app } = fixture();
    app.openSuggestions('elementos_obrigatorios');
    const element = app.suggestionCatalog.options[0];
    app.jsonState.obra.elementos_obrigatorios = [element, 'Magia corporativa'];
    app.openSuggestions('elementos_obrigatorios');
    assert.deepEqual(Array.from(app.selectedSuggestions), [element]);
    app.selectedSuggestions = [];
    app.applySuggestions();
    assert.deepEqual(Array.from(app.jsonState.obra.elementos_obrigatorios), ['Magia corporativa']);
});

test('invalid catalog names do not open a modal or change the current draft', () => {
    const env = fixture();
    env.app.openSuggestions('__proto__');
    env.app.openSuggestions('outro');
    assert.equal(env.shown(), 0);
    assert.equal(env.app.suggestionType, 'generos');
});
