'use strict';
const db=window.DB, E=window.HSR;
E.init(db);
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const app=$('#app'), modal=$('#modal'), presetNames=['黄泉虚无队','希儿量子队','飞霄追击队','真伤演示队','姬子启行队','遐蝶记忆队','卡黑海瑟音 DoT 队','流萤超击破队','星神阿哈欢愉队'];
const colors={Thunder:'#8861cf',Fire:'#be5b57',Wind:'#45bca3',Ice:'#4b88c6',Physical:'#9d9ca6',Imaginary:'#bc8a43',Quantum:'#6154b3'};
const paths=db.paths,elements=db.elements;
const types=[['char','角色'],['cone','光锥'],['set','隧洞遗器'],['planar','位面饰品']];
const personalKeys=['crit','cd','atkPct','atk','dmg','pen','shred','vuln','hpPct','hp','defPct','def','final','spd','be','ehr','er'];
const unit=k=>['atk','hp','def','spd','energyGain','skillPoint','healPool'].includes(k)?'':'%';
const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const esc=escapeHTML;
const n=x=>Math.round(+x||0).toLocaleString('en-US');
const dp=(x,d=1)=>Number(Number(x||0).toFixed(d));
const seq=(length,start=1)=>Array.from({length},(_,i)=>i+start);
const ico=(id,size=17)=>`<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${window.SYMBOLS[id]||''}</svg>`;
const img=(type,id,cl='')=>`<img alt="" draggable="false" class="${cl}" src="${window.IMAGES?.[type+'/'+id]||'assets/'+type+'/'+id+'.webp'}">`;
const btn=(act,text,cls='',label='',attrs='')=>`<button type="button" data-a="${esc(act)}" class="${cls}" ${label?`title="${esc(label)}" aria-label="${esc(label)}"`:''} ${attrs}>${text}</button>`;
const star='<svg width="15" height="17" viewBox="0 0 16 20" class="diamond" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M8 0Q9 8 16 10Q9 12 8 20Q7 12 0 10Q7 8 8 0M8 5l2.1 5L8 15l-2.1-5Z"/></svg>';
const hl=s=>esc(s).replace(/(\d+(?:\.\d+)?%?)/g,'<em>$1</em>').replace(/\n/g,'<br>');
const stars=i=>`<span class="stars">${'★'.repeat(i)}</span>`;
const sel=(key,v,items,title,cls='')=>`<span class="select ${cls}"><select aria-label="${esc(title)}" title="${esc(title)}" data-k="${key}">${items.map(i=>{const [id,name]=Array.isArray(i)?i:[i,i];return `<option value="${esc(id)}" ${String(id)===String(v)?'selected':''}>${esc(name)}</option>`}).join('')}</select>${ico('ChevronDown',14)}</span>`;
const numeric=(key,v,title,min=0,max=9999,step=0.1,suffix='')=>`<span class="number"><input type="number" aria-label="${esc(title)}" value="${dp(v,3)}" step="${step}" min="${min}" max="${max}" data-k="${key}">${suffix?`<small>${suffix}</small>`:''}</span>`;
const section=(name,more='')=>`<div class="section-title">${star}<h3>${name}</h3>${more}</div>`;
const clone=s=>JSON.parse(JSON.stringify(s));
const keyName='astra.calc.v2';
function read(key,fallback){
  try{return JSON.parse(localStorage.getItem(keyName+key))??fallback}catch{return fallback}
}
let timer;
function toast(msg){const el=$('#notify');el.textContent=msg;el.classList.add('on');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('on'),2400)}
function storeLocal(key,x){
  try{localStorage.setItem(keyName+key,JSON.stringify(x));return true}
  catch{toast('当前浏览器无法写入本地存储，请导出方案留存');return false}
}
const fresh=(i=0)=>({state:E.preset(i),slot:0,mode:'single',counts:[1,1,1,1],preset:i});
let current=read('.current',fresh()), saved=read('.saves',[]), compare=read('.compare',null), compareLeft=read('.compareLeft',null);
let savedBuilds=read('.builds',{});if(!savedBuilds||typeof savedBuilds!=='object'||Array.isArray(savedBuilds))savedBuilds={};
let tab=0,screen='calc',browse={type:'char',q:'',path:'',element:'',rarity:''},editing=null,detailTarget=null;
const state=()=>current.state, member=()=>state().team[current.slot], hero=()=>db.chars[member().id];
const saveCurrent=()=>storeLocal('.current',current);
function rememberBuild(m){
  if(!m?.id||!db.chars[m.id])return;
  savedBuilds[m.id]=clone(m);
  storeLocal('.builds',savedBuilds);
}
function restoreBuild(id){
  const raw=savedBuilds[id];
  if(raw){
    try{return {member:cleanMember({...raw,id}),fromCache:true}}
    catch{delete savedBuilds[id];storeLocal('.builds',savedBuilds)}
  }
  return {member:E.member(id),fromCache:false};
}
const slotTypes=['躯干','脚部','位面球','连结绳'];
const statNames={atk:'攻击力',hp:'生命值',def:'防御力',spd:'速度',crit:'暴击率',cd:'暴击伤害',dmg:'增伤',be:'击破特攻',pen:'抗性穿透',shred:'减防与无视',vuln:'易伤',final:'独立增伤'};
const dmgTypeName={direct:'直伤',dot:'持续伤害',break:'击破伤害',elation:'欢愉伤害'};
const dmgTypeFactors={
  direct:{base:'基础伤害',dmg:'增伤区',crit:'期望暴击区',def:'防御区',res:'抗性区',vuln:'易伤区',tough:'韧性区',final:'独立乘区'},
  dot:{base:'持续基础',dmg:'增伤+DoT区',def:'防御区',res:'抗性区',vuln:'易伤+DoT区',tough:'韧性区',final:'独立乘区'},
  break:{base:'击破基础',be:'击破特攻区',breakDmg:'击破增伤区',def:'击破防御区',res:'抗性区',vuln:'击破易伤区',tough:'韧性区',final:'独立乘区'},
  elation:{base:'欢愉基础',elation:'欢愉度区',punchline:'笑点区',merrymake:'增笑区',crit:'期望暴击区',def:'欢愉防御区',res:'抗性区',vuln:'欢愉易伤区',tough:'韧性区',final:'独立乘区'}
};
const statIcon={atk:'Swords',hp:'Heart',def:'Shield',spd:'Wind',crit:'Crosshair',cd:'Zap',dmg:'Flame',be:'Orbit'};
const rawChar=m=>db.chars[m.id];
const shortSkill=s=>s.type==='普通攻击'?'普攻':s.type;
const hasData=(s,k)=>s&&Object.hasOwn(s,k);
function options(m){return E.options(m)}
function selected(m){const list=options(m);return list.find(s=>s.id===m.skill)||list[0]}
function tagSkill(m,s){return m.override?'自定义':shortSkill(s)}
function result(cfg=current){
  const {state:t,slot,counts,mode}=cfg;
  const group=t.team.map((_,i)=>E.calc(t,i));
  const focus=group[slot];
  const base={...focus,focus,group};
  if(mode==='team'){
    base.direct={};base.extraDamage={};base.trueDamage={};
    for(const k of ['normal','critical','expected']){
      for(const kind of ['direct','extraDamage','trueDamage'])base[kind][k]=group.reduce((n,r,i)=>n+counts[i]*(r[kind]?.[k]||0),0);
      base[k]=base.direct[k]+base.extraDamage[k]+base.trueDamage[k];
    }
  }
  return base;
}
function nav(){
  $('#nav').innerHTML=[['calc','Calculator','配队计算'],['compare','ChartNoAxesCombined','方案对比'],['book','BookOpen','数据图鉴']].map(([v,icon,label])=>btn('page:'+v,ico(icon,18)+label,screen===v?'active':'')).join('');
  $('#tools').innerHTML=btn('saved',ico('FolderOpen',19)+'<span>我的方案</span>','plain','我的方案')+'<i></i>'+btn('help',ico('CircleHelp',20),'icon-btn','使用说明');
}
function lineup(){
  return `<div class="lineup-head"><h1>${ico('Users',23)}出战队伍</h1><span class="vline"></span>${btn('presets',presetLabel()+ico('ChevronDown',15),'preset','选择预设队伍')}<div class="right">${btn('reset',ico('RotateCcw',16)+'<span>重置</span>','plain reset','重置当前队伍')}${btn('save',ico('Bookmark',16)+'保存方案','gold')}</div></div>
  <section class="lineup" aria-label="队伍成员">${state().team.map((m,i)=>{
    const c=rawChar(m),on=i===current.slot;
    return `<div class="member ${on?'chosen':''}" style="--color:${colors[c.element]}">
      <button type="button" data-a="pick:${i}" class="card" aria-pressed="${on}" aria-label="配置${esc(c.name)}">
      ${img('portrait',c.id,'portrait')}<span class="fade"></span>
      <div class="who"><div class="affinity">${img('element',c.element)}${img('path',c.path)}<span>${paths[c.path].name}</span></div>
      <strong class="${c.name.length>6?'long':''}">${esc(c.name)}</strong><div class="level">Lv. ${m.level}<span></span>${m.eidolon}魂</div></div>
      </button>${btn('swap:'+i,ico('ArrowLeftRight',16),'swap','更换'+c.name)}
      </div>`
  }).join('')}</section>`;
}
function presetLabel(){
  const p=current.preset,known=E.preset(p);
  return state().team.every((m,i)=>known.team[i].id===m.id)?presetNames[p]:'自定义队伍';
}
function workspace(){
  return `${lineup()}<div class="columns"><div id="editor" class="panel"></div><aside id="results"></aside><div id="stats" class="panel"></div></div>`
}
function render(){
  nav();
  if(screen==='calc'){
    app.innerHTML=workspace();
    edit();outputs();
  }else if(screen==='compare')renderCompare();
  else renderBook();
}
function edit(){
  const tabs=[['UserRound','角色配置'],['Orbit','技能行迹'],['Gem','遗器词条'],['Sparkles','增益效果']];
  $('#editor').innerHTML=`<div class="tabs">${tabs.map(([ic,s],i)=>btn('tab:'+i,ico(ic,18)+s,tab===i?'active':'')).join('')}</div>
  <div class="inner" id="tabBody">${[basic,skills,relicStats,buffs][tab]()}</div>`;
}
const lv=(key,v,title)=>sel(key,v,seq(80).reverse().map(x=>[x,'Lv. '+x]),title,'lv');
function basic(){
  const m=member(),c=hero(),cone=db.cones[m.cone];
  const lcText=cone?formatDesc(cone.desc,cone.params[m.rank-1]):'';
  return `<div class="config">
    <div class="inner-heading"><h2>${esc(c.name)} · 配装</h2>${btn('resetMember',ico('RotateCcw',14)+(savedBuilds[m.id]?'恢复推荐（清除已存）':'恢复推荐配装'),'link','恢复该角色的默认推荐配装并清除已存记录')}</div>
    <div class="row baseinfo"><label>角色等级</label>${lv('level',m.level,'角色等级')}<span class="vline"></span><label>星魂</label><div class="souls">${seq(7,0).map(i=>btn('eidolon:'+i,i,+m.eidolon===i?'active':'',i?i+'魂 · '+c.ranks[i-1].name:'0魂')).join('')}</div></div>
    ${section('光锥',btn('gear:cone',ico('ArrowLeftRight',14)+'更换光锥','link'))}
    <div class="cone-box">
    ${btn('gear:cone',cone?img('cone',m.cone):ico('Plus',26),'cover','选择光锥')}
    <div class="cone-body">${cone?`<div class="cone-name">${btn('show:cone:'+m.cone,esc(cone.name)+ico('Info',14),'title-button')}${stars(cone.rarity)}</div>
    <div class="row conestats"><label>等级</label>${lv('coneLevel',m.coneLevel,'光锥等级')}<label>叠影</label>${sel('rank',m.rank,seq(5).map(i=>[i,i+' 阶']),'光锥叠影')}</div>
    ${cone.path!==c.path?'<div class="caution">命途不符，仅计入基础属性</div>':''}
    ${btn('show:cone:'+m.cone,hl(lcText),'cone-desc','查看光锥效果')}`:btn('gear:cone','选择光锥','link')}</div>
    </div>
    ${section('遗器套装',btn('tab:2','配置词条'+ico('ChevronRight',14),'link'))}
    <div class="sets">${['set','planar'].map((k,i)=>{
      const item=db.sets[m[k]];
      return btn('gear:'+k,img('relic',m[k])+`<span><small>${i?'位面饰品':'隧洞遗器'} · ${i?2:m.set2?'2+2':4}件套</small><strong>${esc(item?.name||'选择套装')}${!i&&m.set2?' + '+esc(db.sets[m.set2].name):''}</strong></span>`+ico('ChevronRight',16),'set-box','更换'+(i?'位面饰品':'隧洞遗器'))
    }).join('')}</div>
    ${section('技能等级',btn('tab:1','全部行迹'+ico('ChevronRight',14),'link'))}
    <div class="skill-levels">${c.skills.filter(s=>E.limit(m,s)>1).slice(0,4).map(s=>`<button data-a="skillInfo:${s.id}">${img('skill',s.id)}<span>${s.type_text}<b>Lv. ${E.level(m,s)}</b></span></button>`).join('')}</div>
    </div>`;
}
function stats(){
  const r=E.calc(state(),current.slot),s=r.stats;
  const extra=['ehr','er','elation','merrymake','joyShred','joyVuln','dot','dotShred','dotVuln','dotFinal','wbe','breakDmg','breakShred','superShred','breakVuln','heal','healPool','err','shield','mitigation','advance','hpRecovery','energyGain','skillPoint'];
  const notes=extra.filter(k=>s[k]||k==='ehr'||k==='er').map(k=>`<span>${E.labels[k]} <b>${dp(s[k],2)}${unit(k)}</b></span>`).join('');
  return `<div class="panel-heading"><h2>${ico('Activity',19)}战斗面板</h2><span>${esc(hero().name)} · ${tagSkill(member(),r.skill)}</span></div><div class="stat-grid">${['atk','hp','def','spd','crit','cd','dmg','be'].map(k=>`<div><span>${ico(statIcon[k],15)}${statNames[k]}</span><b>${unit(k)?dp(s[k])+'%':n(s[k])}</b></div>`).join('')}</div><div class="gear-stats">${notes}</div>`;
}
function skills(){
  const c=hero(),m=member(),opts=options(m);
  return `<div class="inner-heading"><h2>${esc(c.name)} · 技能</h2>${btn('override',ico('SlidersHorizontal',15)+'自定义倍率','link')}</div>
    <p class="muted">选择基础等级，星魂提供的额外等级会自动计入。</p>
    ${c.skills.map(s=>{
      const at=E.level(m,s),cap=E.limit(m,s),add=at-(m.levels[s.id]??cap),can=opts.some(x=>x.id===s.id);
      return `<div class="skill-entry" id="s${s.id}"><div class="row">${img('skill',s.id,'round-skill')}<div class="grow"><small>${s.type_text} · ${s.effect_text}</small><h4>${esc(s.name)}</h4></div>
        ${can?btn('choose:'+s.id,m.skill===s.id&&!m.override?'已选用':'计算','minor '+(m.skill===s.id&&!m.override?'lit':'')):''}
        ${cap>1?sel('levels.'+s.id,m.levels[s.id]??cap,seq(cap).reverse().map(v=>[v,'Lv. '+v+(add?' +'+add:'')]),s.name+'等级'):''}
      </div><p>${hl(formatDesc(s.desc,s.params[at-1]))}</p></div>`
    }).join('')}
    ${section('额外行迹')}${traces(c)}${section('星魂')}${ranks(c,m.eidolon)}`;
}
function traces(c){
  return c.traces.filter(t=>t.desc).map(t=>`<div class="detail-entry"><h4>${esc(t.name)}</h4><p>${hl(formatDesc(t.desc,t.params))}</p></div>`).join('')
}
function ranks(c,v=0){
  return c.ranks.map(s=>`<div class="detail-entry"><h4 class="${v>=s.rank?'gold-text':''}">第 ${s.rank} 魂　${esc(s.name)}${v>=s.rank?'　· 已解锁':''}</h4><p>${hl(s.desc)}</p></div>`).join('');
}
function statInputs(keys,base){
  return `<div class="fields">${keys.map(k=>`<label>${E.labels[k]}${numeric(base+'.'+k,(base==='extra'?state().extra:member()[base])?.[k]||0,E.labels[k]+unit(k),base==='sub'?0:-9999,99999,0.1,unit(k))}</label>`).join('')}</div>`
}
function relicStats(){
  const m=member();
  return `<div class="inner-heading"><h2>遗器主词条</h2><small>五星 · 强化 +15</small></div>
    <p class="muted">头部固定生命值 705.6，手部固定攻击力 352.8。位面球增伤按角色属性计算。</p>
    <div class="fields mains">${E.main.map((items,i)=>`<label>${slotTypes[i]}${sel('main.'+i,m.main[i],Object.entries(items).map(([k,v])=>[k,E.labels[k]+' +'+dp(v,2)+unit(k)]),slotTypes[i])}</label>`).join('')}</div>
    ${section('副词条合计',btn('zero:sub','清空副词条','link'))}
    ${statInputs(['crit','cd','atkPct','atk','hpPct','hp','defPct','def','spd','be','ehr','er'],'sub')}
    ${section('当前套装')}
    <div class="row buff-target"><label>隧洞遗器搭配</label>${sel('set2',m.set2||'',[['','同套 4 件'],...catalog('set').filter(s=>s.id!==m.set).map(s=>[s.id,'2 + 2 · '+s.name])],'隧洞遗器搭配')}</div>
    ${(m.set2?['set','set2','planar']:['set','planar']).map(k=>{const set=db.sets[m[k]];return `<div class="detail-entry">${btn(k==='set2'?'show:set:'+set.id:'gear:'+k,img('relic',set.id)+esc(set.name)+ico('ChevronRight',16),'set-title')}${setText(set,!!m.set2&&k!=='planar')}</div>`}).join('')}`;
}
function setText(set,pair=false){return set.desc.filter(Boolean).slice(0,pair?1:2).map((d,i)=>`<p><b>${2+i*2} 件套　</b>${hl(d)}</p>`).join('')}
function effectRow(e,i){
  const a=state().team[e.owner],who=rawChar(a).name;
  const label=who+' · '+e.name;
  const head=`${img('character',a.id,'avatar')}<span class="grow"><b>${esc(e.name)}</b><small>${esc(who)} · ${e.source}　${esc(e.desc)}</small></span>`;
  if(e.fixed)return `<div class="effect gear-fixed">${head}<small>常驻</small></div>`;
  const toggle=`<i class="toggle ${e.on?'on':''}"></i>`;
  if(!e.gear&&!e.levels&&!e.tierKey)return `<button role="switch" aria-checked="${e.on}" class="effect" data-a="effect:${i}">${head}${toggle}</button>`;
  const levels=e.levels?sel('tier.'+i,e.tier,e.levels.map((name,n)=>[n+1,name]),label+'档位','gear-levels'):'';
  return `<div class="effect gear-row${levels?' tiered':''}" data-gear="${esc(e.gear||e.tierKey||'')}" data-owner="${e.owner}">
    ${head}${levels}<button type="button" class="gear-switch" role="switch" aria-label="${esc(label+'，'+e.desc)}" aria-checked="${e.on}" data-a="effect:${i}">${toggle}</button>
  </div>`;
}
function otherEffects(r){
  const rows=r.effects.map((e,i)=>({e,i})).filter(({e})=>e.source!=='真伤');
  const rank=e=>e.fixed?2:e.gear?0:1;
  return rows.sort((a,b)=>rank(a.e)-rank(b.e)).map(({e,i})=>effectRow(e,i)).join('')||'<p>当前没有其他可切换的效果。</p>';
}
function toggleEffect(fx,enable,tier){
  const owner=state().team[fx.owner];
  const wasOff=owner.off.includes(fx.id);
  owner.off=owner.off.filter(k=>k!==fx.id);
  if(!enable)owner.off.push(fx.id);
  else if(fx.id==='1510-角色-同行协议：裁决'||fx.id==='1510-角色-同行协议：歼破'){
    const peer=fx.id.endsWith('裁决')?'1510-角色-同行协议：歼破':'1510-角色-同行协议：裁决';
    if(!owner.off.includes(peer))owner.off.push(peer);
  }
  if(fx.gear)(owner.gear??={})[fx.gear]=tier??fx.tier;
  else if(fx.tierKey&&enable&&(tier!==undefined||!wasOff))(owner.tiers??={})[fx.tierKey]=(tier??fx.tier)||1;
}
function trueFields(r){
  const m=member(),team=state().team;
  const controls=[];
  const field=(i,key,label,max=1e12)=>`<label>${label}${numeric('trueInput.'+i+'.'+key,team[i][key]??(key==='mood'?50:0),label,0,max,1)}</label>`;
  team.forEach((a,i)=>{
    if(a.id==='1415'&&a.eidolon>=2)controls.push(`<label>昔涟二魂 · 获增益人数${sel('trueInput.'+i+'.blessed',a.blessed??4,seq(5,0).map(n=>[n,n+' 人']),'昔涟二魂获增益人数')}</label>`);
    if(a.id==='1102'&&a.eidolon>=6)controls.push(field(i,'markDamage','乱蝶 · 上次终结技伤害'));
    if(a.id==='1406')controls.push(field(i,'tally','赛飞儿 · 天赋记录值'));
    if(a.id==='1512'&&a.eidolon>=1)controls.push(field(i,'tally','晴空乐手 · 记录值'),field(i,'mood','晴空乐手 · 气氛值',a.eidolon>=2?70:50));
  });
  return `<section class="true-settings">
    <div class="inner-heading"><h3>真实伤害</h3>${btn('clearTrue','清除手填值','link')}</div>
    ${controls.length?`<div class="true-config">${controls.join('')}</div>`:''}
    ${team.some(a=>a.id==='1406'||a.id==='1512'&&a.eidolon>=1)?'<p>记录值请填每次释放前的最终数值，未填写按 0 计。赛飞儿在终结技、晴空乐手在忆灵技结算。队伍合计按每次有相同记录值估算。</p>':''}
    ${team.some(a=>a.id==='1102'&&a.eidolon>=6)?'<p>主目标已有乱蝶标记时，填入前次终结技伤害。命中一次按 30% 结算，未标记时填 0。</p>':''}
    ${team.some(a=>a.id==='8007'||a.id==='8008')?`<p>迷迷声援目标为${esc(rawChar(team[state().buffTarget||0]).name)}，可在上方修改。这里只列出当前出手者获得的真伤。</p>`:''}
    <div id="trueSwitches">${r.effects.map((fx,i)=>fx.source==='真伤'?effectRow(fx,i):'').join('')}</div>
    <div class="true-config manual-true">
      <label>个人真伤倍率${numeric('personal.truePct',m.personal?.truePct||0,'个人真伤倍率',0,9999,.1,'%')}</label>
      <label>全队真伤倍率${numeric('extra.truePct',state().extra.truePct||0,'全队真伤倍率',0,9999,.1,'%')}</label>
      ${field(current.slot,'fixedTrue','个人固定真伤')}
    </div>
    <p>仅补充未计入的效果。倍率按各目标直伤计算，填 20 表示额外造成 20%。固定值每次只加给主目标，不再暴击或受增减伤影响。</p>
  </section>`;
}
function extraDetail(q){
  if(!q.extraSources?.length)return '';
  return `<div class="true-lines extra-lines">${q.extraSources.map(v=>`<div><span>${esc(v.name)}<small>${esc(v.desc)}</small></span><b>+${n(v.expected)}</b></div>`).join('')}</div>`;
}
function trueDetail(q){
  const t=q.trueDamage.expected,ex=q.extraDamage?.expected||0;
  const pName=dmgTypeName[q.dmgType]||'直伤';
  const heading=`<div class="true-total"><span>${pName} <b>${n(q.direct.expected)}</b></span>${ex>0?`<span class="extra-color">＋ 附加/超击破 <b>${n(ex)}</b></span>`:''}<span class="true-color">＋ 真伤 <b>${n(t)}</b></span><span>＝ 期望 <b>${n(q.expected)}</b></span></div>`;
  if(!q.trueSources.length)return heading+extraDetail(q)+'<p>真实伤害为 0，当前没有触发真伤的效果。</p>';
  const formula=`<p>真伤按原伤合计 × ${dp(q.trueRate,3)}%${q.trueFixed?' + '+n(q.trueFixed)+' 点固定或记录真伤':''}</p>`;
  return heading+extraDetail(q)+formula+`<div class="true-lines">${q.trueSources.map(v=>`<div><span>${esc(v.name)}<small>${esc(v.desc)}</small></span><b>+${n(v.expected)}</b></div>`).join('')}</div>`;
}
function buffs(){
  const r=E.calc(state(),current.slot),team=state().team;
  const hyIdx=team.findIndex(a=>a.id==='1409');
  const hyBox=hyIdx>=0?`<div class="true-config"><label>风堇 · 小伊卡累计治疗量（0 = 自动估算）${numeric('trueInput.'+hyIdx+'.healPool',team[hyIdx].healPool??0,'小伊卡累计治疗量',0,1e12,100)}</label></div>`:'';
  const hasElation=team.some(a=>rawChar(a).path==='Elation'||a.set==='129'||a.cone==='20024');
  const punchBox=hasElation?`<div class="true-config"><label>全队笑点 / 爽点（欢愉乘区）${numeric('punchline',state().punchline??20,'全队笑点',0,999,1,'点')}</label></div>`:'';
  return `<div class="inner-heading"><h2>战斗增益</h2>${btn('onAll','恢复默认开关','link')}</div>
    <p class="muted">只显示作用于当前角色和技能的效果。常驻属性已计入面板。</p>
    <div class="row buff-target"><label>单体辅助技能目标</label>${sel('buffTarget',state().buffTarget||0,state().team.map((v,i)=>[i,rawChar(v).name]),'单体辅助技能目标')}</div>
    ${punchBox}${hyBox}
    ${trueFields(r)}
    ${section('其他增益',btn('resetGear','重置套装开关','link'))}
    <p class="gear-hint">按实战情况开关角色、星魂、光锥与套装效果。选择层数或档位会直接启用该效果，手动设置优先于默认判断。</p>
    <div class="effects">${otherEffects(r)}</div>
    <div id="buffWarnings">${warnings(r)}</div>
    ${section('个人额外修正',btn('zero:personal','清零','link'))}<p>只对${esc(hero().name)}生效。可填入尚未自动计算的加成，负数表示扣除。</p>
    ${statInputs(personalKeys,'personal')}
    ${section('全队额外修正',btn('zero:extra','清零','link'))}<p>可手动补入未自动结算的效果。百分比按加算输入，独立增伤单独相乘。</p>
    ${statInputs(['crit','cd','atkPct','atk','dmg','pen','shred','vuln','hpPct','hp','defPct','def','be','elation','merrymake','dot','breakDmg','wbe','final'],'extra')}`;
}
function warnings(r){return r.warnings?.length?`<div class="caution">${r.warnings.map(w=>esc(w)).join('<br>')}</div>`:''}
function outputs(only=false){
  const r=result(),m=member(),e=state().enemy,t=current.mode==='team';
  const art=`<div class="banner">
    <div class="row banner-top"><h2>${star}${t?'队伍期望伤害':'期望伤害'}</h2><small>${e.count} 个目标</small>
    ${btn('details','计算明细'+ico('ChevronRight',14),'how')}</div>
    <div class="figure" aria-live="polite">${n(r.expected)}</div>
    <div class="extremes"><div>未暴击<strong>${n(r.normal)}</strong></div><i></i><div>全暴击<strong>${n(r.critical)}</strong></div></div>
    </div>`;
  const pLabel=t?'主伤':(dmgTypeName[r.dmgType]||'直伤');
  const exVal=r.extraDamage?.expected||0;
  const split=btn('truePanel',`<span>${pLabel} <b>${n(r.direct.expected)}</b></span>${exVal>0?`<span class="extra-color">＋ 附加/超击破 <b>${n(exVal)}</b></span>`:''}<span class="true-color">＋ 真实伤害 <b>${n(r.trueDamage.expected)}</b></span>${ico('ChevronRight',16)}`,'damage-split','设置真实伤害与增益');
  const skills=options(m);
  const rows=t?state().team.map((m,i)=>({i,name:rawChar(m).name,value:r.group[i].expected*current.counts[i],on:i===current.slot,icon:img('character',m.id,'avatar'),act:'pick:'+i})):skills.map(s=>{
    const on=s.id===m.skill;
    const temp=on?null:{...state(),team:state().team.map((v,i)=>i===current.slot?{...m,skill:s.id,override:null}:v)};
    const v=on?r.focus:E.calc(temp,current.slot);
    return {name:on&&m.override?'自定义':(skills.filter(x=>x.type===s.type).length>1?s.name:shortSkill(s)),value:v.expected,on,icon:s.manual?ico('PencilLine'):img('skill',s.id,'mini-skill'),act:'choose:'+s.id,title:s.name}
  });
  const mx=Math.max(1,...rows.map(x=>x.value));
  const breakdown=`<div class="breakdown"><div class="breakdown-head">
    <h3>${ico('ChartColumn',17)}${t?'队伍贡献':'技能伤害'}</h3>
    <div class="segments">${btn('mode:single','当前角色',!t?'active':'')}${btn('mode:team','队伍合计',t?'active':'')}</div></div>
    ${rows.map(({value,on,icon,name,act,title})=>btn(act,`${icon}<span class="label">${esc(name)}</span><span class="bar"><i style="width:${100*value/mx}%"></i></span><strong>${n(value)}</strong>`, 'damage-row '+(on?'active':''),title||name)).join('')}
    <div class="skill-foot">${t?btn('rotation',ico('SlidersHorizontal',15)+'设置技能与次数','link'):`<span>${esc(hero().name)} · ${m.override?'自定义倍率':esc(r.skill.name)}</span>${btn('override',ico('SlidersHorizontal',14)+'调整倍率','link')}`}</div>
    ${!t&&r.skill.manual&&!m.override?'<div class="caution">此角色未识别到常规直伤，点「调整倍率」手动设置。</div>':''}
    </div>`;
  if(!only||!$('#damage')){
    $('#results').innerHTML=`<section class="panel" id="damage"></section><section class="panel" id="enemy">
      <div class="panel-heading"><h2>${ico('Scan',19)}敌人设置</h2>${btn('resetEnemy',ico('RotateCcw',15),'icon-btn','重置敌人')}</div>
      <div class="enemy-body"><label>敌人等级${numeric('enemy.level',e.level,'敌人等级',1,120,1,'级')}</label><label>属性抗性${numeric('enemy.res',e.res,'属性抗性',-100,100,1,'%')}</label>
      <label>韧性上限${numeric('enemy.maxToughness',e.maxToughness??120,'敌人韧性上限',10,1000,10)}</label>
      <label>敌人数量${sel('enemy.count',e.count,seq(5).map(n=>[n,n+' 个']),'敌人数量')}</label>
      <label>弱点击破${btn('broken',`<span>${e.broken?'已击破':'未击破'}</span><i class="toggle ${e.broken?'on':''}"></i>`,'broken','弱点击破',`role="switch" aria-checked="${e.broken}"`)}</label></div></section>
      <div id="model-note"></div><button type="button" id="quick" data-a="jump"></button>`;
  }
  $('#damage').innerHTML=art+split+breakdown;
  if($('#trueSwitches')){
    $('#trueSwitches').innerHTML=r.focus.effects.map((fx,i)=>fx.source==='真伤'?effectRow(fx,i):'').join('');
  }
  $('#stats').innerHTML=stats();
  $('#quick').innerHTML=`<span>${t?'队伍合计':esc(hero().name)+' · '+tagSkill(m,r.skill)} 期望</span><strong>${n(r.expected)}</strong>${ico('ChevronUp',16)}`;
  updateQuick();
  const pending=t?r.group.flatMap(x=>x.warnings||[]):r.warnings;
  $('#model-note').innerHTML=btn('details',ico('Info',15)+(pending?.some(v=>/手动|仅计常驻|不符/.test(v))?'部分效果需核对，查看计算明细':'伤害估算 · 查看计算条件')+ico('ChevronRight',14),'model-link');
}
function popup(title,body,cls=''){
  modal.className=cls;
  modal.innerHTML=`<div class="modal-head"><h2 id="dialogTitle">${title}</h2>${btn('close',ico('X',21),'icon-btn','关闭')}</div><div class="modal-body">${body}</div>`;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
function closeModal(){modal.close();editing=null;detailTarget=null}
function actions(name,act,cancel='取消',cAct='close'){
  return `<div class="actions">${btn(cAct,cancel,'ghost')}${btn(act,name,'gold')}</div>`
}
function showPreset(){
  popup('选择预设队伍',`<p>切换后将载入示例装备、增益和敌人设置。需要保留当前配置时，可先保存方案。</p>`+presetNames.map((name,i)=>btn('preset:'+i,`<b>${name}</b><div class="avatars">${teamAvatars(E.preset(i).team)}</div>${ico('ChevronRight')}`,'preset-row')).join(''));
}
function details(){
  const r=result(),t=current.mode==='team',a=r.focus;
  const breakdown=(q,i)=>{
    const m=state().team[i],s=q.skill,dt=q.dmgType||'direct';
    const factors=dmgTypeFactors[dt]||dmgTypeFactors.direct;
    const subLine=dt==='elation'
      ?`欢愉伤害 · 笑点 ${q.punchline??20} 点 · 主目标 ${dp(s.mult,2)}%${s.adj?' · 相邻 '+dp(s.adj,2)+'%':''}${s.random?' · 弹射总计 '+dp(s.random,2)+'%':''}`
      :dt==='break'
      ?`弱点击破 · 击破特攻 ${dp(q.stats.be,1)}% · 敌人韧性上限 ${state().enemy.maxToughness??120}`
      :`${E.labels[s.stat]} ${dp(q.stats[s.stat])}　·　主目标 ${dp(s.mult,2)}%　·　相邻 ${dp(s.adj,2)}%${s.random?'　·　弹射总计 '+dp(s.random,2)+'%':''}`;
    return `<div class="detail-entry"><div class="row">${img('character',m.id,'avatar')}<div><h3>${esc(rawChar(m).name)} · ${esc(s.name)}</h3><small>${subLine}</small></div></div>
    
    <div class="factor-grid">${Object.entries(factors).map(([id,label])=>`<div><small>${label}</small><b>${id==='base'?n(q.factors[id]):'× '+dp(q.factors[id],4)}</b></div>`).join('')}</div>
    <small>上方为主目标${dmgTypeName[dt]||'直伤'}乘区，下方为单次出手的伤害拆分。</small>
    ${trueDetail(q)}
    <div class="target-row"><span>目标</span><span>未暴击</span><span>全暴击</span><span>期望</span></div>
    ${q.targets.map((x,j)=>`<div class="target-row"><b>${j?j<=2?'相邻 '+j:'远端 '+(j-2):'主目标'}</b><span>${n(x.normal)}</span><span>${n(x.critical)}</span><b>${n(x.expected)}${(x.extraDamage?.expected||0)>0?`<small class="extra-color">含附加/超击破 ${n(x.extraDamage.expected)}</small>`:''}${x.trueDamage.expected>0?`<small class="true-color">含真伤 ${n(x.trueDamage.expected)}</small>`:''}</b></div>`).join('')}
    <details><summary>已计入的效果（${q.effects.filter(e=>e.on&&!e.duplicate).length}）</summary>${q.effects.filter(e=>e.on&&!e.duplicate).map(e=>`<p>${rawChar(state().team[e.owner]).name} · ${esc(e.name)}　${esc(e.desc)}</p>`).join('')}</details>
    ${warnings(q)}${t?`<p>出手 ${current.counts[i]} 次，期望合计 <em>${n(q.expected*current.counts[i])}</em></p>`:''}</div>`;
  };
  popup('计算明细',`<h3 class="gold-text">${t?'队伍合计':'本次期望'}　${n(r.expected)}</h3><p>按所选增益已触发计算。期望伤害以暴击率加权，再合计各目标。多段和随机弹射按设定的命中条件估算。</p>
    ${t?r.group.map(breakdown).join(''):breakdown(a,current.slot)}
    <p>属性行迹及装备的静态数值已计入。真伤按各来源分别计算，不重复触发其他真伤。未列出的特殊机制可能需要手动修正。</p>${actions('调整增益','openBuff','关闭')}`,'wide');
}
function custom(){
  const m=member(),s=selected(m),v=m.override||s;
  popup('调整伤害倍率',`<h3>${esc(hero().name)} · ${esc(s.name)}</h3><p>${hl(s.desc)}</p>
    <p>填入本次技能各目标的合计倍率。弹射总倍率由所有目标平分，不用再计入主目标。</p>
    <div class="custom-fields"><label>基础属性${sel('manual.stat',v.stat,[['atk','攻击力'],['hp','生命值'],['def','防御力'],...(hero().id==='1409'||v.stat==='healPool'?[['healPool','累计治疗量']]:[])],'基础属性')}</label>
    ${[['mult','主目标'],['adj','每个相邻目标'],['far','每个远端目标'],['random','弹射总倍率']].map(([k,l])=>`<label>${l}${numeric('manual.'+k,v[k],l,0,100000,.01,'%')}</label>`).join('')}</div>
    ${actions('应用倍率','applyCustom','恢复技能默认值','undoCustom')}`);
}
function rotation(){
  popup('队伍技能与次数',`<p>每位角色选择一种技能和出手次数，按当前敌人及同一组增益和记录值计算直伤与真伤合计。次数设为 0 时仍可提供队伍增益。</p>`+
  state().team.map((m,i)=>`<div class="rotation"><div class="row">${img('character',m.id,'avatar')}<b>${esc(rawChar(m).name)}</b></div><div class="row">${sel('turn.'+i,m.skill,options(m).map(s=>[s.id,s.type+' · '+(s.id===m.skill&&m.override?'自定义':s.name)]),'队员'+(i+1)+'技能')}${numeric('times.'+i,current.counts[i],'队员'+(i+1)+'次数',0,99,1,'次')}</div></div>`).join('')+
  actions('应用','applyRotation'));
}
function help(){
  popup('使用与计算说明',`<div class="guide">
    <h3>怎样开始</h3><p>点击卡片切换要计算的角色，用右上角的双箭头更换队员。更换角色时会自动保存当前角色的等级、星魂、光锥、遗器与词条配装，下次换回该角色时直接恢复；如需还原可在「角色配置」点击「恢复推荐配装」。点选伤害条可切换技能，若想估算四人的总伤害，选择「队伍合计」并设置各自的技能和出手次数。</p>
    <h3>计算了什么</h3>
    <p>期望直伤 = 基础属性 × 技能倍率 × 增伤区 × (1 + 暴击率 × 暴击伤害) × 防御区 × 抗性区 × 易伤区 × 韧性区 × 独立乘区。暴击率限制在 0% 至 100%，未击破时韧性系数为 0.9，击破后为 1。</p>
    <p>持续伤害（DoT）不暴击，额外计入 DoT 增伤、无视防御、易伤与独立乘区。弱点击破与超击破基于等级系数（80 级 3767.55）、敌人韧性上限 / 削韧值与击破特攻、击破增伤/穿防/易伤结算。欢愉伤害基于等级欢愉基础值（80 级 7535.11）、欢愉倍率、欢愉度、笑点区（1 + 5×笑点/(笑点+240)）与增笑独立乘区，且可暴击。</p>
    <h3>真实伤害如何结算</h3><p>点期望伤害下方的「直伤 ＋ 真实伤害」可以设置真伤。「真伤演示队」默认黄泉出手，昔涟、六魂记忆主和一魂缇宝提供真伤。若旧方案用独立增伤代替过真伤，请移除该手填值，避免重复。</p>
    <p>总伤害 = 直伤 + 真实伤害。昔涟的结界、迷迷的声援按各目标直伤分别计算。缇宝一魂和白厄六魂的对应攻击按本次直伤合计计算，假设主目标血量最高。各来源平行计算，真实伤害不再次暴击，也不再经过防御、抗性和易伤。</p>
    <p>昔涟二魂受益人数默认四人，可按战况调整。迷迷声援作用于单体辅助目标。赛飞儿、晴空乐手和希儿乱蝶需输入先前的记录或伤害。多次出手按相同条件重复估算，不模拟记录的积累和重置。手填真伤倍率与自动效果相加，请勿重复填写。</p>
    <p>角色和光锥等级按同级已晋阶计算。光锥被动需要匹配命途。按五星满级遗器、隧洞四件套或两组两件套与位面两件套计算，副词条为六件合计。示例副词条可自行改写。</p>
    <h3>哪些需要核对</h3><p>部分条件默认按触发或满层估算。进入「增益效果」的「其他增益」可直接开关遗器、饰品效果并调整档位。手动选择会随方案保存，点「重置套装开关」恢复全队默认档位和开关。「仅面板」项不参与直伤计算。单体辅助技能默认给首位队员，可在「增益效果」中更改目标和开关。可在「计算明细」核对各目标的结果。</p>
    <p>图鉴收录不代表每个技能、星魂、套装和光锥的所有效果都会触发。部分倍率按游戏说明解析，未覆盖的分段、特殊转化可用「调整倍率」及「全队额外修正」补充。每位敌人采用同一等级和基础抗性。</p>
    <p>不模拟速度轴、能量或技能循环，当前为单次出手增益快照模式（已支持直伤、持续伤害、击破、超击破、欢愉伤害与真实伤害六大通道）。队伍合计累加各成员单次出手与设定次数，不能直接等同于实战每轮总伤。</p>
    <h3>数据与隐私</h3><p>当前配置和保存的方案只留在本机浏览器。清除站点数据或移动本地文件前，请在「我的方案」中导出备份。</p>
    <p>简中图鉴来自 <a href="https://github.com/Mar-7th/StarRailRes" rel="noreferrer" target="_blank">StarRailRes ${db.meta.version}</a>，收录 ${db.meta.counts.chars} 个角色及形态、${db.meta.counts.skills} 条技能记录、${db.meta.counts.cones} 张光锥和 ${Object.keys(db.sets).length} 套遗器与饰品。采用数据快照内的强化后角色。公式参考 <a href="https://www.prydwen.gg/star-rail/guides/damage-formula/" target="_blank" rel="noreferrer">Prydwen</a> 和 <a href="https://honkai-star-rail.fandom.com/wiki/Damage" target="_blank" rel="noreferrer">Honkai: Star Rail Wiki</a>。</p>
    <p>非官方玩家工具。游戏名称、美术与原文归各权利人所有。图鉴仓库采用 <a href="https://github.com/Mar-7th/StarRailRes/blob/master/LICENSE" target="_blank" rel="noreferrer">AGPL-3.0</a>。界面图标来自 Lucide，署名与许可随源码附上。</p>
    </div>`,'wide');
}
const normalize=x=>String(x).toLowerCase().replace(/[·•\s.・]/g,'');
function catalog(type){
  if(type==='char')return Object.values(db.chars);
  if(type==='cone')return Object.values(db.cones).sort((a,b)=>b.rarity-a.rarity);
  return Object.values(db.sets).filter(a=>(+a.id>=300)===(type==='planar'));
}
function browserControls(){
  const {type:t,path,element,rarity,q}=browse;
  const char=t==='char',equip=t==='cone';
  return `<div class="filters"><label class="search">${ico('Search',17)}<input id="query" type="search" autocomplete="off" placeholder="搜索${types.find(([k])=>k===t)[1]}名称" aria-label="搜索名称" value="${esc(q)}"></label>
  ${char?sel('filter.element',element,[['','全部属性'],...Object.values(elements).map(a=>[a.id,a.name])],'筛选属性'):''}
  ${char||equip?sel('filter.path',path,[['','全部命途'],...Object.values(paths).map(a=>[a.id,a.name])],'筛选命途')+sel('filter.rarity',rarity,[['','全部星级'],...[5,4,...(equip?[3]:[])].map(v=>[v,v+' 星'])],'筛选星级'):''}</div><div id="collection"></div>`;
}
function renderBook(){
  app.innerHTML=`<div class="page-head"><h1>${ico('BookOpen',22)}数据图鉴</h1><small>StarRailRes　${db.meta.version}</small></div><section class="panel library"><div class="tabs">${types.map(([k,v])=>btn('browse:'+k,v+' '+catalog(k).length,browse.type===k?'active':'')).join('')}</div>${browserControls()}</section>`;
  updateCollection();
}
function updateCollection(){
  const {type:t,q,rarity,path,element}=browse;
  const a=catalog(t).filter(v=>(!q||normalize([v.name,v.tag,v.alias,v.id].join(' ')).includes(normalize(q)))&&(!rarity||v.rarity==rarity)&&(!path||v.path===path)&&(!element||v.element===element));
  const list=$('#collection'),char=t==='char',cone=t==='cone';
  list.className=char||cone?'gallery':'set-gallery';
  list.innerHTML=a.map(v=>{
    const act=editing?'equip:'+v.id:'show:'+t+':'+v.id;
    const roster=state().team.map(x=>x.id);
    const same=editing&&(char?roster[editing.index]===v.id:member()[t]===v.id);
    const exists=editing&&char&&roster.includes(v.id);
    const flag=same?'当前':exists?'已上阵':char&&savedBuilds[v.id]?'已存配装':'';
    const flagCls=flag==='已存配装'?'flag saved-flag':'flag';
    const title=cone||char?`<div class="tile ${cone?'lc':''}" style="--color:${char?colors[v.element]:(v.rarity===5?'#c5914d':v.rarity===4?'#a67de3':'#5980a6')}">${img(char?'character':'cone',v.id,'art')}${char?img('element',v.element,'element'):''}${stars(v.rarity)}</div><b>${esc(v.name)}</b><small>${paths[v.path]?.name}</small>`:`${img('relic',v.id)}<div><b>${esc(v.name)}</b>${setText(v)}</div>`;
    return btn(act,`${title}${flag?`<span class="${flagCls}">${flag}</span>`:''}`,same?'equipped':'',v.name,exists&&!same?'disabled':'')
  }).join('')||`<div class="empty">没有匹配的结果${btn('clearFilters','清空筛选','link')}</div>`;
}
function pickDialog(type,index){
  editing={type,index};
  browse={type,q:'',element:'',path:type==='cone'?hero().path:'',rarity:''};
  popup('更换'+types.find(([k])=>k===type)[1],browserControls(),'pick-dialog');
  updateCollection();
  if(innerWidth>750)$('#query').focus();
}
function entry(type,id){
  const v=type==='char'?db.chars[id]:type==='cone'?db.cones[id]:db.sets[id];
  const m=type==='char'?state().team.find(x=>x.id===id)||restoreBuild(id).member:member();
  detailTarget={type,id};
  let body='';
  if(type==='char'){
    body=`<div class="row book-person">${img('character',id)}<div>${stars(v.rarity)}<h3>${elements[v.element].name}属性 · ${paths[v.path].name}</h3>${btn('equipBook','替换当前角色','minor')}</div></div>${section('技能')}`+
    v.skills.map(s=>`<div class="detail-entry"><h4>${img('skill',s.id)}${s.type_text} · ${esc(s.name)}　Lv. ${E.level(m,s)}</h4><p>${hl(formatDesc(s.desc,s.params[E.level(m,s)-1]))}</p></div>`).join('')+section('额外行迹')+traces(v)+section('星魂')+ranks(v,m.eidolon);
  }else if(type==='cone'){
    body=`<div class="row book-cone">${img('cone',id)}<div>${stars(v.rarity)}<h3>${paths[v.path].name} · ${esc(v.skill)}</h3>${sel('book.rank',m.cone===id?m.rank:1,seq(5).map(i=>[i,'叠影 '+i+' 阶']),'查看叠影效果')}</div></div><p id="coneInfo">${hl(formatDesc(v.desc,v.params[(m.cone===id?m.rank:1)-1]))}</p>`;
  }else body=`<div class="row book-person">${img('relic',id)}<h3>${type==='planar'?'位面饰品':'隧洞遗器'}</h3></div>${setText(v)}`;
  popup(esc(v.name),body+(type!=='char'?actions('为'+hero().name+'装备','equipBook','关闭'):''),'wide');
}
function teamAvatars(team){return team.map(m=>img('character',m.id,'avatar')).join('')}
const modeName=cfg=>cfg.mode==='team'?'队伍合计':rawChar(cfg.state.team[cfg.slot]).name+' · '+tagSkill(cfg.state.team[cfg.slot],selected(cfg.state.team[cfg.slot]));
function saveForm(){
  popup('保存方案',`<div class="row save-preview"><div class="avatars">${teamAvatars(state().team)}</div><strong>${n(result().expected)}</strong></div>
    <p>记录四人的配置、技能、增益和敌人条件。方案保存在当前浏览器。</p>
    <label class="name-label">方案名称<input type="text" maxlength="38" id="saveName" value="${esc(presetLabel())} · ${saved.length+1}"></label>${actions('保存','commit')}`);
  $('#saveName').select();
}
function listSaves(){
  popup('我的方案',`<div class="row margin"><small>仅保存在当前浏览器</small>${btn('import',ico('Upload',15)+'导入','link')}${btn('export',ico('Download',15)+'导出全部','link','',saved.length?'':'disabled')}<input id="file" hidden type="file" accept=".json"></div>
  ${saved.length?saved.map((obj,i)=>`<div class="saved-item"><div class="row"><h3>${esc(obj.name)}</h3>${btn('delete:'+i,ico('Trash2',16),'icon-btn','删除方案')}</div><div class="row"><div class="avatars">${teamAvatars(obj.config.state.team)}</div><span>${esc(modeName(obj.config))}</span><b>${n(result(obj.config).expected)}</b></div><div class="row">${btn('compare:'+i,'与当前对比','ghost')}${btn('load:'+i,'载入方案','gold')}</div></div>`).join(''):`<div class="empty">${ico('FolderOpen',32)}暂无保存的方案${btn('save','保存当前方案','gold')}</div>`}`,'wide');
}
function renderCompare(){
  const a=saved.find(p=>p.id===compareLeft)||{name:'当前配置',config:current};
  const b=saved.find(a=>a.id===compare)||saved[0]||{name:'黄泉虚无队（示例）',config:fresh(0)};
  const configs=[a.config,b.config],rs=configs.map(c=>result(c));
  const headers=configs.map((cfg,i)=>`<div class="plan"><h3>${esc(i?b.name:a.name)}</h3><div class="avatars">${teamAvatars(cfg.state.team)}</div><small>${esc(modeName(cfg))} · ${cfg.state.enemy.count} 个目标 · Lv. ${cfg.state.enemy.level}</small><strong>${n(rs[i].expected)}</strong><p>期望伤害</p></div>`).join('');
  const line=(title,x,y,percent=false)=>{
    const delta=x-y,change=y!==0?dp(delta/Math.abs(y)*100,2):null;
    return `<div class="compare-row"><span>${title}</span><b>${percent?dp(x,2)+'%':n(x)}</b><b>${percent?dp(y,2)+'%':n(y)}</b><b class="${delta>0?'up':delta<0?'down':''}">${change===null?'—':(change>0?'+':'')+change+'%'}</b></div>`
  };
  const items=saved.map((p,i)=>[i,p.name]);
  app.innerHTML=`<div class="page-head"><h1>${ico('ChartNoAxesCombined',22)}方案对比</h1>${btn('save',ico('Bookmark',16)+'保存当前方案','gold')}</div>
    <section class="panel comparison">
      <div class="compare-bar">
        <label>左侧方案${sel('compareLeft',saved.indexOf(a),[[-1,'当前配置'],...items],'左侧方案')}</label>
        <label>右侧基准${items.length?sel('compare',Math.max(0,saved.indexOf(b)),items,'右侧基准'):'<small>黄泉虚无队（示例）</small>'}</label>
        ${btn('page:calc',ico('PencilLine',15)+'修改当前配置','link')}
      </div>
      <div class="plan-grid">${headers}</div>
      ${JSON.stringify(a.config.state.enemy)!==JSON.stringify(b.config.state.enemy)||a.config.mode!==b.config.mode?'<div class="caution">两个方案的敌人设置或计算模式不同，比较时请留意。</div>':''}
      <div class="compare-row"><span>伤害与属性</span><span>左侧方案</span><span>右侧基准</span><span>相对变化</span></div>
      ${[['期望伤害','expected'],['未暴击','normal'],['全暴击','critical']].map(([title,k])=>line(title,rs[0][k],rs[1][k])).join('')}
      ${line('期望直伤',rs[0].direct.expected,rs[1].direct.expected)}
      ${line('期望真伤',rs[0].trueDamage.expected,rs[1].trueDamage.expected)}
      ${['atk','crit','cd','dmg','shred','pen','vuln'].map(k=>line(statNames[k],rs[0].stats[k],rs[1].stats[k],!!unit(k))).join('')}
      <p>相对变化以右侧方案为基准。属性取各自选中角色攻击主目标时的战斗面板。</p>
    </section>`;
}
function cleanMember(raw){
  const clamp=(v,a,b)=>{if(!Number.isFinite(v))throw Error();return Math.min(b,Math.max(v,a))};
  const int=(v,a,b)=>Math.trunc(clamp(v,a,b));
  const clean=(src,keys)=>Object.fromEntries(Object.keys(keys).map(k=>[k,clamp(src?.[k]??0,-9999,99999)]));
  const m=E.member(raw.id);
  for(const [key,kind] of [['cone','cone'],['set','set'],['planar','planar']]){
    if(key==='cone'&&!raw[key]){m[key]='';continue}
    if(!catalog(kind).some(e=>e.id===raw[key]))throw Error();
    m[key]=raw[key]
  }
  m.level=int(raw.level,1,80);m.coneLevel=int(raw.coneLevel,1,80);m.eidolon=int(raw.eidolon,0,6);m.rank=int(raw.rank,1,5);
  m.main=E.main.map((v,i)=>hasData(v,raw.main?.[i])?String(raw.main[i]):m.main[i]);
  if(raw.set2&&raw.set2!==m.set&&catalog('set').some(e=>e.id===raw.set2))m.set2=raw.set2;
  m.personal=clean(raw.personal,Object.fromEntries(personalKeys.map(k=>[k,0])));
  m.personal.truePct=clamp(raw.personal?.truePct??0,0,9999);
  m.blessed=int(raw.blessed??4,0,4);
  m.mood=int(raw.mood??(m.eidolon>=2?70:50),0,m.eidolon>=2?70:50);
  for(const key of ['tally','markDamage','fixedTrue','healPool'])m[key]=int(raw[key]??0,0,1e12);
  m.sub=Object.fromEntries(Object.entries(clean(raw.sub,E.labels)).filter(([,v])=>v));m.off=(raw.off||[]).filter(k=>typeof k==='string'&&k.length<150);
  m.gear=Object.fromEntries(Object.entries(raw.gear||{}).filter(([k])=>/^[13]\d{2}(?:-[a-z0-9]{1,12})?$/.test(k)).map(([k,v])=>[k,int(v,1,10)]));
  m.tiers=Object.fromEntries(Object.entries(raw.tiers||{}).filter(([k])=>typeof k==='string'&&k.length<150).map(([k,v])=>[k,int(v,1,20)]));
  for(const s of rawChar(m).skills)m.levels[s.id]=int(raw.levels?.[s.id]??E.limit(m,s),1,E.limit(m,s));
  if(options(m).some(s=>s.id===raw.skill))m.skill=raw.skill;
  if(raw.override)m.override={stat:['atk','hp','def','healPool','elation'].includes(raw.override.stat)?raw.override.stat:'atk',...clean(raw.override,{mult:1,adj:1,far:1,random:1})};
  return m;
}
function cleanConfig(o){
  if(!o||!Array.isArray(o.state?.team)||o.state.team.length!==4)throw Error();
  const clamp=(v,a,b)=>{if(!Number.isFinite(v))throw Error();return Math.min(b,Math.max(v,a))};
  const int=(v,a,b)=>Math.trunc(clamp(v,a,b));
  const clean=(src,keys)=>Object.fromEntries(Object.keys(keys).map(k=>[k,clamp(src?.[k]??0,-9999,99999)]));
  const out=fresh(int(o.preset,0,presetNames.length-1)),env=o.state.enemy;
  out.state.enemy={level:int(env.level,1,120),res:clamp(env.res,-100,100),broken:!!env.broken,count:int(env.count,1,5),maxToughness:int(env.maxToughness??120,10,1000)};
  out.state.punchline=int(o.state.punchline??20,0,999);
  out.state.extra=clean(o.state.extra,E.labels);
  out.state.extra.truePct=clamp(o.state.extra?.truePct??0,0,9999);
  out.state.buffTarget=int(o.state.buffTarget??0,0,3);
  out.slot=int(o.slot,0,3);out.mode=o.mode==='team'?'team':'single';
  out.counts=seq(4,0).map(i=>int(o.counts[i],0,99));
  out.state.team=o.state.team.map(cleanMember);
  if(new Set(out.state.team.map(v=>v.id)).size<4)throw Error();
  result(out);return out;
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
  if(screen==='book')browse={type:'char',q:'',element:'',path:'',rarity:''};
  render();window.scrollTo(0,0);
}
function numberIn(input){const x=Math.min(+input.max,Math.max(+input.min,+input.value||0));return input.step==='1'?Math.round(x):dp(x,3)}
function applyGear(kind,id,index,rank){
  if(kind==='char'){
    const other=state().team.findIndex(m=>m.id===id);
    if(other>=0&&other!==index){toast('该角色已在队伍中');return}
    if(other===-1){
      const prev=state().team[index];
      rememberBuild(prev);
      const {member:next,fromCache}=restoreBuild(id);
      state().team[index]=next;current.counts[index]=1;
      toast(fromCache?'已保存「'+rawChar(prev).name+'」配装，并恢复「'+rawChar(next).name+'」已存配装':'已保存「'+rawChar(prev).name+'」配装');
    }
    current.slot=index;tab=0
  }else{
    const m=member();
    if(kind==='cone')m.rank=rank||(m.cone===id?m.rank:1);
    m[kind]=id;if(kind==='set'&&m.set2===id)m.set2='';
    rememberBuild(m);
  }
  closeModal();screen='calc';updateAll();
}
function setSkill(m,id){
  if(m.skill!==id)m.override=null;
  m.skill=id;
}
document.addEventListener('click',ev=>{
  const el=ev.target.closest('[data-a]');
  if(!el||el.disabled)return;
  const [act,x,y]=el.dataset.a.split(':'),i=+x,m=member();
  switch(act){
    case 'page':return page(x);
    case 'help':return help();
    case 'presets':return showPreset();
    case 'preset':current=fresh(i);tab=0;closeModal();break;
    case 'reset':return popup('重置当前队伍',`<p>将恢复到「${presetNames[current.preset]}」的队员、装备和敌人设置。已保存的方案不受影响。</p>`+actions('确认重置','preset:'+current.preset));
    case 'pick':current.slot=i;break;
    case 'swap':return pickDialog('char',i);
    case 'truePanel':tab=3;edit();$('.true-settings').scrollIntoView({block:'center'});return;
    case 'clearTrue':
      m.fixedTrue=0;if(m.personal)m.personal.truePct=0;
      state().extra.truePct=0;
      for(const a of state().team){delete a.markDamage;delete a.tally;if(savedBuilds[a.id])rememberBuild(a)}
      rememberBuild(m);
      break;
    case 'resetMember':{
      const name=hero().name,id=m.id;
      delete savedBuilds[id];storeLocal('.builds',savedBuilds);
      state().team[current.slot]=E.member(id);
      toast('已恢复「'+name+'」默认推荐配装');
      break;
    }
    case 'tab':tab=i;edit();return;
    case 'skillInfo':tab=1;edit();$('#s'+x)?.scrollIntoView({block:'nearest'});return;
    case 'gear':return pickDialog(x,current.slot);
    case 'equip':return applyGear(editing.type,x,editing.index);
    case 'equipBook':return applyGear(detailTarget.type,detailTarget.id,current.slot,+$('[data-k="book.rank"]')?.value);
    case 'eidolon':m.eidolon=i;rememberBuild(m);break;
    case 'choose':setSkill(m,x);current.mode='single';rememberBuild(m);break;
    case 'mode':current.mode=x;break;
    case 'effect':{
      const fx=E.calc(state(),current.slot).effects[i];
      toggleEffect(fx,!fx.on);rememberBuild(state().team[fx.owner]);break;
    }
    case 'resetGear':case 'onAll':
      state().team.forEach(a=>{
        a.gear={};
        if(act==='onAll')a.tiers={};
        a.off=act==='onAll'?[]:a.off.filter(k=>!/^\d+-(遗器|饰品)-/.test(k));
        if(act==='onAll'&&a.id==='1510'){
          const ids=state().team.filter(x=>x&&x!==a).map(x=>String(x.id));
          const hasJudge=ids.some(x=>['1002','1213','1414','1313','8001','8002','8003','8004','8005','8006','8007','8008','8009','8010'].includes(x));
          const hasBreak=ids.some(x=>['1004','1001','1224','1413','1003'].includes(x));
          if(hasJudge&&hasBreak)a.off.push('1510-角色-同行协议：裁决');
        }
        if(savedBuilds[a.id])rememberBuild(a);
      });break;
    case 'zero':if(x==='sub'){m.sub={};rememberBuild(m)}else if(x==='personal'){m.personal={truePct:m.personal?.truePct??0};rememberBuild(m)}else state().extra={...E.preset().extra,truePct:state().extra.truePct??0};break;
    case 'broken':state().enemy.broken=!state().enemy.broken;break;
    case 'resetEnemy':state().enemy=E.preset(current.preset).enemy;break;
    case 'jump':$('#damage').scrollIntoView({behavior:'smooth',block:'start'});return;
    case 'details':return details();
    case 'openBuff':closeModal();tab=3;edit();$('#editor').scrollIntoView({block:'start'});return;
    case 'override':return custom();
    case 'applyCustom':m.override=Object.fromEntries($$('#modal [data-k^="manual."]').map(e=>[e.dataset.k.split('.')[1],e.tagName==='SELECT'?e.value:numberIn(e)]));rememberBuild(m);closeModal();break;
    case 'undoCustom':m.override=null;rememberBuild(m);closeModal();break;
    case 'rotation':return rotation();
    case 'applyRotation':
      state().team.forEach((a,i)=>{const next=$(`[data-k="turn.${i}"]`).value;if(a.skill!==next){setSkill(a,next);rememberBuild(a)}current.counts[i]=numberIn($(`[data-k="times.${i}"]`))});
      closeModal();break;
    case 'browse':browse={type:x,q:'',element:'',path:'',rarity:''};renderBook();return;
    case 'clearFilters':browse={type:browse.type,q:'',element:'',path:'',rarity:''};if(editing){modal.querySelector('.modal-body').innerHTML=browserControls();updateCollection()}else renderBook();return;
    case 'show':return entry(x,y);
    case 'save':return saveForm();
    case 'commit':{
      const name=$('#saveName').value.trim();if(!name){$('#saveName').focus();return toast('请输入方案名称')}
      const item={name,config:clone(current),id:uid()};saved.unshift(item);
      if(storeLocal('.saves',saved))toast('已保存「'+name+'」');
      closeModal();if(screen==='compare')renderCompare();return;
    }
    case 'saved':return listSaves();
    case 'compare':compareLeft=null;compare=saved[i].id;storeLocal('.compareLeft',null);storeLocal('.compare',compare);return page('compare');
    case 'load':current=clone(saved[i].config);tab=0;saveCurrent();return page('calc');
    case 'delete':return popup('删除方案','<p>确认删除「'+esc(saved[i].name)+'」？</p>'+actions('删除','remove:'+i,'取消','saved'));
    case 'remove':saved.splice(i,1);storeLocal('.saves',saved);if(screen==='compare')renderCompare();return listSaves();
    case 'export':{
      const url=URL.createObjectURL(new Blob([JSON.stringify(saved,null,2)],{type:'application/json'}));
      const a=document.createElement('a');a.href=url;a.download='星轨演算-配队方案.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);return;
    }
    case 'import':return $('#file').click();
    case 'close':return closeModal();
    default:return;
  }
  updateAll();
});
function change(ev){
  const e=ev.target,key=e.dataset.k,live=ev.type==='input';
  if(e.id==='query'){if(live){browse.q=e.value;updateCollection()}return}
  if(!live&&e.id==='file')return importPlans(e.files[0]);
  if(!key||(live&&e.type!=='number'))return;
  const [k,p]=key.split('.');
  const value=e.type==='number'?numberIn(e):e.value;
  if(k==='filter'){browse[p]=value;updateCollection();return}
  if(k==='book'){const v=db.cones[detailTarget.id];$('#coneInfo').innerHTML=hl(formatDesc(v.desc,v.params[+value-1]));return}
  if(['manual','turn','times'].includes(k))return;
  if(k==='compare'||k==='compareLeft'){
    const id=saved[+value]?.id??null;
    if(k==='compare')compare=id;else compareLeft=id;
    storeLocal('.'+k,id);renderCompare();app.querySelector('[data-k="'+k+'"]')?.focus();return;
  }
  const m=member();
  let dirtyMember=null;
  if(k==='tier'){
    const fx=E.calc(state(),current.slot).effects[+p];
    if(fx?.levels){toggleEffect(fx,true,+value);dirtyMember=state().team[fx.owner]}
  }else if(k==='trueInput'){
    const prop=key.split('.')[2];
    if(!['tally','markDamage','blessed','fixedTrue','mood','healPool'].includes(prop)||!state().team[+p])return;
    state().team[+p][prop]=+value;dirtyMember=state().team[+p];
  }else if(k==='buffTarget')state().buffTarget=+value;
  else if(k==='punchline')state().punchline=Math.round(+value);
  else if(k==='enemy'||k==='extra')state()[k][p]=+value;
  else if(k==='set2'){m.set2=value;dirtyMember=m}
  else if(k==='personal'){m.personal??={};m.personal[p]=+value;dirtyMember=m}
  else if(k==='main'){m.main[+p]=value;dirtyMember=m}
  else if(k==='levels'||k==='sub'){m[k][p]=+value;dirtyMember=m}
  else if(['level','rank','coneLevel'].includes(k)){m[k]=+value;dirtyMember=m}
  if(dirtyMember)rememberBuild(dirtyMember);
  if(e.type==='number'){
    if(!live)e.value=value;
    if(live){
      outputs(true);
      if(tab===3){
        const r=E.calc(state(),current.slot);
        $('#buffWarnings').innerHTML=warnings(r);
        $('.effects').innerHTML=otherEffects(r);
      }
    }
    saveCurrent();
  }else updateAll();
}
document.addEventListener('input',change);
document.addEventListener('change',change);
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='saveName')$('[data-a="commit"]').click()});
modal.addEventListener('cancel',()=>{editing=null;detailTarget=null});
modal.addEventListener('click',e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeModal()}});
function updateQuick(){
  const b=$('#quick');
  if(b)b.classList.toggle('visible',innerWidth<=840&&$('.banner').getBoundingClientRect().bottom<0);
}
window.addEventListener('scroll',updateQuick,{passive:true});
window.addEventListener('resize',updateQuick);
try{result(current)}catch{current=fresh()}
render();
