import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const html = fs.readFileSync(process.env.GOMOKU_HTML ?? new URL('../index.html', import.meta.url), 'utf8');
function block(name) {
  const start = '/* ' + name + '-BEGIN */';
  const end = '/* ' + name + '-END */';
  assert.ok(html.includes(start) && html.includes(end), name);
  return html.slice(html.indexOf(start) + start.length, html.indexOf(end));
}
const {HigherGame, BLACK, WHITE} = new Function(block('GOMOKU-CORE') + block('HIGHER-GAME-RULES') +
  'return {HigherGame, BLACK, WHITE};')();
const {N, Session, point, world, local, lesson, tacticalLesson, search, jointWeights} = HigherGame;
const A = (x, y, z) => point(0, x, y, z);
const B = (x, y, z) => point(1, x, y, z);
const C = (x, y, z) => point(2, x, y, z);
const solid = (main, gate, additional = {}) => ({kind: 'solid', main, gate, ...additional});
const cloud = (main, second, gate, additional = {}) => ({kind: 'cloud', main, second, gate, ...additional});
function put(s, ref, color) { s.boards[world(ref)].board.set(...local(ref), color); }
function move(s, action) {
  const entry = s.commit(action);
  assert.ok(entry, JSON.stringify(action));
  return entry;
}

test('five-dimensional gates are invertible; an occupied destination intercepts an echo', () => {
  const s = new Session({dimension: 5});
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) for (let z = 0; z < N; z++) {
    assert.equal(s.map(0, s.map(1, A(x, y, z))), A(x, y, z));
    assert.equal(s.map(1, s.map(2, B(x, y, z))), B(x, y, z));
  }
  assert.equal(s.map(2, A(0, 1, 2)), null);
  assert.equal(new Session({dimension: 5, extras: ['wrap']}).map(2, A(0, 1, 2)), C(6, 1, 2));
  move(s, solid(A(4, 1, 2), 1));
  assert.equal(s.time, 1);
  assert.equal(s.cell(B(5, 4, 2)), 0);
  move(s, {kind: 'swap', swap: true});
  assert.deepEqual([s.swapped, s.turn, s.time], [true, WHITE, 1]);
  const response = move(s, solid(B(5, 4, 2), 2));
  assert.equal(s.time, 2);
  assert.equal(s.cell(B(5, 4, 2)), WHITE);
  assert.ok(response.events.some(e => e.kind === 'blocked' && e.ref === B(5, 4, 2)));
});

test('a sealed world still sends its queued echo; the second world decides the game', () => {
  const s = lesson(5);
  move(s, solid(A(4, 1, 2), 1));
  assert.equal(s.boards[0].status, BLACK);
  assert.equal(s.boards[0].line.length, 5);
  assert.equal(s.boards[1].status, null);
  assert.ok(s.echoes.some(e => e.ref === B(5, 4, 2)));
  move(s, solid(C(6, 0, 0), 1));
  assert.equal(s.boards[1].status, BLACK);
  assert.equal(s.result, BLACK);
  assert.equal(s.commit(solid(C(6, 1, 0), null)), null);
});

test('touching a cloud needs an unshadowed backup and resolves one matched source and echo', () => {
  const s = new Session({dimension: 6, swap: false, seed: 1});
  move(s, cloud(A(4, 1, 2), A(4, 2, 2), 1));
  assert.equal(s.shadows().size, 4);
  assert.equal(s.boards.every(w => !w.board.stoneCount), true);
  const before = s.exportState();
  assert.equal(s.commit(solid(A(4, 1, 2), 1)), null);
  assert.equal(s.commit(solid(A(4, 1, 2), 1, {backup: B(4, 4, 2), backupGate: 2})), null);
  assert.deepEqual(s.exportState(), before);
  const action = solid(A(4, 1, 2), 1, {backup: C(2, 2, 2), backupGate: 1});
  const result = move(s, action);
  const outcome = result.events.find(e => e.kind === 'observed').outcomes[0];
  assert.equal(s.cell(outcome ? A(4, 2, 2) : A(4, 1, 2)), BLACK);
  assert.equal(s.cell(outcome ? B(4, 4, 2) : B(5, 4, 2)), BLACK);
  assert.equal(s.cell(outcome ? A(4, 1, 2) : C(2, 2, 2)), WHITE);
  s.undo();
  assert.deepEqual(s.exportState(), before);
  assert.deepEqual(move(s, action).events, result.events);
});

test('a same-beat echo triggers observation before the simultaneous batch', () => {
  const s = new Session({dimension: 6, swap: false, seed: 1});
  move(s, cloud(A(4, 1, 2), A(4, 2, 2), 1));
  s.echoes.push({id: 55, ref: A(4, 1, 2), color: WHITE, due: 2});
  const entry = move(s, solid(C(0, 0, 0), 1));
  assert.equal(entry.events.filter(e => e.kind === 'observed').length, 1);
  assert.equal(entry.events.find(e => e.kind === 'observed').outcomes[0], 0);
  assert.equal(s.cell(A(4, 1, 2)), 0);
  assert.equal(s.cell(B(5, 4, 2)), BLACK);
});

test('linking preserves both marginals and immediately observes both clouds at the earlier due beat', () => {
  for (const p of [1, 2, 3]) for (const q of [1, 2, 3]) for (const mode of ['same', 'opposite']) {
    const [a, b, c, d] = jointWeights(p, q, mode);
    assert.equal(a + b + c + d, 4);
    assert.equal(a + b, p);
    assert.equal(a + c, q);
    assert.ok(Math.min(a, b, c, d) >= 0);
  }
  for (const mode of ['same', 'opposite']) {
    const s = lesson(7);
    const id = s.clouds[0].id;
    const entry = move(s, cloud(C(3, 2, 2), C(3, 3, 2), 0, {link: id, mode}));
    const link = entry.events.find(e => e.kind === 'link');
    const observed = entry.events.find(e => e.kind === 'observed');
    assert.equal(observed.ids.length, 2);
    assert.deepEqual(observed.ids, link.ids);
    assert.equal(observed.outcomes[0] === observed.outcomes[1], mode === 'same');
    assert.equal(s.clouds.length, 0);
  }
});

test('rotation is a pure preview before commit and moves cloud shadows but keeps queued echoes fixed', () => {
  const s = new Session({dimension: 7, swap: false, extras: ['rotation']});
  move(s, cloud(A(4, 1, 2), A(4, 2, 2), 1));
  put(s, A(5, 2, 2), WHITE);
  s.echoes.push({id: 89, ref: A(3, 3, 2), color: BLACK, due: 3});
  const snapshot = s.exportState();
  const action = {kind: 'rotation', w: 0, axis: 2, layer: 2, turns: 1};
  const plan = s.validate(action);
  assert.equal(plan.moved.get(A(4, 1, 2)), A(1, 2, 2));
  assert.deepEqual(s.exportState(), snapshot);
  move(s, action);
  assert.equal(s.cell(A(2, 1, 2)), WHITE);
  assert.equal(s.shadows().has(A(1, 2, 2)), true);
  assert.equal(s.echoes[0].ref, A(3, 3, 2));
});

test('extra resources combine without permitting repeat or invalid spends', () => {
  const s = new Session({dimension: 7, swap: false, seed: 1, extras: ['bias', 'rival', 'anchor', 'observe', 'drift']});
  move(s, cloud(A(4, 1, 2), A(4, 2, 2), 1, {weight: 3}));
  const id = s.clouds[0].id;
  const entry = move(s, cloud(C(4, 3, 1), C(4, 3, 2), 0, {link: id, mode: 'opposite', anchor: 0}));
  assert.equal(entry.events.find(e => e.kind === 'observed').outcomes[1], 0);
  assert.deepEqual([s.resources[WHITE].rival, s.resources[WHITE].anchor], [0, 0]);
  assert.equal(s.resources[BLACK].bias, 1);
  assert.equal(s.commit({kind: 'anchor', target: id, outcome: 0}), null);
  move(s, cloud(A(1, 5, 2), A(1, 6, 2), 1));
  const remaining = s.clouds[0].id;
  const reveal = move(s, {kind: 'observe', target: remaining, main: C(6, 0, 0), gate: 1,
    backup: C(6, 0, 1), backupGate: 1});
  assert.ok(reveal.events.some(e => e.kind === 'observed'));
  assert.equal(s.resources[WHITE].observe, 0);
});

test('same gameplay search can play legal matches in all three dimensions', () => {
  for (const dimension of [5, 6, 7]) {
    const s = new Session({dimension, seed: 511});
    for (let i = 0; i < 14 && s.result === null; i++) {
      const task = search(s, 2, i === 4);
      let step = task.next();
      while (!step.done) step = task.next();
      move(s, step.value);
    }
    assert.ok(s.time >= 8 || s.result !== null);
  }
});

test('Ultra deep recognizes an immediate win under both cloud outcomes and preserves the live cursor', () => {
  const s = new Session({dimension: 6, swap: false, seed: 1});
  s.boards[0].status = BLACK;
  for (let x = 0; x < 4; x++) put(s, B(x, 3, 3), BLACK);
  s.clouds.push({id: 100, color: BLACK, due: 3, weight: 2, pair: null,
    branches: [[B(4, 3, 3)], [B(4, 4, 3)]]});
  const before = s.exportState();
  const task = search(s, 4, true);
  let answer = task.next();
  while (!answer.done) answer = task.next();
  const action = answer.value;
  assert.equal(action.main, B(4, 3, 3));
  assert.ok(Number.isInteger(action.backup));
  const results = [...s.outcomes(action)];
  assert.deepEqual(results.map(({state, chance}) => [state.result, chance]), [[BLACK, 0.5], [BLACK, 0.5]]);
  assert.deepEqual(s.exportState(), before);
});

test('the tactical lessons have distinct probability objectives and use the older cloud deadline', () => {
  for (const [goal, expected] of [['either', [1, 0.5]], ['both', [0, 0.5]]]) {
    const s = tacticalLesson(goal);
    const link = s.clouds[0].id;
    const odds = ['opposite', 'same'].map(mode => {
      const action = cloud(B(4, 4, 4), B(4, 5, 4), 0, {link, mode});
      const preview = s.validate(action);
      assert.equal(preview.due, s.time + 1);
      return [...s.outcomes(action)].reduce((total, {state, chance}) => total + (
        (goal === 'either' ? state.result === BLACK : state.boards[0].status === BLACK && state.boards[1].status === BLACK)
          ? chance : 0), 0);
    });
    assert.deepEqual(odds, expected);
  }
});

test('creation with anchoring exposes the same conditional probabilities as commit', () => {
  const s = new Session({dimension: 7, swap: false, extras: ['anchor', 'rival']});
  move(s, cloud(A(4, 1, 2), A(4, 2, 2), 1));
  const action = cloud(C(4, 3, 1), C(4, 3, 2), 0, {link:s.clouds[0].id, mode:'opposite', anchor:0});
  const preview = s.validate(action);
  assert.equal(preview.due, s.time + 1);
  assert.deepEqual(preview.previewWeights, [0, 0, 2, 0]);
  assert.deepEqual(move(s, action).events.find(e => e.kind === 'observed').weights, preview.previewWeights);
});

test('custom high-dimensional cubes share geometry, delays and quotas with forks and the AI', () => {
  const plain = new Session({dimension: 5, swap: false, params: {size: 9, echoDelay: 4}});
  const {N, point: p} = plain.geometry;
  const target = p(1, 6, 1, 3);
  assert.equal(N, 9);
  assert.equal(plain.map(1, p(0, 1, 2, 3)), target);
  assert.equal(plain.map(0, target), p(0, 1, 2, 3));
  move(plain, solid(p(0, 1, 2, 3), 1));
  assert.equal(plain.echoes[0].due, 4);
  for (let x=0; x<2; x++) move(plain, solid(p(2, x, 8, 8), 1));
  assert.equal(plain.cell(target), 0);
  move(plain, solid(p(2, 2, 8, 8), 1));
  assert.equal(plain.cell(target), BLACK);

  const complex = new Session({dimension: 7, swap: false, extras:['rotation', 'black-hole', 'anchor'],
    params:{size:11, holes:7, rotation:4, cloud:6, cloudDelay:5, link:4, anchor:3}});
  assert.deepEqual(complex.boards.map(w => w.holes.size), [7,7,7]);
  assert.deepEqual([complex.resources[BLACK].rotation, complex.resources[WHITE].cloud,
    complex.resources[BLACK].link, complex.resources[WHITE].anchor], [4,6,4,3]);
  assert.deepEqual(complex.fork().geometry.N, 11);
  const task = search(complex, 2, false);
  let step = task.next();
  while (!step.done) step = task.next();
  assert.ok(complex.validate(step.value));

  const variable = new Session({dimension: 6, swap: false, params:{size:9, cloudDelay:5}});
  const q = variable.geometry.point;
  move(variable, cloud(q(0, 5, 1, 2), q(0, 5, 2, 2), 1));
  assert.equal(variable.clouds[0].due, 5);
});
