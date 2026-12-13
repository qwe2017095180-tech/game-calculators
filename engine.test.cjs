'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const data=require('./db.json'),E=require('./engine.js').init(data),{preset,calc,member,options}=E;
function near(a,b){assert.ok(Math.abs(a-b)<Math.max(1e-6,Math.abs(a)*1e-9),`${a} ≠ ${b}`)}
function choose(s,i,name){s.team[i].skill=options(s.team[i]).find(x=>x.name===name).id}
test('三套初始队伍与心相完整，成员互不重复',()=>{
 const ids=[];
 for(let i=0;i<3;i++){
  const s=preset(i);
  for(const [j,m] of s.team.entries()){
   ids.push(m.id);
   assert.ok(data.psychubes[m.cube]);
   assert.deepEqual(calc(s,j).warnings,[]);
   assert.ok(calc(s,j).expected>0);
  }
  assert.equal(Math.round(calc(s,s.buffTarget).expected),[551968,2443152,309128][i]);
 }
 assert.equal(new Set(ids).size,12);
});
test('遍历所有角色和心相条目，结算结果均为有限值',()=>{
 const s=preset(0);
 assert.equal(Object.keys(data.chars).length,142);
 assert.equal(Object.keys(data.psychubes).length,139);
 for(const id in data.chars){
  const m=member(id);s.team[0]=m;
  for(const rank of [1,2,3]){
   m.rank=rank;m.portrait=rank===1?0:5;
   for(const o of options(m)){
    m.skill=o.id;
    const v=calc(s);
    assert.ok([v.normal,v.critical,v.expected,...Object.values(v.stats)].every(Number.isFinite),id+' '+o.name);
    assert.ok(v.expected>=0&&v.critical+1e-5>=v.expected&&v.expected+1e-5>=v.normal);
   }
  }
 }
 s.team[0]=member('诺谛卡');
 for(const id in data.psychubes){
   s.team[0].cube=id;
   for(const amp of [1,2,3,4,5]){
    s.team[0].amp=amp;assert.ok(Number.isFinite(calc(s).expected),id);
   }
 }
});
test('材料和无面板条目不参加计算，现实伤害与现实创伤用同一基础公式',()=>{
 assert.equal(Object.values(data.psychubes).filter(E.equippable).length,132);
 for(const name of ['掠影','启寤Ⅰ','启寤Ⅳ','贪欲','饕餮']){
  const m=E.member('诺谛卡');m.cube=name;
  assert.equal(E.panel(m).atk,data.chars.诺谛卡.atk);
 }
 assert.equal(options(member('白朗姆'))[0].mult,200);
});
test('所有预设成员在塑造、档位与敌人人数边界均给出有限值',()=>{
 for(const i of [0,1,2]){
  const s=preset(i);
  for(const p of [0,1,2,3,4,5])for(const n of [1,2,3,4,5])for(const bound of ['min','max']){
   s.enemy.count=n;
   for(const x of E.controls(s))s.params[x.key]=x[bound];
   for(const [j,m] of s.team.entries()){
    m.portrait=p;m.rank=p%3+1;m.amp=m.amp2=Math.max(1,p);
    for(const option of options(m)){
     m.skill=option.id;
     const r=calc(s,j);
     assert.ok(Number.isFinite(r.expected)&&r.expected>=0,m.id+option.name);
     assert.equal(r.targets.length,Math.min(n,option.targets));
     near(r.expected,r.targets.reduce((v,x)=>v+x.expected,0));
    }
   }
  }
 }
});
test('薪血分组和生祭上限随塑造变化',()=>{
 const s=preset();
 for(const [p,k,cap] of [[0,8,24],[2,7,27],[5,6,30]]){
   s.team[0].portrait=p;s.params.blood=k-1;assert.equal(calc(s).skill.summary,'千万个春天');
   s.params.blood=k;assert.equal(calc(s).skill.summary,'3 段随机攻击 + 全体终击');
   s.params.blood=80;assert.equal(calc(s).skill.summary,cap+' 段随机攻击 + 全体终击');
 }
});
test('随机段只分配一次，终击对每个目标各结算一次',()=>{
 const s=preset(0);
 s.params.feast=0;
 const a=calc(s);s.enemy.count=4;
 const b=calc(s);
 const finish=a.stats.hp*.5-a.defense,random=18*(a.stats.hp*.25-a.defense);
 near(a.targets[0].raw,finish+random);
 near(b.targets.reduce((v,r)=>v+r.raw,0),4*finish+random);
});
test('地母之口和三阶生命追加段使用正确的生命系数',()=>{
 const s=preset();
 s.params.feast=0;choose(s,0,'地母之口');s.team[0].portrait=3;
 const a=calc(s);
 near(a.targets[0].raw,(a.stats.atk-600)*1.5+a.stats.hp*.25-600);
 choose(s,0,'苦痛的盘桓');s.team[0].rank=3;
 const b=calc(s);near(b.targets[0].raw,(b.stats.atk-600)*2.5+b.stats.hp*.25-600);
});
test('影子盛宴转移生命，单体增益可改目标',()=>{
 const s=preset(),x=calc(s),y=calc(s,1);
 s.params.banquet=1;
 near(calc(s).stats.hp-x.stats.hp,720);
 near(y.stats.hp-calc(s,1).stats.hp,1200);
 s.buffTarget=2;
 near(x.stats.hp-calc(s).stats.hp,1200);
});
test('双心相与增幅效果均生效，同心相不重复记入',()=>{
 const s=preset(1),m=s.team[2];
 const initial=calc(s,2);
 m.amp2=5;assert.ok(calc(s,2).expected>initial.expected);
 m.cube2=m.cube;
 near(initial.stats.atk-calc(s,2).stats.atk,data.psychubes.科学编舞法.atk);
});
test('尤里卡 6 / 9 / 12 能量分别触发暴击、穿透与溢出转换',()=>{
 const s=preset(1);
 const read=n=>{s.params.energy=n;return calc(s,2)};
 const a=read(5),b=read(6),c=read(9),d=read(12);
 near(a.skill.mult,3900);near(b.skill.mult,5460);near(c.skill.mult,7540);near(d.skill.mult,9620);
 near(b.stats.crit-a.stats.crit,100);near(c.stats.pen-b.stats.pen,70);
 near(d.stats.cd-c.stats.cd,c.stats.crit-100);
});
test('双生舞伶的两种术具分别按岩与星判定克制',()=>{
 const s=preset(1);s.enemy.afflatus='兽';
 near(calc(s,2).factors.afflatus,1.3);
 choose(s,2,'聚合射线');near(calc(s,2).factors.afflatus,1.3);
 choose(s,2,'迈向群星');near(calc(s,2).factors.afflatus,1);
 s.enemy.afflatus='岩';near(calc(s,2).factors.afflatus,1.3);
});
test('赫多涅的记录值主目标 100% 其他 50%，固定值不再乘暴击',()=>{
 const s=preset(1);s.enemy.count=4;const a=calc(s,3);
 s.params.record=12000;const b=calc(s,3);
 for(const k of ['normal','critical','expected'])near(b[k]-a[k],30000);
});
test('独白只影响主目标，群像加在所有目标，10 点激情翻倍',()=>{
 const s=preset(2);s.enemy.count=3;
 const a=calc(s);
 assert.deepEqual(a.targets.map(x=>Math.round(x.mult)),[1650,700,700]);
 near(a.factors.might,1+a.stats.ult*.02);
 s.params.moxie=9;
 const b=calc(s);near(b.factors.might,1+b.stats.ult*.01);
 s.params.mono=0;s.params.chorus=0;
 assert.deepEqual(calc(s).targets.map(x=>Math.round(x.mult)),[900,450,450]);
});
test('个人增益与全队增益分别加算，条件效果关闭后回退',()=>{
 const s=preset(2),r=calc(s);
 s.team[0].personal.atk=180;s.extra.atk=20;
 near(calc(s).stats.atk-r.stats.atk,200);
 const a=calc(s);const effect=a.effects.find(e=>e.name==='既定计划');
 s.team[effect.owner].off.push(effect.id);
 near(a.stats.ult-calc(s).stats.ult,72);
 assert.ok(calc(s).expected<a.expected);
});
test('精神攻击扣精神防御，过高防御和负攻击不产生负伤害',()=>{
 const s=preset(2),a=calc(s,2);
 s.enemy.real=99999;near(calc(s,2).expected,a.expected);
 s.enemy.mental=99999;near(calc(s,2).expected,0);
 s.extra.atk=-99999;near(calc(s,2).expected,0);
});
test('手动倍率覆盖附加段，本源伤害不乘防御和暴击',()=>{
 const s=preset(0);s.enemy.count=5;s.team[0].override={damage:'本源',mult:250,targets:2};
 const r=calc(s);near(r.expected,r.stats.atk*5);near(r.normal,r.critical);near(r.defense,0);
 s.extra.genesis=30;near(calc(s).expected,r.expected*1.3);
});
test('面板修正和伤害期望按有效暴击率线性加权',()=>{
 const s=preset(0);
 for(const res of [0,20,100,400]){
  s.enemy.critRes=res;const r=calc(s);
  near(r.normal*(1-r.hit)+r.critical*r.hit,r.expected);
 }
});
