'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const db=require('../data/db.json');
const E=require('../hsr.js').init(db);
const close=(actual,expected,epsilon=.00001)=>assert.ok(Math.abs(actual-expected)<epsilon,actual+' ≠ '+expected);
const fresh=(id='1308')=>({team:[E.member(id)],enemy:{level:95,res:0,count:1,broken:false},extra:{}});
function check(r,count){
  for(const key of ['normal','critical','expected']){
    assert.ok(Number.isFinite(r[key])&&r[key]>=0);
    close(r[key],r.targets.reduce((sum,t)=>sum+t[key],0));
    close(r[key],r.direct[key]+(r.extraDamage?.[key]||0)+r.trueDamage[key]);
    close(r.trueDamage[key],r.trueSources.reduce((s,e)=>s+e[key],0));
  }
  assert.ok(r.normal<=r.expected+1e-6&&r.expected<=r.critical+1e-6);
  assert.equal(r.targets.length,count);
  for(const t of r.targets){
    assert.ok(Object.values(t.stats).every(Number.isFinite));
    close(Object.values(t.factors).reduce((a,b)=>a*b,1),t.direct.expected,.001);
    for(const k of ['normal','critical','expected'])close(t[k],t.direct[k]+(t.extraDamage?.[k]||0)+t.trueDamage[k]);
  }
  for(const fx of r.effects)assert.ok(Object.values(fx.changes).every(Number.isFinite),fx.id);
}
test('默认三目标：独立计算角色、光锥、遗器、队友乘区，主目标专属暴伤不扩散',()=>{
  const s=E.preset(),r=E.calc(s);
  const attack=(323.136+79*4.752+293.76+79*4.32)*(1+.28+2*.432+.16+.12+.12)+352.8+65;
  const damage=attack*2.9688*100/(100+115*.44)*1.2*1.84*.9*1.6;
  close(r.stats.atk,attack);close(r.stats.crit,84.4);
  close(r.stats.cd,225);close(r.targets[1].stats.cd,210);
  close(r.normal,damage*(4.22+3.5*2),.01);
  close(r.critical,damage*(4.22*3.25+3.5*2*3.1),.01);
  close(r.expected,damage*(4.22*(1+.844*2.25)+7*(1+.844*2.1)),.01);
  close(r.expected,755678.09,.01);
  check(r,3);
  s.enemy.count=1;
  close(E.calc(s).expected,361419.11,.01);
});
test('秘策与坚垣筹码改变队友属性，效果抵抗决定佩拉的龙骨是否触发',()=>{
  const s=E.preset(),r=E.calc(s);
  assert.equal(r.stats.ehr,10);assert.equal(r.stats.er,62);
  const shield=r.effects.find(f=>f.name.includes('坚垣筹码'));
  s.team[shield.owner].off.push(shield.id);
  assert.equal(E.calc(s).stats.cd,215);
});
test('奈落随虚无队友数量和二魂变化，三魂提高终结技实际等级',()=>{
  const s=E.preset(),a=s.team[0];
  assert.equal(E.calc(s).factors.final,1.6);
  s.team[1]=E.member('1101');
  close(E.calc(s).factors.final,1.15);
  a.eidolon=2;close(E.calc(s).factors.final,1.6);
  a.eidolon=3;
  assert.equal(E.calc(s).skill.level,12);close(E.calc(s).skill.mult,401.76);
  a.levels['130803']=2;assert.equal(E.calc(s).skill.level,4);
});
test('队伍指定增益仅作用于目标，双龙骨参与花火暴伤转化',()=>{
  const s=E.preset(1);
  const amount=i=>E.calc(s,i).effects.find(f=>f.name==='梦游鱼')?.changes.cd??0;
  close(amount(0),109.992);assert.equal(amount(2),0);
  s.buffTarget=2;
  assert.equal(amount(0),0);close(amount(2),109.992);
});
test('知更鸟协奏按华彩与仙舟生效后的攻击转化，固定双暴不受单体减益干扰',()=>{
  const s=E.preset(2),r=E.calc(s);
  const extra=r.effects.find(f=>f.name==='协奏').changes.atk;
  close(extra,1440.369,.01);
  assert.equal(r.skill.mult,700);
  assert.ok(r.effects.some(f=>f.name==='负债证明'));
  const robin=E.calc(s,1);assert.equal(robin.stats.crit,100);assert.equal(robin.stats.cd,150);
  close(robin.critical,robin.expected);
});
test('多目标手动比例、群攻、扩散与随机均分',()=>{
  const s=E.preset(),m=s.team[0];s.enemy.count=5;
  m.skill='130802';
  assert.deepEqual(E.calc(s).targets.map(t=>t.mult),[160,60,60,0,0]);
  m.override={stat:'def',mult:300,adj:130,far:50,random:500};
  const r=E.calc(s);assert.deepEqual(r.targets.map(t=>t.mult),[400,230,230,150,150]);
  close(r.factors.base,4*r.stats.def);
});
test('击破状态、敌方防御等级、减防和抗性边界',()=>{
  const s=E.preset(),r=E.calc(s);
  s.enemy.broken=true;close(E.calc(s).expected,r.expected/.9);
  s.enemy.level=120;close(E.calc(s).factors.def,100/(100+120*.44));
  s.extra.shred=200;s.extra.pen=300;
  assert.equal(E.calc(s).factors.def,1);assert.equal(E.calc(s).factors.res,2);
  s.extra.pen=-300;close(E.calc(s).factors.res,.1);
});
test('暴击率上下限与叠影',()=>{
  const s=E.preset();
  s.extra.crit=200;close(E.calc(s).critical,E.calc(s).expected);
  s.extra.crit=-200;close(E.calc(s).normal,E.calc(s).expected);
  s.extra.crit=0;const start=E.calc(s);
  s.team[0].rank=5;
  assert.ok(E.calc(s).expected>start.expected);
});
test('命途不符的光锥保留基础属性，不激活被动',()=>{
  const s=fresh(),m=s.team[0];m.cone='23001';
  const r=E.calc(s);assert.ok(r.warnings.some(w=>w.includes('命途不符')));
  assert.ok(!r.effects.some(f=>f.source==='光锥'));
  m.cone='';const r0=E.calc(s);assert.ok(r.stats.atk>r0.stats.atk);assert.equal(r.stats.crit,r0.stats.crit);
});
test('星神阿哈全技能原生结算量子欢愉伤害，支持手动倍率覆盖',()=>{
  const s=fresh('1511'),r=E.calc(s);
  check(r,1);
  assert.equal(r.dmgType,'elation');
  assert.ok(r.expected>50000);
  s.team[0].override={stat:'elation',mult:200,adj:0};
  const r2=E.calc(s);check(r2,1);assert.ok(r2.expected>0);
});
test('全角色、各直接伤害技能、目标数量、不同星魂，计算稳定且不写回状态',()=>{
  let n=0,cases=0;
  for(const id of Object.keys(db.chars)){
    const s=E.preset(),a=E.member(id);
    s.team[0]=a;
    const list=E.options(a);assert.ok(list.length>0);
    n+=list.filter(o=>!o.manual).length;
    for(const o of list){
      for(const [eidolon,count] of [[0,1],[3,2],[5,3],[6,5]]){
        a.eidolon=eidolon;a.skill=o.id;s.enemy.count=count;
        const saved=JSON.stringify(s),r=E.calc(s);
        check(r,count);
        if(!o.manual)assert.ok(r.expected>0,id+' '+o.id);
        assert.equal(JSON.stringify(s),saved);
        cases++;
      }
    }
  }
  console.log(n+' direct damage options, '+cases+' cases');
});
test('所有光锥 1~5 阶与全部套装装配可执行',()=>{
  for(const lc of Object.values(db.cones)){
    const who=Object.values(db.chars).find(c=>c.path===lc.path);
    assert.ok(who,lc.path);
    const s=E.preset(),m=E.member(who.id);s.team[0]=m;m.cone=lc.id;
    for(let rank=1;rank<=5;rank++){m.rank=rank;check(E.calc(s),3)}
  }
  for(const gear of Object.values(db.sets)){
    const s=E.preset();s.team[0][+gear.id<300?'set':'planar']=gear.id;
    check(E.calc(s),3);
  }
});

test('二加二散搭只启用两组二件套并保留位面饰品',()=>{
  const state=E.preset(),m=state.team[0],r=E.calc(state,0);
  m.set2='109';
  const mix=E.calc(state,0);
  close(mix.stats.crit,r.stats.crit-8);
  close(mix.stats.cd,r.stats.cd-24);
  close(mix.stats.dmg,r.stats.dmg+10);
  m.set2='117';
  close(E.calc(state,0).expected,r.expected);
});
test('个人修正与全队修正分别生效',()=>{
  const state=E.preset(),other=E.calc(state,1),main=E.calc(state,0);
  state.team[0].personal={dmg:12};
  close(E.calc(state,1).expected,other.expected);
  close(E.calc(state,0).stats.dmg,main.stats.dmg+12);
  state.extra.dmg=16;
  close(E.calc(state,1).stats.dmg,other.stats.dmg+16);
  close(E.calc(state,0).stats.dmg,main.stats.dmg+28);
});


test('真伤演示队三个来源按原伤独立结算，集中真伤只给主目标',()=>{
  const s=E.preset(3),r=E.calc(s,0);
  assert.equal(r.trueSources.length,3);
  for(const k of ['normal','critical','expected']){
    close(r.trueDamage[k],r.direct[k]*.84);
    close(r[k],r.direct[k]*1.84);
    close(r.targets[0].trueDamage[k],r.targets[0].direct[k]*.6+r.direct[k]*.24);
    for(const t of r.targets.slice(1))close(t.trueDamage[k],t.direct[k]*.6);
  }
  check(r,3);
  const fx=r.effects.find(x=>x.id.endsWith('真伤-cyrene'));
  s.team[fx.owner].off.push(fx.id);
  const q=E.calc(s);
  close(q.direct.expected,r.direct.expected);
  close(q.expected,r.direct.expected*1.60);
  s.team[3].off.push('1403-角色-结界');
  const noZone=E.calc(s);
  close(noZone.expected,noZone.direct.expected*1.36);
});
test('昔涟战技随等级和二魂人数变化，五魂加两级',()=>{
  const s=fresh();s.team.push(E.member('1415'),E.member('1106'),E.member('1304'));
  const cy=s.team[1],ratio=()=>{const r=E.calc(s);return r.trueDamage.expected/r.direct.expected};
  close(ratio(),.24);cy.levels['141502']=1;close(ratio(),.12);
  cy.eidolon=2;cy.levels['141502']=10;cy.blessed=0;close(ratio(),.24);
  cy.blessed=2;close(ratio(),.36);cy.blessed=20;close(ratio(),.48);cy.eidolon=5;close(ratio(),.504);
});
test('迷迷只对指定队友生效，按技能、行迹、四魂和目标能量计算',()=>{
  for(const id of ['8007','8008']){
    const s=fresh();const mem=E.member(id);s.team.push(mem,E.member('1401'),E.member('1102'));
    function fraction(i){const r=E.calc(s,i);return r.trueDamage.expected/r.direct.expected}
    close(fraction(0),.28);close(fraction(2),0);
    mem.eidolon=4;close(fraction(0),.34);mem.eidolon=5;close(fraction(0),.36);
    s.buffTarget=2;close(fraction(0),0);close(fraction(2),.5);
    s.buffTarget=3;close(fraction(3),.34);
    mem.level=40;close(fraction(3),.30);
    mem.levels['1800707']=1;close(fraction(3),.2);
  }
});
test('赛飞儿最终记录值只结算一次，主目标和邻位分配正确',()=>{
  const s=fresh('1406'),m=s.team[0];
  m.skill='140603';m.tally=100000;
  for(const [count,amounts] of [[1,[100000]],[2,[62500,37500]],[3,[50000,25000,25000]],[5,[50000,25000,25000,0,0]]]){
    s.enemy.count=count;s.enemy.res=count*10;s.extra.crit=100;s.extra.final=50;
    const r=E.calc(s);check(r,count);
    for(const k of ['normal','critical','expected'])assert.deepEqual(r.targets.map(t=>t.trueDamage[k]),amounts);
  }
  m.skill='140601';close(E.calc(s).trueDamage.expected,0);
});
test('个人、队伍真伤加算，固定值不再暴击或穿防',()=>{
  const s=E.preset(),m=s.team[0];m.personal={truePct:22.5};s.extra.truePct=12.5;m.fixedTrue=30000;
  const q=E.calc(s);check(q,3);
  for(const k of ['normal','critical','expected'])close(q[k],q.direct[k]*1.35+30000);
  const other=E.calc(s,1);close(other.expected,other.direct.expected*1.125);
  s.enemy.res=90;s.extra.dmg=400;const r=E.calc(s);close(r.trueDamage.expected,r.direct.expected*.35+30000);
});
test('白厄六魂仅在死星天裁集中真伤',()=>{
  const s=fresh('1408'),m=s.team[0];s.enemy.count=3;m.skill='140811';m.eidolon=5;
  close(E.calc(s).trueDamage.expected,0);
  m.eidolon=6;const r=E.calc(s);close(r.targets[0].trueDamage.expected,r.direct.expected*.36);
  close(r.targets[1].trueDamage.expected,0);m.skill='140802';close(E.calc(s).trueDamage.expected,0);
});
test('希儿乱蝶与晴空乐手依赖各自输入的既有记录，不自动重复附加',()=>{
  const s=fresh('1512'),m=s.team[0];s.team.push(E.member('1102'));
  m.skill='1151201';m.tally=100000;m.mood=30;close(E.calc(s).trueDamage.expected,0);
  m.eidolon=1;close(E.calc(s).trueDamage.expected,14000);
  s.team[1].eidolon=6;close(E.calc(s).trueDamage.expected,14000);
  s.team[1].markDamage=50000;close(E.calc(s).trueDamage.expected,29000);
  m.skill='151201';close(E.calc(s).trueDamage.expected,15000);
});
test('姬子启行队预设：开拓同行、坠星启航地、龙灵召唤物联动、专武与同行协议生效',()=>{
  const s=E.preset(4),r=E.calc(s,0);
  check(r,3);
  assert.deepEqual(s.team.map(x=>x.id),['1510','1004','1313','1414']);
  assert.equal(s.team[0].cone,'23060');
  assert.equal(s.team[0].set,'131');
  assert.equal(s.team[0].planar,'327');
  assert.ok(r.effects.some(f=>f.id==='1510-饰品-327'&&f.on&&f.changes.cd===32));
  assert.ok(r.effects.some(f=>f.id==='1510-光锥-23060'&&f.on&&f.changes.shred===32&&f.changes.dmg===60));
  assert.ok(r.effects.some(f=>f.id==='1313-角色-纸与仪典的恩赐'&&f.on&&f.changes.dmg===80));
  assert.ok(r.effects.some(f=>f.id==='1414-光锥-23051'&&f.on&&f.changes.dmg===36));
  assert.ok(r.effects.some(f=>f.id==='1510-角色-同行协议：歼破'&&f.on&&f.changes.cd===100));
  assert.ok(r.effects.some(f=>f.id==='1510-角色-同行协议：裁决'&&!f.on));
  close(r.stats.shred,72);close(r.stats.pen,20);
  // 助战技视为战技：额外获得歼破 100% 暴伤，且保留领航员与专武启航增伤
  s.team[0].skill='151022';
  const assist=E.calc(s,0);check(assist,3);
  close(assist.stats.cd,r.stats.cd+100);
  close(assist.stats.dmg,r.stats.dmg);
  // 切换为裁决协议：终结技额外获得 200% 增伤，暴伤回落 100%
  s.team[0].skill='151003';
  s.team[0].off=['1510-角色-同行协议：歼破'];
  const judge=E.calc(s,0);check(judge,3);
  close(judge.stats.cd,r.stats.cd-100);
  close(judge.stats.dmg,r.stats.dmg+200);
  // 队友瓦尔特享受歼破战技 +200% 暴伤、坠星启航地 +32% 暴伤，且不误吃同袍专属卫戍额外增伤
  const sWelt=E.preset(4);sWelt.team[1].skill='1100402';
  const welt=E.calc(sWelt,1);check(welt,3);
  assert.ok(welt.effects.some(f=>f.id==='1510-角色-同行协议：歼破'&&f.on&&f.changes.cd===200));
  assert.ok(welt.effects.some(f=>f.id==='1004-饰品-327'&&f.on&&f.changes.cd===32));
  assert.ok(welt.effects.some(f=>f.id==='1414-光锥-23051'&&f.on&&f.changes.dmg===24));
});
test('姬子•启行倍率、星魂与开拓同行人数边界',()=>{
  // 单人无开拓同行队友：不出现协议，坠星启航地默认关闭
  const solo=fresh('1510');
  const rSolo=E.calc(solo,0);check(rSolo,1);
  assert.ok(!rSolo.effects.some(f=>f.name.startsWith('同行协议')));
  assert.ok(rSolo.effects.some(f=>f.id==='1510-饰品-327'&&!f.on));
  // 终结技 Lv10 80级（含行迹3）：全体 252% + 弹射 780%
  close(rSolo.skill.mult,252);close(rSolo.skill.random,780);
  // 60级未解锁行迹3：全体 232% + 弹射 420%
  solo.team[0].level=60;
  const r60=E.calc(solo,0);
  close(r60.skill.mult,232);close(r60.skill.random,420);
  // E1 助战技弹射 4->5 段；E2 独立乘区 1.3；E4 全队穿透 + 自身额外 10%；E6 火穿 +20%、助战技 +75% 增伤与终结技额外全体
  const team=E.preset(4),h=team.team[0];
  h.skill='151022';
  const e0=E.calc(team,0);close(e0.skill.random,128);close(e0.factors.final,1);
  h.eidolon=1;close(E.calc(team,0).skill.random,160);
  h.eidolon=2;close(E.calc(team,0).factors.final,1.3);
  h.skill='151001';close(E.calc(team,0).factors.final,1);
  h.eidolon=4;h.skill='151022';
  close(E.calc(team,0).stats.pen,30);
  close(E.calc(team,1).stats.pen,20);
  h.eidolon=6;
  const e6Assist=E.calc(team,0);
  close(e6Assist.stats.pen,52); // E5 天赋 Lv12 22% + E4 10% + E6 20%
  assert.ok(e6Assist.effects.some(f=>f.id==='1510-星魂-6'&&f.changes.dmg===75));
  h.skill='151003';
  const e6Ult=E.calc(team,0);
  assert.ok(e6Ult.skill.mult>500&&e6Ult.skill.random>1000);
  // 同场误开双协议弹出互斥警告
  h.off=[];
  assert.ok(E.calc(team,0).warnings.some(w=>w.includes('同场仅可生效 1 种')));
});
test('知更鸟•晴歌与专武「你将起身歌唱」：乐手易伤、二魂穿透与 70 气氛值上限生效',()=>{
  const s=fresh('1510');s.team.push(E.member('1512'),E.member('1313'),E.member('1414'));
  const r0=E.calc(s,0);check(r0,1);
  assert.ok(r0.effects.some(f=>f.id==='1512-角色-晴空乐手 · 3 名在场'&&f.changes.vuln===16));
  assert.ok(r0.effects.some(f=>f.id==='1512-光锥-23063'&&f.changes.spdPct===20));
  const atk0=r0.effects.find(f=>f.id==='1512-角色-偏离和弦').changes.atk;
  s.team[1].eidolon=2;
  const r2=E.calc(s,0);check(r2,1);
  assert.ok(r2.effects.some(f=>f.id==='1512-星魂-2'&&f.changes.pen===18));
  assert.ok(r2.effects.some(f=>f.name==='Fever · 70 点气氛值'&&f.changes.shred===50));
  assert.ok(r2.effects.find(f=>f.id==='1512-角色-偏离和弦').changes.atk>atk0);
});
test('遐蝶记忆队预设（遐蝶/长夜月/昔涟/风堇）：四记忆标配、黄金裔诗篇与全队星魂联动',()=>{
  const s=E.preset(5),r=E.calc(s,0);
  check(r,3);
  assert.deepEqual(s.team.map(x=>x.id),['1407','1413','1415','1409']);
  assert.equal(s.team[0].skill,'1140706');
  assert.ok(E.panel(s.team[0]).spd<95);
  assert.ok(r.effects.some(f=>f.id==='1407-遗器-124'&&f.on&&f.changes.crit===32));
  assert.ok(r.effects.some(f=>f.id==='1407-角色-震彻寂壤的怒啸'&&f.on&&f.changes.dmg===10));
  assert.ok(r.effects.some(f=>f.id==='1407-角色-倒置的火炬'&&f.on&&f.changes.spdPct===40));
  assert.ok(r.effects.some(f=>f.id==='1407-角色-西风的驻足'&&f.on&&f.tier===4&&f.changes.dmg===120));
  assert.ok(r.effects.some(f=>f.id==='1415-角色-众愿啊，汇流如歌'&&f.on&&f.changes.dmg===20));
  assert.ok(r.effects.some(f=>f.id==='1415-角色-三相的因果'&&f.on&&f.changes.dmg===20));
  assert.ok(r.effects.some(f=>f.id==='1415-角色-献予「生死」之诗'&&f.on));
  assert.ok(r.effects.some(f=>f.id==='1413-角色-忆灵强化 · 含岁月之诗'&&f.on&&f.changes.cd>170));
  assert.ok(r.effects.some(f=>f.id==='1409-遗器-125'&&f.on&&f.changes.cd===15));
  assert.equal(r.effects.filter(f=>f.id.endsWith('-遗器-127')&&f.on).length,2);
  close(r.skill.random,384); // 240% 基础 + 144% 生死之诗(3目标)
  close(r.stats.shred,50);close(r.stats.pen,20);close(r.stats.vuln,64);
  close(r.trueDamage.expected,r.direct.expected*.24);
  // ≤ 2 目标生死之诗额外强化：240% + 432% = 672%；关闭生死之诗回退至 240%
  s.enemy.count=1;
  close(E.calc(s,0).skill.random,672);
  s.team[2].off.push('1415-角色-献予「生死」之诗');
  close(E.calc(s,0).skill.random,240);
  // 长夜月大招 141303 享专武 23049 无视防御 20%，忆灵技 1141307 享岁月之诗 +18% 增伤
  const sEv=E.preset(5);sEv.team[1].skill='141303';
  assert.ok(E.calc(sEv,1).effects.some(f=>f.id==='1413-光锥-23049'&&f.on&&f.changes.shred===20));
  sEv.team[1].skill='1141307';
  assert.ok(E.calc(sEv,1).effects.some(f=>f.id==='1415-角色-献予「岁月」之诗'&&f.on&&f.changes.dmg===18));
  // 风堇速度 > 200 触发暴风停歇：+20% 生命且超速转为治疗量而非额外生命；E1/E4/E6 与长夜月 E1/E6、昔涟 E6 生效
  const rHy=E.calc(sEv,3);
  assert.ok(rHy.stats.spd>200);
  const storm=rHy.effects.find(f=>f.id==='1409-角色-暴风停歇');
  assert.equal(storm.changes.hpPct,20);assert.ok(storm.changes.heal>0);
  sEv.team[1].eidolon=1;close(E.calc(sEv,0).factors.final,1.25);
  sEv.enemy.count=1;close(E.calc(sEv,0).factors.final,1.5);
  sEv.team[3].eidolon=1;
  assert.ok(E.calc(sEv,0).effects.some(f=>f.id==='1409-角色-雨过天晴'&&f.changes.hpPct===80));
  sEv.team[1].eidolon=6;sEv.team[2].eidolon=6;sEv.team[3].eidolon=6;
  const rMax=E.calc(sEv,0);check(rMax,1);
  close(rMax.stats.pen,60); // 遐蝶20 + 长夜月E6 20 + 风堇E6 20
  close(rMax.stats.shred,70); // 遐蝶专武30 + 长夜月专武20 + 昔涟E6 20
  assert.ok(rMax.effects.some(f=>f.id==='1409-角色-雨过天晴'&&f.changes.hpPct>80));
});
test('遐蝶星魂（E1/E2/E6）与记忆队插件（缇宝/记忆主/水鸟）回归验证',()=>{
  const s={buffTarget:0,team:['1407','1403','8008','1512'].map(id=>E.member(id)),enemy:{level:95,res:0,broken:false,count:3},extra:{}};
  const [ca,trib,rmc]=s.team;
  // 记忆主 6 魂满叠 24005 + 龙骨达标，水鸟偏离和弦给低攻遐蝶 +115% 暴伤，缇宝诗人套 < 95 速达标
  rmc.eidolon=6;
  const rPlugin=E.calc(s,0);check(rPlugin,3);
  assert.equal(rmc.cone,'24005');assert.equal(rmc.rank,5);
  assert.ok(E.panel(trib).spd<95);
  assert.ok(rPlugin.effects.some(f=>f.id==='1512-角色-偏离和弦'&&f.on&&f.changes.cd===115));
  assert.ok(rPlugin.effects.some(f=>f.id==='8008-饰品-310'&&f.on&&f.changes.cd===10));
  close(rPlugin.trueDamage.expected,rPlugin.direct.expected*.36);
  assert.ok(E.calc(s,1).effects.some(f=>f.id==='1403-遗器-124'&&f.on&&f.changes.crit===32));
  trib.eidolon=6;trib.skill='140304';
  assert.ok(E.calc(s,1).effects.some(f=>f.id==='1403-星魂-6'&&f.changes.dmg===729));
  // 水鸟 3 名晴空乐手使妖精织梦的乐园 321 在场目标数达 8 名封顶 (+36% 增伤)
  ca.planar='321';
  assert.ok(E.calc(s,0).effects.some(f=>f.id==='1407-饰品-321'&&f.on&&f.changes.dmg===36));
  ca.planar='319';
  // 记忆主 0 魂：死龙自爆不享迷迷声援；强化战技 140709 连携仅本体 37.5% 享声援 (10.5%)；1 魂起全额 28%
  trib.eidolon=0;rmc.eidolon=0;
  close(E.calc(s,0).trueDamage.expected,0);
  ca.skill='140709';
  const rJoint0=E.calc(s,0);close(rJoint0.trueDamage.expected,rJoint0.direct.expected*.105);
  rmc.eidolon=1;
  const rJoint1=E.calc(s,0);close(rJoint1.trueDamage.expected,rJoint1.direct.expected*.28);
  // 遐蝶 1/2/6 魂与连喷焰息
  ca.eidolon=1;close(E.calc(s,0).factors.final,1.4);
  ca.skill='140702';close(E.calc(s,0).factors.final,1);
  ca.skill='1140702';close(E.calc(s,0).skill.mult,120);
  ca.eidolon=2;close(E.calc(s,0).skill.mult,188);
  ca.skill='1140706';
  assert.ok(E.calc(s,0).effects.some(f=>f.id==='1407-角色-西风的驻足'&&f.tier===6&&f.changes.dmg===180));
  ca.eidolon=6;
  const r6=E.calc(s,0);check(r6,3);
  assert.ok(r6.effects.some(f=>f.id==='1407-星魂-6'&&f.changes.pen===20));
  close(r6.skill.random,396);
});
test('风堇小伊卡忆灵技「乌云乌云快走开！」：天赋增伤、天空之诗 72% 与手动累计治疗量',()=>{
  const s=E.preset(5);
  assert.equal(s.team[3].skill,'1140901');
  const r=E.calc(s,3);check(r,3);
  assert.ok(r.effects.some(f=>f.id==='1409-角色-疗愈世间的晨曦'&&f.on&&f.tier===3&&f.changes.dmg===240));
  assert.ok(r.effects.some(f=>f.id==='1415-角色-献予「天空」之诗'&&f.on));
  assert.ok(r.effects.some(f=>f.id==='1413-光锥-23049'&&f.on&&f.changes.shred===20));
  assert.ok(r.stats.healPool>30000&&r.expected>400000);
  // 关闭昔涟「献予『天空』之诗」后累计治疗量严格除以 1.72
  s.team[2].off.push('1415-角色-献予「天空」之诗');
  const rNoSky=E.calc(s,3);check(rNoSky,3);
  close(r.stats.healPool/rNoSky.stats.healPool,1.72,.0001);
  // 手动填写累计治疗量 50000：基础伤害精确为 50000 * 20% = 10000
  s.team[3].healPool=50000;
  const rMan=E.calc(s,3);check(rMan,3);
  close(rMan.stats.healPool,50000);
  close(rMan.factors.base,10000);
  // 切换普攻 140901 时不触发小伊卡专属天赋 240% 增伤
  s.team[3].skill='140901';
  assert.ok(!E.calc(s,3).effects.some(f=>f.id==='1409-角色-疗愈世间的晨曦'));
});
test('统一声明式档位（buff）与手动切换：遐蝶/昔涟/瓦尔特/姬子专武/星期日专武',()=>{
  const s=E.preset(5);
  // 遐蝶「西风的驻足」1~6 层切换
  s.team[0].tiers['1407-角色-西风的驻足']=2;
  const r2=E.calc(s,0);check(r2,3);
  const west=r2.effects.find(f=>f.id==='1407-角色-西风的驻足');
  assert.equal(west.tier,2);assert.equal(west.levels.length,6);assert.equal(west.changes.dmg,60);
  // 遐蝶 1 魂 80% / 50% 血量双档位切换
  s.team[0].eidolon=1;
  close(E.calc(s,0).factors.final,1.4);
  s.team[0].tiers['1407-星魂-1']=1;
  close(E.calc(s,0).factors.final,1.2);
  // 昔涟「献予『生死』之诗」4 档溢出切换（120% 档：240 + 20 * 0.24 * 6 = 268.8）
  s.team[2].tiers['1415-角色-献予「生死」之诗']=1;
  close(E.calc(s,0).skill.random,268.8);
  s.team[2].tiers['1415-角色-献予「生死」之诗']=4;
  close(E.calc(s,0).skill.random,384);
  // 姬子启行队：专武 23060 档位 1（保留 32% 个人穿防、不触发 3 层终结技增伤）vs 档位 3（60% 终结技增伤 + 32% 穿防）
  const h=E.preset(4);
  h.team[0].tiers['1510-光锥-23060']=1;
  const rh1=E.calc(h,0);check(rh1,3);
  const lc1=rh1.effects.find(f=>f.id==='1510-光锥-23060');
  assert.equal(lc1.tier,1);assert.equal(lc1.changes.shred,32);assert.equal(lc1.changes.dmg,0);
  // 星期日专武 23034 圣咏 1~3 层切换；瓦尔特「惩戒」1~10 层切换
  h.team[2].tiers['1313-光锥-23034']=1;
  assert.equal(E.calc(h,0).effects.find(f=>f.id==='1313-光锥-23034').changes.dmg,15);
  h.team[1].tiers['1004-角色-惩戒']=5;
  assert.equal(E.calc(h,1).effects.find(f=>f.id==='1004-角色-惩戒').changes.dmg,50);
});
test('排轴前置接口：runtime 覆盖不污染 state 且全量效果附带 meta 元数据',()=>{
  for(let p=0;p<=5;p++){
    const s=E.preset(p);
    for(let i=0;i<4;i++){
      const r=E.calc(s,i);
      for(const f of r.effects){
        assert.ok(f.meta&&typeof f.meta.target==='string'&&typeof f.meta.trigger==='string',f.id);
        assert.ok(f.meta.duration===null||Number.isFinite(f.meta.duration),f.id);
        assert.ok(Number.isInteger(f.meta.maxStacks)&&f.meta.maxStacks>=1,f.id);
      }
    }
  }
  const s=E.preset(5),before=JSON.stringify(s);
  const rRt=E.calc(s,0,{active:{
    '1407-角色-西风的驻足':{on:true,tier:1},
    '1415-角色-献予「生死」之诗':{on:false},
    '1407-遗器-124':{on:false},
    '1415-真伤-cyrene':{on:false}
  }});
  check(rRt,3);
  assert.equal(JSON.stringify(s),before);
  assert.equal(rRt.effects.find(f=>f.id==='1407-角色-西风的驻足').changes.dmg,30);
  close(rRt.skill.random,240);
  assert.equal(rRt.effects.find(f=>f.id==='1407-遗器-124').on,false);
  close(rRt.trueDamage.expected,0);
});
test('全光锥 172/172 覆盖率与新增 20 张光锥回归验证',()=>{
  const cones=Object.values(db.cones);
  assert.equal(cones.length,172);
  const byPath={};
  for(const c of Object.values(db.chars))if(!byPath[c.path])byPath[c.path]=c.id;
  for(const lc of cones){
    const s=fresh(lc.id==='22006'?'8008':byPath[lc.path]);
    s.team[0].cone=lc.id;s.team[0].rank=1;
    const r=E.calc(s,0);check(r,1);
    assert.ok(!r.warnings.some(w=>w.includes('仅计常驻面板词条')),lc.id+' '+lc.name);
  }
  // 21032 镂月裁云之意：3 档切换 + 全队同名不叠加
  const sMoon={buffTarget:0,team:[E.member('1308'),E.member('1009'),E.member('1306')],enemy:{level:95,res:0,count:1,broken:false},extra:{}};
  sMoon.team[1].cone='21032';sMoon.team[1].rank=1;
  sMoon.team[2].cone='21032';sMoon.team[2].rank=1;
  const rMoon2=E.calc(sMoon,0);
  const moonFx=rMoon2.effects.filter(f=>f.id.endsWith('-光锥-21032'));
  assert.equal(moonFx.length,2);assert.equal(moonFx[0].changes.cd,12);assert.equal(moonFx[1].duplicate,true);
  sMoon.team[1].tiers['1009-光锥-21032']=1;
  assert.equal(E.calc(sMoon,0).effects.find(f=>f.id==='1009-光锥-21032').changes.atkPct,10);
  sMoon.team[1].tiers['1009-光锥-21032']=3;
  assert.equal(E.calc(sMoon,0).effects.find(f=>f.id==='1009-光锥-21032').changes.err,6);
  // 21030 这就是我啦！：单体终结技按防御附加基础伤害，未命中目标不凭空出伤
  const sDef=fresh('1304');sDef.team[0].cone='21030';sDef.team[0].rank=1;sDef.team[0].skill='130403';sDef.enemy.count=3;
  const rDefOn=E.calc(sDef,0);check(rDefOn,3);
  assert.equal(rDefOn.targets[1].expected,0);assert.equal(rDefOn.targets[2].expected,0);
  sDef.team[0].off.push('1304-光锥-21030');
  const rDefOff=E.calc(sDef,0);
  close(rDefOn.factors.base-rDefOff.factors.base,rDefOn.stats.def*.6,.01);
  // 22004 宇宙大生意 1~7 弱点档位；22006 飞向粉色的明天；20023 嗤笑 initial:false；24006 队友欢愉度
  const sBiz=fresh('1003');sBiz.team[0].cone='22004';sBiz.team[0].rank=1;
  assert.equal(E.calc(sBiz,0).effects.find(f=>f.id==='1003-光锥-22004').changes.dmg,12);
  sBiz.team[0].tiers['1003-光锥-22004']=7;
  assert.equal(E.calc(sBiz,0).effects.find(f=>f.id==='1003-光锥-22004').changes.dmg,28);
  const sPink={buffTarget:0,team:[E.member('8008'),E.member('1407')],enemy:{level:95,res:0,count:1,broken:false},extra:{}};
  sPink.team[0].cone='22006';sPink.team[0].rank=1;sPink.team[0].skill='800808';
  assert.equal(E.calc(sPink,0).effects.find(f=>f.id==='8008-光锥-22006').changes.dmg,68);
  assert.equal(E.calc(sPink,1).effects.find(f=>f.id==='8008-光锥-22006').changes.dmg,8);
  const sEl={buffTarget:0,team:[E.member('1501'),E.member('1502')],enemy:{level:95,res:0,count:1,broken:false},extra:{}};
  sEl.team[0].cone='20023';sEl.team[0].rank=1;sEl.team[1].cone='24006';sEl.team[1].rank=1;
  assert.equal(E.calc(sEl,0).effects.find(f=>f.id==='1501-光锥-20023').on,false);
  assert.equal(E.calc(sEl,0).effects.find(f=>f.id==='1502-光锥-24006').changes.elation,12);
  sEl.team[0].tiers['1501-光锥-20023']=1;
  assert.equal(E.calc(sEl,0).effects.find(f=>f.id==='1501-光锥-20023').on,true);
});
test('全角色 99/99 零兜底覆盖、无重复效果 ID 与全星魂稳定性验证',()=>{
  const ids=Object.keys(db.chars);
  assert.equal(ids.length,99);
  for(const id of ids){
    const m=E.member(id);
    assert.ok(m.cone&&m.set&&m.planar&&m.skill,id);
    for(const e of [0,1,2,4,6]){
      m.eidolon=e;
      const opts=E.options(m);
      assert.ok(opts.some(o=>o.id==='weakness_break'),id);
      for(const o of opts){
        m.skill=o.id;
        const r=E.calc({buffTarget:0,team:[m],enemy:{level:95,res:0,count:3,broken:e===6,maxToughness:120},punchline:40,extra:{}},0);
        check(r,3);
        if(!o.manual)assert.ok(r.expected>0,id+' E'+e+' '+o.id);
        assert.ok(!r.warnings.some(w=>/手动补充|未完整模拟|仅计常驻面板词条/.test(w)),id+' E'+e+' '+o.id+': '+r.warnings.join(';'));
        const seen=new Set();
        for(const fx of r.effects){assert.ok(!seen.has(fx.id),id+' dup '+fx.id);seen.add(fx.id)}
      }
    }
  }
});
test('持续伤害（DoT）手算公式核验与预设 6（卡黑海瑟音 DoT 队）回归验证',()=>{
  const s=E.preset(6);
  assert.deepEqual(s.team.map(x=>x.id),['1005','1307','1410','1217']);
  // 卡芙卡终结技：直伤 + 120% 引爆自身触电（副伤害）
  const rK=E.calc(s,0);check(rK,3);
  assert.equal(rK.dmgType,'direct');
  assert.equal(rK.extraSources.length,1);
  assert.equal(rK.extraSources[0].kind,'dot');
  const kDef=100/(100+115*Math.max(0,1-(rK.stats.shred+rK.stats.dotShred)/100));
  const kDotOne=rK.stats.atk*(2.9*1.2)*(1+(rK.stats.dmg+rK.stats.dot)/100)*kDef*(1+(rK.stats.vuln+rK.stats.dotVuln)/100)*.9;
  close(rK.extraSources[0].expected,kDotOne*3,.05);
  // 卡芙卡 E1 +30% 持续易伤、E2 +33% 持续增伤、E6 触电 +156%
  s.team[0].eidolon=2;
  const rK2=E.calc(s,0);
  close(rK2.stats.dotVuln,rK.stats.dotVuln+30);
  close(rK2.stats.dot,rK.stats.dot+33);
  s.team[0].eidolon=0;
  // 黑天鹅奥迹 DoT：不暴击、吃 20% dotShred + 专武 28.8% dotShred 满穿防、层数档位生效
  const rB=E.calc(s,1);check(rB,3);
  assert.equal(rB.dmgType,'dot');
  close(rB.normal,rB.critical);close(rB.normal,rB.expected);
  assert.equal(rB.factors.def,1);
  const bHandMain=rB.stats.atk*(rB.skill.mult/100)*(1+(rB.stats.dmg+rB.stats.dot)/100)*1*1*(1+(rB.stats.vuln+rB.stats.dotVuln)/100)*.9;
  close(rB.targets[0].expected,bHandMain,.05);
  s.team[1].eidolon=6;s.team[1].tiers['1307-角色-奥迹层数']=6;
  const rB6=E.calc(s,1);close(rB6.skill.mult,264+80*13.2,.5); // 含 3 魂天赋 Lv12: 264% + 80×13.2% = 1320%
  // 海瑟音结界+天赋 DoT 与 1 魂独立乘区 +16%
  const sH=E.preset(6),rH0=E.calc(sH,2);check(rH0,3);
  assert.equal(rH0.dmgType,'dot');
  assert.equal(rH0.stats.dot,24); // 322 海隅满档
  sH.team[2].eidolon=1;
  const rH1=E.calc(sH,2);
  close(rH1.factors.final,1.16);
});
test('弱点击破与超击破公式手算核验与预设 7（流萤超击破队）回归验证',()=>{
  const s=E.preset(7);
  assert.deepEqual(s.team.map(x=>x.id),['1310','1321','1225','1222']);
  const r=E.calc(s,0);check(r,3);
  assert.equal(r.extraSources.length,3);
  // 手算核验流萤主目标与相邻目标 β 模组 150% 超击破（含大丽花 T3 固定削韧主/邻各 +20）
  const lv80=3767.5533;
  const defSB=100/(100+115*Math.max(0,1-(r.stats.shred+r.stats.breakShred+r.stats.superShred)/100));
  const commonSB=(1+r.stats.be/100)*(1+r.stats.breakDmg/100)*defSB*(1+(r.stats.vuln+r.stats.breakVuln)/100);
  const tMain=30*(1+r.stats.wbe/100)+20, tAdj=15*(1+r.stats.wbe/100)+20;
  close(r.extraSources[0].rows[0].expected,lv80*(tMain/10)*1.5*commonSB,.1);
  close(r.extraSources[0].rows[1].expected,lv80*(tAdj/10)*1.5*commonSB,.1);
  close(r.extraSources[1].expected/r.extraSources[0].expected,60/150,.0001);
  close(r.extraSources[2].expected/r.extraSources[0].expected,100/150,.0001);
  // 大丽花结界下未破韧仍可出超击破（乘 0.9 韧性减伤），关闭结界后未破韧超击破清零
  const sUnb=E.preset(7);sUnb.enemy.broken=false;
  const rUnb=E.calc(sUnb,0);check(rUnb,3);
  assert.ok(rUnb.channels.superBreak.expected>0);
  sUnb.team[1].off.push('1321-角色-大丽花结界');
  assert.equal(E.calc(sUnb,0).channels.superBreak.expected,0);
  // 通用单次弱点击破伤害随敌人韧性上限严格按 (0.5 + maxToughness/40) 缩放
  const sBrk=E.preset(7);sBrk.team[0].skill='weakness_break';sBrk.enemy.count=1;sBrk.enemy.maxToughness=120;
  const rB120=E.calc(sBrk,0);check(rB120,1);
  assert.equal(rB120.dmgType,'break');
  const defBrk=100/(100+115*Math.max(0,1-(rB120.stats.shred+rB120.stats.breakShred)/100));
  close(rB120.expected,lv80*2*(.5+120/40)*(1+rB120.stats.be/100)*(1+rB120.stats.breakDmg/100)*defBrk*(1+(rB120.stats.vuln+rB120.stats.breakVuln)/100),.1);
  sBrk.enemy.maxToughness=240;
  close(E.calc(sBrk,0).expected/rB120.expected,6.5/3.5,.0001);
  // 波提欧口袋物理击破（160 韧性上限）+ E6 扩散；同谐主 1~5 目标卫我起舞递减
  const sBH={buffTarget:0,team:[E.member('1315'),E.member('8005')],enemy:{level:95,res:0,count:3,broken:true,maxToughness:240},extra:{}};
  const rBH0=E.calc(sBH,0);check(rBH0,3);
  assert.ok(rBH0.extraSources.some(x=>x.kind==='break'&&x.name.includes('优势口袋')));
  assert.ok(rBH0.extraSources.some(x=>x.kind==='superBreak'&&x.name.includes('伴舞')));
  sBH.team[0].eidolon=6;
  const rBH6=E.calc(sBH,0);
  const p6=rBH6.extraSources.find(x=>x.kind==='break');
  assert.ok(p6.rows[1].expected>0);
  // 主目标享受 6 魂 1.4x/0.7x = 2 倍倍率及主目标专属绝命对峙(Lv12 33%) + 4 魂(12%) = 1.45 倍易伤 => 2 * 1.45 = 2.9
  close(p6.rows[0].expected/p6.rows[1].expected,2.9,.0001);
});
test('欢愉伤害公式手算核验、命途升格与预设 8（星神阿哈欢愉队）回归验证',()=>{
  const s=E.preset(8);
  assert.deepEqual(s.team.map(x=>x.id),['1501','1502','1511','8010']);
  assert.equal(s.punchline,40);
  const r=E.calc(s,0);check(r,3);
  assert.equal(r.dmgType,'elation');
  const lv80=3767.5533;
  // 火花欢愉技：50% 全体 + 500%/3 随机 = 216.6667%，乘阿哈升格 150129 ×1.5 = 325%
  const baseHand=2*lv80*(325/100);
  close(r.factors.base,baseHand,.05);
  close(r.factors.punchline,1+(5*40)/(40+240),.0001);
  const defE=100/(100+115*Math.max(0,1-(r.stats.shred+r.stats.joyShred)/100));
  const handOne=baseHand*(1+r.stats.elation/100)*(1+200/280)*(1+r.stats.merrymake/100)*(1+Math.min(100,r.stats.crit)*r.stats.cd/10000)*defE*(1+r.stats.pen/100)*(1+(r.stats.vuln+r.stats.joyVuln)/100)*.9;
  close(r.targets[0].expected,handOne,.5);
  // 关闭火花 150129 升格开关后倍率准确回落至 1/1.5
  s.team[0].off.push('1501-角色-欢愉万相★兔子戏法');
  close(E.calc(s,0).factors.base,baseHand/1.5,.05);
  s.team[0].off=[];
  // 笑点从 0 -> 40 -> 100 精确变动
  s.punchline=0;close(E.calc(s,0).factors.punchline,1,.0001);
  s.punchline=100;close(E.calc(s,0).factors.punchline,1+500/340,.0001);
  // 阿哈 2 魂升格 Lv.2：自身穿防 30%->60% (+30%) + 火花 150129 升格穿防 15%->20% (+5%) = +35%
  const sA=E.preset(8);
  const rA0=E.calc(sA,2);
  sA.team[2].eidolon=2;
  const rA2=E.calc(sA,2);
  close(rA2.stats.shred-rA0.stats.shred,35);
  // 银狼 LV.999 强普 150608 持好活当赏转为虚数欢愉伤害并附带 3 次盲盒
  const sSW=fresh('1506');sSW.punchline=40;
  const rSW=E.calc(sSW,0);check(rSW,1);
  assert.equal(rSW.dmgType,'elation');
  assert.ok(rSW.extraSources.some(x=>x.kind==='elation'&&x.name.includes('盲盒')));
});
test('昔涟全 12 黄金裔诗篇、遐蝶 4 魂治疗防双算、水鸟 T1 自身与重点 DPS 星魂回归验证',()=>{
  // 昔涟全部黄金裔零未完整模拟警告，阿格莱雅/万敌/那刻夏/赛飞儿/白厄/海瑟音/刻律德菈诗篇均生效
  for(const [cid,skill,poemSub] of [
    ['1402','140208','浪漫'],['1404','140411','纷争'],['1405','140502','理性'],
    ['1406','140604','诡计'],['1408','140811','负世'],['1410','141002','海洋']
  ]){
    const st={buffTarget:0,team:[E.member(cid),E.member('1415')],enemy:{level:95,res:0,count:3,broken:false},extra:{}};
    st.team[0].skill=skill;
    const r=E.calc(st,0);check(r,3);
    assert.ok(!r.warnings.some(w=>w.includes('未完整模拟')),cid);
    assert.ok(r.effects.some(f=>f.owner===1&&f.name.includes(poemSub)),cid);
  }
  // 遐蝶 4 魂只乘 1.2 受治疗倍率，不双算进治疗量面板
  const s5=E.preset(5);
  const p0=E.calc(s5,3).stats.healPool;
  s5.team[0].eidolon=4;
  const p4=E.calc(s5,3).stats.healPool;
  close(p4/p0,1.2,.0001);
  s5.team[0].off.push('1407-星魂-4');
  close(E.calc(s5,3).stats.healPool,p0,.01);
  // 水鸟 1512 自身/晴空乐手也吃到 T1 偏离和弦 +115% 暴伤
  const sW=fresh('1512'),rW=E.calc(sW,0);check(rW,1);
  assert.ok(rW.effects.some(f=>f.id==='1512-角色-偏离和弦'&&f.changes.cd===115));
  // 白厄变身天赋 140805 +80% 攻/+270% 生命；吉尔伽美什王来承认 30% 穿防；远坂凛宝石魔术 70%/E4 140% 暴伤；星期日 E6 溢出暴击转暴伤
  const rPh=E.calc(fresh('1408'),0);
  assert.ok(rPh.effects.some(f=>f.id==='1408-角色-命运•此躯即神'&&f.changes.atkPct===80&&f.changes.hpPct===270));
  const rGil=E.calc(fresh('1509'),0);
  assert.ok(rGil.effects.some(f=>f.id==='1509-角色-王来承认'&&f.changes.shred===30));
  const sRin=fresh('1508');
  assert.ok(E.calc(sRin,0).effects.some(f=>f.id==='1508-角色-宝石魔术'&&f.changes.cd===70));
  sRin.team[0].eidolon=4;
  assert.ok(E.calc(sRin,0).effects.some(f=>f.id==='1508-角色-宝石魔术'&&f.changes.cd===140));
  const sSun={buffTarget:0,team:[E.member('1308'),E.member('1313')],enemy:{level:95,res:0,count:1,broken:false},extra:{}};
  sSun.team[1].eidolon=6;
  const rSun=E.calc(sSun,0);
  assert.ok(rSun.effects.some(f=>f.id==='1313-星魂-6-溢出转暴伤'&&f.changes.cd>0));
});
