'use strict';
// 增益来源与当前出手队员独立，便于观察辅助对主输出的影响。
let sourceIndex=0;
const folds=new Set(['timing','portrait','personal','extra','position']);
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
 const filter=r.filter==='any'?'':TurnEffects.filters[r.filter]||BuffRules.filterNames[r.filter]||rawChar(m).skills.find(s=>s.id===r.filter)?.name;
 if(r.event){
  const a=r.event,x=a.mult[r.rank-1];
  return [a.cast?'沿用技能倍率':(x?dp(x,2)+'% 创伤':'')+(a.pure?'　'+a.pure+'% 攻击转本源':''),a.cast?'':a.targets>5?'全体':a.targets+' 个目标',r.hint].filter(Boolean).join(' · ');
 }
 return [target,filter,modifiers(values),r.boost?'额外造成基础倍率的 '+r.boost+'%':'',r.hint].filter(Boolean).join(' · ');
}
function ruleLine(m,r,i){
 const tiers=r.tiers>1&&!r.byRank?sel('rTier.'+i,r.rank,seq(r.tiers).map(k=>[k,r.options?.[k-1]||k+' 档']),r.name+'档位'):'';
 const unitName=r.event?'次数':'层数';
 const layers=r.max>1?'<span class="layer-controls">'+
  btn('stepLayer:'+i+':-1','−','layer-btn',r.name+(r.event?'减少一次':'减少一层'))+
  numeric('rStack.'+i,r.stacks,r.name+unitName,1,r.max,1,r.event?'次':'层')+
  btn('stepLayer:'+i+':1','＋','layer-btn',r.name+(r.event?'增加一次':'增加一层'))+
  (r.event?'':btn('stepLayer:'+i+':max','满','layer-btn',r.name+'设为满层'))+'</span>':'';
 const focus=r.event?.random?focusSelect('eventFocus.'+i,m.conditions[r.id]?.focus,r.name+'随机目标',r.event.random==='second'):'';
 return buffLine(r.name,r.blocked||ruleNote(m,r),focus+tiers+layers+flip('switchRule:'+i,r.name,r.on,!!r.blocked),'rule'+i);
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
 return params.filter(p=>p.cube===cube&&p.key!=='dream').map(p=>{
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
 const c=rawChar(m),d=TurnEffects.dream(m),alt=d.stage&&d.branch.portraits;
 return (alt||c.portray).map((line,i)=>{
  const tier=i+1,active=E.has(m,tier),allowed=m.portrait>=tier;
  const match=c.skills.some(o=>[1,2,3].some(k=>E.ratioAt(line,o.name,k,TurnEffects.rankCount(o))!==undefined));
  const covered=!!alt||specialLevels[m.id]?.includes(tier)||match||
    E.rules(m).some(r=>r.levels.includes(tier))||BuffRules.body[m.id]?.some(d=>d.portraits?.[tier]||d.per?.[tier]||d.cap?.[0]===tier)||(m.added||[]).some(d=>d.group==='portrait'&&d.level===tier);
  const right=!allowed?btn('setTier:'+tier,'升至 '+tier+' 塑','minor'):covered?flip('switchNative:'+toId('塑造·'+tier),tier+' 塑',active):btn('addBuff:portrait:'+tier,'填入加成','link');
  return buffLine(tier+(alt?' 塑 · 狂想':' 塑')+(allowed?(covered?' · 已配置':' · 手动补充'):' · 未解锁'),cleanStr(line),right,'p'+tier);
 }).join('');
}
function positionRows(){
 return team().map((m,i)=>`<div class="row order"><small>0${i+1}</small>${img('character',m.id,'avatar')}<b class="grow">${esc(m.id)}</b>${btn('move:'+i+':-1',ico('ChevronLeft'),'minor','向左移动',i===0?'disabled':'')}${btn('move:'+i+':1',ico('ChevronRight'),'minor','向右移动',i===3?'disabled':'')}</div>`).join('');
}
function visibleDream(m){
 const d=TurnEffects.dream(m);
 if(m.id==='梅兰妮'&&!m.conditions?.[TurnEffects.dreamKey])d.stage=state().params.dream?4:0;
 return d;
}
function dreamUI(m,rules){
 const {branch,list,stage}=visibleDream(m);
 if(!branch)return '';
 const rank=list.indexOf(branch)+1;
 const info=branch.ranks.map((t,i)=>`<p class="${stage>=i+1?'lit':''}">${i+1} 阶 · ${esc(t)}</p>`).join('');
 const choose=list.length>1?sel('eBranch',rank,list.map((b,i)=>[i+1,b.name]),'狂想分支'):`<b>${esc(branch.name)}</b>`;
 const options=sel('eStage',stage||4,seq(4).map(i=>[i,i+' 阶']),'狂想阶段');
 const lines=rules.map((r,i)=>r.group==='dream'?ruleLine(m,r,i):'').join('');
 const desc=stage&&m.id==='梅兰妮'?'二阶起既定计划强化全队仪式，三阶起每层追加 50% 精神创伤。':stage?'数值按已接入的词条和专属公式计算。治疗、资源和额外释放按实战手动确认。':'开启后选择已解锁阶段，条件效果可单独开关。';
 return block('dream','狂想','Sparkles',`<div class="dream-row">${choose}${options}${flip('toggleDream','启用狂想',!!stage)}</div>
 <details class="dream-desc"><summary>查看四阶说明</summary>${info}</details><small class="buff-note">${desc}</small>${lines}`,stage?stage+' 阶':'未开启');
}
function focusSelect(key,v,title,second=false){
 const count=state().enemy.count,min=second?2:1;
 const items=[[0,'随机均摊'],...seq(count).filter(x=>x>=min).map(i=>[i,i===1?'主目标':'目标 '+i])];
 return sel(key,v>=min&&v<=count?v:0,items,title);
}
function timingList(m){
 const native=nativeList().filter(x=>x.on).map(x=>({name:x.name,id:x.id,type:'native'}));
 const rows=E.rules(m).filter(r=>r.on).map(r=>({name:r.name,id:r.id,type:'rule',event:r.event}));
 const custom=(m.added||[]).flatMap((x,i)=>x.on?[{name:x.name,type:'custom',index:i}]:[]);
 return [...rows,...native,...custom];
}
function timingUI(m){
 const entries=timingList(m);
 const timers=entries.filter(x=>x.type==='custom'?m.added[x.index].turns:m.timers?.[x.id]);
 const content=entries.map((x,i)=>{
  const left=x.type==='custom'?m.added[x.index].turns:m.timers?.[x.id];
  const opts=[[0,x.event?'本轮一次':'手动关闭'],...seq(10).map(t=>[t,t+' 回合'])];
  return buffLine(x.name,x.event?'每回合按所选次数结算':x.type==='custom'?'自定义增益':x.id.startsWith('心相')?'心相':'角色效果',
   sel('duration.'+i,left||0,opts,x.name+'持续回合'));
 }).join('');
 return block('timing','持续回合','ListOrdered',`<small class="buff-note">包含当前回合。确认推进后扣减，到期自动关闭。先开启效果，再选择持续时间。</small>${content}`,timers.length?'计时中 '+timers.length+' 项':'按需设置');
}

function eventUI(m,rules){
 const direct=m.id==='诺谛卡'||rawChar(m).skills.some(s=>s.name==='即兴咒语');
 const choose=direct?buffLine(m.id==='诺谛卡'?'千万道伤痕 · 随机选敌':'即兴咒语 · 主出手选敌','只影响随机段的落点',focusSelect('mainFocus',m.focus,'主出手随机目标')):'';
 const subset=f=>rules.map((r,i)=>f(r)?ruleLine(m,r,i):'').join('');
 const turn=subset(r=>r.group==='turn'),hits=subset(r=>r.event&&!r.event.generic),extra=subset(r=>r.event?.generic);
 const running=rules.filter(r=>r.event&&r.on).reduce((sum,r)=>sum+r.stacks,0);
 if(!turn&&!hits&&!extra)return '';
 return block('events','追击与跨回合','ListOrdered',`<small class="buff-note">次数按整次结算填写。单人只计当前角色，队伍合计时每人的追加次数只计一次。同名追击填总次数，「额外释放」只填追加次数。</small>
 ${choose}${turn?'<h4>此前累积</h4>'+turn:''}${hits?'<h4>追击、反击与回合结算</h4>'+hits:''}
 ${extra?`<details class="dream-desc" ${rules.some(r=>r.event?.generic&&r.on)?'open':''}><summary>额外释放普通咒语</summary>${extra}</details>`:''}`,running?'共 '+running+' 次':'未触发');
}

function buffSections(){
 const m=sourceMember(),native=nativeList(),params=E.controls(state()).filter(p=>p.owner===sourceIndex),rules=E.rules(m);
 const bucket=(group,cube='')=>nativeRows(cube,native,params)+rules.map((r,i)=>r.group===group&&r.cube===cube?ruleLine(m,r,i):'').join('')+addLines(m,group,cube);
 const add=(group,key='')=>btn('addBuff:'+group+':'+toId(key),ico('Plus',14)+'添加','link','添加'+({body:'本体增益',portrait:'塑造增益',cube:'心相增益'})[group]);
 const action=buffLine('本次出手类型','只影响该角色选中的技能，独立追击和中毒单独判断。',sel('actionKind',m.action||'auto',[['auto','自动判断'],['normal','主动出手'],['extra','额外行动'],['chase','追击'],['counter','反击'],['insight','洞知咒语']],m.id+'本次出手类型'));
 const body=bucket('body')||'<p>没有预填的输出词条。点「添加」按技能说明填写增益。</p>';
 const cards=E.equipment(m).map(([name,amp],slot)=>{
  const c=cubes[name],effects=bucket('cube',name);
  return block('cube'+slot,`心相 · ${esc(name)}`,'BookOpenText',
   `<div class="cube-brief">${img('cube',name)}<div>${cubeTags(c)}<p>${hl(descAt(c.desc,amp)||'基础词条已计入。')}</p></div></div>${effects}`,
   c.desc.length?'Lv. '+amp:'',add('cube',name));
 }).join('');
 const portrait=starsInput(m)+portrayRows(m)+addLines(m,'portrait');
 return block('body','本体天赋','Sparkles',action+body,'',add('body'))+
  dreamUI(m,rules)+eventUI(m,rules)+timingUI(m)+block('portrait',TurnEffects.dream(m).stage&&TurnEffects.dream(m).branch.portraits?'狂想塑造':'塑造','Star',portrait,m.portrait+' 塑',add('portrait'))+cards+
  block('personal','个人修正与共鸣','ContactRound',groupedFields('personal',m.personal),m.id,btn('zero:personal','清零','link'))+
  block('extra','全队额外增益','UsersRound',groupedFields('extra',state().extra),'',btn('zero:extra','清零','link'))+
  block('position','出战顺序','ArrowLeftRight',positionRows());
}
function roundSummary(){
 const ledger=current.ledger||[],total=ledger.reduce((sum,x)=>sum+x,0);
 return `<div class="round-nav"><span>第 ${ledger.length+1} 回合${ledger.length?' · 已结算 '+n(total):''}</span>${btn('previewRound','结算并推进','minor')}${ledger.length?btn('clearLedger','清空累计','link'):''}</div>`;
}
function roundPreview(){
 const counts=current.mode==='team'?current.counts:team().map((_,i)=>Number(i===current.slot));
 const next=E.nextRound(state(),counts);
 const amount=result().expected;
 const lines=next.lines.map(x=>`<p>${esc(x)}</p>`).join('');
 popup('推进到下一回合',`<div class="guide"><h3>${current.mode==='team'?'全队':esc(member().id)} · 本回合期望 ${n(amount)}</h3>
 <p>按当前出手次数结算。虚构集先消耗已有层数，再按其他队员每次仪式消耗 5 激情累积。程和光先清空仪式消耗，再计入新增羽刃。</p>
 <p>未设置持续时间的追加次数和一次性触发会归零。计时效果扣减一回合，到期自动关闭。</p>
 <h4>下回合变化</h4>${lines||'<p>没有已配置的层数变化。</p>'}</div>${actions('确认推进','advanceRound')}`);
}

function buffs(){
 const sources=team().map((m,i)=>btn('source:'+i,img('character',m.id,'avatar')+`<span>${esc(m.id)}</span>`,i===sourceIndex?'active':'','查看'+m.id+'提供的增益',`aria-pressed="${i===sourceIndex}"`)).join('');
 return `<div class="buff-panel"><div class="row buff-top"><h2>增益来源</h2><span class="grow"></span>
 ${btn('show:char:'+toId(sourceMember().id),'技能说明'+ico('ChevronRight',14),'link')}
 ${btn('resetBuffs',ico('RotateCcw',14)+'恢复满增益','link')}</div>
 ${roundSummary()}<div class="sources">${sources}</div>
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
  m.conditions[key]={};
  if(row.rank!=null)m.conditions[key].rank=int(row.rank,99);
  if(row.stacks!=null)m.conditions[key].stacks=int(row.stacks,999);
  if(typeof row.on==='boolean')m.conditions[key].on=row.on;
  if(row.focus)m.conditions[key].focus=int(row.focus,5);
 }
 TurnEffects.migrate(m);
 if(['normal','extra','chase','counter','insight'].includes(src.action))m.action=src.action;
 if(src.focus)m.focus=int(src.focus,5);
 m.timers=Object.fromEntries(Object.entries(src.timers||{}).filter(([k,v])=>/^(本体|心相|角色)·/.test(k)&&k.length<=150&&+v>0).slice(0,200).map(([k,v])=>[k,int(v,10)]));
 for(const row of (Array.isArray(src.added)?src.added:[]).slice(0,100)){
  if(!row||!Object.hasOwn(addGroups,row.group)||typeof row.name!=='string')continue;
  if(row.group==='cube'&&!Object.hasOwn(cubes,row.cube))continue;
  if(!['self','team','target','others'].includes(row.target)&&!(typeof row.target==='string'&&row.target.startsWith('id/')&&Object.hasOwn(chars,row.target.slice(3))))continue;
  if(!Object.hasOwn(BuffRules.filterNames,row.filter))continue;
  const values=Object.fromEntries(Object.entries(row.values||{}).filter(([k,v])=>validKey(k)&&Number.isFinite(v)).map(([k,v])=>[k,num(v,-99999,99999)]));
  const clean={group:row.group,name:row.name.slice(0,32),values,filter:row.filter,target:row.target,stacks:int(row.stacks,999),on:row.on===true};
  if(row.group==='portrait')clean.level=int(row.level,5);
  if(row.group==='cube')clean.cube=row.cube;
  if(row.turns)clean.turns=int(row.turns,10);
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
  case 'previewRound':roundPreview();return;
  case 'clearLedger':current.ledger=[];break;
  case 'advanceRound':{
   const counts=current.mode==='team'?current.counts:team().map((_,j)=>Number(j===current.slot));
   current.ledger=[...(current.ledger||[]),result().expected];
   current.state=E.nextRound(state(),counts).state;
   closeModal();break;
  }
  case 'toggleDream':{
   const d=visibleDream(m);
   m.conditions[TurnEffects.dreamKey]={on:!d.stage,rank:d.list.indexOf(d.branch)+1,stacks:m.conditions[TurnEffects.dreamKey]?.stacks||4};break;
  }
  case 'switchRule':{
    const rows=E.rules(m),rule=rows[i];
    if(!rule.on&&rule.excludes)ruleConfig(m,rows.find(r=>r.id===rule.excludes)).on=false;
    ruleConfig(m,rule).on=!rule.on;break;
  }
  case 'switchAdded':m.added[i].on=!m.added[i].on;break;
  case 'setTier':m.portrait=i;break;
  case 'addBuff':customBuff(x,y);return;
  case 'adjust':customBuff(m.added[i].group,m.added[i].cube||'',i);return;
  case 'applyBuff':if(!saveBuff(m))return;break;
  case 'deleteBuff':m.added.splice(editingBuff.index,1);closeModal();break;
  case 'zero':for(const k in labels)(x==='personal'?m.personal:state().extra)[k]=0;break;
  case 'resetBuffs':popup('恢复全队满增益',`<p>狂想恢复四阶，有明确上限的增益按满层开启。追击次数和面板修正将重置，手动添加的词条会保留并关闭。阵容、塑造等级、心相、出手与敌方设置不变。</p>${actions('重置','confirmBuffs')}`);return;
  case 'confirmBuffs':{
   const t=state(),base=E.fullPreset(current.preset);t.params=base.params;t.extra=base.extra;
   for(const a of team()){
     const branch=a.conditions?.[TurnEffects.dreamKey];
     a.off=[];a.conditions=branch?{[TurnEffects.dreamKey]:branch}:{};E.fullMember(a);a.timers={};a.focus=0;a.action='auto';for(const k in labels)a.personal[k]=0;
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
