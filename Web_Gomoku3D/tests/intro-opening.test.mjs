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
const {boardSize, baseLevel, openingPosition, topProjection, winningLine} =
  new Function(block('INTRO-POSITION') +
    'return {boardSize, baseLevel, openingPosition, topProjection, winningLine};')();
const {Session2D, FourDSession, RuleSet, BLACK, WHITE, ai2WinPoints, ai2FourMoves} =
  new Function(block('GOMOKU-CORE') +
    'return {Session2D, FourDSession, RuleSet, BLACK, WHITE, ai2WinPoints, ai2FourMoves};')();

test('opening shows a legal 25–25 middlegame with attacking options on both sides', () => {
  assert.equal(boardSize, 15);
  const game = Session2D.create(boardSize, boardSize, BLACK, new RuleSet(), {});
  const {visible} = openingPosition(0);
  assert.equal(visible.length, 50);
  for (const stone of visible) {
    assert.equal(stone.z, 0);
    assert.equal(game.currentPlayer === BLACK, stone.black);
    assert.equal(game.place(stone.x, stone.y, 'top').status, 'Placed');
  }
  for (const player of [BLACK, WHITE]) {
    assert.deepEqual(ai2WinPoints(game, player), []);
    assert.ok(ai2FourMoves(game, player).length > 0);
  }
});

test('each lift travels a different distance and every overhead frame preserves the flat board', () => {
  const layout = pieces => pieces.map(s => [s.x, s.y, s.black]);
  const start = layout(openingPosition(0).visible);
  const lifts = new Set();
  for (let i = 0; i <= 1000; i++) {
    const frame = openingPosition(i / 1000);
    const projected = topProjection(frame.visible);
    assert.deepEqual(layout(projected), start);
    const moving = frame.visible.filter(s => s.rising);
    assert.ok(moving.length <= 1);
    if (moving.length) lifts.add(moving[0].level - baseLevel);
    if (frame.highlight) assert.ok(frame.visible.every(s => s.z === s.level));
  }
  assert.deepEqual([...lifts].sort((a, b) => a - b), [1,2,3,4,5,6,7,8,9]);
  const final = openingPosition(1);
  assert.equal(final.expand, 1);
  assert.equal(final.visible.filter(s => s.z !== baseLevel).length, lifts.size);
  for (const added of final.visible.slice(start.length)) {
    const above = final.visible.find(s => s.x === added.x && s.y === added.y && s.z > added.z);
    assert.ok(above && above.black !== added.black);
  }
});

test('in 15³ an open four wins on move 53 whichever end White covers', () => {
  const {visible} = openingPosition(1);
  assert.equal(visible.length, 53);

  function replay(sequence) {
    const game = FourDSession.create([boardSize, boardSize, boardSize], BLACK, new RuleSet());
    for (const [index, stone] of sequence.entries()) {
      const result = game.place(stone.x, stone.y, stone.z);
      assert.equal(result.status, index === 52 ? 'Win' : 'Placed');
    }
    assert.equal(game.winner, BLACK);
    return game.lastOutcome.line;
  }

  assert.ok(visible.every((stone, index) => stone.black === (index % 2 === 0)));
  const line = replay(visible);
  assert.deepEqual(line, winningLine.map(s => [s.x, s.y, s.level]));
  assert.equal(new Set(line.map(p => p[2])).size, 5);
  const otherEnd = [...visible.slice(0, -2), visible.at(-1), visible.at(-2)];
  assert.notDeepEqual(replay(otherEnd), line);
});
