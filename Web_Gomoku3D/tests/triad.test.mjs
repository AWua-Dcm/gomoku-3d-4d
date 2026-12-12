// Run in place with node --test tests/triad.test.mjs, or pass a standalone HTML
// file as the first argument to node tests/triad.test.mjs.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const file = process.argv[2] ?? process.env.GOMOKU_HTML ?? new URL('../index.html', import.meta.url);
const html = readFileSync(file, 'utf8');
function section(name) {
  const marker = '/* ' + name + '-BEGIN */';
  const start = html.indexOf(marker), end = html.indexOf('/* ' + name + '-END */', start);
  assert.ok(start >= 0 && end > start, 'Missing source section ' + name);
  return html.slice(start + marker.length, end);
}
const {HigherGame, BLACK, WHITE} = new Function(
  section('GOMOKU-CORE') + '\n' + section('HIGHER-GAME-RULES') + '\nreturn {HigherGame, BLACK, WHITE};'
)();
const {Session, point, search} = HigherGame;
const game = (dimension, options) => new Session({dimension, variant: 'strategy', swap: false, ...options});
const A = (...xyz) => point(0, ...xyz), B = (...xyz) => point(1, ...xyz), C = (...xyz) => point(2, ...xyz);
const solid = (main, gate = null) => ({kind: 'solid', main, gate});
const choose = main => ({kind: 'choose', main});
const gates = (s, main) => s.gateChoices([main]).map(c => c.gate);
function put(s, ref, color = BLACK) {
  const {world, local} = s.geometry;
  assert.ok(s.empty(ref));
  s.boards[world(ref)].board.set(...local(ref), color);
}
function play(s, action) {
  assert.ok(s.validate(action), JSON.stringify(action));
  assert.ok(s.commit(action), JSON.stringify(action));
}
function reject(s, action) {
  const before = s.exportState(), n = s.history.length;
  assert.ok(!s.validate(action), JSON.stringify(action));
  assert.equal(s.commit(action), null);
  assert.equal(s.history.length, n);
  assert.deepEqual(s.exportState(), before);
}
function ai(s) {
  const before = s.exportState(), task = search(s, 2, false);
  let step;
  do { step = task.next(); } while (!step.done);
  assert.deepEqual(s.exportState(), before, 'search changed the live position');
  assert.ok(step.value && s.validate(step.value), JSON.stringify(step.value));
  return step.value;
}

test('legacy sessions still allow clouds, links and unrestricted echo destinations', () => {
  const s = new Session({dimension: 7, swap: false});
  play(s, {kind: 'cloud', main: A(1, 2, 2), second: A(1, 3, 2), gate: 1});
  play(s, solid(C(2, 1, 5), 0));
  assert.equal(s.echoes.length, 1);
  play(s, {kind: 'cloud', main: C(4, 1, 1), second: C(4, 2, 1), gate: 0,
    link: s.clouds[0].id, mode: 'same'});
  assert.equal(s.clouds.length, 0);
});

test('5D following the lead relays a new echo and can intercept the previous one', () => {
  const s = game(5), main = A(4, 1, 2), target = B(5, 4, 2);
  assert.equal(s.lead, null);
  reject(s, solid(main));
  play(s, solid(main, 1));
  assert.deepEqual([s.lead, s.cell(target), s.echoes[0].due], [1, 0, 2]);
  const before = s.exportState(), fork = s.fork();
  assert.equal(fork.lead, 1);
  assert.deepEqual(gates(fork, C(2, 2, 2)), [null]);
  play(s, solid(target, 2));
  assert.deepEqual([s.lead, s.cell(target), s.echoes.length], [2, WHITE, 1]);
  assert.equal(s.echoes[0].ref, C(5, 4, 4));
  assert.ok(s.undo());
  assert.deepEqual(s.exportState(), before);
  reject(s, solid(C(2, 2, 2), 1));
  play(s, solid(C(2, 2, 2)));
  assert.deepEqual([s.lead, s.cell(target), s.echoes.length], [null, BLACK, 0]);
  assert.ok(gates(s, A(3, 3, 3)).includes(1));
  assert.deepEqual(fork.exportState(), before);
});

test('5D occupied destinations cannot be chosen and a local move is allowed if both gates fail', () => {
  const s = game(5), main = A(4, 1, 2);
  put(s, B(5, 4, 2), WHITE);
  assert.deepEqual(gates(s, main), [2]);
  reject(s, solid(main, 1));
  put(s, C(3, 1, 2));
  assert.deepEqual(gates(s, main), [null]);
  play(s, solid(main));
  assert.equal(s.echoes.length, 0);
  assert.equal(s.lead, null);
});

test('5D an earlier echo can close the new destination and release the lead', () => {
  const s = game(5, {params: {echoDelay: 3}});
  for (let y = 0; y < 4; y++) put(s, B(5, y, 2));
  play(s, solid(A(4, 1, 2), 1));
  play(s, solid(B(1, 1, 1), 2));
  assert.equal(s.cell(B(5, 4, 2)), 0);
  play(s, solid(C(2, 1, 3), 1));
  assert.deepEqual([s.boards[1].status, s.lead, s.result], [BLACK, null, null]);
  assert.ok(s.echoes.every(e => s.geometry.world(e.ref) !== 1));
  assert.deepEqual(gates(s, A(3, 3, 3)), [2]);
});

test('5D a sealed source still sends its pending echo and two worlds end the match', () => {
  const s = game(5);
  for (let i = 0; i < 4; i++) { put(s, A(i, 1, 2)); put(s, B(5, i, 2)); }
  play(s, solid(A(4, 1, 2), 1));
  assert.deepEqual([s.boards[0].status, s.lead, s.result], [BLACK, 1, null]);
  play(s, solid(B(1, 1, 1), 2));
  assert.deepEqual([s.boards[1].status, s.result, s.lead], [BLACK, BLACK, null]);
  reject(s, solid(C(2, 2, 2)));
});

test('6D a gate requires two distinct empty positions reflected within the same layer, at sizes 7–11', () => {
  for (let n = 7; n <= 11; n++) {
    const s = game(6, {params: {size: n}}), p = s.geometry.point;
    const main = p(0, 1, 2, n-1), a = p(1, 1, 2, n-1), b = p(1, n-2, n-3, n-1);
    assert.deepEqual(s.gateChoices([main]).find(c => c.gate === 1).targets, [a, b]);
    reject(s, solid(main));
    put(s, b, WHITE);
    assert.deepEqual(gates(s, main), [2]);
    reject(s, solid(main, 1));
    put(s, p(2, 1, 2, n-1));
    assert.deepEqual(gates(s, main), [null]);
    const m = Math.floor(n / 2);
    assert.deepEqual(gates(s, p(0, m, m, 0)), n % 2 ? [null] : [1, 2]);
    play(s, solid(main));
    assert.equal(s.offer, null);
  }
});

test('6D swap precedes the choice, which awards one stone without consuming a beat or a turn', () => {
  const s = game(6, {swap: true}), a = B(1, 2, 4), b = B(5, 4, 4);
  play(s, solid(A(1, 2, 4), 1));
  assert.deepEqual([s.opening, s.offer.color, s.offer.refs], ['swap', BLACK, [a, b]]);
  reject(s, choose(a));
  play(s, {kind: 'swap', swap: true});
  assert.deepEqual([s.swapped, s.turn, s.time], [true, WHITE, 1]);
  reject(s, choose(A(5, 4, 4)));
  reject(s, solid(C(3, 3, 3)));
  const before = s.exportState(), fork = s.fork();
  assert.notEqual(fork.offer.refs, s.offer.refs);
  play(fork, choose(a));
  assert.deepEqual([fork.cell(a), fork.cell(b)], [BLACK, 0]);
  assert.deepEqual(s.exportState(), before);
  play(s, choose(b));
  assert.deepEqual([s.cell(a), s.cell(b), s.turn, s.time, s.offer], [0, BLACK, WHITE, 1, null]);
  reject(s, choose(a));
  assert.ok(s.undo());
  assert.deepEqual(s.exportState(), before);
  play(s, choose(a));
  play(s, solid(C(3, 3, 3)));
  assert.deepEqual([s.turn, s.time, s.offer, s.cell(C(3, 3, 3))], [BLACK, 2, null, WHITE]);
});

test('6D a forced choice can decide the match before a reply, and the AI avoids giving away a win', () => {
  const s = game(6), win = B(4, 1, 2), safe = B(2, 5, 2);
  for (let x = 0; x < 4; x++) { put(s, A(x, 1, 2)); put(s, B(x, 1, 2)); }
  play(s, solid(A(4, 1, 2), 1));
  assert.deepEqual([s.boards[0].status, s.result], [BLACK, null]);
  assert.equal(ai(s).main, safe);
  play(s, choose(win));
  assert.deepEqual([s.result, s.time, s.offer], [BLACK, 1, null]);
  reject(s, solid(C(3, 3, 3)));
});

test('7D exactly six of the 243 world sequences win on one spatial line', () => {
  const valid = new Set(['00122', '00211', '11022', '11200', '22011', '22100']);
  for (let i = 0; i < 3**5; i++) {
    const s = game(7), order = i.toString(3).padStart(5, '0');
    const refs = [...order].map((w, x) => point(Number(w), x, 1, 2));
    refs.slice(0, 4).forEach(ref => put(s, ref));
    play(s, solid(refs[4]));
    assert.equal(s.result, valid.has(order) ? BLACK : null, order);
    if (!valid.has(order)) assert.ok(s.boards.every(b => b.status === null), order);
  }
});

test('7D all 26 signed 3D directions can win with any of the five positions played last', () => {
  for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) for (const dz of [-1, 0, 1]) {
    if (!dx && !dy && !dz) continue;
    const refs = [2, 2, 0, 1, 1].map((w, i) => point(w, ...[dx, dy, dz].map(d => 3 + (i-2)*d)));
    for (const last of refs) {
      const s = game(7, {first: WHITE});
      for (const ref of refs) if (ref !== last) put(s, ref, WHITE);
      play(s, solid(last));
      assert.equal(s.result, WHITE, [dx, dy, dz, last].join(','));
    }
  }
});

test('7D boundary crossings need wrap, gates are forbidden, and undo restores play', () => {
  for (const wrap of [false, true]) {
    const s = game(7, {extras: wrap ? ['wrap'] : [], params: {size: 11}});
    const refs = [1, 1, 2, 0, 0].map((w, i) => s.geometry.point(w, (9+i)%11, 3, 8));
    refs.slice(0, 4).forEach(ref => put(s, ref));
    reject(s, solid(refs[4], 1));
    const before = s.exportState();
    play(s, solid(refs[4]));
    assert.equal(s.result, wrap ? BLACK : null);
    if (wrap) reject(s, solid(0));
    assert.ok(s.undo());
    assert.deepEqual(s.exportState(), before);
  }
});

test('7D holes are unplayable and a full board without a cross-world line is drawn', () => {
  const s = game(7, {extras: ['black-hole'], params: {holes: 2}}), {VOLUME} = s.geometry;
  let last;
  for (let w = 0; w < 3; w++) {
    assert.equal(s.boards[w].holes.size, 2);
    for (let i = 0; i < VOLUME; i++) {
      const ref = w*VOLUME + i;
      if (s.boards[w].holes.has(i)) reject(s, solid(ref));
      else if (last == null) last = ref;
      else put(s, ref, w === 0 ? BLACK : WHITE);
    }
  }
  play(s, solid(last));
  assert.equal(s.result, 0);
});

test('7D AI wins or blocks at the unique missing bridge', () => {
  for (const color of [BLACK, WHITE]) {
    const s = game(7);
    for (const ref of [A(0, 6, 0), A(1, 5, 1), C(3, 3, 3), C(4, 2, 4)]) put(s, ref, color);
    const action = ai(s);
    assert.equal(action.main, B(2, 4, 2));
    play(s, action);
    assert.equal(s.result, color === BLACK ? BLACK : null);
  }
});

test('5D practice has a real interception and an ignored echo wins the threatened world', () => {
  const s = HigherGame.strategyLesson(5), exposed = s.fork();
  assert.deepEqual([s.turn, s.lead], [BLACK, 1]);
  play(exposed, solid(C(0, 0, 0)));
  assert.equal(exposed.boards[1].status, WHITE);
  play(s, ai(s));
  assert.deepEqual([s.cell(B(5, 4, 2)), s.boards[1].status, s.lead], [BLACK, null, 2]);
});

test('6D practice has one losing choice and one that gives the defender a full move', () => {
  const s = HigherGame.strategyLesson(6), outcomes = [];
  for (const ref of s.offer.refs) {
    const fork = s.fork();
    play(fork, choose(ref));
    outcomes.push(fork.result);
  }
  assert.deepEqual(new Set(outcomes), new Set([WHITE, null]));
  play(s, ai(s));
  assert.deepEqual([s.result, s.turn, s.offer], [null, BLACK, null]);
  play(s, ai(s));
  assert.equal(s.time, 2);
});

test('7D practice has an immediate cross-world win and records all five winning positions', () => {
  const s = HigherGame.strategyLesson(7);
  play(s, ai(s));
  assert.equal(s.result, BLACK);
  assert.deepEqual(s.boards.map(b => b.line.length).sort(), [1, 2, 2]);
  s.boards.forEach((b, w) => {
    for (const ref of b.line) assert.deepEqual([s.geometry.world(ref), s.cell(ref)], [w, BLACK]);
  });
});

for (const dimension of [5, 6, 7]) test(dimension + 'D AI plays through swap and at least four full turns', () => {
  const s = game(dimension, {swap: true, extras: ['black-hole']});
  for (let i = 0; i < 10 && s.time < 4 && s.result === null; i++) {
    const action = ai(s);
    if (s.opening === 'swap') assert.equal(action.kind, 'swap');
    else if (s.offer) assert.equal(action.kind, 'choose');
    else assert.equal(action.kind, 'solid');
    play(s, action);
  }
  assert.equal(s.time, 4);
});
