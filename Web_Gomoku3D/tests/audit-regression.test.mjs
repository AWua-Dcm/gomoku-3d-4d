import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const core=html.split('/* GOMOKU-CORE-BEGIN */')[1].split('/* GOMOKU-CORE-END */')[0];
const worker=html.split('id="deepThinkWorkerSource">')[1].split('</script>')[0];
const {Board3D,RuleEngine,FourDSession,RuleSet,MoveMode,Session2D,fingerprint,fingerprint2,
  ai2ChooseMove,aiChooseMove,aiOrderKey,aiReplyPhase,cellOf,aiSearchMove,aiCandidates,AI_PARAMS,
  createDeepTable,dttProbe,dttStore,threat2DPoint,eval2DVariant,limitNodes}=new Function('const self={};'+core+worker+
  ';return {Board3D,RuleEngine,FourDSession,RuleSet,MoveMode,Session2D,fingerprint,fingerprint2,ai2ChooseMove,aiChooseMove,aiOrderKey,aiReplyPhase,cellOf,aiSearchMove,aiCandidates,AI_PARAMS,createDeepTable,dttProbe,dttStore,threat2DPoint,eval2DVariant,limitNodes:n=>{aiTtReset();aiNodesLeft=n;}}')();

test('wrapped rectangular boards use their actual period and distinct occupied coordinates',()=>{
  for (const [dims,len,start] of [[[8,15,15],9,0],[[15,8,8],8,0],[[8,15,15],8,12]]) {
    const b=new Board3D(...dims); b.wrap=true;
    for(let y=0;y<len;y++) b.set(0,(start+y)%b.ny,0,2);
    const o=RuleEngine.judge(b,{x:0,y:start,z:0},2,1,new RuleSet(),2);
    assert.equal(o.longestRun,len);
    assert.equal(new Set(o.line.map(String)).size,len);
    assert.ok(o.line.every(p=>b.get(...p)===2));
    assert.deepEqual(RuleEngine.fullScan(b,5).map(r=>r.length),[len]);
  }
  assert.equal(RuleEngine.cycleLength(new Board3D(8,15,10),[1,-1,1]),120);
});

test('minimum phase length, undo, clock fingerprints and normal-move reply phase',()=>{
  const rules=Object.assign(new RuleSet(),{phasePeriod:12,allowRotation:true,wrapEdges:true});
  const s=FourDSession.create(12,1,rules);
  const move=(i,m)=>s.place(i%12,Math.floor(i/12),i%5,'zh',m);
  move(0,MoveMode.Slow);
  const slow=fingerprint(s), legacy=fingerprint(s,true);
  s.undo();move(0,0);
  assert.notEqual(fingerprint(s),slow);
  assert.equal(fingerprint(s,true),legacy);
  s.undo();
  for(let i=0;i<22;i++) assert.equal(move(i,i<10?MoveMode.Slow:0).status,'Placed');
  assert.equal(s.phaseTarget,2);
  assert.equal(move(22,MoveMode.Fast).status,'Rejected');
  assert.equal(move(22,0).status,'Placed');
  assert.equal(aiReplyPhase(s),0);
  assert.equal(move(23,MoveMode.Fast).status,'Placed');
  assert.equal(s.phase,0);
  s.undo();s.undo();
  assert.equal(move(22,MoveMode.Fast).status,'Rejected');
});

test('2D manual setup replay, undo after concession, resized layout and hole aging',()=>{
  const s=new Session2D(15,15,1,new RuleSet(),{holes:{on:true,perPlayer:1,seed:8,randomCount:3},float:{on:true},age:{on:true}});
  while(s.status==='Setup'){
    const k=s.hole.findIndex((_,k)=>s.canPlaceHole(k%15,Math.floor(k/15)));
    assert.ok(k>=0);s.placeHole(k%15,Math.floor(k/15));
  }
  const initial=fingerprint2(s), setup=s.setupHoles.slice();
  s.replay(null,setup);assert.equal(fingerprint2(s),initial);
  s.concede(1);assert.ok(s.undo());assert.equal(s.status,'Setup');
  assert.equal(s.winner,0);assert.ok(!s.lastOutcome.isResign);
  s.reset(10,10);
  const p=s.initialHoles[0];assert.equal(s.drainAt(p.x,p.y),1);
  assert.ok(s.initialHoles.every(p=>p.x<10&&p.y<10));
});

test('ordinary 2D AI evaluates both halves and searches internal swaps',()=>{
  for(const y of [3,11]){
    const s=new Session2D(15,15,2,new RuleSet(),{});
    for(let x=7;x<=9;x++)s.top[x+15*y]=1;
    s.captureInitial();
    const m=ai2ChooseMove(s,{level:'medium',seed:7});
    assert.ok(m.y===y && [6,10].includes(m.x),JSON.stringify(m));
  }
  const s=new Session2D(15,15,1,new RuleSet(),{holes:{on:true,seed:7,randomCount:3,cooldown:3}});
  for(let i=0;i<5;i++)s.place(2+i,7);
  s.placementsSinceLastSwap=6;
  const stats={};ai2ChooseMove(s,{level:'high',stats});
  assert.ok(stats.internalSwaps>0,JSON.stringify(stats));
});

test('ordering keeps wins on intersections forbidden to the other color',()=>{
  const b=new Board3D(12,12,12);
  for(const x of [2,3,4,6,7])b.set(x,5,5,1);
  for(const y of [1,2,3,4])b.set(5,y,5,2);
  assert.ok(aiOrderKey(b,5,5,5,2,1,5,false,true)>=1e7);
});

test('a truncated extra ply cannot replace the last completed result',()=>{
  const s=FourDSession.create(8,1,new RuleSet());s.place(4,3,2);s.place(3,3,2);
  const stats={searchNodes:0},params={...AI_PARAMS.ultra,searchDepth:2,idMax:3};
  const candidates=aiCandidates(s.board,500);
  limitNodes(0);
  const expected=aiSearchMove(s,candidates,params,null);
  limitNodes(2);
  const got=aiSearchMove(s,candidates,params,stats);
  assert.deepEqual(got,expected);assert.equal(stats.completedDepth,2);
  assert.ok(stats.aborted&&stats.ttProbes>0);
});

test('DeepThink adjusts mate distance and rejects overline endpoints',()=>{
  const table=createDeepTable(),out={};
  for(const sign of [1,-1]){
    dttStore(table,17,5,0,sign*(1e9-7),9,4);
    assert.ok(dttProbe(table,17,5,-Infinity,Infinity,out,2));
    assert.equal(out.value,sign*(1e9-5));
  }
  const s=new Session2D(15,15,1,new RuleSet(),{});
  for(const x of [2,4,5,6,9])s.top[x+105]=1;
  assert.ok(threat2DPoint(s.top,15,15,7,7,1,true)<1e6);
  s.top.fill(0);
  for(const x of [2,3,5,6,7])s.top[x+105]=1;
  s.captureInitial();
  assert.ok(eval2DVariant(s,1)<1e6);
});
