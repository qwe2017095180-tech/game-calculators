'use strict';
// 增益来源与当前出手队员独立，便于观察辅助对主输出的影响。
let sourceIndex=0;
const folds=new Set(['portrait','personal','extra','position']);
const sourceMember=()=>team()[sourceIndex];
const enabledText=on=>on?'已开启':'已关闭';
function flip(act,label,on,disabled=false){
 return btn(act,`<i class="toggle ${on?'on':''}"></i>`,'buff-switch',label,`role="switch" aria-checked="${on}" ${disabled?'disabled':''}`);
}
function block(id,title,icon,content,meta='',right=''){
 const open=!folds.has(id);
 return `<section class="buff-section" data-section="${id}"><div class="buff-head">
  ${btn('fold:'+id,ico('ChevronDown',15)+ico(icon,17)+`<b>${title}</b><small>${esc(meta)}</small>`,'fold','',`aria-expanded="${open}"`)}
  ${right}</div><div class="buff-body" ${open?'':'hidden'}>${content}</div></section>`;
}
function buffLine(name,note,controls,key='',hint=''){
 return `<div class="buff-line" ${key?`data-buff="${esc(key)}"`:''}><div class="grow"><b>${esc(name)}</b>${hint?` <span class="tip" title="${esc(hint)}">${ico('Info',14)}<span>${esc(hint)}</span></span>`:''}
 <small class="buff-note">${esc(note)}</small></div><div class="buff-ctrl">${controls}</div></div>`;
}
function modifiers(values){
 return Object.entries(values).map(([k,v])=>`${labels[k]} ${v>=0?'+':''}${dp(v,2)}${unit(k)}`).join(' · ');
}
function ruleNote(m,r,values=r.values){
 const target=BuffRules.scopeNames[r.target]||(r.target.startsWith('id/')?r.target.slice(3):'自身');
 const filter=r.filter==='any'?'':BuffRules.filterNames[r.filter]||rawChar(m).skills.find(s=>s.id===r.filter)?.name;
 return [target,filter,modifiers(values),r.hint].filter(Boolean).join(' · ');
}
function ruleLine(m,r,i){
 const tiers=r.tiers>1&&!r.byRank?sel('rTier.'+i,r.rank,seq(r.tiers).map(k=>[k,r.options?.[k-1]||k+' 档']),r.name+'档位'):'';
 const layers=r.max>1?'<span class="layer-controls">'+
  btn('stepLayer:'+i+':-1','−','layer-btn',r.name+'减少一层')+
  numeric('rStack.'+i,r.stacks,r.name+'层数',1,r.max,1,'层')+
  btn('stepLayer:'+i+':1','＋','layer-btn',r.name+'增加一层')+
  btn('stepLayer:'+i+':max','满','layer-btn',r.name+'设为满层')+'</span>':'';
 return buffLine(r.name,ruleNote(m,r),tiers+layers+flip('switchRule:'+i,r.name,r.on),'rule'+i);
}
function addLines(m,group,cube=''){
 return (m.added||[]).map((a,i)=>{
  if(a.group!==group||group==='cube'&&a.cube!==cube)return '';
  const lock=group==='portrait'&&!E.has(m,a.level);
  const alt=Object.fromEntries(Object.entries(a.values).map(([k,v])=>[k,v*a.stacks]));
  const note=(lock?'对应塑造未生效 · ':'')+ruleNote(m,a,alt);
  return buffLine((group==='portrait'?a.level+' 塑 · ':'')+a.name,note,
   btn('adjust:'+i,'编辑','link','编辑'+a.name)+flip('switchAdded:'+i,a.name,a.on&&!lock,lock),'manual'+i);
 }).join('');
}
function nativeList(){
 const rows=new Map(),order=[current.slot,...seq(4,0).filter(j=>j!==current.slot)];
 for(const j of order){
  for(const r of E.calc(state(),j).effects){
   if(r.owner!==sourceIndex||r.manual)continue;
   if(!rows.has(r.id))rows.set(r.id,{...r,seen:[]});
   rows.get(r.id).seen.push(j);
  }
 }
 return [...rows.values()];
}
const paramPartners={
 warm:'暖意',loss:'血红之域',aisHp:'请勿回头 · 自身',aisRank:'请勿回头 · 友方',freshRank:'好手段',shadow:'影子行头',
 hits:'心音墓志铭 · 受击',scale:'音阶拾级',echo:'往日幽影',etiquette:'礼仪 · 暴击创伤',plan:'既定计划',pond:'无酒精畅饮'
};
function nativeRows(cube,rows,params){
 const own=rows.filter(r=>cube?r.source==='心相'&&(r.name===cube||r.name.startsWith(cube+' · ')):r.source==='角色');
 const used=new Set();
 function native(r,field){
   used.add(r.id);
   const short=cube?r.name.split(' · ')[1]||'增幅效果':r.name;
   const target=r.seen.length===4?'全队 · ':r.seen.includes(current.slot)?'':`对${team()[r.seen[0]].id} · `;
   const title=field?(r.name===field.label?field.label:field.label+' · '+short):short;
   return buffLine(title,target+r.desc,(field?paramField(field):'')+flip('switchNative:'+toId(r.id),r.name,r.on),field?'param'+field.key:r.id,field?.desc);
 }
 return params.filter(p=>p.cube===cube).map(p=>{
   const mate=own.find(r=>r.name===paramPartners[p.key]);
   if(mate)return native(mate,p);
   return buffLine(p.label,p.desc,paramField(p),'param'+p.key);
 }).join('')+own.filter(r=>!used.has(r.id)).map(r=>native(r)).join('');
}
const specialLevels={
 '新巴别塔':[1,2,3,4],
 '诺谛卡':[1,2,3,4,5],'塞梅尔维斯':[1,2,3,4,5],'野树莓':[1,3,5],'爱丝琳':[1,2,4],
 '赫多涅':[2,3,4],'珐琅眼':[1,2,3,4,5],'回声谣':[1,2,3,5],'双生舞伶':[1,2,3,4,5],
 '虚构集':[2,3,4,5],'莫莉德尔':[1,2,4,5],'梅兰妮':[1,3,4,5],'纳西索斯':[1,2,5]
};
function portrayRows(m){
 const c=rawChar(m);
 return c.portray.map((line,i)=>{
  const tier=i+1,active=E.has(m,tier),allowed=m.portrait>=tier;
  const match=E.portraitMatch(line);
  const covered=specialLevels[m.id]?.includes(tier)||(!specialLevels[m.id]&&match&&c.skills.some(o=>o.name===match[1]&&o.desc.length===match[2].split('/').length))||
    E.rules(m).some(r=>r.levels.includes(tier))||BuffRules.body[m.id]?.some(d=>d.portraits?.[tier]||d.per?.[tier]||d.cap?.[0]===tier)||(m.added||[]).some(d=>d.group==='portrait'&&d.level===tier);
  const right=!allowed?btn('setTier:'+tier,'升至 '+tier+' 塑','minor'):covered?flip('switchNative:'+toId('塑造·'+tier),tier+' 塑',active):btn('addBuff:portrait:'+tier,'填入加成','link');
  return buffLine(tier+' 塑'+(allowed?(covered?' · 已配置':' · 手动补充'):' · 未解锁'),cleanStr(line),right,'p'+tier);
 }).join('');
}
function positionRows(){
 return team().map((m,i)=>`<div class="row order"><small>0${i+1}</small>${img('character',m.id,'avatar')}<b class="grow">${esc(m.id)}</b>${btn('move:'+i+':-1',ico('ChevronLeft'),'minor','向左移动',i===0?'disabled':'')}${btn('move:'+i+':1',ico('ChevronRight'),'minor','向右移动',i===3?'disabled':'')}</div>`).join('');
}
function buffSections(){
 const m=sourceMember(),native=nativeList(),params=E.controls(state()).filter(p=>p.owner===sourceIndex),rules=E.rules(m);
 const bucket=(group,cube='')=>nativeRows(cube,native,params)+rules.map((r,i)=>r.cube===cube?ruleLine(m,r,i):'').join('')+addLines(m,group,cube);
 const add=(group,key='')=>btn('addBuff:'+group+':'+toId(key),ico('Plus',14)+'添加','link','添加'+({body:'本体增益',portrait:'塑造增益',cube:'心相增益'})[group]);
 const body=bucket('body')||'<p>没有预填的输出词条。点「添加」按技能说明填写增益。</p>';
 const cards=E.equipment(m).map(([name,amp],slot)=>{
  const c=cubes[name],effects=bucket('cube',name);
  return block('cube'+slot,`心相 · ${esc(name)}`,'BookOpenText',
   `<div class="cube-brief">${img('cube',name)}<div>${cubeTags(c)}<p>${hl(descAt(c.desc,amp)||'基础词条已计入。')}</p></div></div>${effects}`,
   c.desc.length?'Lv. '+amp:'',add('cube',name));
 }).join('');
 const portrait=starsInput(m)+portrayRows(m)+addLines(m,'portrait');
 return block('body','本体天赋','Sparkles',body,'',add('body'))+
  block('portrait','塑造','Star',portrait,m.portrait+' 塑',add('portrait'))+cards+
  block('personal','个人修正与共鸣','ContactRound',groupedFields('personal',m.personal),m.id,btn('zero:personal','清零','link'))+
  block('extra','全队额外增益','UsersRound',groupedFields('extra',state().extra),'',btn('zero:extra','清零','link'))+
  block('position','出战顺序','ArrowLeftRight',positionRows());
}
function buffs(){
 const sources=team().map((m,i)=>btn('source:'+i,img('character',m.id,'avatar')+`<span>${esc(m.id)}</span>`,i===sourceIndex?'active':'','查看'+m.id+'提供的增益',`aria-pressed="${i===sourceIndex}"`)).join('');
 return `<div class="buff-panel"><div class="row buff-top"><h2>增益来源</h2><span class="grow"></span>
 ${btn('show:char:'+toId(sourceMember().id),'技能说明'+ico('ChevronRight',14),'link')}
 ${btn('resetBuffs',ico('RotateCcw',14)+'重置增益','link')}</div>
 <div class="sources">${sources}</div>
 <div class="row buff-target"><small>${current.mode==='team'?'队伍合计':'当前出手 · '+esc(hero().name)}</small><label>单体增益目标 ${sel('buffTarget',state().buffTarget,team().map((m,i)=>[i,m.id]),'单体增益目标')}</label></div>
 <div id="buffSections">${buffSections()}</div></div>`;
}
function syncBuffLabels(){
 if(!$('#buffSections'))return;
 const fresh=document.createElement('div');fresh.innerHTML=buffSections();
 const next=new Map(Array.from(fresh.querySelectorAll('[data-buff]'),x=>[x.dataset.buff,x]));
 for(const el of $$('#buffSections [data-buff]')){
  const updated=next.get(el.dataset.buff);
  if(!updated)continue;
  el.querySelector('.buff-note').textContent=updated.querySelector('.buff-note').textContent;
  if(el.dataset.buff.startsWith('param')){
   el.querySelector('.grow').innerHTML=updated.querySelector('.grow').innerHTML;
   const before=el.querySelector('.buff-switch'),after=updated.querySelector('.buff-switch');
   if(before&&!after)before.remove();
   if(!before&&after)el.querySelector('.buff-ctrl').append(after.cloneNode(true));
  }
 }
 // 阈值可能新增或移除一个开关，只替换未持有输入焦点的行。
 for(const body of $$('#buffSections .buff-body')){
  const group=body.parentNode.dataset.section;
  if(!['body','cube0','cube1'].includes(group))continue;
  const target=fresh.querySelector(`[data-section="${group}"] .buff-body`);
  for(const line of body.querySelectorAll('[data-buff]')){
   if(!next.has(line.dataset.buff)&&!line.contains(document.activeElement))line.remove();
  }
  const before=[...body.querySelectorAll('[data-buff]')].map(x=>x.dataset.buff);
  for(const x of target.querySelectorAll('[data-buff]'))if(!before.includes(x.dataset.buff))body.append(x.cloneNode(true));
 }
}
let editingBuff=null;
const addGroups={body:'本体天赋',portrait:'塑造',cube:'心相'};
function customBuff(group,key,index=-1){
 const m=sourceMember(),c=rawChar(m),a=m.added?.[index],who=group==='cube'?key:c.name;
 const choices=Object.entries(BuffRules.scopeNames).filter(([k])=>['self','team','target','others'].includes(k)).concat(team().map(t=>['id/'+t.id,t.id]));
 const filters=Object.entries(BuffRules.filterNames);
 const title=addGroups[group];
 const level=a?.level||+key||Math.max(m.portrait,1);
 const note=group==='body'?[...c.insight,...c.skills.map(s=>s.name+' · '+s.desc.join(' / '))]:group==='portrait'?c.portray.map((t,j)=>j+1+' 塑 · '+t):[descAt(cubes[key].desc,m.cube===key?m.amp:m.amp2)];
 editingBuff={group,key,index};
 popup(`${esc(who)} · ${title}`,`<div class="new-buff">
  <p>只填写尚未计入的加成。数值按每层计算，减少时填负值。</p>
  <details><summary>查看${title}说明</summary>${note.filter(Boolean).map(t=>`<p>${hl(cleanStr(t))}</p>`).join('')}</details>
  <label class="name-label">效果名称<input id="buffName" type="text" maxlength="32" placeholder="例如「战斗开始时」" value="${esc(a?.name||'')}"></label>
  <div class="fields">
  ${group==='portrait'?`<label>对应塑造${sel('newLevel',level,seq(5).map(j=>[j,j+' 塑']),'对应塑造')}</label>`:''}
  <label>作用目标${sel('newTarget',a?.target||'self',choices,'作用目标')}</label>
  <label>出手类型${sel('newFilter',a?.filter||'any',filters,'出手类型')}</label>
  <label>有效层数${numeric('newStacks',a?.stacks||1,'有效层数',1,999,1,'层')}</label>
  </div>
  ${section('每层加成')}
  ${groupedFields('mod',a?.values)}
  <div class="actions">${a?btn('deleteBuff','删除','plain'):''}${btn('close','取消','ghost')}${btn('applyBuff',a?'保存修改':'添加并启用','gold')}</div></div>`,'wide');
 $('#buffName').focus();
}
function saveBuff(m){
 const {group,key,index}=editingBuff;
 const input=k=>modal.querySelector(`[data-k="${k}"]`);
 const added=m.added??=[];
 const values=Object.fromEntries(Object.keys(labels).map(k=>[k,numberIn(input('mod.'+k))]).filter(([,v])=>v!==0));
 if(!Object.keys(values).length){toast('请至少填写一项非零加成');return false}
 if(index<0&&added.length>=100){toast('单个角色最多保存 100 条手动增益');return false}
 const a={group,name:$('#buffName').value.trim()||labels[Object.keys(values)[0]]+'修正',
  on:added[index]?.on??true,values,stacks:numberIn(input('newStacks')),filter:input('newFilter').value,target:input('newTarget').value};
 if(group==='portrait')a.level=+input('newLevel').value;
 if(group==='cube')a.cube=key;
 if(index>=0)added[index]=a;else added.push(a);
 folds.delete(group==='cube'?'cube'+E.equipment(m).findIndex(([id])=>id===key):group);
 closeModal();
 if(a.level&&!E.has(m,a.level))toast('已保存，启用对应塑造后生效');
 return true;
}
function cleanBuffs(src,m){
 const validKey=k=>Object.hasOwn(labels,k);
 const num=(v,l,h)=>Math.min(h,Math.max(l,Number.isFinite(+v)?+v:l));
 const int=(v,max)=>Math.round(num(v,1,max));
 for(const [key,row] of Object.entries(src.conditions||{}).slice(0,200)){
  if(!/^(本体|心相)·/.test(key)||key.length>150||!row||typeof row!=='object')continue;
  m.conditions[key]={rank:int(row.rank,5),stacks:int(row.stacks,999)};
  if(typeof row.on==='boolean')m.conditions[key].on=row.on;
 }
 for(const row of (Array.isArray(src.added)?src.added:[]).slice(0,100)){
  if(!row||!Object.hasOwn(addGroups,row.group)||typeof row.name!=='string')continue;
  if(row.group==='cube'&&!Object.hasOwn(cubes,row.cube))continue;
  if(!['self','team','target','others'].includes(row.target)&&!(typeof row.target==='string'&&row.target.startsWith('id/')&&Object.hasOwn(chars,row.target.slice(3))))continue;
  if(!Object.hasOwn(BuffRules.filterNames,row.filter))continue;
  const values=Object.fromEntries(Object.entries(row.values||{}).filter(([k,v])=>validKey(k)&&Number.isFinite(v)).map(([k,v])=>[k,num(v,-99999,99999)]));
  const clean={group:row.group,name:row.name.slice(0,32),values,filter:row.filter,target:row.target,stacks:int(row.stacks,999),on:row.on===true};
  if(row.group==='portrait')clean.level=int(row.level,5);
  if(row.group==='cube')clean.cube=row.cube;
  m.added.push(clean);
 }
}
function ruleConfig(m,r){
 m.conditions??={};
 return m.conditions[r.id]??={};
}
function buffAction(act,x,y){
 const m=sourceMember(),i=Number(x);
 switch(act){
  case 'source':sourceIndex=i;edit();return;
  case 'fold':{
   const section=$(`[data-section="${x}"]`),open=folds.has(x);
   if(open)folds.delete(x);else folds.add(x);
   section.querySelector('.fold').setAttribute('aria-expanded',String(open));
   section.querySelector('.buff-body').hidden=!open;return;
  }
  case 'switchNative':m.off=m.off.includes(x)?m.off.filter(k=>k!==x):[...m.off,x];break;
  case 'stepLayer':{
    const rule=E.rules(m)[i],cfg=ruleConfig(m,rule);
    cfg.stacks=y==='max'?rule.max:Math.min(rule.max,Math.max(1,rule.stacks+Number(y)));
    cfg.on=true;break;
  }
  case 'switchRule':{
    const rule=E.rules(m)[i];ruleConfig(m,rule).on=!rule.on;break;
  }
  case 'switchAdded':m.added[i].on=!m.added[i].on;break;
  case 'setTier':m.portrait=i;break;
  case 'addBuff':customBuff(x,y);return;
  case 'adjust':customBuff(m.added[i].group,m.added[i].cube||'',i);return;
  case 'applyBuff':if(!saveBuff(m))return;break;
  case 'deleteBuff':m.added.splice(editingBuff.index,1);closeModal();break;
  case 'zero':for(const k in labels)(x==='personal'?m.personal:state().extra)[k]=0;break;
  case 'resetBuffs':popup('重置全队增益',`<p>四人的条件、开关和面板修正将恢复默认，手动添加的词条会保留并关闭。阵容、塑造等级、心相、出手与敌方设置不变。</p>${actions('重置','confirmBuffs')}`);return;
  case 'confirmBuffs':{
   const t=state(),base=E.preset(current.preset);t.params=base.params;t.extra=base.extra;
   for(const a of team()){
     a.off=[];a.conditions={};for(const k in labels)a.personal[k]=0;
     for(const extra of a.added||[])extra.on=false;
   }
   closeModal();break;
  }
  default:return false;
 }
 updateAll();
}
const fieldGroups=[
 ['常用加成',['atk','atkPct','crit','cd','dmg','pen']],
 ['技能威力与增伤',['ult','incant','tool','genesis','final','overflow']],
 ['生命、防御与减防',['hp','hpPct','def','defPct','shred','realShred','mentalShred']],
 ['额外伤害',['multBonus','flat','pureAtk','pureHp','pureDef']]
];
function groupedFields(base,values={}){
 return fieldGroups.map(([title,keys],i)=>{
  const used=keys.filter(k=>values[k]).length;
  const inputs=keys.map(k=>`<label>${esc(labels[k])}${numeric(base+'.'+k,values[k]||0,labels[k]+unit(k),-99999,99999,.1,unit(k))}</label>`).join('');
  const help=i===3?'<p>追加倍率与固定追加按每个目标计算。转本源填写对应属性转化为本源创伤的百分比。</p>':'';
  return `<details class="number-group" ${i===0||used?'open':''}><summary>${title}</summary>${help}<div class="fields">${inputs}</div></details>`;
 }).join('');
}
