import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const html = fs.readFileSync(process.env.GOMOKU_HTML ?? new URL('../index.html', import.meta.url), 'utf8');
const start = html.indexOf('  const dimensionLessons=');
const end = html.indexOf('  const knowledgeStack=', start);
assert.ok(start > 0 && end > start);
const lessons = new Function('lang', 'document', html.slice(start, end) +
  'return {dimensionLessons, dimensionEntry, dimensionModel};');

test('each chapter has its own dimension article and a localized second page', () => {
  const buttons = [...html.matchAll(/class="dimension-link" data-dimension="(\d)" aria-haspopup="dialog" aria-controls="journeyKnowledge"/g)];
  assert.deepEqual(buttons.map(m => Number(m[1])), [2, 3, 4, 5, 6, 7]);
  for (const lang of ['zh', 'en', 'ja', 'ko', 'fr', 'ru']) {
    const {dimensionLessons, dimensionEntry} = lessons(lang);
    assert.ok(dimensionLessons[lang].question.includes('{d}'));
    for (let n = 2; n <= 7; n++) {
      const main = dimensionEntry(n), detail = dimensionEntry(n, true);
      assert.equal(main.dimension, n);
      assert.ok(main.sections[0][1].includes('[[dim' + n + '|'));
      assert.notEqual(main.title, detail.title);
      for (const entry of [main, detail]) {
        for (const value of [entry.title, ...entry.sections.flat()]) assert.ok(value?.trim());
        if (entry.reading) assert.ok(entry.reading.href.startsWith('https://'));
      }
    }
  }
});

// Exercise the actual slider logic without a browser. The 2D canvas is a drawing sink.
function exercise(n, value) {
  const context = new Proxy({}, {get: () => () => ({addColorStop() {}})});
  const elements = {};
  const document = {createElement: tag => (elements[tag] = {
    append() {}, getContext: () => context, setAttribute(k, v) { this[k] = v; },
    addEventListener(k, fn) { this[k] = fn; }
  })};
  const {dimensionEntry, dimensionModel} = lessons('en', document);
  const record = {entry: dimensionEntry(n)};
  const draw = () => dimensionModel({appendChild() {}}, record);
  draw();
  elements.input.value = String(value);
  elements.input.input();
  const text = elements.output.textContent;
  assert.equal(elements.input['aria-valuetext'], text);
  assert.doesNotMatch(text, /undefined|NaN|Infinity/);
  draw();
  assert.equal(Number(elements.input.value), value);
  assert.equal(elements.output.textContent, text);
  return text;
}

test('dimension sliders give the correct values and survive a return from the second page', () => {
  assert.match(exercise(2, 6), /\(6, 2\)/);
  assert.match(exercise(3, 4), /\(4, 4, 4\)/);
  for (const w of [-100, 100]) assert.match(exercise(4, w), /r = 0$/);
  for (const w of [-60, 60]) assert.match(exercise(4, w), /r = 0\.8$/);
  assert.match(exercise(4, 0), /r = 1$/);
  for (const p of [0, 7, 30, 60]) assert.ok(exercise(5, p).endsWith(p + '% + ' + (60 - p) + '% = 60%'));
  assert.match(exercise(6, -3), /p = \(-3, 0, 0\)/);
  const start = exercise(7, 0), end = exercise(7, 100);
  assert.match(exercise(7, 25), /q = \(0, 1, 0\)\np = \(-1, 0, 0\)/);
  assert.equal(start.replace('t = 0', 't = T'), end);
});
