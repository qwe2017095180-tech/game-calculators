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
 const t=E.preset();t.team[0]=E.member('十四行诗');
 const b=run(['0s1-1'],{opening:[4,0,0,0]},t);
 assert.equal(b.energy[0],5);assert.ok(!b.hand.some(c=>c.ult));
 assert.ok(run(['0s1-1','end'],{opening:[4,0,0,0]},t).hand.some(c=>c.ult));
 const c=run(['0s0-1'],{opening:[5,0,0,0]},t);assert.equal(c.energy[0],0);assert.ok(c.total>0);
});
test('抽牌重放、移牌与自动合牌',()=>{
 const a=['0s1-1','1s1-1','2s1-1','3s1-1','end'];
 for(let seed=1;seed<=100;seed++){
  const b=run(a,{seed});
  const j=b.hand.findIndex((c,i)=>c.i!==0&&b.hand.findIndex(x=>B.key(c)===B.key(x))<i);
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
test('诺谛卡用信仰发牌，入场失血与治疗按实际缺口结算',()=>{
 const a=run([]),b=run(['3s2-1']);
 assert.ok(a.res.blood>=8&&a.res.faith>0&&a.res.faith<8);
 assert.equal(a.res.hp[0],.5);assert.ok(b.res.hp[0]>.5&&b.res.heal>0&&b.res.overflow>0);
 assert.ok(!run([],{opening:[5,0,0,0]}).hand.some(c=>c.ult));
 const u=run(['0s0-1'],{opts:{faith:8}});assert.equal(u.total,0);assert.ok(u.res.chant);
 const end=run(['0s0-1','end'],{opts:{faith:8}});assert.ok(end.total>0);assert.ok(end.res.blood<8);
});
test('指定行动后结算不吃后置增益，且不再在回合末重复计入',()=>{
 const k='0:0:本体·地母加护 · 地母之口',extras={[k]:2},a=['2s1-1','1s2-1','end'];
 const early=run(a,{extras,timing:{[k]:1}}),late=run(a,{extras});
 assert.equal(early.rounds[0].events.length,1);assert.ok(early.total<late.total);
 assert.equal(run(a,{extras,timing:{[k]:-1}}).rounds[0].events.length,0);
});
test('真实显露自动跟随野性，37、曲娘与露西各自按资源触发',()=>{
 assert.equal(run(['1s0-1','end'],{free:true}).rounds[0].events.length,1);
 for(const [id,name] of [['37','补充算式'],['曲娘','随机酒浆'],['露西','动能守恒']]){
  const t=E.preset();t.team[0]=E.member(id);
  const b=run(['0s0-1','0s2-1','0s1-1','end'],{free:true},t);
  assert.ok(b.rounds[0].events.some(a=>a.name.includes(name)&&a.expected>0));
  if(id==='曲娘')assert.equal(b.rounds[1].events.length,2);
 }
});
test('双生舞伶额外牌位，珐琅眼仪式流转，多次耗能与次回合清零',()=>{
 const t=E.preset(1),a=run([],{},t);
 assert.equal(a.hand.length,10);assert.equal(a.ap,5);assert.ok(a.hand.every(x=>x.power));
 const tools={'0:1':{id:'s0',ready:true}};
 for(const i of [0,2,3])tools['0:'+i]={id:'off'};
 const b=run(['1s5-1','end'],{tools},t);
 assert.deepEqual(b.rounds[0].events.map(x=>x.name),['雕于躯壳的唱名','指法深造','指法深造']);
 assert.equal(b.res.rock,0);assert.equal(b.state.params.cost,0);assert.ok(b.res.unlocked);
 const c=run(['1s5-1','end','reforge'],{tools},t);assert.ok(c.res.rock>0);assert.equal(c.res.flame,0);
});
test('穷举末两动和提前结束，最优解可重放，与独立遍历一致',()=>{
 const p={...B.base(s),actions:['1s1-1','2s1-1']};
 let best=0,count=0;
 function visit(a){
  const v=run(a);best=Math.max(best,run([...a,'end']).total);count++;
  if(a.length===4)return;
  v.hand.forEach((c,i)=>{
   const ids=c.i===0&&c.id==='s2'?['s3','s4']:[c.id];
   for(const id of ids)visit([...a,B.key({...c,id})+'@'+i]);
  });
 }
 visit(p.actions);
 const g=B.optimize(s,p);let step;do{step=g.next()}while(!step.done);
 assert.ok(step.value.exact);assert.equal(step.value.checked,count);assert.equal(step.value.best.total,best);
 assert.equal(run(step.value.best.actions).total,best);
});
test('实战修正仅在指定动作后生效，可在生祭结算前补入薪血',()=>{
 const cfg={opts:{faith:8},assists:{'0:2':{target:4,heal:10,blood:16}}};
 const a=run(['0s0-1','end'],cfg),b=run(['0s0-1','2s1-1','end'],cfg);
 assert.ok(b.rounds[0].heal>0);assert.equal(a.rounds[0].heal,0);
 assert.ok(b.rounds[0].events.at(-1).expected>a.rounds[0].events.at(-1).expected);
});
test('五回合穷举收尾和快速搜索均可重放，只有穷举标记最高值',()=>{
 const p=B.base(s);p.actions=['end','end','end','end','2s1-1','1s2-1','3s1-1'];
 for(const mode of ['quick','all']){
  const g=B.optimize(s,p,{mode});let v;do{v=g.next()}while(!v.done);
  assert.equal(v.value.exact,mode==='all');const b=run(v.value.best.actions);
  assert.ok(b.done);assert.equal(b.total,v.value.best.total);
 }
});
