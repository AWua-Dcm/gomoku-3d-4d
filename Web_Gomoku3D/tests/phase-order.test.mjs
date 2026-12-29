import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const core=html.split('/* GOMOKU-CORE-BEGIN */')[1].split('/* GOMOKU-CORE-END */')[0];
const worker=html.split('id="deepThinkWorkerSource">')[1].split('</script>')[0];
const {Board3D,GameSession,RuleSet,aiChooseMove,aiTag,aiThreatAt,aiRayTable,
  aiZobristBoard,aiZobristMove,order3DTopK,meta,aiOrderKey} =
  new Function('const self={};'+core+worker+
  ';return {Board3D,GameSession,RuleSet,aiChooseMove,aiTag,aiThreatAt,aiRayTable,aiZobristBoard,aiZobristMove,order3DTopK,meta:_o3Meta,aiOrderKey}')();

test('night stone keys agree with incremental keys and search restores caller phase',()=>{
  const s=GameSession.create(10,1,new RuleSet()), b=s.board;
  const hashes=new Set();
  for (const value of [1,2,5,6]) {
    b.set(2,3,4,value);
    const hash=aiZobristBoard(b);
    hashes.add(hash);
    assert.equal(hash,aiZobristMove(0,value,b.index(2,3,4)));
  }
  assert.equal(hashes.size,4);
  s.phase=1;
  aiChooseMove(s,{level:'medium'});
  assert.equal(aiTag(1),1);
});

test('own win beats four forced blocks and a cached block even at width one',()=>{
  const b=new Board3D(12,12,12), moves=[];
  for(const y of [1,3,5,7,9]){
    for(let x=0;x<4;x++)b.set(x,y,3,y===9?1:2);
    moves.push(4,y,3);
  }
  b.set(5,2,3,1);
  const best=order3DTopK(b,moves,1,2,5,true,false,1,b.index(4,1,3),0);
  assert.equal(best[0].y,9);
  assert.equal(meta.mineWin,true);
  assert.ok(aiOrderKey(b,4,9,3,1,2,5,true,false)>aiOrderKey(b,4,1,3,1,2,5,true,false));
});

test('a suicidal block still counts as an immediate threat',()=>{
  const b=new Board3D(12,12,12);
  for(const x of [2,3,4,6,7])b.set(x,5,5,1);
  for(const y of [1,2,3,4])b.set(5,y,5,2);
  order3DTopK(b,[5,5,5],1,2,5,true,false,4,-1,0);
  assert.equal(meta.foeWins.length,1);
  assert.ok(meta.foeWins[0].mine<0);
});

test('the five-point ring fallback counts distinct stones',()=>{
  const b=new Board3D(5,5,5); b.wrap=true;
  for(let x=1;x<5;x++) b.set(x,2,2,1);
  assert.equal(aiRayTable(b),null);
  const result=aiThreatAt(b,0,2,2,1,5,true);
  assert.equal(result.wins,1);
  assert.equal(result.over,0);
});

const {Session2D,FourDSession,ai2ChooseMove,aiRotationProbe,aiCandidates,aiThreatBest,AI_PARAMS} =
  new Function(core+';return {Session2D,FourDSession,ai2ChooseMove,aiRotationProbe,aiCandidates,aiThreatBest,AI_PARAMS}')();

test('ultra blocks the immediate four even when the next open three is fatal',()=>{
  const s=new Session2D(15,15,1,new RuleSet(),{});
  for(let x=0;x<4;x++)s.top[x+15*2]=2;
  for(let x=5;x<8;x++)s.top[x+15*8]=2;
  s.syncJudge();s.captureInitial();
  const {x,y}=ai2ChooseMove(s,{level:'ultra',seed:7});
  assert.deepEqual([x,y],[4,2]);
});

test('rotation can neutralize an open four, and noRotation also covers winning probes',()=>{
  const rules=new RuleSet();
  rules.allowRotation=true;
  rules.rotationCooldownPlacements=0;
  const p=FourDSession.create([8,8,8],1,rules);
  for(const z of [0,1,2,4])p.board.set(0,0,z,1);
  p.board.set(0,0,3,2);p.board.set(7,0,3,1);
  assert.equal(aiChooseMove(p,{level:'high',seed:1,noRotation:true}).kind,'place');
  const q=FourDSession.create([8,8,8],1,rules);
  for(let z=2;z<=5;z++)q.board.set(0,0,z,2);
  const c=aiCandidates(q.board,Infinity), before={foe:aiThreatBest(q.board,c,2,5,false)};
  const escape=aiRotationProbe(q,AI_PARAMS.ultra,5,1,2,c,null,before,'brk');
  assert.equal(escape?.kind,'rotate');
  assert.equal(escape.axis,2);
  assert.ok(escape.layer>=2 && escape.layer<=5);
});
