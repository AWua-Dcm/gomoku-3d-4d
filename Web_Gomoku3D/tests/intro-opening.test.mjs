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
const {boardSize, boardCamera, defaultYaw, defaultPitch, openingPosition, topProjection, winningLine} =
  new Function(block('INTRO-POSITION') +
    'return {boardSize, boardCamera, defaultYaw, defaultPitch, openingPosition, topProjection, winningLine};')();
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

test('all 101 stones expand together within the original 50 columns', () => {
  const layout = pieces => pieces.map(s => [s.x, s.y, s.black]);
  const start = layout(openingPosition(0).visible);
  const end = openingPosition(1).visible;
  assert.equal(end.length, 101);
  assert.equal(new Set(end.map(s=>[s.x,s.y,s.z].join())).size,101);
  assert.equal(new Set(end.map(s=>s.column)).size,50);
  for (const s of end.slice(50)) assert.ok(end.slice(0,50).some(t=>s.column===t.column && s.z<t.z));
  for (let i=0;i<=1000;i++) {
    const {visible,expand,highlight}=openingPosition(i/1000);
    assert.deepEqual(layout(topProjection(visible)), start);
    assert.equal(visible.length,expand===0?50:101);
    visible.forEach((s,j)=>{
      assert.equal(s.z,expand*end[j].z);
      if(expand>0 && expand<1)assert.ok(s.z>0 && s.z<end[j].z);
    });
    if(highlight)assert.equal(expand,1);
  }
});

test('perspective changes scale with depth and the entire overhead projection is invariant',()=>{
  const view=boardCamera(620,510,1,defaultYaw,defaultPitch,1);
  const a=view.project(0,0,0),b=view.project(14,14,14);
  assert.ok(b[3]>a[3]*1.5);
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const p=view.project;
  assert.ok(dist(p(0,14,7),p(14,14,7))>dist(p(0,0,7),p(14,0,7)));
  for(const [width,height] of [[320,190],[620,510],[880,760]]){
    const flat=boardCamera(width,height,0,0,Math.PI/2);
    for(const {x,y,z} of openingPosition(1).visible){
      const top=boardCamera(width,height,1,defaultYaw,Math.PI/2);
      assert.deepEqual(top.project(x,y,z).slice(0,2),flat.project(x,y,0).slice(0,2));
      assert.equal(top.scale,flat.scale);
    }
    for(const yaw of [-3,-1.5,0,.5,2,4])for(const pitch of [0,.3,.6,1.35,Math.PI/2]){
      const camera=boardCamera(width,height,1,yaw,pitch);
      for(const x of [0,14])for(const y of [0,14])for(const z of [0,14]){
        const [u,v]=camera.project(x,y,z);
        assert.ok(u>=0&&u<=width&&v>=0&&v<=height);
      }
    }
  }
});

test('move 99 creates an open four, either end wins on move 101 across five layers',()=>{
  const {visible}=openingPosition(1);
  function replay(sequence){
    const game=FourDSession.create([boardSize,boardSize,boardSize],BLACK,new RuleSet());
    for(const [index,stone] of sequence.entries()){
      const result=game.place(stone.x,stone.y,stone.z);
      assert.equal(result.status,index===100?'Win':'Placed','move '+(index+1));
    }
    assert.equal(game.winner,BLACK);
    return game.lastOutcome.line;
  }
  assert.ok(visible.every((s,i)=>s.black===(i%2===0)));
  const line=replay(visible);
  assert.deepEqual(line,winningLine.map(s=>[s.x,s.y,s.level]));
  for(let axis=0;axis<3;axis++)assert.equal(new Set(line.map(p=>p[axis])).size,5);
  const otherEnd=[...visible.slice(0,-2),visible.at(-1),visible.at(-2)];
  assert.notDeepEqual(replay(otherEnd),line);
});
