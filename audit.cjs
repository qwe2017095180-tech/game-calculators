'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const db=require('./db.json'),E=require('./engine').init(db);
const native=new Set(['拢于心潮间','科学编舞法','艺术原子能','光之外的梦','圣歌应缄默','碑文已逝','心音墓志铭','最后的投掷','来自最深处']);
const utility=new Set(['黎明将到来','崭新一页','步此苦旅','笑语欢声','自由的心','必要的记录','好奇心宝贝','第二次生命','示我以真']);
const heroes=[],cards=[],dreams=[],state=E.preset();
const T=require('./events'),catalog=require('./euphoria.json');
state.enemy.count=3;
let cases=0,amps=0,withDamage=0,bodyCount=0;
function exercise(m){
 const seen=new Set(),casts=new Set();
 for(const r of E.rules(m)){
  assert(!seen.has(r.id),m.id+' '+r.id);seen.add(r.id);
  if(r.event?.cast){assert(!casts.has(r.event.cast),m.id+' '+r.name);casts.add(r.event.cast)}
  m.conditions[r.id]={on:true,stacks:r.max,rank:r.tiers};
 }
 for(const r of E.rules(m)){
  for(const [k,v] of Object.entries(r.values))assert(Number.isFinite(v)&&Object.hasOwn(E.labels,k),m.id+' '+r.id+' '+k);
 }
 state.team[0]=m;
 for(const skill of E.options(m)){
  m.skill=skill.id;
  const x=E.calc(state);
  assert([x.normal,x.critical,x.expected,...Object.values(x.stats)].every(Number.isFinite),m.id+' '+m.cube+' '+skill.name);
  assert(Math.abs(E.perEnemy(x,2).reduce((sum,n)=>sum+n,0)-E.repeated(x,2))<Math.max(1,E.repeated(x,2))*1e-8,m.id+' '+skill.name);
  for(const times of [0,1,6]){
   const amount=E.parts(x,times).reduce((sum,part)=>sum+part.value,0);
   assert(Math.abs(amount-E.repeated(x,times))<Math.max(1,amount)*1e-8,m.id+' '+skill.name+' 明细不平');
  }
  cases++;
 }
}
for(const id of Object.keys(db.chars)){
 const names=new Set(),member=E.member(id);
 const team=E.preset();team.team=[member,...team.team.filter(m=>m.id!==id).slice(0,3)];
 const controls=E.controls(team).filter(r=>r.owner===0&&!r.cube).map(r=>r.label);
 const nativeEffects=E.calc(team).effects.filter(r=>r.owner===0&&r.source==='角色').map(r=>r.name);
 for(let portrait=0;portrait<=5;portrait++)for(let rank=1;rank<=3;rank++){
  const m={...E.member(id),portrait,rank};
  for(const r of E.rules(m))if(!r.cube)names.add(r.name);
  exercise(m);
 }
 for(const [j,branch] of (catalog[id]||[]).entries()){
  const special=new Set();
  for(const portrait of (branch.portraits?[0,1,2,3,4,5]:[5]))for(let stage=1;stage<=4;stage++){
   const m=E.member(id);m.portrait=portrait;m.rank=3;
   m.conditions[T.dreamKey]={on:true,rank:j+1,stacks:stage};
   for(const r of E.rules(m))if(['dream','turn','event'].includes(r.group)&&!r.event?.generic)special.add(r.name);
   exercise(m);
  }
  dreams.push('|'+[id,branch.name,[...special].join('、')||'参见本体和专属计算'].join('|')+'|');
 }
 bodyCount+=names.size;
 const items=[...new Set([...names,...nativeEffects,...controls].filter(Boolean))];
 heroes.push(`|${id}|${items.join('、')||'无单独输出开关，需核对特殊机制'}|${E.options(member).map(s=>s.name).join('、')}|`);
}
for(const [id,c] of Object.entries(db.psychubes)){
 let info='材料或仅供图鉴查看';
 if(E.equippable(c)){
  const m=E.member('十四行诗');m.cube=id;
  const rows=E.rules(m).filter(r=>r.cube===id);
  if(native.has(id)||rows.length){
   info=rows.map(r=>r.name).join('、')||'由灵感、装备组合或队伍条件计算';
   withDamage++;
  }else if(!c.desc[0])info='仅基础面板';
  else {assert(utility.has(id),'未分类的心相 '+id);info='治疗或生存效果，仅计入面板'}
  for(let amp=1;amp<=Math.max(c.desc.length,1);amp++){exercise({...m,amp,conditions:{}});amps++}
 }
 cards.push(`|${id}|${info}|`);
}
const title=`图鉴含 ${heroes.length} 名角色、${cards.length} 条心相记录。${bodyCount} 条基础条件及追加选项，${withDamage} 张心相具有已接入的输出效果。`;
const result=`# 增益核对清单

${title}

共运行 ${cases} 次出手计算，遍历 0 至 5 塑、三种阶次设置，以及 ${amps} 组心相和增幅组合。检查重复标识、数值和结算是否有效。通过检查不代表每条机制都与实战完全相符。

## 角色

列出可识别的出手和条件名称，预设独有的分段与部分联动只在对应状态出现。增益开关由玩家判断，持续伤害按选择的结算次数估算。未自动模拟回合推进、随机追击、狂想分支或所有力场附加段。

|角色|条件和入场效果|可选出手|
|---|---|---|
${heroes.join('\n')}

## 狂想与分支下可用的追击

共 ${Object.keys(catalog).length} 名角色、${dreams.length} 个分支。下表列出各分支可使用的条件及追击，含本体自带的追击。梅兰妮沿用原方案的默认开启状态，支持调整阶段。已接入的条件由玩家判断，资料说明中的治疗、资源循环和行动顺序不自动模拟。

|角色|分支|条件与追击|
|---|---|---|
${dreams.join('\n')}

## 狂想塑造

以下分支用专属塑造替换原效果，按零至五塑逐阶检查。其余沿用普通塑造。三目标检查覆盖伤害分配总和与重复技能入口，不代表每个倍率都经过实战验证。

|角色|分支|专属塑造数|
|---|---|---|
${Object.entries(catalog).flatMap(([id,list])=>list.filter(b=>b.portraits).map(b=>'|'+[id,b.name,b.portraits.length].join('|')+'|')).join('\n')}

## 心相

|名称|输出效果或分类|
|---|---|
${cards.join('\n')}

资料来自项目内图鉴和状态说明，另参考[乌尔里希](https://res1999.huijiwiki.com/wiki/乌尔里希)、[纸信圈儿](https://forum.gamer.com.tw/Co.php?bsn=75028&sn=17194)、[洛佩拉](https://res1999.huijiwiki.com/wiki/Data%3ASkill_eff_desc.json)与[露西](https://forum.gamer.com.tw/Co.php?bsn=75028&sn=15418)。
`;
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/reverse-1999-buffs.md',result);
console.log(title,cases,amps);
