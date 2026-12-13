'use strict';
let drillMove=-1,drillRank=1,drillView=-1,drillReplay=null,drillRedo=[];
function drillBtn(k,text,cls='',disabled=false,title=''){
 return btn('drill:'+k,text,cls,title,disabled?'disabled':'');
}
function renderPractice(){
 const s=state(),p=current.practice=Battle.clean(current.practice,s),b=drillReplay=Battle.replay(s,p);
 const turn=Math.min(b.round,4),view=drillView>=0&&drillView<=turn?drillView:turn,r=b.rounds[view];
 const live=!b.done&&view===turn,full=r.actions.length>=b.ap;
 const list=p.free?Battle.cards(s,drillRank,true):b.hand;
 const portrait=i=>img('character',s.team[i].id,'drill-face');
 const title=i=>esc(s.team[i].id);
 const label=c=>c.ult?'至终的仪式':c.rank+' 阶';
 const cards=list.map((c,j)=>{
  const spell=rawChar(s.team[c.i]).skills.find(x=>x.id===c.id),desc=spell.desc[c.rank-1]||spell.desc[0];
  const type=spell.attr==='energy'?'能量':c.ult?'仪式':desc.match(/攻击|削弱|增强|反制|吟诵|治疗|临场应变/)?.[0]||'咒语';
  const act=drillMove!==-1?'position:'+j:'play:'+j;
  return drillBtn(act,`<span>${c.ult?'✦':stars(c.rank)} ${type}</span>${portrait(c.i)}<small>${title(c.i)}</small><b>${esc(c.name)}</b>`,
    `drill-card ${c.ult?'ultimate':''} ${drillMove===j?'picked':''}`,full,`${s.team[c.i].id} · ${c.name} · ${label(c)}　${desc}`);
 }).join('');
 const bar=(v,max)=>`<span class="drill-meter"><i style="width:${max?100*v/max:0}%"></i></span>`;
 const peak=Math.max(...b.rounds.map(x=>x.total));
 const damage=seq(4,0).map(i=>`<div class="drill-share">${portrait(i)}<div>${title(i)} <small>${dp(b.total?100*b.totals[i]/b.total:0)}%</small>${bar(b.totals[i],b.total)}</div><strong>${n(b.totals[i])}</strong></div>`).join('');
 const log=(c,j)=>`<div class="drill-log">${portrait(c.i)}<div>${title(c.i)} · ${esc(c.name)}<small>${esc([c.when,...(c.log||[])].filter(Boolean).join(' · ')+(c.count?' × '+c.count:'')|| (c.count?`${c.when||'追加'} × ${c.count}`:label(c)))}</small></div><b>${n(c.damage??c.expected)}</b>${live&&j>0?drillBtn('swap:'+j,'↑','',false,'提前一位'):''}</div>`;
 app.innerHTML=`<div class="drill">
 <div class="drill-row"><h1>${ico('ListOrdered',22)}五回合打桩</h1><div class="row">${drillBtn('reset',ico('RotateCcw')+'重开','plain')}${btn('save',ico('Bookmark')+'保存方案','gold')}</div></div>
 <div class="drill-tools">${drillBtn('hand','模拟发牌',!p.free?'chosen':'')}${drillBtn('free','自由排牌',p.free?'chosen':'')}${drillBtn('config',ico('Cog')+'开局设置')}${!b.done?drillBtn('search','搜索最高伤害','chosen'):''}<small>${esc(presetLabel())} · 单目标 · 增益目标 ${title(s.buffTarget)} · ${p.auto?'按牌触发':'沿用面板'}</small>${btn('page:calc','调整配队 ›','plain')}</div>
 <div class="drill-mobile">累计期望 <b>${n(b.total)}</b>　·　${b.done?'已完成':('第 '+(turn+1)+' 回合')}</div>
 ${b.error?`<p>${esc(b.error)}，仅重放有效部分。${drillBtn('trim','从这里继续','plain')}</p>`:''}
 <div class="drill-layout"><div>
 <div class="drill-rounds">${seq(5,0).map(i=>drillBtn('view:'+i,`<small>第 ${i+1} 回合</small><b>${b.rounds[i]?n(b.rounds[i].total):'—'}</b>${bar(b.rounds[i]?.total||0,peak)}`,view===i?'chosen':'',i>turn)).join('')}</div>
 ${b.done?`<section class="panel"><div class="drill-row"><h3>五回合战报</h3><em>累计 ${n(b.total)}</em></div>
 <div class="drill-report"><table><thead><tr><th>队员</th>${seq(5).map(k=>'<th>第 '+k+' 回合</th>').join('')}<th>合计</th></tr></thead>
 <tbody>${s.team.map((m,i)=>'<tr><th>'+title(i)+'</th>'+b.rounds.map(t=>'<td>'+n(t.by[i])+'</td>').join('')+'<td>'+n(b.totals[i])+'</td></tr>').join('')}</tbody></table></div>
 <p>直接伤害 ${n(b.rounds.flatMap(t=>t.actions).reduce((a,c)=>a+c.damage,0))}　·　术具、吟诵与追加 ${n(b.rounds.flatMap(t=>t.events).reduce((a,c)=>a+c.expected,0))}</p></section>`:''}
 <section class="panel">
 <div class="drill-row"><h3>${live?'出牌顺序':'第 '+(view+1)+' 回合回放'}</h3><div class="row">${live?`<small>行动点 ${b.ap-r.actions.length} / ${b.ap}</small>`:''}${drillBtn('undo','撤销','plain',!p.actions.length)}${drillBtn('redo','重做','plain',!drillRedo.length)}</div></div>
 <div class="drill-slots" style="grid-template-columns:repeat(${b.ap},minmax(0,1fr))">${seq(b.ap,0).map(i=>{
   const c=r.actions[i];
   return `<div>${c?portrait(c.i):`<span>0${i+1}</span>`}<b>${c?esc(c.name):live?'待出牌':'空过'}</b><small>${c?n(c.damage):''}</small></div>`;
 }).join('')}</div>
 ${live?`<div class="drill-row"><h3>${p.free?'可选咒语':'手牌 · '+list.length}</h3><div class="row">${p.free?seq(3).map(k=>drillBtn('rank:'+k,k+' 阶',drillRank===k?'chosen':'')).join(''):drillBtn('move',drillMove===-1?'移牌':'取消移牌','plain',full)}
 ${!p.free&&s.team.some(Battle.isTool)?drillBtn('tools','术具流转','plain'):''}${!p.free&&b.res.unlocked?drillBtn('flame','复燃再燃','plain'):''}${drillBtn('assist','实战修正','plain')}${drillBtn('extras','追击','plain')}${drillBtn('end',view===4?'结束打桩':'结束回合 →','gold')}</div></div>
 <p>${full?'行动点已用完，结束回合结算追加伤害。':drillMove===-2?'选择要移动的牌。':drillMove>=0?'点击目标位置，消耗 1 行动点。':p.free?'点击出牌，不限制手牌和激情。阶次只影响普通咒语。':'点击出牌。移牌和出牌各耗 1 点，相邻同阶同名牌自动合成。'}</p>
 <div class="drill-hand">${cards}</div>`:
 `<div class="drill-row"><b>本回合期望 ${n(r.total)}</b>${view!==turn?drillBtn('view:'+turn,'返回最新回合','gold'):b.done?drillBtn('reset','再打一次','gold'):''}${drillBtn('rewind:'+view,'从本回合重排','plain')}</div>`}
 </section>
 <section class="panel"><div class="drill-row"><h3>第 ${view+1} 回合明细 · 治疗 ${n(r.heal)}</h3><b>${n(r.total)}</b></div>
 ${r.events.filter(c=>c.at===6).map(c=>log(c,-1)).join('')}
 ${r.actions.map((c,i)=>log(c,i)+r.events.filter(x=>x.at===i+1).map(a=>log(a,-1)).join('')).join('')||'<p>暂无行动记录</p>'}
 ${r.events.filter(c=>!c.at).map(c=>log(c,-1)).join('')}
 ${r.notes.length?`<p>${esc(r.notes.join(' · '))}</p>`:''}
 ${live?'<p>点击 ↑ 提前出牌。实战修正可补入未自动识别的治疗和资源。追击可选回合开始、指定行动后或回合末结算。</p>':''}</section></div>
 <aside><section class="panel"><small>${b.done?'五回合总伤害':'累计期望伤害'}</small><div class="drill-total">${n(b.total)}</div>
 <div class="drill-row"><span>回合均伤</span><b>${n(b.total/Math.max(1,b.round+(!b.done&&b.rounds[turn].actions.length?1:0)))}</b></div>
 <h3>队员贡献</h3>${damage}
 ${flowPanel(b,p)}
 </section><section class="panel"><h3>结算说明</h3>
 <p>${p.free?'自由排牌允许直接选择仪式和特殊咒语。':'双生舞伶额外提供 1 行动点和 2 个手牌位。出普通牌、移普通牌和合牌各得 1 激情，满 5 后下回合优先发仪式。初始满激情时，仪式替换该角色的第二张牌。后续随机补牌可重现。'}</p>
 <p>${p.auto?'好手段、齐奏、劝勉等已接入的效果按出牌顺序生效。':'开场沿用配队中的增益开关。'}其他条件取配队设置。模拟发牌时术具在出牌后按顺序结算，能量牌与耗能为近似值。自由排牌直接施放。治疗按非暴击估算。使用图鉴技能，不套用自定义倍率。</p></section></aside></div></div>`;
}
function practiceAction(x,y){
 const p=current.practice,b=drillReplay,j=+y,s=state(),a=p.actions;
 const commit=()=>{drillMove=drillView=-1;saveCurrent();renderPractice()};
 function push(cmd){
  const trial=Battle.replay(s,{...p,actions:[...a,cmd]});
  if(trial.error||trial.valid!==a.length+1)return toast(trial.error||'出牌无效');
  a.push(cmd);drillRedo=[];commit();
 }
 function play(c,k){
  push(Battle.key(c)+(p.free?'':'@'+k));
 }
 switch(x){
 case 'assist':assistDialog(p,b);return;
 case 'applyAssist':{
  for(const d of $$('#modal [data-point]')){
   const k=b.round+':'+d.dataset.point;
   const fields=Object.fromEntries([...d.querySelectorAll('[data-k]')].map(el=>[el.dataset.k.split('_')[1],+el.value]));
   if(Object.entries(fields).some(([key,v])=>key!=='target'&&v))p.assists[k]=fields;
   else delete p.assists[k];
  }
  closeModal();commit();return;
 }
 case 'trim':p.actions=a.slice(0,b.valid);drillRedo=[];commit();return;
 case 'tools':deviceDialog(p,b);return;
 case 'flame':push('reforge');return;
 case 'setTools':
  s.team.forEach((m,i)=>{
   if(Battle.isTool(m))p.tools[b.round+':'+i]={id:$('#modal [data-k=device'+i+']').value,order:+$('#modal [data-k=order'+i+']').value,ready:!!+$('#modal [data-k=ready'+i+']').value};
  });closeModal();commit();return;
 case 'search':searchDialog();return;
 case 'run':startSearch();return;
 case 'stop':searchJob.stop();return;
 case 'use':p.actions=searchJob.value.best.actions.slice();closeModal();drillRedo=[];commit();return;
 case 'rank':drillRank=j;renderPractice();return;
 case 'view':drillMove=-1;drillView=j;renderPractice();return;
 case 'move':drillMove=drillMove===-1?-2:-1;renderPractice();return;
 case 'position':
  if(drillMove===-2){drillMove=j;renderPractice()}
  else if(drillMove!==j)push('move'+drillMove+','+j);
  return;
 case 'play':{
  const c=(p.free?Battle.cards(s,drillRank,true):b.hand)[j];
  if(!p.free&&s.team[c.i].id==='诺谛卡'&&c.id==='s2'){
   popup('象牙或犄角之门',`<p>选择本次释放的咒语</p><div class="actions">${drillBtn('guard:'+j,'编织于光中','ghost')}${drillBtn('strike:'+j,'献身于裂隙','gold')}</div>`);return;
  }
  play(c,j);return;
 }
 case 'strike':case 'guard':closeModal();play({...b.hand[j],id:x==='strike'?'s4':'s3'},j);return;
 case 'end':push('end');return;
 case 'undo':if(a.length)drillRedo.push(a.pop());commit();return;
 case 'redo':if(drillRedo.length)a.push(drillRedo.pop());commit();return;
 case 'swap':{
  const k=b.rounds.at(-1).start+j;
  if(a.slice(b.rounds.at(-1).start).includes('reforge'))return toast('使用复燃再燃后请先撤销该动作');
  const trial=a.slice();[trial[k-1],trial[k]]=[trial[k],trial[k-1]];
  if(trial.slice(k-1).some(z=>z.startsWith('move')))return toast('移牌会改变位置，请先撤销到移牌前');
  const check=Battle.replay(s,{...p,actions:trial});
  if(check.error)return toast(check.error);
  p.actions=trial;drillRedo=[];commit();return;
 }
 case 'extras':{
  const lines=b.state.team.map((m,i)=>{
   const rows=E.rules(m).filter(t=>t.event);
   if(!rows.length)return '';
   return '<h3>'+esc(m.id)+'</h3>'+rows.map((row,j)=>'<label class="drill-row">'+esc(row.name)+numeric('extra'+i+'-'+j,row.on?row.stacks:0,row.name,0,row.max,1,'次')+sel('when'+i+'-'+j,p.timing[b.round+':'+i+':'+row.id]??-2,[[-2,'默认'],[0,'回合末'],[6,'回合开始'],...seq(b.ap).map(k=>[k,'第 '+k+' 动后']),[-1,'禁用']],row.name+'时机')+'</label>').join('');
  });
  popup('第 '+(b.round+1)+' 回合 · 追击与追加','<p>指定时机时一次结算所填总次数。选默认并填 0 可恢复配队条件。地母之口、真实显露、补充算式、动能守恒和曲娘追击默认按条件自动触发，指定次数可覆盖，选禁用可阻止。阶次与其他条件沿用增益设置。</p>'+lines.join('')+actions('应用','drill:counts'));return;
 }
 case 'counts':{
  b.state.team.forEach((m,i)=>E.rules(m).filter(t=>t.event).forEach((row,j)=>{
   const count=numberIn($('#modal [data-k="extra'+i+'-'+j+'"]'));
   const key=b.round+':'+i+':'+row.id,when=+$('#modal [data-k=when'+i+'-'+j+']').value;
   if(when===-2){
    delete p.timing[key];
    if(!count)delete p.extras[key];
    else if(!row.on||row.stacks!==count)p.extras[key]=count;
   }else{
    p.timing[key]=when;p.extras[key]=when===-1?0:count;
   }
  }));
  closeModal();commit();return;
 }
 case 'config':
  popup('开局设置',`<p>应用后重新开始五回合。只影响打桩，原配队不会改变。</p>
  <label class="drill-row">出牌增益${sel('drillAuto',+p.auto,[[1,'按牌触发'],[0,'沿用面板']],'出牌增益')}</label>
  <p>按牌触发时，暖意、礼仪、既定计划、独白等从零开始，自动计算入场失血与技能治疗。未接入的效果请在配队中调整。</p>
  ${p.free?'':s.team.map((m,i)=>Battle.isTool(m)||m.id==='诺谛卡'?'':`<label class="drill-row">${esc(m.id)} · 初始激情${sel('opening'+i,p.opening[i],seq(6,0),m.id+'初始激情')}</label>`).join('')}
  ${flowSettings(p,s)}${actions('应用并重开','drill:apply')}`);return;
 case 'apply':
  p.auto=!!+$('#modal [data-k="drillAuto"]').value;
  if(!p.free)p.opening=p.opening.map((_,i)=>+($('#modal [data-k="opening'+i+'"]')?.value||0));
  for(const field of $$('#modal [data-k^=flow_]'))p.opts[field.dataset.k.slice(5)]=Math.round(+field.value||0);
  closeModal();p.actions=[];p.extras={};p.timing={};p.tools={};p.assists={};drillRedo=[];commit();return;
 case 'hand':case 'free':if(p.free===(x==='free'))return;
 case 'reset':case 'rewind':
  if(a.length){popup('重新排牌',`<p>${x==='rewind'?`从第 ${j+1} 回合起`:'当前五回合的'}出牌记录会清空，配队配置保留。</p>${actions('确认','drill:clear:'+x+(x==='rewind'?j:''))}`);return}
  return practiceAction('clear',x);
 case 'clear':
  closeModal();
  if(y.startsWith('rewind')){
   a.length=b.rounds[+y.at(-1)].start;
   for(const map of [p.extras,p.timing,p.tools,p.assists])for(const k in map)if(+k[0]>=+y.at(-1))delete map[k];
  }
  else{
   p.actions=[];p.extras={};p.timing={};p.tools={};p.assists={};
   if(y==='reset')p.seed++;
   else p.free=y==='free';
  }
  drillRedo=[];drillRank=1;commit();return;
 }
}
function flowPanel(b,p){
 const {res:z,state:s}=b;
 const members=s.team.map((m,i)=>{
  const resource=Battle.isTool(m)?`同调 ${z.sync[i]}/100`:m.id==='诺谛卡'?`信仰 ${z.faith}/8`:`激情 ${b.energy[i]}/${b.caps[i]}`;
  return `<div class="drill-row">${esc(m.id)}<span>${resource}</span><em>${dp(z.hp[i]*100)}%</em></div>`;
 }).join('');
 const names=s.team.map(m=>m.id),tools=s.team.some(Battle.isTool);
 return `<h3>当前资源与生命</h3>${members}
 ${names.some(x=>['诺谛卡','野树莓','爱丝琳','塞梅尔维斯'].includes(x))?`<p>薪血 ${z.blood}　暖意 ${s.params.warm}　失血 ${s.params.lossN} 次</p>`:''}
 ${names.includes('37')?'<p>灵光 '+z.spark+'</p>':''}
 ${names.includes('曲娘')?'<p>酒浆 '+z.wine+'</p>':''}
 ${names.includes('露西')?'<p>电能 '+z.volt+'</p>':''}
 ${names.includes('虚构集')?`<p>独白 ${s.params.mono}　群像 ${s.params.chorus}　战备 ${s.params.ready}　既定计划 ${s.params.plan}</p>`:''}
 ${tools?`<p>岩 ${z.rock}　星 ${z.star}　混沌 ${z.wild}　音阶 ${s.params.scale}<br>久违的光 ${z.light}　复燃 ${z.flame}　力量美学 ${n(s.params.record)}</p>`:''}
 <p>累计有效治疗 ${n(z.heal)}　溢出 ${n(z.overflow)}</p>`;
}
function flowSettings(p,s){
 const field=(key,title,max=100)=>`<label class="drill-row">${esc(title)}${numeric('flow_'+key,p.opts[key],title,0,max,1)}</label>`;
 return `<h3>开局与实战条件</h3><p>生命按入场被动触发前的百分比设置。敌方攻击按回合末全队各损失一次当前生命估算，0 表示木桩不攻击。</p>
 ${s.team.map((m,i)=>field('hp'+i,m.id+' · 初始生命 %')+(Battle.isTool(m)?field('sync'+i,'初始同调')+field('gain'+i,'单次基础同调回复')+Battle.spec(m).filter(([id])=>id!=='s0').map(([id,name])=>field('cost'+i+id,name+' · 耗能',9)).join(''):'')).join('')}
 ${s.team.some(m=>m.id==='37')?field('spark','初始灵光',4):''}
 ${s.team.some(m=>m.id==='曲娘')?field('wine','随机酒浆每次消耗',4):''}
 ${s.team.some(m=>m.id==='露西')?field('volt','初始电能'):''}
 ${field('blood','额外初始薪血',80)}${field('faith','额外初始信仰',8)}${field('loss','回合末受击 %',80)}
 ${s.team.some(m=>m.id==='赫多涅')?field('rate','力量美学记录 %（五塑固定 18%）'):''}
 <label class="drill-row">单体治疗目标${sel('flow_target',p.opts.target,s.team.map((m,i)=>[i,m.id]),'单体治疗目标')}</label>`;
}
function deviceDialog(p,b){
 const lines=b.state.team.map((m,i)=>{
  if(!Battle.isTool(m))return '';
  const t=p.tools[b.round+':'+i];
  return `<h3>${esc(m.id)} · 同调 ${b.res.sync[i]}</h3>
   <label class="drill-row">术具咒语${sel('device'+i,t.id,[['auto','自动选择'],...Battle.spec(m),['off','跳过']],m.id+'术具')}</label>
   <label class="drill-row">发动顺序${sel('order'+i,t.order,seq(4,0).map(j=>[j,j+1]),m.id+'顺序')}</label>
   <label class="drill-row">发动前同调${sel('ready'+i,+t.ready,[[0,'按累计值'],[1,'按已满处理']],m.id+'同调')}</label>`;
 }).join('');
 popup('第 '+(b.round+1)+' 回合 · 术具流转',`<p>出牌后按顺序耗能，相同顺序按站位。自动模式优先使用已就绪的仪式。可在开局设置调整耗能和同调。</p>${lines}${actions('应用','drill:setTools')}`);
}
let searchJob=null;
function searchDialog(){
 popup('搜索最高期望伤害',`<p>固定已出的牌、抽牌种子、术具选择和追击设置。从现在开始枚举出牌及提前结束回合。自由排牌按当前选择的阶次搜索。</p>
 <label class="drill-row">搜索范围${sel('searchMode','round',[['round','穷举本回合剩余出牌'],['quick','快速搜索至第五回合'],['all','完整穷举至第五回合']],'搜索范围')}</label>
 ${current.practice.free?'':`<label class="drill-row">移牌${sel('searchMove',0,[[0,'只出牌'],[1,'包含移牌']],'移牌')}</label>`}
 <p>完整五回合的组合数可能极大，建议先快速搜索。快速搜索每步只保留 3 条候选，不保证最优。穷举可随时停止。</p>${actions('开始搜索','drill:run')}`);
}
function startSearch(){
 const mode=$('[data-k=searchMode]').value,moves=$('[data-k=searchMove]')?.value==='1';
 const gen=Battle.optimize(state(),current.practice,{mode,moves,rank:drillRank});
 const job=searchJob={gen,mode,moves};
 popup('搜索最高期望伤害','<div id="searchOutput"></div><div class="actions">'+drillBtn('stop','停止并查看','ghost')+'</div>');
 const report=(finished=false)=>{
  const out=$('#searchOutput');if(!out)return;
  const v=job.value;
  out.innerHTML=`<p>${finished?v.exact?'指定范围已穷举完成':'已停止或完成快速搜索，仅显示已找到的最高值':'搜索中…'} · ${moves?'含移牌':'不含移牌'}</p><p>已检查 ${n(v.nodes)} 个节点，完成 ${n(v.checked)} 条牌序</p>`;
  if(v.best){
   const sim=Battle.replay(state(),{...current.practice,actions:v.best.actions});
   out.innerHTML+=`<small>${mode==='round'?'截至本回合':'截至第五回合'}累计期望</small><h2>${n(v.best.total)}</h2>`+sim.rounds.map((r,i)=>i<drillReplay.round||!r.closed?'':`<p>第 ${i+1} 回合　${n(r.total)}<br>${r.actions.map(a=>esc(a.name)+(a.ult?'':' '+a.rank+'阶')).join(' → ')||'空过'}</p>`).join('');
  }
  if(finished)out.nextElementSibling.innerHTML=btn('close','返回','ghost')+(v.best?drillBtn('use','应用牌序','gold'):'');
 };
 job.stop=()=>{job.halted=true;report(true)};
 job.value={nodes:0,checked:0};
 let last=0;
 function tick(){
  if(job!==searchJob||job.halted||!modal.open||!$('#searchOutput'))return;
  const deadline=performance.now()+32;
  do{
   const step=gen.next();job.value=step.value||job.value;
   if(step.done){job.stop();return}
  }while(performance.now()<deadline);
  if(performance.now()-last>250){report();last=performance.now()}
  setTimeout(tick,4);
 }
 tick();
}
function assistDialog(p,b){
 const names=b.state.team.map(m=>m.id);
 const fields=[['heal','治疗 · 最大生命 %',100],['loss','失血 · 当前生命 %',90],['moxie','额外激情',10]];
 if(names.some(x=>['诺谛卡','野树莓','爱丝琳'].includes(x)))fields.push(['blood','全队薪血',80],['faith','额外信仰',8]);
 if(b.state.team.some(Battle.isTool))fields.push(['sync','额外同调',100],['rock','全队岩能量',30],['star','全队星能量',30]);
 const lines=[6,...seq(b.ap),0].map(at=>{
  const x=p.assists[b.round+':'+at]||{};
  return `<details data-point="${at}" ${at===Math.max(1,b.rounds.at(-1).actions.length)?'open':''}><summary>${at===6?'回合开始':at?'第 '+at+' 动后':'回合末'}${x.target!=null?' · 已设置':''}</summary>
  <label class="drill-row">目标${sel(at+'_target',x.target??4,[[4,'全队'],...names.map((v,i)=>[i,v])],'修正目标')}</label>
  ${fields.map(([key,label,max])=>`<label class="drill-row">${label}${numeric(at+'_'+key,x[key]||0,label,0,max,1)}</label>`).join('')}</details>`;
 }).join('');
 popup('实战修正 · 第 '+(b.round+1)+' 回合',`<p>仅补充未自动触发的部分。按失血、治疗、资源、追击顺序结算。回合末修正在术具之后生效。设回 0 即取消。</p>${lines}${actions('应用','drill:applyAssist')}`);
}
