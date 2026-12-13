'use strict';
const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const esc=escapeHTML;
const n=x=>Math.round(+x||0).toLocaleString('en-US');
const dp=(x,d=1)=>Number(Number(x||0).toFixed(d));
const seq=(length,start=1)=>Array.from({length},(_,i)=>i+start);
const ico=(id,size=17)=>`<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${window.SYMBOLS[id]||''}</svg>`;
const btn=(act,text,cls='',label='',attrs='')=>`<button type="button" data-a="${esc(act)}" class="${cls}" ${label?`title="${esc(label)}" aria-label="${esc(label)}"`:''} ${attrs}>${text}</button>`;
const star='<svg width="15" height="17" viewBox="0 0 16 20" class="diamond" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M8 0Q9 8 16 10Q9 12 8 20Q7 12 0 10Q7 8 8 0M8 5l2.1 5L8 15l-2.1-5Z"/></svg>';
const hl=s=>esc(s).replace(/(\d+(?:\.\d+)?%?)/g,'<em>$1</em>').replace(/\n/g,'<br>');
const stars=i=>`<span class="stars">${'★'.repeat(i)}</span>`;
const sel=(key,v,items,title,cls='')=>`<span class="select ${cls}"><select aria-label="${esc(title)}" title="${esc(title)}" data-k="${key}">${items.map(i=>{const [id,name]=Array.isArray(i)?i:[i,i];return `<option value="${esc(id)}" ${String(id)===String(v)?'selected':''}>${esc(name)}</option>`}).join('')}</select>${ico('ChevronDown',14)}</span>`;
const numeric=(key,v,title,min=0,max=9999,step=0.1,suffix='')=>`<span class="number"><input type="number" aria-label="${esc(title)}" value="${dp(v,3)}" step="${step}" min="${min}" max="${max}" data-k="${key}">${suffix?`<small>${suffix}</small>`:''}</span>`;
const section=(name,more='')=>`<div class="section-title">${star}<h3>${name}</h3>${more}</div>`;
const clone=s=>JSON.parse(JSON.stringify(s));
const keyName='reverse1999.builds.v1';
function read(key,fallback){
  try{return JSON.parse(localStorage.getItem(keyName+key))??fallback}catch{return fallback}
}
let timer;
function toast(msg){
 if(modal.open){
  modal.querySelector('.notice')?.remove();
  const item=document.createElement('div');
  item.className='notice';item.setAttribute('role','status');item.textContent=msg;
  modal.append(item);setTimeout(()=>item.remove(),2600);return;
 }
 const el=$('#notify');el.textContent=msg;el.classList.add('on');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('on'),2400)
}
function storeLocal(key,x){
  try{localStorage.setItem(keyName+key,JSON.stringify(x));return true}
  catch{toast('当前浏览器无法写入本地存储，请导出方案留存');return false}
}
let tab=0,screen='calc',browse={type:'char',q:'',path:'',element:'',rarity:''},editing=null,detailTarget=null;
const state=()=>current.state, member=()=>state().team[current.slot], hero=()=>db.chars[member().id];
const saveCurrent=()=>storeLocal('.current',current);
const rawChar=m=>db.chars[m.id];
const shortSkill=s=>s.type==='普通攻击'?'普攻':s.type;
const hasData=(s,k)=>s&&Object.hasOwn(s,k);
function options(m){return E.options(m)}
function selected(m){const list=options(m);return list.find(s=>s.id===m.skill)||list[0]}
function tagSkill(m,s){return m.override?'自定义':shortSkill(s)}
function nav(){
  $('#nav').innerHTML=[['calc','Calculator','配队计算'],['practice','ListOrdered','五回合打桩'],['compare','ChartNoAxesCombined','方案对比'],['book','BookOpen','数据图鉴']].map(([v,icon,label])=>btn('page:'+v,ico(icon,18)+label,screen===v?'active':'')).join('');
  $('#tools').innerHTML=btn('saved',ico('FolderOpen',19)+'<span>我的方案</span>','plain','我的方案')+'<i></i>'+btn('help',ico('CircleHelp',20),'icon-btn','使用说明');
}
function workspace(){
  return `${lineup()}<div class="columns"><div id="editor" class="panel"></div><aside id="results"></aside><div id="stats" class="panel"></div></div>`
}
function render(){
  nav();
  if(screen==='calc'){
    app.innerHTML=workspace();
    edit();outputs();
  }else if(screen==='practice')renderPractice();
  else if(screen==='compare')renderCompare();
  else renderBook();
}
function popup(title,body,cls=''){
  modal.className=cls;
  modal.innerHTML=`<div class="modal-head"><h2 id="dialogTitle">${title}</h2>${btn('close',ico('X',21),'icon-btn','关闭')}</div><div class="modal-body">${body}</div>`;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
function closeModal(){modal.close();modal.replaceChildren();editing=null;detailTarget=null}
function actions(name,act,cancel='取消',cAct='close'){
  return `<div class="actions">${btn(cAct,cancel,'ghost')}${btn(act,name,'gold')}</div>`
}
function teamAvatars(team){return team.map(m=>img('character',m.id,'avatar')).join('')}
const modeName=cfg=>cfg.mode==='team'?'队伍合计':rawChar(cfg.state.team[cfg.slot]).name+' · '+tagSkill(cfg.state.team[cfg.slot],selected(cfg.state.team[cfg.slot]));
const isDrillSave=cfg=>cfg.savedView!=='calc'&&!!cfg.practice?.actions.length;
function savedScore(cfg){
 return isDrillSave(cfg)?Battle.replay(cfg.state,cfg.practice).total:result(cfg).expected;
}
function saveForm(){
  popup('保存方案',`<div class="row save-preview"><div class="avatars">${teamAvatars(state().team)}</div><strong>${n(screen==='practice'?drillReplay.total:result().expected)}</strong></div>
    <p>记录配队、敌人和增益，已有牌序会保留。本次保存的是${screen==='practice'?'打桩累计':esc(modeName(current))}。方案保存在当前浏览器。</p>
    <label class="name-label">方案名称<input type="text" maxlength="38" id="saveName" value="${esc(presetLabel())} · ${saved.length+1}"></label>${actions('保存','commit')}`);
  $('#saveName').select();
}
function listSaves(){
  popup('我的方案',`<div class="row margin"><small>仅保存在当前浏览器</small>${btn('import',ico('Upload',15)+'导入','link')}${btn('export',ico('Download',15)+'导出全部','link','',saved.length?'':'disabled')}<input id="file" hidden type="file" accept=".json"></div>
  ${saved.length?saved.map((obj,i)=>`<div class="saved-item"><div class="row"><h3>${esc(obj.name)}</h3>${btn('delete:'+i,ico('Trash2',16),'icon-btn','删除方案')}</div><div class="row"><div class="avatars">${teamAvatars(obj.config.state.team)}</div><span>${isDrillSave(obj.config)?"打桩累计":esc(modeName(obj.config))}</span><b>${n(savedScore(obj.config))}</b></div><div class="row">${btn('compare:'+i,'与当前对比','ghost')}${btn('load:'+i,'载入方案','gold')}</div></div>`).join(''):`<div class="empty">${ico('FolderOpen',32)}暂无保存的方案${btn('save','保存当前方案','gold')}</div>`}`,'wide');
}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,9)}
async function importPlans(file){
  if(!file)return;
  try{
    if(file.size>5e6)throw Error();
    const data=JSON.parse(await file.text());
    if(!Array.isArray(data)||!data.length||data.length>250)throw Error();
    const items=data.map(p=>({name:String(p.name).slice(0,38),id:uid(),config:cleanConfig(p.config)}));
    saved=[...items,...saved];storeLocal('.saves',saved);listSaves();toast('已导入 '+items.length+' 个方案');
    if(screen==='compare')renderCompare();
  }catch{toast('无法读取，请使用本站导出的方案文件')}
}
function updateAll(){saveCurrent();render()}
function page(name){
  closeModal();screen=name;
  if(name==='practice'){drillRedo=[];drillView=drillMove=-1}
  if(screen==='book')browse={type:'char',q:'',element:'',path:'',rarity:''};
  render();window.scrollTo(0,0);
}
function numberIn(input){const x=Math.min(+input.max,Math.max(+input.min,+input.value||0));return input.step==='1'?Math.round(x):dp(x,3)}
function updateQuick(){
  const b=$('#quick');
  if(b)b.classList.toggle('visible',innerWidth<=840&&$('.banner').getBoundingClientRect().bottom<0);
}
window.addEventListener('scroll',updateQuick,{passive:true});
window.addEventListener('resize',updateQuick);


const db=window.DB,E=window.RE;
E.init(db);
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const app=$('#app'),modal=$('#modal'),presetNames=['薪血队','术具队','仪式队'];
const roles=['Droplets','Cog','Sparkles'];
const themes=['#7b4747','#5b5442','#315563'];
const colors={'星':'#456673','灵':'#67526d','岩':'#87663f','兽':'#984437','木':'#436755','智':'#847343'};
const chars=db.chars,cubes=db.psychubes;
const elements=['兽','木','星','岩','灵','智'];
const labels=E.labels;
const unit=k=>['atk','hp','def','mdef','flat'].includes(k)?'':'%';
const fresh=(i=0)=>({state:E.fullPreset(i),slot:i===1?2:0,mode:'single',counts:[1,1,1,1],preset:i});
let current=read('.current',fresh()),saved=read('.saves',[]),compare=read('.compare',null);
let drafts=read('.drafts',{});
const team=()=>state().team;
const cleanStr=s=>String(s??'').replace(/<[^>]+>/g,'').replaceAll('\\n','\n').trim();
const descAt=(desc,rank=1)=>cleanStr(Array.isArray(desc)?(desc[rank-1]||desc.at(-1)):desc);
const affinity=x=>String(x||'').match(/[兽星岩木灵智]/g)||[];
const img=(type,id,cl='')=>{
  const key=type+'/'+id,src=window.IMAGES[key];
  if(src)return `<img alt="" draggable="false" class="${cl}" src="${esc(src)}">`;
  return `<span aria-hidden="true" class="fallback ${cl}">${ico(type==='cube'?'BookImage':'Feather',23)}</span>`;
};
const iconFor=c=>affinity(c.afflatus).map(el=>img('element',el)).join('');
function result(cfg=current){
  const {state:t,slot,mode,counts}=cfg;
  const group=t.team.map((_,i)=>E.calc(t,i)),focus=group[slot];
  const ret={...focus,focus,group};
  if(mode==='team')for(const k of ['normal','critical','expected'])ret[k]=group.reduce((sum,x,i)=>sum+E.repeated(x,counts[i],k),0);
  return ret;
}
function presetLabel(){
  const p=current.preset,defaultTeam=E.preset(p).team;
  return team().every((m,i)=>defaultTeam[i].id===m.id)?presetNames[p]:'自选配队';
}
function isTwin(m){return rawChar(m).name==='双生舞伶'}
function lineup(){
  const match=presetLabel()!=='自选配队';
  return `<div class="lineup-head"><h1>${ico('UsersRound',22)}出战队伍</h1>
  <div class="preset-list" aria-label="切换队伍">${presetNames.map((v,i)=>btn('preset:'+i,ico(roles[i],16)+v,(i===current.preset?'active':'')+(i===current.preset&&!match?' modified':''),v,`aria-pressed="${i===current.preset}"`)).join('')}</div>
  <div class="right">${btn('reset',ico('RotateCcw',16)+'<span>重置</span>','plain reset','重置当前预设')}${btn('save',ico('Bookmark',16)+'保存方案','gold')}</div></div>
  <section class="lineup" aria-label="队伍成员">${team().map((m,i)=>{
    const c=rawChar(m),on=i===current.slot,el=affinity(c.afflatus);
    const tone=({'诺谛卡':'#4c6771','塞梅尔维斯':'#8d4349','爱丝琳':'#47665f','野树莓':'#8e684d','赫多涅':'#87595a','双生舞伶':'#866c47','珐琅眼':'#495a79','虚构集':'#985f3b','梅兰妮':'#9c5146'})[m.id]||colors[el[0]]||themes[current.preset];
    const p=window.IMAGES['portrait/'+m.id]?'portrait':'character';
    return `<div class="member ${on?'chosen':''}" style="--color:${tone}" data-name="${esc(m.id)}">
      <button type="button" data-a="pick:${i}" class="card" aria-pressed="${on}" aria-label="配置${esc(c.name)}">
      ${img(p,m.id,'portrait '+(p==='character'?'square':''))}<span class="fade"></span>
      <span class="who"><span class="affinity">${iconFor(c)}<span>${esc(c.type)}创伤</span></span>
      <strong class="${c.name.length>4?'long':''}">${esc(c.name)}</strong><span class="level">${m.portrait} 塑<span></span>${stars(c.rarity)}</span></span>
      </button>${btn('swap:'+i,ico('ArrowLeftRight',15),'swap','更换'+c.name)}
      </div>`
  }).join('')}</section>`;
}
function edit(){
  const tabs=[['ContactRound','角色配置'],['BookOpenText','神秘术'],['Sparkles','增益效果']];
  $('#editor').innerHTML=`<div class="tabs">${tabs.map(([ic,s],i)=>btn('tab:'+i,ico(ic,17)+s,tab===i?'active':'')).join('')}</div>
    <div class="inner" id="tabBody">${[basic,skills,buffs][tab]()}</div>`;
}
function starsInput(m){
  const c=rawChar(m),act=tab===2?"setTier:":"portrait:";
  return `<div class="row baseinfo"><div class="base-title"><h2>${esc(c.name)}</h2><small>${c.rarity>=5?'洞悉 Ⅲ':'洞悉 Ⅱ'} · 满级</small></div><span class="vline"></span><label>塑造</label><div class="souls">${seq(6,0).map(i=>btn(act+i,i,m.portrait===i?'active':'',i?'塑造 '+i+'　'+cleanStr(c.portray?.[i-1]||''):'初始塑造',`aria-pressed="${m.portrait===i}"`)).join('')}</div></div>`
}
function cubeTags(c){
  if(E.isMaterial(c))return '<p>心相培养材料，仅供图鉴查看。</p>';
  if(!E.hasStats(c))return '<p>资料未提供基础面板，仅供图鉴查看。</p>';
  return `<div class="cube-tags"><span>攻击 <b>+${n(c.atk)}</b></span><span>生命 <b>+${n(c.hp)}</b></span>${c.stat&&+c.value?`<span>${esc(c.stat)} <b>+${dp(c.value,2)}%</b></span>`:''}</div>`
}
function cubeBlock(m,second=false){
  const a=second?'2':'',cube=cubes[m['cube'+a]],rank=m['amp'+a]||1;
  const title=second?'第二心相':isTwin(m)?'第一心相':'心相';
  return `${section(title,btn('gear:cube'+a,ico('ArrowLeftRight',14)+'更换心相','link'))}
   <div class="cone-box">${btn('gear:cube'+a,cube?img('cube',cube.id):ico('Plus',28),'cover','选择'+title)}
   ${cube?`<div class="cone-body"><div class="cone-name">${btn('show:cube:'+toId(cube.id),esc(cube.name)+ico('Info',14),'title-button')}${stars(cube.rarity)}<div class="amp">增幅 ${sel('amp'+a,rank,seq(Math.max(1,cube.desc.length)).map(i=>[i,'Lv. '+i]),title+'增幅')}</div></div>
   ${cubeTags(cube)}
   ${btn('show:cube:'+toId(cube.id),hl(descAt(cube.desc,rank)||'查看心相属性'),'cone-desc','查看'+cube.name+'增幅效果')}
   </div>`:btn('gear:cube'+a,'选择心相','link')}</div>`;
}
const skillGlyph=(v,i)=>v.kind==='ult'||v.type?.includes('仪式')?'Sparkles':(/追击|额外|追加/.test(v.type)?'Zap':i===0?'Swords':i===1?'Feather':'WandSparkles');
function basic(){
  const m=member(),c=hero(),s=selected(m),r=E.calc(state(),current.slot),list=options(m);

  return `<div class="config">${starsInput(m)}${cubeBlock(m)}${isTwin(m)?cubeBlock(m,true):''}
  ${section('出手技能',btn('tab:1','全部神秘术'+ico('ChevronRight',14),'link'))}
  <div class="cast-picker">${list.map((v,i)=>btn('choose:'+toId(v.id),`<span class="sigil">${ico(skillGlyph(v,i),20)}</span><span><small>${v.id===m.skill&&m.override?'自定义':v.type}</small><strong>${esc(v.name)}</strong></span>`,'cast'+(v.id===s.id?' active':''),v.name,`aria-pressed="${v.id===s.id}"`)).join('')}</div>
  <div class="cast-summary"><span>${esc(r.skill.damage||c.type)}创伤　·　${castSummary(r.skill)}</span>${rankChoice(m,s)}</div>
  ${warnings(r)}
  <div class="jump-buffs">${btn('tab:2',ico('Sparkles',16)+'增益效果'+ico('ChevronRight',15),'link')}<small>当前出手已启用 ${r.effects.filter(e=>e.on).length} 项增益</small></div>
  </div>`;
}
function rankChoice(m,s){
  return +s.max>1?`<div class="rank-choice">${seq(s.max).map(i=>btn('tier:'+i,`${i} 阶`,i===Math.min(s.max,m.rank)?'active':'')).join('')}</div>`:''
}
function castSummary(v){if(v.summary)return esc(v.summary);
  if(v.manual&&!member().override)return '手动填写倍率';
  const type=+v.targets>4?'群体':+v.targets>1?`最多 ${v.targets} 人`:'单体';
  return `${type}${Number.isFinite(+v.mult)&&+v.mult>0?'　·　倍率 '+dp(v.mult,2)+'%':''}`;
}
const statIcon={atk:'Swords',hp:'Heart',crit:'Crosshair',cd:'Zap',dmg:'Flame',pen:'Target',ult:'Sparkles',incant:'WandSparkles'};
function stats(){
  const r=E.calc(state(),current.slot),s=r.stats;
  return `<div class="panel-heading"><h2>${ico('Activity',19)}战斗面板</h2><span>${esc(hero().name)} · ${tagSkill(member(),r.skill)}</span></div><div class="stat-grid">${Object.keys(statIcon).map(k=>`<div><span>${ico(statIcon[k],15)}${esc(labels[k])}</span><b>${unit(k)?dp(s[k])+'%':n(s[k])}</b></div>`).join('')}</div>`;
}
function skillRows(c,m,book=false){
  const opts=options(m);
  return c.skills.map((s,i)=>{
    const match=opts.find(o=>o.id===s.id||o.name===s.name),chosen=match&&m.skill===match.id;
    const rows=Array.isArray(s.desc)?s.desc.slice(0,TurnEffects.rankCount(s)):[s.desc];
    return `<div class="skill-entry"><div class="row"><span class="sigil">${ico(skillGlyph(match||{},i),19)}</span><h4 class="grow">${esc(s.name)}</h4>
    ${match&&!book?btn('choose:'+toId(match.id),chosen?'已选用':'计算','minor '+(chosen?'lit':'')):''}</div>
    ${rows.map((v,j)=>`<p>${rows.length>1?`<b class="subheading">${j+1} 阶</b> `:''}${hl(cleanStr(v))}</p>`).join('')}</div>`
  }).join('');
}
function listText(arr,header){
  if(!arr||!arr.length)return '';
  return section(header)+arr.map((v,i)=>`<div class="detail-entry"><p><b class="subheading">${header==='塑造'?i+1+' 塑':''}</b> ${hl(cleanStr(typeof v==='object'?v.desc||v.name:v))}</p></div>`).join('')
}
function profiles(c){
  return listText(c.insight,'洞悉')+listText(c.portray,'塑造')+listText(c.euphoria,'狂想');
}
function skills(){
  const c=hero(),m=member();
  return `<div class="inner-heading"><h2>${esc(c.name)} · 神秘术</h2>${btn('override',ico('SlidersHorizontal',15)+'自定义倍率','link')}</div>
    <p class="muted">下方为基础技能说明。塑造和战斗条件对伤害的修正请查看计算明细。</p>
    ${skillRows(c,m)}${options(m).filter(s=>!c.skills.some(x=>x.id===s.id)).map(s=>`<div class="skill-entry"><div class="row"><h4 class="grow">${esc(s.name)}</h4>${btn('choose:'+toId(s.id),s.id===m.skill?'已选用':'计算','minor '+(s.id===m.skill?'lit':''))}</div><p>${esc(s.desc)}</p></div>`).join('')}${profiles(c)}`;
}
function paramField(v){
  const {key,min,max,step,unit,label}=v,x=state().params[key]??v.default;
  if(min===0&&max===1&&step===1)return btn('param:'+key,`<span>${+x?'开启':'关闭'}</span><i class="toggle ${+x?'on':''}"></i>`,'broken',label,`role="switch" aria-checked="${!!+x}"`);
  return numeric('params.'+key,x,label,min,max,step||1,unit||'');
}
function warnings(r){
  return r.warnings?.length?`<div class="caution">${[...new Set(r.warnings)].map(t=>esc(t)).join('<br>')}</div>`:'';
}
const toId=encodeURIComponent;
const enemyFields={real:['现实防御',0,99999,1],mental:['精神防御',0,99999,1],critRes:['抗暴率',0,999,.1,'%'],critDef:['暴击防御',0,999,.1,'%'],reduce:['受创减免',-999,999,.1,'%']};
const damages=['现实','精神','本源'];
function enemyUI(){
  const e=state().enemy;
  return `<section class="panel" id="enemy"><div class="panel-heading"><h2>${ico('ScanFace',20)}敌方设置</h2>${btn('enemyReset',ico('RotateCcw',14)+'重置','link')}</div>
    <div class="enemy-body">
    <label>敌方数量${sel('enemy.count',e.count,seq(5).map(i=>[i,i+' 人']),'敌方数量')}</label>
    <label>敌方灵感${sel('enemy.afflatus',e.afflatus,[['无','无克制'],...elements],'敌方灵感')}</label>
    ${Object.entries(enemyFields).map(([k,[t,l,h,g,u]])=>`<label>${t}${numeric('enemy.'+k,e[k],t,l,h,g,u)}</label>`).join('')}
    <div id="hit"></div></div></section>`;
}
function perTarget(r,group){
 if(!group)return E.perEnemy(r);
 const totals=Array(state().enemy.count).fill(0);
 r.group.forEach((x,i)=>E.perEnemy(x,current.counts[i]).forEach((v,j)=>totals[j]+=v));
 return totals;
}
function damageUI(r){
  const group=current.mode==='team',m=member();
  const rows=group?r.group.map((v,i)=>[team()[i].id,'pick:'+i,img('character',team()[i].id,'avatar'),E.repeated(v,current.counts[i]),i===current.slot,v.skill.name+' × '+current.counts[i]]):
    options(m).map((s,i)=>{
      const active=s.id===m.skill;
      let v=r.focus;
      if(!active){
        const t={...state(),team:team().slice()};
        t.team[current.slot]={...m,skill:s.id,override:null};
        v=E.calc(t,current.slot);
      }
      return [s.name,'choose:'+toId(s.id),`<span class="mini-skill">${ico(skillGlyph(s,i),16)}</span>`,v.expected,active,`${v.skill.name} · ${active&&m.override?'自定义':s.type} ${s.max>1?s.rank+' 阶':''}`]
    });
  const max=Math.max(1,...rows.map(d=>d[3]));
  return `<div class="banner"><div class="row banner-top"><h2>${star}期望伤害</h2><small>${group?'队伍合计':r.skill.damage+'创伤'}</small>${btn('details','计算明细'+ico('ChevronRight',14),'how')}</div>
    <div class="figure" aria-live="polite">${n(r.expected)}</div>
    ${state().enemy.count>1?'<div class="enemy-distribution">'+perTarget(r,group).map((v,j)=>'<span>'+(j?'目标 '+(j+1):'主目标')+' <b>'+n(v)+'</b></span>').join('')+'</div>':''}
    ${(group?r.group:[r]).flatMap(v=>v.additions).map(a=>'<div class="extra-result">'+esc(a.name)+' × '+a.count+'　+'+n(a.expected)+'</div>').join('')}
    <div class="extremes"><div>未暴击<strong>${n(r.normal)}</strong></div><i></i><div>全暴击<strong>${n(r.critical)}</strong></div></div></div>
    <div class="breakdown"><div class="breakdown-head"><h3>${ico('ChartNoAxesColumn',18)}${group?'队员贡献':'技能对比'}</h3><div class="segments">${['当前角色','队伍合计'].map((t,i)=>btn('mode:'+i,t,group===!!i?'active':'')).join('')}</div></div>
    ${rows.map(([name,act,icon,num,active,title],i)=>btn(act,icon+`<span class="label">${esc(name)}${group?' ×'+current.counts[i]:''}</span><span class="bar"><i style="width:${num/max*100}%"></i></span><strong>${n(num)}</strong>`,'damage-row'+(active?' active':''),title)).join('')}
    <div class="skill-foot"><span>${group?'同一条件下各次出手相加':`${esc(m.id)} · ${tagSkill(m,r.skill)} · 命中 ${r.targets.length} 人`}</span>${group?btn('rotation',ico('ListOrdered',15)+'编辑出手','link'):btn('override',ico('SlidersHorizontal',14)+(m.override?'倍率已修改':'自定义倍率'),'link')}</div></div>`;
}
function outputs(live=false){
  const r=result();
  if(!live)$('#results').innerHTML=`<section id="damage" class="panel"></section>${enemyUI()}<div id="model-note">${btn('help',ico('Info',14)+'按单次出手估算 · 查看计算说明','model-link')}</div><button id="quick" data-a="jump"></button>`;
  $('#damage').innerHTML=damageUI(r);
  $('#hit').innerHTML=`有效暴击率 <b>${r.skill.damage==='本源'?'—':dp(r.hit*100)+'%'}</b>`;
  $('#stats').innerHTML=stats();
  $('#quick').innerHTML=`${ico('ChartNoAxesColumn',18)}${current.mode==='team'?'队伍合计':esc(hero().name)+' · 期望伤害'}<strong>${n(r.expected)}</strong>${ico('ChevronUp',16)}`;
  if(live&&$('.cast-summary>span'))$('.cast-summary>span').innerHTML=`${esc(r.skill.damage)}创伤　·　${castSummary(r.skill)}`;
  if(live&&tab===2)syncBuffLabels();
  updateQuick();
}
function details(){
  const r=result();
  const content=r.group.map((v,i)=>{
    if(current.mode==='single'&&i!==current.slot)return '';
    const f=v.factors;
    const count=current.mode==='team'?current.counts[i]:1;
    const total=E.repeated(v,count);
    const titles={direct:v.usesHp?'生命换算主段':v.skill.damage+'主段',life:'生命附加段',random:'随机命中段',pure:'附加本源',fixed:'固定与稳态伤害'};
    const split=E.parts(v,count).filter(a=>a.value||a.key==='event').map(a=>{
      const pct=total?100*a.value/total:0;
      const name=a.key==='event'?a.name+' × '+a.count:titles[a.key];
      return `<div class="part-line"><span>${esc(name)}</span><i><u style="width:${pct}%"></u></i><small>${dp(pct)}%</small><b>${n(a.value)}</b></div>`;
    }).join('');
    const factors=[['主目标基础值',n(f.raw)],['有效防御',dp(v.defense)],['创伤倍率',dp(f.dmg,4)],['威力倍率',dp(f.might,4)],['灵感倍率',dp(f.afflatus)],['独立增伤倍率',dp(f.final)],['暴击期望倍率',dp(f.crit,4)],['有效暴击率',v.skill.damage==='本源'?'—':dp(v.hit*100)+'%']];
    return `<section class="math">${section(esc(team()[i].id)+' · '+esc(v.skill.name)+(current.mode==='team'?' × '+current.counts[i]:'') )}
      <p>${v.skill.damage}创伤 · ${v.skill.summary||'主目标倍率 '+dp(v.skill.mult,2)+'%'} · ${v.targets.length} 个目标</p>
      <div class="part-box"><div><b>期望伤害构成</b><strong>${n(total)}</strong></div>${split||'<p>当前没有伤害贡献</p>'}</div>
      ${v.postLimit&&count>v.limited?`<p>前 ${v.limited} 次享受限次增益，后 ${count-v.limited} 次按失效后的面板计算。</p>`:''}
      ${v.targets.some(t=>t.hit!==v.hit)?'<p>主目标和副目标分别计算暴击。下方倍率为主目标数值。</p>':''}
      ${v.notes.map(t=>`<p>${esc(t)}</p>`).join('')}
      <div class="factor-grid">${factors.map(([t,x])=>`<div><small>${t}</small><b>${x}</b></div>`).join('')}</div>
      <div class="target-row"><span>${v.replacesMain?'主出手未另计':'单次命中'}</span><span>基础值</span><span>技能倍率</span><span>期望伤害</span></div>
      ${v.targets.map((a,j)=>`<div class="target-row"><span>${j?'目标 '+(j+1):'主目标'}</span><b>${n(a.raw)}</b><b>${dp(a.mult,2)}%</b><em>${n(a.expected)}</em></div>`).join('')}
      ${v.distribution.length>1?`<p>含追加的目标合计　${E.perEnemy(v,count).map((x,j)=>(j?'目标 '+(j+1):'主目标')+' '+n(x)).join('　·　')}</p>`:''}
      <details><summary>已计入的条件效果</summary>${v.effects.filter(x=>x.on).map(x=>`<p>${esc(team()[x.owner].id)} · ${esc(x.name)}　${esc(x.desc)}</p>`).join('')||'<p>无</p>'}</details>
      ${v.ignored.length?`<details><summary>已开启但不适用于本次主段（${v.ignored.length}）</summary>${v.ignored.map(x=>`<p>${esc(team()[x.owner].id)} · ${esc(x.source)} · ${esc(x.name)}</p>`).join('')}</details>`:''}
      ${warnings(v)}</section>`
  }).join('');
  popup('计算明细',`<div class="row save-preview"><b>${esc(modeName(current))}</b><strong>${n(r.expected)}</strong></div>
    <p>伤害构成按实际出手次数汇总，独立追加只算一次。下方单次命中表展示原技能各目标的基础值与期望，不含独立追击。将基础值乘以各项倍率，再加固定伤害和附加本源期望。显示值四舍五入，合计使用未取整值。</p>${content}
    <div class="actions">${btn('help','模型说明','ghost')}${btn('close','知道了','gold')}</div>`,'wide');
}
function custom(){
 const m=member(),s=selected(m),v=m.override||s;
 popup('自定义倍率',`<h3>${esc(m.id)} · ${esc(s.name)}</h3><p>以攻击力为基础，覆盖这张牌的原有倍率、生命换算及额外段。保留技能类型与增益。切换技能会清除修改。</p>
  <div class="custom-fields"><label>创伤类型${sel('custom.damage',v.damage,damages,'创伤类型')}</label><label>技能倍率${numeric('custom.mult',v.mult,'技能倍率',0,999999,.1,'%')}</label>
  <label>最多命中${sel('custom.targets',v.targets,[...seq(5).map(i=>[i,i+' 人']),[99,'全体']],'最多命中')}</label></div>${actions('应用','applyCustom','恢复技能默认','clearCustom')}`);
}
function rotation(){
 popup('编辑出手',`<p>为每人选择一项技能和释放次数。重复出手沿用相同面板与战斗条件，次数设为 0 可排除该角色的直接伤害，保留增益。</p>
 ${team().map((m,i)=>`<div class="rotation"><div class="row">${img('character',m.id,'avatar')}<b>${esc(m.id)}</b></div><div class="row">
 ${sel('rotSkill.'+i,m.skill,options(m).map(x=>[x.id,x.name+(m.override&&m.skill===x.id?'（自定义）':'')]),m.id+'技能')}
 ${numeric('rotCount.'+i,current.counts[i],m.id+'次数',0,99,1,'次')}</div></div>`).join('')}${actions('应用','applyRotation')}`,'wide');
}
function help(){
 const link=(url,t)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${t}</a>`;
 popup('数据来源与计算说明',`<div class="guide">
 <h3>选择预设，调整本次出手</h3>
 <p>选中角色卡编辑该队员，右上角双箭头可换人。三个预设分别记住上次修改，重置只影响当前预设。可保存方案、导出 JSON 备份，或与初始预设对比。</p>
 ${[['诺谛卡','按薪血消耗估算生祭次数，随机命中均摊到场上敌人。可调整「请勿回头」阶次，开启「影子盛宴」可将其他三人的部分影子行头集中给指定队员。'],['双生舞伶','两张不同心相的面板叠加。术具威力与对应术法或仪式威力加算。交感能量、岩能量、攻击次数分别填写，赫多涅的记录伤害需手填。'],['虚构集','激情决定仪式威力，独白与群像分开结算。梅兰妮默认开启狂想，其他角色使用基础技能。']].map(([t,s],i)=>`<p><em>${presetNames[i]} · ${t}</em>　${s}</p>`).join('')}
 <h3>手动判断触发条件</h3>
 <p>本体天赋、塑造和心相分开管理。先选提供增益的队员，按实战切换开关并选择层数或档位。档位与说明中的效果顺序对应，触发条件与互斥状态由你确认。抗暴率和暴击防御降低分别折算为攻击方暴击率与暴击创伤提升。</p>
 <p>点分类旁的「添加」可以输入额外加成。塑造词条只在等级足够且该塑造开启时生效，心相词条仅随对应心相生效。选择指定角色时，换人不会把加成交给新队员。选择「单体目标」则跟随面板上方的目标设置。</p>
 <h3>计算范围</h3>
 <p>默认使用角色满级基础面板、满级心相、0 塑与增幅 1。预设的部分增益按已触发或满层计算，请在「增益效果」按来源切换队员。选中辅助不会切换正在测算的角色。共鸣和调频请在对应角色的「个人修正与共鸣」中填写。</p>
 <p>队伍合计按指定出手次数相加，未模拟发牌、回合、资源循环、增益持续时间和全部追击。预设成员与配套心相已单独处理部分条件效果，其他角色按可识别的首段基础倍率估算，并匹配部分入场效果和塑造，心相面板常驻，条件效果需手动开关。标有「已配置」的塑造仅影响已写入的规则及对应手动加成。追击次数按本次结算合计。推进回合会清空已结算的追加次数并保留持续条件，请按实战关闭过期效果。狂想中的资源生成、治疗、随机目标和行动顺序由玩家判断。</p>
 <p>现实与精神创伤分别扣对应防御。有效防御 = 防御 ×（1 − 减防）×（1 − 穿透）。普通攻击段基础值 =（攻击力或生命换算值 − 有效防御）× 倍率，最低为零。灵感克制乘 1.3。本源段默认忽略防御与暴击，37 和爱兹拉的附加本源可暴击。固定追加按每个命中目标加算。</p>
 <p>暴击率按暴击技巧 ÷ 30 换算，初始暴击创伤按 130% + 暴击技巧 ÷ 20 换算。两者分别扣除敌方抗暴率、暴击防御。有效暴击率限制在 0 至 100%。</p>
 <h3>资料与素材</h3>
 <p>${link('https://uttu.merui.net/profiles/','UTTU 角色')} · ${link('https://uttu.merui.net/psychubes/','心相')} · ${link('https://wiki.biligame.com/reverse1999/角色图鉴','BWiki 图鉴')} · ${link('https://github.com/myssal/Reverse-1999-CN-Asset','素材库')} · ${link('https://www.taptap.cn/moment/472076228841439859','伤害公式')} · ${link('https://reverse1999.fandom.com/wiki/Critical_Technique','暴击技巧')}</p>
 <p>阵容参考　${link('https://www.taptap.cn/moment/880233124024288862','薪血')} · ${link('https://www.gamsgo.com/zh-tw/blog/reverse-1999-team-tier-list','术具')} · ${link('https://www.taptap.cn/moment/844523082327526203','仪式')}</p>
 <p>非官方玩家工具，资料为离线快照，角色和心相等素材权利归原权利人所有。图标采用 Lucide。本站结果仅用作配队估算。</p></div>`,'wide');
}
function filters(){
 const person=browse.type==='char';
 const props=person?elements:[...new Set(Object.values(cubes).map(c=>c.stat).filter(Boolean))];
 return `<div class="filters"><label class="search">${ico('Search',18)}<input id="query" type="search" autocomplete="off" placeholder="搜索${person?'角色':'心相'}名称" aria-label="搜索名称" value="${esc(browse.q)}"></label>
 ${sel('filter.element',browse.element,[['',person?'全部灵感':'全部属性'],...props],person?'灵感':'属性')}${sel('filter.rarity',browse.rarity,[['','全部星级'],...[6,5,4,3,2].map(v=>[v,v+' 星'])],'星级')}
 <small id="found"></small></div><div id="collection" class="gallery"></div>`;
}
function renderBook(){
 app.innerHTML=`<div class="page-head"><h1>${ico('LibraryBig',21)}数据图鉴</h1>${btn('page:calc','返回计算','ghost')}</div>
 <div class="panel library"><div class="tabs">${['char','cube'].map((k,i)=>btn('book:'+k,(i?'心相':'角色')+' · '+Object.keys(i?cubes:chars).length,browse.type===k?'active':'')).join('')}</div>${filters()}</div>`;
 collection();
}
function pick(type,key){
 editing=key;
 browse={type,q:'',element:'',rarity:''};
 popup(type==='char'?'更换角色 · '+(key+1)+' 号位':'更换'+(key==='cube2'?'第二':'')+'心相',filters(),'pick-dialog');
 collection();
 if(innerWidth>840)$('#query').focus();
}
function collection(){
 const person=browse.type==='char',book=screen==='book';
 const q=browse.q.toLowerCase().trim(),chosen=book?'':person?team()[editing].id:member()[editing];
 const arr=Object.values(person?chars:cubes).filter(c=>(person||book||E.equippable(c))&&[c.name,c.ename].join(' ').toLowerCase().includes(q)&&(!browse.element||(person?c.afflatus.includes(browse.element):c.stat===browse.element))&&(!browse.rarity||c.rarity==browse.rarity));
 const ids=new Set(team().map(m=>m.id));
 arr.sort((a,b)=>(b.id===chosen)-(a.id===chosen)||b.rarity-a.rarity);
 $('#found').textContent=arr.length+' 项';
 $('#collection').innerHTML=arr.map(c=>{
    const used=!book&&(person?ids.has(c.id):c.id===member()[editing==='cube'?'cube2':'cube']);
    const old=c.id===chosen;
    const label=old?'当前':used?(person?'已上阵':'已装备'):'';
    const action=(book?'show:':'take:')+browse.type+':'+toId(c.id);
    return btn(action,`<span class="tile ${person?'':'lc'}" style="--color:${person?colors[affinity(c.afflatus)[0]]||'#38493d':'#655133'}">${img(person?'character':'cube',c.id,'art')}${person?img('element',affinity(c.afflatus)[0],'element'):''}${stars(c.rarity)}</span>
    <b>${esc(c.name)}</b><small>${esc(person?c.afflatus+' · '+c.type:E.isMaterial(c)?'培养材料':!E.hasStats(c)?'仅图鉴':c.stat||'基础属性')}</small>${label?`<span class="flag">${label}</span>`:''}`,old?'equipped':'',c.name,used&&!old?'disabled':'');
 }).join('')||'<div class="empty">没有符合条件的结果</div>';
}
function showItem(type,id){
 if(type==='char'){
  const c=chars[id];
  popup(esc(c.name),`<div class="row book-person">${img('character',id)}<div><h3>${esc(c.ename)}</h3>${stars(c.rarity)}<p>${esc(c.afflatus)}灵感 · ${esc(c.type)}创伤 · 满级</p></div></div>
    <div class="factor-grid">${[['攻击',c.atk],['最大生命',c.hp],['现实防御',c.def],['精神防御',c.mdef],['暴击技巧',c.critTech]].map(([t,v])=>`<div><small>${t}</small><b>${n(v)}</b></div>`).join('')}</div>
    ${section('神秘术')}${skillRows(c,E.member(id),true)}${profiles(c)}`,'wide');
 }else{
  const c=cubes[id];
  popup(esc(c.name),`<div class="row book-cone">${img('cube',id)}<div><h3>${esc(c.ename)}</h3>${stars(c.rarity)}${cubeTags(c)}</div></div>${section(E.isMaterial(c)?'材料用途':'心相增幅')}${c.desc.map((s,i)=>`<div class="detail-entry"><b class="subheading">Lv. ${i+1}</b><p>${hl(cleanStr(s))||'无额外效果'}</p></div>`).join('')||'<p>无额外效果</p>'}`,'wide');
 }
}
function renderCompare(){
 const plans=presetNames.map((name,i)=>({name:name+' · 初始',config:fresh(i),id:'p'+i})).concat(saved);
 const right=plans.find(p=>p.id===compare)||plans[(current.preset+1)%3];
 const left={name:'当前 · '+presetLabel(),config:current};
 const rows=[left,right].map(({config})=>result(config));
 const table=[['期望伤害','expected'],['未暴击','normal'],['全暴击','critical']];
 app.innerHTML=`<div class="page-head"><h1>${ico('ChartNoAxesCombined',22)}方案对比</h1>${btn('page:calc','返回计算','ghost')}</div>
 <div class="panel comparison"><div class="row compare-bar"><b>对比方案</b>${sel('compare',right.id,plans.map(p=>[p.id,p.name]),'对比方案')}${btn('saved',ico('FolderOpen',16)+'我的方案','link')}</div>
 <div class="plan-grid">${[left,right].map(({name,config:c},i)=>`<div class="plan"><h3>${esc(name)}</h3><div class="avatars">${teamAvatars(c.state.team)}</div><small>${esc(modeName(c))}</small>
 <p>${esc(c.mode==='team'?'共 '+c.counts.reduce((a,b)=>a+b,0)+' 次出手':rows[i].skill.name)}</p><strong>${n(rows[i].expected)}</strong><p>期望伤害</p>
 <p>${c.state.enemy.count} 人 · ${c.state.enemy.afflatus}灵感</p></div>`).join('')}</div>
 <div class="compare-row"><span>伤害指标</span><span>当前</span><span>对比</span><span>当前相对变化</span></div>
 ${table.map(([name,k])=>{const a=rows[0][k],b=rows[1][k];return `<div class="compare-row"><span>${name}</span><b>${n(a)}</b><b>${n(b)}</b><b class="${a>b?'up':a<b?'down':''}">${b?(a>b?'+':'')+dp((a/b-1)*100,2)+'%':'—'}</b></div>`}).join('')}
 ${current.mode!==right.config.mode||JSON.stringify(current.state.enemy)!==JSON.stringify(right.config.state.enemy)?'<div class="caution">两个方案的统计模式或敌方条件不同，比较前请留意。</div>':''}
 <p>两边使用各自保存的出手与增益条件。初始预设始终显示原始数据。</p></div>`;
}
function cleanConfig(value){
 const t=value.state,number=(x,l,h)=>{if(!Number.isFinite(+x))throw Error();return Math.max(l,Math.min(h,+x))};
 const int=(x,l,h)=>Math.round(number(x,l,h));
 if(!Array.isArray(t.team)||t.team.length!==4||new Set(t.team.map(m=>m.id)).size!==4)throw Error();
 const out=fresh(int(value.preset,0,2)),o=out.state;
 if(!t.team.some(m=>m?.fullBuffs))o.params=E.preset(out.preset).params;
 out.slot=int(value.slot,0,3);
 if(Array.isArray(value.ledger))out.ledger=value.ledger.map(v=>number(v,0,Number.MAX_SAFE_INTEGER));
 out.mode=value.mode==='team'?'team':'single';
 out.counts=seq(4,0).map(i=>int(value.counts[i],0,99));
 const stat=(src,target)=>{for(const k in labels)target[k]=number(src[k]||0,-99999,99999)};
 stat(t.extra,o.extra);
 o.team=t.team.map(m=>{
   if(typeof m.id!=='string'||!Object.hasOwn(chars,m.id))throw Error();
   const z=E.member(m.id);z.fullBuffs=m.fullBuffs===true;
   z.portrait=int(m.portrait,0,5);
   for(const suffix of isTwin(m)?['','2']:['']){
     const id=m['cube'+suffix];
     if(typeof id!=='string'||!Object.hasOwn(cubes,id)||!E.equippable(cubes[id]))throw Error();
     z['cube'+suffix]=id;z['amp'+suffix]=int(m['amp'+suffix],1,Math.max(1,cubes[id].desc.length));
   }
   if(z.cube===z.cube2)throw Error();
   z.rank=int(m.rank,1,3);
   if(options(z).some(a=>a.id===m.skill))z.skill=m.skill;
   if(m.override)z.override={damage:damages.includes(m.override.damage)?m.override.damage:rawChar(m).type,targets:m.override.targets===99?99:int(m.override.targets,1,5),mult:number(m.override.mult,0,999999)};
   z.off=m.off.filter(k=>typeof k==='string'&&k.length<200).slice(0,100);
   cleanBuffs(m,z);stat(m.personal,z.personal);return z;
 });
 o.buffTarget=int(t.buffTarget,0,3);
 for(const {key,min,max} of [...allControls,...E.controls(o)])o.params[key]=int(t.params[key]??o.params[key],min,max);
 for(const [k,[,l,h,g]] of Object.entries(enemyFields))o.enemy[k]=(g===1?int:number)(t.enemy[k],l,h);
 o.enemy.afflatus=elements.includes(t.enemy.afflatus)?t.enemy.afflatus:'无';
 o.enemy.count=int(t.enemy.count,1,5);
 if(value.practice)out.practice=Battle.clean(value.practice,o);
 if(value.savedView==='calc'||value.savedView==='practice')out.savedView=value.savedView;
 return out;
}
const allControls=[0,1,2].flatMap(i=>E.controls(E.preset(i)));
function setSkill(m,id){
 if(m.skill!==id){m.skill=id;m.override=null}
}
function changePreset(i,reset=false){
 if(current.preset!==i)drafts[current.preset]=clone(current);
 else if(!reset)return;
 current=!reset&&drafts[i]?clone(drafts[i]):fresh(i);
 if(reset)delete drafts[i];
 storeLocal('.drafts',drafts);tab=0;updateAll();
}
function exportSaved(){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([JSON.stringify(saved,null,2)],{type:'application/json'}));
 a.download='暴雨演算-我的方案.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
function applyInputs(input){
 const [base,key]=input.dataset.k.split('.');
 const v=numberIn(input);
 if(base==='personal')sourceMember().personal[key]=v;
 else if(base==='rStack'){
   const m=sourceMember(),row=E.rules(m)[+key];ruleConfig(m,row).stacks=v;
 }
 else if(['enemy','params','extra'].includes(base))state()[base][key]=v;
 else return;
 if(base==='params')for(const other of $$('input[data-k]'))if(other!==input&&other.dataset.k===input.dataset.k)other.value=v;
 saveCurrent();outputs(true);
}
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='query'){browse.q=el.value;collection()}
 if(el.type==='number'&&el.dataset.k)applyInputs(el);
});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.id==='file')return importPlans(el.files[0]);
 if(!el.dataset.k)return;
 const [base,key]=el.dataset.k.split('.'),value=el.value;
 if(el.type==='number'){el.value=numberIn(el);applyInputs(el);return}
 switch(base){
  case 'amp':case 'amp2':member()[base]=+value;break;
  case 'buffTarget':state().buffTarget=+value;break;
  case 'actionKind':sourceMember().action=value;break;
  case 'mainFocus':sourceMember().focus=+value;break;
  case 'eventFocus':{
   const m=sourceMember();ruleConfig(m,E.rules(m)[+key]).focus=+value;break;
  }
  case 'duration':{
   const m=sourceMember(),x=timingList(m)[+key];
   if(x.type==='custom')m.added[x.index].turns=+value;
   else {m.timers??={};if(+value)m.timers[x.id]=+value;else delete m.timers[x.id]}
   break;
  }
  case 'eBranch':case 'eStage':{
   const m=sourceMember(),k=TurnEffects.dreamKey;
   m.conditions[k]={rank:1,stacks:4,...m.conditions[k],on:true,[base==='eBranch'?'rank':'stacks']:+value};break;
  }
  case 'rTier':{
   const m=sourceMember(),row=E.rules(m)[+key];ruleConfig(m,row).rank=+value;break;
  }
  case 'enemy':state().enemy[key]=key==='afflatus'?value:+value;break;
  case 'filter':browse[key]=value;collection();return;
  case 'compare':compare=value;storeLocal('.compare',compare);renderCompare();return;
  default:return;
 }
 updateAll();
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='saveName')$('[data-a="commit"]').click()});
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-a]');
 if(!b||b.disabled)return;
 const [a,x,y]=b.dataset.a.split(':').map(decodeURIComponent),i=+x,m=member(),t=state();
 switch(a){
  case 'close':closeModal();return;
  case 'jump':$('#damage').scrollIntoView();return;
  case 'drill':practiceAction(x,y);return;
  case 'page':page(x);return;
  case 'tab':tab=i;sourceIndex=current.slot;edit();return;
  case 'preset':changePreset(i);return;
  case 'reset':popup('重置'+presetNames[current.preset],`<p>将当前预设的阵容、出手和敌方条件恢复到初始值，已保存的方案会保留。</p>${actions('重置','confirmReset')}`);return;
  case 'confirmReset':closeModal();changePreset(current.preset,true);return;
  case 'pick':sourceIndex=current.slot=i;break;
  case 'swap':pick('char',i);return;
  case 'gear':pick('cube',x);return;
  case 'book':browse={type:x,q:'',element:'',rarity:''};renderBook();return;
  case 'show':showItem(x,y);return;
  case 'take':
   if(x==='char'){
    if(team()[editing].id!==y)team()[editing]=E.fullMember(E.member(y));
    current.slot=editing;tab=0;
   }else if(m[editing]!==y){
    m[editing]=y;m[editing==='cube2'?'amp2':'amp']=1;
   }
   closeModal();break;
  case 'portrait':m.portrait=i;break;
  case 'tier':m.rank=i;break;
  case 'choose':setSkill(m,x);break;
  case 'mode':current.mode=i?'team':'single';break;
  case 'param':t.params[x]=1-t.params[x];break;
  case 'enemyReset':t.enemy=E.preset(current.preset).enemy;break;

  case 'move':{
    const j=i+Number(y);
    if(j<0||j>3)return;
    for(const arr of [team(),current.counts])[arr[i],arr[j]]=[arr[j],arr[i]];
    const move=k=>k===i?j:k===j?i:k;
    sourceIndex=move(sourceIndex);current.slot=move(current.slot);t.buffTarget=move(t.buffTarget);break;
  }
  case 'details':details();return;
  case 'override':custom();return;
  case 'clearCustom':m.override=null;closeModal();break;
  case 'applyCustom':m.override={damage:$('[data-k="custom.damage"]').value,mult:numberIn($('[data-k="custom.mult"]')),targets:+$('[data-k="custom.targets"]').value};closeModal();break;
  case 'rotation':rotation();return;
  case 'applyRotation':team().forEach((z,j)=>{setSkill(z,$(`[data-k="rotSkill.${j}"]`).value);current.counts[j]=numberIn($(`[data-k="rotCount.${j}"]`))});closeModal();break;
  case 'help':help();return;
  case 'save':saveForm();return;
  case 'commit':{
    const name=$('#saveName').value.trim()||presetLabel();
    saved.unshift({name,config:{...clone(current),savedView:screen==='practice'?'practice':'calc'},id:uid()});closeModal();
    if(storeLocal('.saves',saved))toast('已保存「'+name+'」');
    if(screen==='compare')renderCompare();return;
  }
  case 'saved':listSaves();return;
  case 'delete':popup('删除方案',`<p>确认删除「${esc(saved[i].name)}」？</p>${actions('删除','remove:'+i,'取消','saved')}`);return;
  case 'remove':saved.splice(i,1);storeLocal('.saves',saved);listSaves();if(screen==='compare')renderCompare();return;
  case 'compare':compare=saved[i].id;storeLocal('.compare',compare);page('compare');return;
  case 'load':drafts[current.preset]=clone(current);storeLocal('.drafts',drafts);current=clone(saved[i].config);tab=0;saveCurrent();page(isDrillSave(current)?'practice':'calc');return;
  case 'import':$('#file').click();return;
  case 'export':exportSaved();return;
  default:buffAction(a,x,y);return;
 }
 updateAll();
});
modal.addEventListener('cancel',e=>{e.preventDefault();closeModal()});
try{current=cleanConfig(current)}catch{current=fresh()}
for(const key of Object.keys(drafts)){
 try{drafts[key]=cleanConfig(drafts[key])}catch{delete drafts[key]}
}
saved=saved.flatMap(item=>{try{return [{...item,config:cleanConfig(item.config)}]}catch{return []}});
render();



