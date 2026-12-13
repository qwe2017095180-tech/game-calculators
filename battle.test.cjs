'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const db=require('./db.json'),E=require('./engine').init(db),B=require('./battle');
const s=E.preset();
const run=(actions,extra={},input=s)=>B.replay(input,{...B.base(input),actions,...extra});
test('四人八张起手，行动点上限与五回合截止',()=>{
 assert.equal(run([]).hand.length,8);
 const a=['0s1-1','1s1-1','2s1-1','3s1-1'];
 assert.equal(run([...a,'0s2-1']).valid,4);
 const b=run([...a,...Array(6).fill('end')]);
 assert.equal(b.valid,9);assert.ok(b.done);assert.equal(b.rounds.length,5);
 assert.equal(b.total,b.totals.reduce((x,y)=>x+y));
});
test('牌序、增益到期和跨回合结算不污染原配队',()=>{
 const before=JSON.stringify(s),a='1s2-1',hit='3s1-1';
 const b=run([a,hit,'end',hit,'end',hit],{free:true});
 const raw=run([hit,a],{free:true}).total;
 assert.ok(b.rounds[0].total>raw);assert.equal(b.rounds[1].total,b.rounds[0].total);
 assert.equal(b.rounds[2].total,raw);assert.equal(JSON.stringify(s),before);
});
test('满激情优先发仪式，使用后清空，普通牌攒满要等下一次发牌',()=>{
 const b=run(['0s1-1'],{opening:[4,0,0,0]});
 assert.equal(b.energy[0],5);assert.ok(!b.hand.some(c=>c.ult));
 assert.ok(run(['0s1-1','end'],{opening:[4,0,0,0]}).hand.some(c=>c.ult));
 const c=run(['0s0-1'],{opening:[5,0,0,0]});assert.equal(c.energy[0],0);assert.ok(c.total>0);
});
test('抽牌重放、移牌与自动合牌',()=>{
 const a=['0s1-1','1s1-1','2s1-1','3s1-1','end'];
 for(let seed=1;seed<=100;seed++){
  const b=run(a,{seed});
  const j=b.hand.findIndex((c,i)=>b.hand.findIndex(x=>B.key(c)===B.key(x))<i);
  if(j===-1)continue;
  const k=b.hand.findIndex(x=>B.key(x)===B.key(b.hand[j]));
  const c=run([...a,'move'+j+k],{seed});
  assert.ok(c.hand.length<b.hand.length);assert.ok(c.energy[b.hand[j].i]>=2);
  assert.deepEqual(run(a,{seed}).hand,b.hand);return;
 }
 assert.fail('未找到合牌组合');
});
test('整回合追击只计一次，下一回合清除',()=>{
 const a=Array(4).fill('0s1-1'),extras={'0:0:本体·地母加护 · 地母之口':2};
 const b=run([...a,'end','end'],{free:true,extras});
 assert.equal(b.rounds[0].events.length,1);assert.equal(b.rounds[0].events[0].count,2);
 assert.equal(b.rounds[1].events.length,0);
 assert.equal(b.total,run(a,{free:true}).total+b.rounds[0].events[0].expected);
});
test('仪式顺序改变后续独白，推进不会再次累计',()=>{
 const t=E.preset(2),b=run(['2s0-1','end'],{free:true},t);
 assert.equal(b.state.params.plan,2);assert.equal(b.state.params.mono,5);
 assert.ok(run(['2s0-1','0s0-1'],{free:true},t).total>run(['0s0-1','2s0-1'],{free:true},t).total);
});
test('全图鉴基础手牌都可结算，单目标数据有限',()=>{
 for(const id of Object.keys(db.chars)){
  const t=E.preset();t.team=[E.member(id),...t.team.filter(m=>m.id!==id).slice(0,3)];
  const b=run(['0s1-1','0s2-1','0s0-1','end'],{free:true},t);
  assert.equal(b.error,'',id);assert.ok(Number.isFinite(b.total),id);
 }
});
