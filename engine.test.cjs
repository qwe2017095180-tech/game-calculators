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
function conditional(m,name,on=true,stacks=1,rank=1){
 const rule=E.rules(m).find(x=>x.name===name);
 assert.ok(rule,m.id+' · '+name);
 m.conditions[rule.id]={on,stacks,rank};
}
function mixed(){
 const s=preset();
 s.team=['十四行诗','柏林以东','牙仙','37'].map(member);
 return s;
}
test('自由组队按增益来源开关，分开处理现实减防和精神减防',()=>{
 const s=mixed(),berlin=s.team[1],initial=calc(s),spirit=calc(s,3);
 conditional(berlin,'注意墙外',true,1,3);
 near(calc(s).defense,450);near(calc(s,3).defense,600);
 near(calc(s).stats.dmg-initial.stats.dmg,25);
 near(calc(s,3).stats.dmg-spirit.stats.dmg,25);
 conditional(berlin,'注意墙外',false);
 near(calc(s).expected,initial.expected);
 conditional(s.team[2],'乳牙收藏家·消耗五颗');
 near(calc(s).stats.cd-initial.stats.cd,15);
 s.team[2].portrait=5;near(calc(s).stats.cd-initial.stats.cd,25);
 s.team[2].off=['塑造·5'];near(calc(s).stats.cd-initial.stats.cd,15);
});
test('塑造可逐级禁用，保留低阶与未关闭的高阶效果',()=>{
 const s=mixed(),m=s.team[1];m.portrait=5;
 near(calc(s,1).skill.mult,800);
 m.off=['塑造·5'];near(calc(s,1).skill.mult,750);
 m.off.push('塑造·4','塑造·3');near(calc(s,1).skill.mult,625);
 m.off.push('塑造·1');near(calc(s,1).skill.mult,550);
 const a=preset(1);a.team[2].portrait=5;a.team[2].off=['塑造·1'];
 near(calc(a,2).skill.mult,9620);near(calc(a,2).stats.pen,100);
});
test('层数受上限限制，心相切换与增幅正确重算',()=>{
 const s=mixed(),m=s.team[0];m.cube='跳房子游戏';
 const init=calc(s).stats.ult;
 conditional(m,'击败敌人',true,27);
 near(calc(s).stats.ult-init,16);
 m.amp=5;
 near(calc(s).stats.ult-init,4*parseFloat(data.psychubes[m.cube].desc[4].match(/[\d.]+%/)[0]));
 m.cube='明日亦然';assert.ok(!calc(s).effects.some(e=>e.name==='击败敌人'));
 m.cube='跳房子游戏';assert.ok(calc(s).effects.some(e=>e.name==='击败敌人'));
});
test('手动增益按目标、出手类型、塑造、装备和站位限定生效',()=>{
 const s=mixed(),a=s.team[2],before=calc(s),other=calc(s,1);
 const buff={group:'body',name:'加成',values:{dmg:7},target:'target',filter:'ult',on:true,stacks:3};
 a.added=[buff];near(calc(s).stats.dmg-before.stats.dmg,21);near(calc(s,1).expected,other.expected);
 buff.target='id/十四行诗';[s.team[1],s.team[0]]=[s.team[0],s.team[1]];
 near(calc(s,1).stats.dmg-before.stats.dmg,21);
 buff.filter='mental';near(calc(s,1).expected,before.expected);
 buff.filter='real';buff.group='portrait';buff.level=3;near(calc(s,1).expected,before.expected);
 a.portrait=3;near(calc(s,1).stats.dmg-before.stats.dmg,21);
 a.off=['塑造·3'];near(calc(s,1).expected,before.expected);
 buff.group='cube';buff.cube=a.cube;near(calc(s,1).stats.dmg-before.stats.dmg,21);
 a.cube='跳房子游戏';near(calc(s,1).expected,before.expected);
});
test('心相叠层跟随成员，初版关闭状态依旧生效',()=>{
 const s=preset(0),a=s.team[2],base=calc(s);
 a.off=['心相·食梦者之梦 · 满层'];
 near(base.stats.cd-calc(s).stats.cd,16);
 conditional(a,'受到伤害',true,1);
 near(base.stats.cd-calc(s).stats.cd,12);
 const b=preset(1);const controls=E.controls(b);
 assert.deepEqual(controls.filter(c=>c.key==='spent').map(c=>c.owner),[0,1]);
});
test('本源、追加与普通伤害分开处理，独立叠层不得重复计算',()=>{
 const s=mixed(),m=s.team[3];
 const a=calc(s,3);near(a.targets[0].pure,a.stats.atk*.4*a.factors.crit);
 conditional(m,'启迪');const b=calc(s,3);near(b.expected-a.expected,a.targets[0].pure);
 m.added=[{group:'body',name:'固定追加',values:{flat:500},target:'self',filter:'any',on:true,stacks:2}];
 for(const k of ['normal','expected','critical'])near(calc(s,3)[k]-b[k],1000);
});
test('所有条件词条、塑造、档位和增幅均可解析并安全计入',()=>{
 const s=mixed();
 function check(m){
  s.team[0]=m;
  const seen=new Set();
  for(const r of E.rules(m)){
   assert.ok(!seen.has(r.id),m.id+' · '+r.id);seen.add(r.id);
   m.conditions[r.id]={rank:r.tiers,stacks:r.max,on:true};
  }
  for(const row of E.rules(m))for(const [k,n] of Object.entries(row.values)){
   assert.ok(Object.hasOwn(E.labels,k)&&Number.isFinite(n),m.id+' · '+row.id+' · '+k);
  }
  assert.ok(Number.isFinite(calc(s).expected),m.id+' / '+m.cube);
 }
 for(const id of Object.keys(data.chars))for(const portrait of [0,5]){
  const m=member(id);m.portrait=portrait;m.rank=3;check(m);
 }
 for(const cube of Object.values(data.psychubes).filter(E.equippable)){
  for(let amp=1;amp<=Math.max(1,cube.desc.length);amp++)check({...member('十四行诗'),cube:cube.id,amp});
 }
});
test('防御转本源使用增益后的防御并跟随技能阶次和塑造',()=>{
 const s=mixed();s.team[0]=member('新巴别塔');s.team[1]=member('尼克·波顿');
 const m=s.team[0];choose(s,0,'旧观念');
 const base=calc(s).stats.def;near(calc(s).targets[0].pure,base*.8);
 conditional(s.team[1],'单体增强 · 现实防御',true,1,3);
 conditional(m,'护主本能',true,5);m.rank=3;m.portrait=2;
 near(calc(s).targets[0].pure,base*1.6*2.5);
 m.off=['塑造·2'];near(calc(s).targets[0].pure,base*1.6*2);
 m.override={mult:200,targets:1,damage:'现实'};near(calc(s).targets[0].pure,0);
});
test('勘破分开计算基础值与层数，关闭高塑后回退',()=>{
 const s=mixed(),m=s.team[1]=member('阿尔古斯'),initial=calc(s);
 conditional(m,'勘破',true,4);
 near(calc(s).stats.dmg-initial.stats.dmg,23);
 m.portrait=4;near(calc(s).stats.cd-initial.stats.cd,37);
 m.off=['塑造·4'];near(calc(s).stats.cd-initial.stats.cd,30);
});
test('热忱之歌只加主目标，阶次和塑造改变倍率',()=>{
 const s=mixed(),m=s.team[1]=member('维拉');s.enemy.count=2;
 s.team[0]=member('马库斯');s.team[0].skill='s2';m.portrait=4;
 const before=calc(s);conditional(m,'热忱之歌·主目标追加',true,1,3);
 const after=calc(s);near(after.targets[0].mult-before.targets[0].mult,260);
 near(after.targets[1].expected,before.targets[1].expected);
});
test('同乘按宽檐帽自身面板转赠，切目标不残留',()=>{
 const s=mixed(),m=s.team[1]=member('宽檐帽');
 m.portrait=5;m.personal.atkPct=20;
 const before=calc(s),source=calc(s,1);
 conditional(m,'同乘·额外行动');near(calc(s).stats.atk-before.stats.atk,source.stats.atk*.08);
 s.buffTarget=2;near(calc(s).expected,before.expected);
});
test('条件穿透不重复，技能阶次与穿透塑造自动取值',()=>{
 const s=mixed();conditional(s.team[0],'仪式·持有增益');near(calc(s).stats.pen,8);
 const m=s.team[0]=member('马库斯');m.skill='s1';near(calc(s).stats.pen,0);
 m.rank=3;near(calc(s).stats.pen,30);
 const a=s.team[0]=member('爱宠');a.portrait=5;near(calc(s).stats.pen,50);
});
test('实用主义与领袖影响分别改变自身和克制队友的系数',()=>{
 const s=mixed(),m=s.team[1]=member('露西');m.portrait=2;
 conditional(m,'实用主义');conditional(m,'领袖影响');
 near(calc(s,1).factors.afflatus,1.5);near(calc(s).factors.afflatus,1);
 s.enemy.afflatus='兽';near(calc(s).factors.afflatus,1.5);
});
test('镜头注脚跟随增幅，收到请回答的双满开关一次计足六层',()=>{
 const s=mixed(),m=s.team[0]=member('新巴别塔');
 m.cube='镜头注脚';const base=calc(s).stats.def;
 conditional(m,'岩灵感·现实防御');near(calc(s).stats.def,base*1.18);
 m.amp=5;const bonus=Number(data.psychubes[m.cube].desc[4].match(/现实防御提升(\d+)%/)[1]);
 near(calc(s).stats.def,base*(1+bonus/100));
 m.cube='收到请回答';m.amp=1;const before=calc(s);
 conditional(m,'双满额外加成·计六层');near(calc(s).stats.cd-before.stats.cd,24);
 conditional(m,'额外行动·单体攻击',true,6);conditional(m,'额外行动·单体增强',true,6);
 near(calc(s).stats.cd-before.stats.cd,24);near(calc(s).stats.crit-before.stats.crit,12);
});
const T=require('./events.js');
function unlock(m,stacks=4,rank=1){m.conditions[T.dreamKey]={on:true,stacks,rank}}
test('追击按独立次数计入，常规出手为零也能单独结算',()=>{
 const s=mixed(),m=s.team[0]=member('红弩箭'),initial=calc(s);
 conditional(m,'侧风起飞 · 暴击追击',true,1,2);
 const one=calc(s),hit=one.expected-initial.expected;
 assert.ok(hit>0);
 conditional(m,'侧风起飞 · 暴击追击',true,4,2);
 const four=calc(s);near(E.repeated(four,3),3*initial.expected+4*hit);
 near(E.repeated(four,0),4*hit);near(four.additions[0].expected,4*hit);
});
test('37 的补充算式独立结算，三阶狂想提升追击和普通咒语',()=>{
 const s=mixed(),m=s.team[0]=member('37');conditional(m,'补充算式');
 const base=calc(s);unlock(m,3);const after=calc(s);
 near(after.targets[0].expected,2*base.targets[0].expected);
 near(after.additions[0].expected,2.5*base.additions[0].expected);
 m.conditions[T.dreamKey].on=false;near(calc(s).expected,base.expected);
});
test('酒浆按概率求期望，四塑可手选四层',()=>{
 const s=mixed(),m=s.team[0]=member('曲娘');
 const portion=rank=>{conditional(m,'更尽一杯 · 随机酒浆',true,1,rank);return calc(s).additions[0].expected};
 near(portion(1),2.2*portion(2));m.portrait=4;near(portion(1),3.15*portion(2));near(portion(5),4*portion(2));
});
test('回合推进不改变原方案，数据迭代和羽刃只结转一次',()=>{
 const s=mixed(),lucy=s.team[0]=member('露西'),cheng=s.team[1]=member('程和光');
 lucy.portrait=3;cheng.skill='s1';cheng.rank=2;
 conditional(lucy,'本回合敌方退场',true,2);conditional(cheng,'戮力同心 · 断金',true,3);
 const input=JSON.stringify(s),next=E.nextRound(s,[0,1,0,0]).state;
 assert.equal(JSON.stringify(s),input);assert.equal(calc(next,1).additions.length,0);
 const stacks=(state,i,name)=>E.rules(state.team[i]).find(a=>a.name===name&&a.on).stacks;
 assert.equal(stacks(next,0,'数据迭代'),4);assert.equal(stacks(next,1,'羽刃'),5);
 assert.equal(stacks(E.nextRound(next,[0,0,0,0]).state,1,'羽刃'),5);
});
test('回合推进按单体与群体仪式结转，梅兰妮获得两层计划',()=>{
 const s=preset(2);Object.assign(s.params,{mono:0,chorus:0,plan:0});
 const next=E.nextRound(s,[0,1,1,0]).state;
 assert.equal(next.params.mono,5);assert.equal(next.params.chorus,5);assert.equal(next.params.plan,2);
});
test('所有狂想分支逐阶检查，追击可单独开启，回合可推进',()=>{
 const s=mixed();
 for(const [id,branches] of Object.entries(require('./euphoria.json'))){
  for(let branch=1;branch<=branches.length;branch++)for(let tier=1;tier<=4;tier++){
   const m=s.team[0]=member(id);m.rank=3;m.portrait=5;unlock(m,tier,branch);
   assert.equal(T.dream(m).branch.name,branches[branch-1].name);
   const keys=new Set();
   for(const row of E.rules(m)){
    assert(!keys.has(row.id),id+row.id);keys.add(row.id);
    if(row.level)assert.ok(row.level<=tier);
    m.conditions[row.id]={on:true,stacks:row.max,rank:row.tiers};
   }
   for(const skill of options(m)){
    m.skill=skill.id;const r=calc(s);
    assert.ok([r.expected,r.normal,r.critical,...r.additions.map(a=>a.expected)].every(Number.isFinite),id+' '+skill.name);
   }
   E.nextRound(s,[1,1,1,1]);
  }
 }
});
test('专属狂想塑造逐阶覆盖原倍率，关闭塑造或切分支可回退',()=>{
 const s=mixed();
 function use(id,branch=1){
  const m=s.team[0]=member(id);m.portrait=5;unlock(m,4,branch);return m;
 }
 function ratio(skill,rank=1){
  Object.assign(s.team[0],{skill,rank});return calc(s).skill.mult;
 }
 const math=use('37');near(ratio('s1',3),750);near(calc(s).stats.pureAtk,250);
 near(ratio('s2',2),240);math.off=['塑造·3'];near(ratio('s1'),280);
 const star=use('星锑',2);near(ratio('s1'),560);near(ratio('s2'),420);near(ratio('s0'),990);
 star.off=['塑造·2'];near(ratio('s1'),400);unlock(star,4,1);near(ratio('s1'),200);star.off=[];near(ratio('s1'),220);
 use('伽菈波那',2);near(ratio('s0'),1800);near(ratio('s1'),1050);near(ratio('s2'),825);
 conditional(s.team[0],'术具耗能等级',true,3);near(ratio('s0'),2340);
 use('伊索尔德');near(ratio('s1',3),400);conditional(s.team[0],'意愿的自由',true,1,3);
 near(calc(s).stats.mentalShred,25);
 use('未锈铠');near(ratio('s0'),1690);near(ratio('s1',2),670);
 use('牙仙');near(ratio('s0'),600);near(ratio('s1',2),280);
});
test('指定随机目标只调整落点，目标分布总和等于队伍中的个人贡献',()=>{
 const s=preset();s.enemy.count=3;
 const before=calc(s);s.team[0].focus=3;const after=calc(s);
 near(after.expected,before.expected);assert.ok(after.targets[2].expected>after.targets[0].expected);
 const m=s.team[0]=member('格林杜尔');conditional(m,'勇士尘酿鹰 · 独立追击',true,3);
 const row=E.rules(m).find(x=>x.event?.random);m.conditions[row.id].focus=3;
 const x=calc(s),hits=x.additions[0].distribution;
 near(hits[1],0);near(hits[2],hits[0]);assert.ok(hits[2]>0);
 near(E.perEnemy(x,3).reduce((a,b)=>a+b),E.repeated(x,3));
});
test('旧版中毒和鹰追击与新开关并存时，仅计独立事件',()=>{
 for(const [id,old,now] of [['苏芙比','中毒结算次数','中毒 · 回合末'],['坎吉拉','中毒结算次数','中毒 · 回合末'],['格林杜尔','无影猎手·勇士尘酿鹰追击','勇士尘酿鹰 · 独立追击']]){
  const s=mixed(),m=s.team[0]=member(id);conditional(m,now,true,2);
  const once=calc(s);m.conditions['本体·'+old]={on:true,stacks:8};
  near(calc(s).expected,once.expected);T.migrate(m);near(calc(s).expected,once.expected);
  assert.equal(calc(s).additions.length,1);
 }
});
test('同名追击替代主出手，只算用户选定的总次数',()=>{
 const s=mixed(),m=s.team[0]=member('阿尔古斯');m.skill='s4';
 const one=calc(s).expected;
 conditional(m,'落葬枪声 · 追击',true,3);
 const x=calc(s);assert.ok(x.replacesMain);near(x.expected,one*3);near(E.repeated(x,2),one*3);
});
test('倒计时独立管理本体、心相、预设、自定义与跨回合追击',()=>{
 const s=preset(),m=s.team[0];conditional(m,'地母加护 · 地母之口',true,2);
 m.added=[{name:'测试',group:'body',on:true,target:'self',filter:'any',values:{dmg:12},stacks:1,turns:1}];
 m.timers={'本体·地母加护 · 地母之口':2,'角色·暖意':1,'心相·心音墓志铭 · 受击':1};
 const next=E.nextRound(s,[1,0,0,0]).state;
 assert.equal(calc(next).additions[0].count,2);assert.equal(next.team[0].added[0].on,false);
 assert.ok(next.team[0].off.includes('角色·暖意'));assert.ok(next.team[0].off.includes('心相·心音墓志铭 · 受击'));
 assert.equal(calc(E.nextRound(next,[1,0,0,0]).state).additions.length,0);
 assert.equal(m.added[0].turns,1);
});
test('牙仙坏齿只计一次，神经痛仅在限定次数内生效',()=>{
 const s=mixed(),m=s.team[0]=member('牙仙');s.team[2]=member('X');unlock(m);m.portrait=5;
 assert.ok(!E.rules(m).some(r=>r.name==='乳牙收藏家·消耗五颗'));
 conditional(m,'坏齿',true,7);near(calc(s).stats.cd-E.panel(m).cd,94.5);
 conditional(m,'即兴咒语 · 随机命中',true,6);const base=calc(s).additions[0].expected;
 conditional(m,'神经痛');near(calc(s).additions[0].expected,base*(5*1.5+1)/6);
});

test('普通咒语强化不叠加到归谬，互斥占卜不同时结算',()=>{
 const s=mixed(),m=s.team[0]=member('37');unlock(m);
 conditional(m,'归谬 · 洞知咒语');
 const a=calc(s).additions[0].expected;
 conditional(m,'普通咒语强化',false);near(calc(s).additions[0].expected,a);
 const g=member('伽菈波那');unlock(g,4,2);
 conditional(g,'土星占卜');conditional(g,'火星占卜');
 assert.equal(E.rules(g).filter(r=>r.excludes&&r.on).length,1);
});
test('固定阶次的术具、即兴与特殊技能不因其他卡切阶消失',()=>{
 for(const [id,name] of [['赫多涅','金镞所向'],['双生舞伶','聚合射线'],['鹭鸶剪','即兴咒语'],['无名者','纤弱者的自毁']]){
  const m=member(id);m.rank=3;
  const item=options(m).find(x=>x.name===name);
  assert.equal(item.max,1);assert.equal(item.rank,1);
  if(id==='无名者')assert.equal(item.kind,'ult');
 }
});
test('鬃毛沙砾按目标独立处理倍率、暴击和溢出转化',()=>{
 const s=mixed(),m=s.team[0]=member('鬃毛沙砾');s.enemy.count=2;m.portrait=5;
 const x=calc(s),[a,b]=x.targets;
 near(a.mult,550);near(b.mult,300);near(a.hit,1);near(b.hit,x.stats.crit/100);
 near(a.critical/a.normal,(x.stats.cd+x.stats.crit)/100);near(b.critical/b.normal,x.stats.cd/100);
 unlock(m,4,2);conditional(m,'脉络点 · 主目标追加',true,3);
 const y=calc(s);near(y.targets[0].hit,y.targets[1].hit);near(y.targets[0].mult-y.targets[1].mult,4400);
});
test('黏土加成对主副目标各自只计一次，覆盖倍率后去掉附加段',()=>{
 const s=mixed(),m=s.team[0]=member('波泽蒂');s.enemy.count=3;m.portrait=4;
 const base=calc(s);conditional(m,'仪式消耗黏土',true,3);
 const x=calc(s);near(x.stats.ult-base.stats.ult,24);
 near(x.targets[0].mult,1680);near(x.targets[1].mult,1440);
 m.override={mult:210,targets:2,damage:'现实'};near(calc(s).skill.mult,210);
});
test('移情伤害使用生命上限与塑造，致命小调使用攻击与阶次',()=>{
 const s=mixed(),m=s.team[0]=member('卡卡尼亚');m.portrait=5;
 conditional(m,'移情 · 附加本源',true,1,2);
 let x=calc(s);near(x.targets[0].pure,x.stats.hp*.3*.5*13);
 m.skill='s1';m.rank=2;x=calc(s);near(x.targets[0].pure,x.stats.hp*.3*.5*3.1);
 const d=s.team[0]=member('邓肯先生');d.skill='s1';d.portrait=1;d.rank=3;
 conditional(d,'致命小调 · 目标生命低于 50%');x=calc(s);near(x.targets[0].pure,x.stats.atk*2.5);
});
test('行动区合计倍率封顶，灵犀与引擎随塑造和阶次变化',()=>{
 const s=mixed(),m=s.team[0]=member('环状水星');m.skill='s1';
 conditional(m,'行动区 · 二阶咒语',true,4);conditional(m,'行动区 · 三阶咒语',true,4);near(calc(s).skill.mult,410);
 const r=s.team[0]=member('小瑞安侬');r.skill='s4';r.portrait=5;
 conditional(r,'灵犀 · 黑莓唤回术',true,10);near(calc(s).skill.mult,10000);near(calc(s).factors.afflatus,1.3);
 const a=s.team[0]=member('狩勋女巫红弩箭');a.skill='s1';a.rank=3;a.portrait=2;
 conditional(a,'雷鸣引擎或极限速度',true,1,2);near(calc(s).skill.mult,4500);
 const h=s.team[0]=member('小春雀儿');h.skill='s1';h.rank=2;h.portrait=2;
 conditional(h,'往日怀表 · 削弱、异常或控制');near(calc(s).skill.mult,330);
});
test('生命段与随机段分开列出，次数为零时只保留独立追加',()=>{
 const s=preset();s.enemy.count=3;conditional(s.team[0],'地母加护 · 地母之口',true,2);
 const x=calc(s);assert.ok(E.parts(x).some(t=>t.key==='random'&&t.value>0));
 for(const n of [0,1,3])near(E.parts(x,n).reduce((sum,t)=>sum+t.value,0),E.repeated(x,n));
 near(E.parts(x,0).reduce((sum,t)=>sum+t.value,0),x.additions[0].expected);
});
test('多技能塑造、部分阶次、主副目标倍率各结算一次',()=>{
 const m=member('卡珊德拉');m.portrait=3;m.rank=2;
 assert.deepEqual(options(m).map(x=>x.mult),[1250,225,360,300]);
 m.off=['塑造·1'];assert.deepEqual(options(m).map(x=>x.mult),[1250,180,225,300]);
 const s=mixed();s.enemy.count=2;s.team[0]=member('伊戈尔');s.team[0].portrait=5;
 assert.deepEqual(calc(s).targets.map(x=>x.mult),[2400,1200]);
});
test('心相高档独立开启即可生效，同时开低档不重复',()=>{
 const s=mixed(),m=s.team[0];
 for(const [id,low,high,key,n] of [
  ['行进的步音','至少两种特殊状态','特殊状态与力场·额外加成','incant',12],
  ['以饰真相','目标生命低于50%','低于30%额外加成','dmg',40]]){
  m.cube=id;const before=calc(s).stats[key];
  conditional(m,high);near(calc(s).stats[key]-before,n);
  conditional(m,low);near(calc(s).stats[key]-before,n);
 }
});
test('女佣看见了两项加成只增加独立中毒，不增加主动段',()=>{
 const s=mixed(),m=s.team[0]=member('苏芙比');m.cube='女佣看见了';
 conditional(m,'中毒 · 回合末');
 const poison=x=>E.parts(x,1).find(p=>p.name==='中毒 · 回合末').value;
 const before=calc(s);
 conditional(m,'术阵·仅中毒');conditional(m,'自身中毒额外加成');
 const after=calc(s);near(after.stats.genesis,before.stats.genesis);
 near(poison(after),1.08*poison(before));assert.equal(after.ignored.length,2);
});
test('主动攻击不吃额外行动加成，手选反击或追击时只加一次',()=>{
 const s=mixed(),m=s.team[0];m.cube='沉默与向往';
 const start=calc(s);conditional(m,'额外行动');
 near(calc(s).expected,start.expected);
 for(const action of ['counter','chase','extra']){
  m.action=action;const v=calc(s);near(v.stats.dmg-start.stats.dmg,12);near(v.stats.genesis-start.stats.genesis,10);
 }
});
test('帕米埃强权按阶次加本源，仪式改用塑造段',()=>{
 const s=mixed(),m=s.team[0]=member('帕米埃');choose(s,0,'强权');
 for(const rank of [1,2,3]){m.rank=rank;near(calc(s).stats.pureAtk,(rank-1)*50)}
 m.skill='s0';m.portrait=5;near(calc(s).stats.pureAtk,210);
});
test('最后的投掷按出手前激情结算，虚构集沿用独立激情',()=>{
 const s=mixed(),m=s.team[0];m.cube='最后的投掷';
 assert.ok(E.controls(s).some(x=>x.key==='throwPassion'));
 const before=calc(s);s.params.throwPassion=2;near(before.stats.ult-calc(s).stats.ult,3.6);
 s.team[0]=member('虚构集');s.team[0].cube=m.cube;
 assert.ok(!E.controls(s).some(x=>x.key==='throwPassion'));
});
test('满增益方案遍历全角色，狂想四阶，独立追击不自动开启',()=>{
 const T=require('./events'),s=E.fullPreset();
 for(const id of Object.keys(data.chars)){
  const m=E.fullMember(member(id)),d=T.dream(m);
  assert.equal(d.stage,d.branch?4:0,id);
  assert.equal(m.portrait,0);assert.equal(m.amp,1);
  for(const r of E.rules(m)){
   if(r.event){assert.equal(r.on,false,id+' '+r.name);continue}
   if(r.on&&r.max!==99&&r.max!==999)assert.equal(r.stacks,r.max,id+' '+r.name);
   if(r.on&&!r.byRank)assert.equal(r.rank,r.tiers,id+' '+r.name);
   if(r.on&&r.excludes)assert.ok(!E.rules(m).find(o=>o.id===r.excludes).on);
  }
  s.team=[m,...preset().team.filter(x=>x.id!==id).slice(0,3)];
  assert.ok(Number.isFinite(calc(s).expected),id);
 }
});
test('满增益保留用户选择，禁用或降档后不自动补回',()=>{
 const m=E.fullMember(member('柏林以东'));m.cube='跳房子游戏';
 const read=name=>E.rules(m).find(r=>r.name===name);
 assert.equal(read('击败敌人').stacks,4);assert.equal(read('注意墙外').rank,3);
 conditional(m,'击败敌人',true,2);conditional(m,'注意墙外',false,1,1);
 assert.equal(read('击败敌人').stacks,2);assert.equal(read('注意墙外').on,false);
 const T=require('./events'),x=E.fullMember(member('红弩箭'));
 x.conditions[T.dreamKey]={on:false,rank:2,stacks:2};assert.equal(T.dream(x).stage,0);
 E.fullMember(x);assert.equal(T.dream(x).stage,4);assert.equal(T.dream(x).branch,T.dream(x).list[1]);
});
test('满增益预设不虚构记录伤害，缺少敌人的加成受实际目标数限制',()=>{
 const s=E.fullPreset();assert.equal(s.params.record,0);assert.equal(s.params.warm,15);
 assert.equal(s.params.loss,80);assert.equal(s.params.hits,16);
 s.team=mixed().team;s.team[0]=E.fullMember(member('曲娘'));
 for(const count of [1,2,3]){
  s.enemy.count=count;near(calc(s).targets[0].mult,350+(3-count)*100);
 }
});
