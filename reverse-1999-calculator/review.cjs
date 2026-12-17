
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const d=require('./db.json'),E=require('./engine').init(d),B=require('./buffs');
const lines=[],unmatched=[];
const native={
 '心音墓志铭':'自身生命提升、受击暴击率、低血量且薪血上限达标时的暴击创伤',
 '最后的投掷':'自身当前激情转仪式威力、岩灵感累计耗激情转暴击创伤',
 '家庭指导员':'兽灵感佩戴时全队耗激情转暴击创伤',
 '食梦者之梦':'灵灵感佩戴时自身生命提升',
 '来自最深处':'受伤次数转自身术法威力',
 '圣歌应缄默':'岩灵感自身创伤加成、全队耗能转术具威力',
 '光之外的梦':'全队耗能转暴击创伤',
 '碑文已逝':'岩灵感人数转岩灵感队友创伤加成',
 '拢于心潮间':'力场中释放仪式后全队仪式威力',
 '艺术原子能':'组合暴击创伤、星灵感术具威力',
 '科学编舞法':'组合暴击率、岩灵感创伤加成'
};
let base=0,portraits=0,amps=0;
function check(key,expected,actual){
 if(expected!==actual)unmatched.push(key+' 图鉴 '+expected+'%，计算器 '+actual+'%');
}
const buckets=r=>Object.entries(r.values).map(([k,v])=>E.labels[k]+Number(v.toFixed(4))).join('、')||(r.event?'独立结算':'专属公式');
const scope=r=>(B.scopeNames[r.target]||r.target)+' / '+(B.filterNames[r.filter]||r.filter);
for(const [id,c] of Object.entries(d.chars)){
 const m=E.member(id);
 lines.push('### '+id,'','|技能|零塑基础倍率（%）|塑造后基础倍率（%）|','|---|---|---|');
 const tables=Array.from({length:6},(_,portrait)=>[1,2,3].map(rank=>E.options({...m,rank,portrait})));
 for(const skill of c.skills){
  const get=p=>tables[p].map(list=>list.find(x=>x.id===skill.id)).slice(0,B.T.rankCount(skill));
  const starting=get(0),changes=[];
  for(const [i,x] of starting.entries()){
   const text=skill.desc[i],key=id+' · '+skill.name+' · '+(i+1)+'阶';
   const value=text.match(/([\d.]+)\s*%\s*的?(?:现实|精神|本源)(?:创伤|伤害)/);
   if(!x){
    if(value&&skill.attr==='attack')unmatched.push(key+' 无直接攻击选项');
    continue;
   }
   if(value){base++;check(key,+value[1],x.mult)}
   c.portray.forEach((line,j)=>{
    const clause=line.split('【'+skill.name+'】')[1]?.split('【')[0];
    if(!clause)return;
    const p=clause.replaceAll('%/','/').match(/^(?:在(?:咒语)?([\d/]+)阶时?[，,]?)?(?:对敌方全体)?造成的?(?:现实|精神|本源)创伤提升至([\d./]+)%/);
    if(!p)return;
    const want=p[2].split('/')[p[1]?p[1].split('/').indexOf(String(i+1)):i];
    if(want){portraits++;check(key+' · '+(j+1)+'塑',+want,get(j+1)[i]?.mult)}
   });
  }
  const ratios=p=>get(p).map(x=>x?.mult??'—').join('/');
  for(let p=1;p<=5;p++)if(ratios(p)!==ratios(p-1))changes.push(p+'塑 '+ratios(p));
  lines.push('|'+skill.name+'|'+ratios(0)+'|'+(changes.join('，')||'—')+'|');
 }
 lines.push('');
 for(const r of E.rules(m).filter(x=>!x.cube))lines.push('- '+r.name+' · '+scope(r)+' · '+buckets(r));
 lines.push('');
}
lines.push('## 心相','');
for(const [id,c] of Object.entries(d.psychubes)){
 lines.push('### '+id,'',E.equippable(c)?'面板附加项 '+(c.stat?c.stat+' '+c.value+'%':'无'):'仅供图鉴查看','');
 if(!E.equippable(c))continue;
 const rules=new Map();
 for(let amp=1;amp<=Math.max(1,c.desc.length);amp++){
  amps++;
  const nums=[...(c.desc[amp-1]||'').matchAll(/([\d.]+)%/g)].map(x=>+x[1]);
  for(const def of B.gear[id]||[])for(const index of Object.values(def.stats).flat())assert(Number.isFinite(nums[index]),id+' '+def.name+' '+amp);
  for(const r of E.rules({...E.member('十四行诗'),cube:id,amp}).filter(x=>x.cube===id)){
   const key=r.name+' · '+scope(r);
   if(!rules.has(key))rules.set(key,[]);
   rules.get(key).push(buckets(r));
  }
 }
 lines.push((c.desc[0]||'无增幅描述').replaceAll('\n',' '),'');
 for(const [k,v] of rules)lines.push('- '+k+' · '+[...new Set(v)].join(' → '));
 if(native[id])lines.push('- '+native[id]+'。各档原文百分数（含门槛和上限） '+c.desc.map(v=>(v.match(/[\d.]+%/g)||[]).join('/')).join(' → '));
 if(!rules.size&&!native[id]&&c.desc[0])lines.push('- 无通用开关，专属计算或非伤害类效果见增益核对清单。');
 lines.push('');
}
const summary=Object.keys(d.chars).length+' 名角色，'+Object.keys(d.psychubes).length+' 条心相记录，'+amps+' 组可装备心相增幅。对照 '+base+' 个技能阶次和 '+portraits+' 个塑造改写值，发现 '+unmatched.length+' 项差异。';
const header=['# 单次出手倍率与增益核对表','',summary,'',
 '依据项目图鉴。只对明确写出的基础创伤百分比与直接替换数值作相等检查。各阶用斜杠分隔，横线表示没有独立攻击选项或倍率未改写。主目标追加、资源、狂想等在结算时另计。','',
 '下方增益采用零塑、默认层数和阶次的规则预览，包含未开启项。心相按增幅顺序列出不同值，高档单独开启时含基础档。数值沿用面板单位。此表不能证明条件覆盖完整或实战触发时序一致。','',
 ...unmatched.map(x=>'- '+x),'','## 角色',''];
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/reverse-1999-review.md',header.concat(lines).join('\n'));
console.log(summary,unmatched.slice(0,12));
if(unmatched.length)process.exitCode=1;
