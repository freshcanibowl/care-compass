const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const acorn = require('acorn');
const source = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
function inspect(text) {
  const ast = acorn.parse(text, {ecmaVersion: 'latest', sourceType: 'script'});
  const roots = ast.body.filter(n =>
    n.type === 'VariableDeclaration' && n.declarations.some(d => d.id.name === 'I18N') ||
    n.type === 'ExpressionStatement' && n.expression.type === 'AssignmentExpression' &&
      n.expression.left.type === 'MemberExpression' && n.expression.left.object.name === 'I18N');
  assert.ok(roots.length >= 2, 'Expected primary dictionary and ms assignment');
  function walk(n) {
    if (!n || typeof n !== 'object') return;
    if (n.type === 'ObjectExpression') {
      const seen = new Set();
      for (const p of n.properties) {
        assert.equal(p.type, 'Property', 'Dictionary spreads need explicit audit');
        assert.equal(p.computed, false, 'Computed keys need explicit audit');
        const key = p.key.name ?? p.key.value;
        assert.ok(!seen.has(key), 'Duplicate dictionary key: ' + key);
        seen.add(key);
      }
    }
    for (const v of Object.values(n)) {
      if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') walk(v);
    }
  }
  roots.forEach(walk);
  return {ast, roots};
}
function load(text = source) {
  const {ast, roots} = inspect(text);
  const names = new Set(['state','t','presenterSlot']);
  const nodes = ast.body.filter(n => roots.includes(n) ||
    n.type === 'VariableDeclaration' && n.declarations.some(d => names.has(d.id.name)) ||
    n.type === 'FunctionDeclaration' && ['timeSlot','aiCardText'].includes(n.id.name));
  const ctx = vm.createContext({});
  vm.runInContext(nodes.map(n => text.slice(n.start,n.end)).join('\n') +
    '\nthis.result={I18N,card:(lang,slot)=>{state.lang=lang;presenterSlot=slot;return aiCardText();}};',ctx);
  return ctx.result;
}
test('dictionary literals have no duplicate keys', () => inspect(source));
test('duplicate detector rejects an inserted duplicate English key', () => {
  assert.throws(() => inspect(source.replace("cardFasting: 'Good morning!",
    "cardFasting: 'wrong', cardFasting: 'Good morning!")), /Duplicate dictionary key/);
});
const app = load();
test('migrated keys exist directly in all languages without fallback', () => {
  for (const lang of ['zh','en','ms'])
    for (const key of ['cardFasting','aiLunch','cardDinner','cardBedtime','seeTrend','shootPlate','board4','histTitle','docCol'])
      assert.ok(Object.hasOwn(app.I18N[lang],key) && app.I18N[lang][key].trim(), lang+'.'+key);
});
const expected = {
  zh: ['早上好！','准备吃午饭了吗？','晚餐前记得','睡前护足检查'],
  en: ['Good morning!','Lunchtime!','Before dinner:','Bedtime foot check'],
  ms: ['Selamat pagi!','Mahu makan tengah hari?','Sebelum makan malam:','Semak kaki waktu tidur']
};
for (const [lang, snippets] of Object.entries(expected))
  ['fasting','lunch','dinner','bedtime'].forEach((slot,i) =>
    test(lang+' action card / '+slot, () => assert.ok(app.card(lang,slot).includes(snippets[i]))));
test('detects silent English overwrite by Malay text', () => {
  const broken = load(source.replace("cardFasting: 'Good morning! Time for fasting glucose + morning BP.'",
    "cardFasting: 'Selamat pagi! Masa untuk gula puasa + tekanan darah pagi.'"));
  assert.ok(!broken.card('en','fasting').includes(expected.en[0]));
});
