'use strict';
let drillMove=-1,drillRank=1,drillView=-1,drillReplay=null,drillRedo=[];
function drillBtn(k,text,cls='',disabled=false,title=''){
 return btn('drill:'+k,text,cls,title,disabled?'disabled':'');
}
function renderPractice(){
 const s=state(),p=current.practice=Battle.clean(current.practice,s),b=drillReplay=Battle.replay(s,p);
 const turn=Math.min(b.round,4),view=drillView>=0&&drillView<=turn?drillView:turn,r=b.rounds[view];
 const live=!b.done&&view===turn,full=r.actions.length===4;
 const list=p.free?Battle.cards(s,drillRank,true):b.hand;
 const portrait=i=>img('character',s.team[i].id,'drill-face');
 const title=i=>esc(s.team[i].id);
 const label=c=>c.ult?'至终的仪式':c.rank+' 阶';
 const cards=list.map((c,j)=>{
  const spell=rawChar(s.team[c.i]).skills.find(x=>x.id===c.id),desc=spell.desc[c.rank-1]||spell.desc[0];
  const type=c.ult?'仪式':desc.match(/攻击|削弱|增强|反制|吟诵|治疗|临场应变/)?.[0]||'咒语';
  const act=drillMove!==-1?'position:'+j:'play:'+j;
  return drillBtn(act,`<span>${c.ult?'✦':stars(c.rank)} ${type}</span>${portrait(c.i)}<small>${title(c.i)}</small><b>${esc(c.name)}</b>`,
    `drill-card ${c.ult?'ultimate':''} ${drillMove===j?'picked':''}`,full,`${s.team[c.i].id} · ${c.name} · ${label(c)}　${desc}`);
 }).join('');
 const bar=(v,max)=>`<span class="drill-meter"><i style="width:${max?100*v/max:0}%"></i></span>`;
 const peak=Math.max(...b.rounds.map(x=>x.total));
 const damage=seq(4,0).map(i=>`<div class="drill-share">${portrait(i)}<div>${title(i)} <small>${dp(b.total?100*b.totals[i]/b.total:0)}%</small>${bar(b.totals[i],b.total)}</div><strong>${n(b.totals[i])}</strong></div>`).join('');
 const log=(c,j)=>`<div class="drill-log">${portrait(c.i)}<div>${title(c.i)} · ${esc(c.name)}<small>${esc(c.log?.join(' · ')|| (c.count?`追加 × ${c.count}`:label(c)))}</small></div><b>${n(c.damage??c.expected)}</b>${live&&j>0?drillBtn('swap:'+j,'↑','',false,'提前一位'):''}</div>`;
 app.innerHTML=`<div class="drill">
 <div class="drill-row"><h1>${ico('ListOrdered',22)}五回合打桩</h1><div class="row">${drillBtn('reset',ico('RotateCcw')+'重开','plain')}${btn('save',ico('Bookmark')+'保存方案','gold')}</div></div>
 <div class="drill-tools">${drillBtn('hand','模拟发牌',!p.free?'chosen':'')}${drillBtn('free','自由排牌',p.free?'chosen':'')}${drillBtn('config',ico('Cog')+'开局设置')}<small>${esc(presetLabel())} · 单目标 · 增益目标 ${title(s.buffTarget)} · ${p.auto?'按牌触发':'沿用面板'}</small>${btn('page:calc','调整配队 ›','plain')}</div>
 <div class="drill-mobile">累计期望 <b>${n(b.total)}</b>　·　${b.done?'已完成':('第 '+(turn+1)+' 回合')}</div>
 <div class="drill-layout"><div>
 <div class="drill-rounds">${seq(5,0).map(i=>drillBtn('view:'+i,`<small>第 ${i+1} 回合</small><b>${b.rounds[i]?n(b.rounds[i].total):'—'}</b>${bar(b.rounds[i]?.total||0,peak)}`,view===i?'chosen':'',i>turn)).join('')}</div>
 ${b.done?`<section class="panel"><div class="drill-row"><h3>五回合战报</h3><em>累计 ${n(b.total)}</em></div>
 <div class="drill-report"><table><thead><tr><th>队员</th>${seq(5).map(k=>'<th>第 '+k+' 回合</th>').join('')}<th>合计</th></tr></thead>
 <tbody>${s.team.map((m,i)=>'<tr><th>'+title(i)+'</th>'+b.rounds.map(t=>'<td>'+n(t.by[i])+'</td>').join('')+'<td>'+n(b.totals[i])+'</td></tr>').join('')}</tbody></table></div>
 <p>直接伤害 ${n(b.rounds.flatMap(t=>t.actions).reduce((a,c)=>a+c.damage,0))}　·　回合末追加 ${n(b.rounds.flatMap(t=>t.events).reduce((a,c)=>a+c.expected,0))}</p></section>`:''}
 <section class="panel">
 <div class="drill-row"><h3>${live?'出牌顺序':'第 '+(view+1)+' 回合回放'}</h3><div class="row">${live?`<small>行动点 ${4-r.actions.length} / 4</small>`:''}${drillBtn('undo','撤销','plain',!p.actions.length)}${drillBtn('redo','重做','plain',!drillRedo.length)}</div></div>
 <div class="drill-slots">${seq(4,0).map(i=>{
   const c=r.actions[i];
   return `<div>${c?portrait(c.i):`<span>0${i+1}</span>`}<b>${c?esc(c.name):live?'待出牌':'空过'}</b><small>${c?n(c.damage):''}</small></div>`;
 }).join('')}</div>
 ${live?`<div class="drill-row"><h3>${p.free?'可选咒语':'手牌 · '+list.length}</h3><div class="row">${p.free?seq(3).map(k=>drillBtn('rank:'+k,k+' 阶',drillRank===k?'chosen':'')).join(''):drillBtn('move',drillMove===-1?'移牌':'取消移牌','plain',full)}
 ${drillBtn('extras','追击','plain')}${drillBtn('end',view===4?'结束打桩':'结束回合 →','gold')}</div></div>
 <p>${full?'行动点已用完，结束回合结算追加伤害。':drillMove===-2?'选择要移动的牌。':drillMove>=0?'点击目标位置，消耗 1 行动点。':p.free?'点击出牌，不限制手牌和激情。阶次只影响普通咒语。':'点击出牌。移牌和出牌各耗 1 点，相邻同阶同名牌自动合成。'}</p>
 <div class="drill-hand">${cards}</div>`:
 `<div class="drill-row"><b>本回合期望 ${n(r.total)}</b>${view!==turn?drillBtn('view:'+turn,'返回最新回合','gold'):b.done?drillBtn('reset','再打一次','gold'):''}${drillBtn('rewind:'+view,'从本回合重排','plain')}</div>`}
 </section>
 <section class="panel"><div class="drill-row"><h3>第 ${view+1} 回合明细</h3><b>${n(r.total)}</b></div>
 ${r.actions.map(log).join('')||'<p>暂无行动记录</p>'}${r.events.map(c=>log(c,-1)).join('')}
 ${r.notes.length?`<p>${esc(r.notes.join(' · '))}</p>`:''}
 ${live?'<p>点击 ↑ 提前出牌。已配置的追击和持续伤害在回合结束时统一计入。</p>':''}</section></div>
 <aside><section class="panel"><small>${b.done?'五回合总伤害':'累计期望伤害'}</small><div class="drill-total">${n(b.total)}</div>
 <div class="drill-row"><span>回合均伤</span><b>${n(b.total/Math.max(1,b.round+(!b.done&&b.rounds[turn].actions.length?1:0)))}</b></div>
 <h3>队员贡献</h3>${damage}
 ${!p.free?`<h3>当前激情</h3>${s.team.map((m,i)=>`<div class="drill-row"><span>${title(i)}</span><em>${'◆'.repeat(b.energy[i])}<span class="drill-dim">${'◆'.repeat(5-b.energy[i])}</span></em></div>`).join('')}`:''}
 </section><section class="panel"><h3>结算说明</h3>
 <p>${p.free?'自由排牌允许直接选择仪式和特殊咒语。':'四人开局 8 张牌。出普通牌、移普通牌和合牌各得 1 激情，满 5 后下回合优先发仪式。初始满激情时，仪式替换该角色的第二张牌。后续随机补牌可重现。'}</p>
 <p>${p.auto?'好手段、齐奏、劝勉等已接入的效果按出牌顺序生效。':'开场沿用配队中的增益开关。'}其他条件取配队设置。特殊资源、术具流转、治疗和敌方行动未完整模拟。使用图鉴技能，不套用自定义倍率。</p></section></aside></div></div>`;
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
 case 'rank':drillRank=j;renderPractice();return;
 case 'view':drillMove=-1;drillView=j;renderPractice();return;
 case 'move':drillMove=drillMove===-1?-2:-1;renderPractice();return;
 case 'position':
  if(drillMove===-2){drillMove=j;renderPractice()}
  else if(drillMove!==j)push('move'+drillMove+j);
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
   return '<h3>'+esc(m.id)+'</h3>'+rows.map((row,j)=>'<label class="drill-row">'+esc(row.name)+numeric('extra'+i+'-'+j,row.on?row.stacks:0,row.name,0,row.max,1,'次')+'</label>').join('');
  });
  popup('第 '+(b.round+1)+' 回合 · 追击与追加','<p>本回合按总次数结算，0 表示关闭。阶次与其他条件沿用增益设置。</p>'+lines.join('')+actions('应用','drill:counts'));return;
 }
 case 'counts':{
  b.state.team.forEach((m,i)=>E.rules(m).filter(t=>t.event).forEach((row,j)=>{
   const count=numberIn($('#modal [data-k="extra'+i+'-'+j+'"]'));
   if(count!==(row.on?row.stacks:0))p.extras[b.round+':'+i+':'+row.id]=count;
  }));
  closeModal();commit();return;
 }
 case 'config':
  popup('开局设置',`<p>应用后重新开始五回合。只影响打桩，原配队不会改变。</p>
  <label class="drill-row">出牌增益${sel('drillAuto',+p.auto,[[1,'按牌触发'],[0,'沿用面板']],'出牌增益')}</label>
  <p>按牌触发时，暖意、礼仪、既定计划、独白等从零开始。未接入的效果请在配队中调整。</p>
  ${p.free?'':s.team.map((m,i)=>`<label class="drill-row">${esc(m.id)} · 初始激情${sel('opening'+i,p.opening[i],seq(6,0),m.id+'初始激情')}</label>`).join('')}
  ${actions('应用并重开','drill:apply')}`);return;
 case 'apply':
  p.auto=!!+$('#modal [data-k="drillAuto"]').value;
  if(!p.free)p.opening=p.opening.map((_,i)=>+$('#modal [data-k="opening'+i+'"]').value);
  closeModal();p.actions=[];p.extras={};drillRedo=[];commit();return;
 case 'hand':case 'free':if(p.free===(x==='free'))return;
 case 'reset':case 'rewind':
  if(a.length){popup('重新排牌',`<p>${x==='rewind'?`从第 ${j+1} 回合起`:'当前五回合的'}出牌记录会清空，配队配置保留。</p>${actions('确认','drill:clear:'+x+(x==='rewind'?j:''))}`);return}
  return practiceAction('clear',x);
 case 'clear':
  closeModal();
  if(y.startsWith('rewind')){
   a.length=b.rounds[+y.at(-1)].start;
   for(const k in p.extras)if(+k[0]>=+y.at(-1))delete p.extras[k];
  }
  else{
   p.actions=[];p.extras={};
   if(y==='reset')p.seed++;
   else p.free=y==='free';
  }
  drillRedo=[];drillRank=1;commit();return;
 }
}
