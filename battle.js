'use strict';
const Battle=(()=>{
 const E=typeof module==='object'?require('./engine'):window.RE;
 const data=typeof module==='object'?require('./db.json'):window.DB;
 const copy=x=>JSON.parse(JSON.stringify(x));
 const party=s=>s.team.map(m=>m.id).join('|');
 const base=s=>({party:party(s),free:false,seed:1,opening:[0,0,0,0],actions:[],auto:true,extras:{}});
 const skills=m=>data.chars[m.id].skills;
 function clean(p,s){
  const d=base(s);
  if(p?.party!==d.party)return d;
  d.free=p.free===true;d.auto=p.auto!==false;
  d.seed=Number.isSafeInteger(p.seed)?p.seed:1;
  d.opening=d.opening.map((_,i)=>Math.min(5,Math.max(0,Math.floor(+p.opening?.[i]||0))));
  if(Array.isArray(p.actions))d.actions=p.actions.slice(0,25).filter(x=>typeof x==='string'&&/^(end|move[0-7][0-7]|[0-3]s\d{1,2}-[123](?:@[0-7])?)$/.test(x));
  for(const [k,v] of Object.entries(p.extras||{}).slice(0,500)){
   if(/^[0-4]:[0-3]:.{1,140}$/.test(k)&&Number.isInteger(v)&&v>=0&&v<=999)d.extras[k]=v;
  }
  return d;
 }
 const key=c=>`${c.i}${c.id}-${c.rank}`;
 function cards(s,rank=1,free=false){
  return s.team.flatMap((m,i)=>skills(m).filter(x=>free||['s1','s2'].includes(x.id)).filter(x=>!free||['s0','s1','s2'].includes(x.id)||E.options({...m,rank}).some(y=>y.id===x.id)||m.id==='诺谛卡'&&x.id==='s3').map(x=>({i,id:x.id,rank:Math.min(x.desc.length,rank),name:x.name,ult:x.ult})));
 }
 // 受出牌顺序影响的效果复用已有开关和到期处理。
 const triggers={
  '塞梅尔维斯':{s2:['好手段'],s0:['血红之域']},
  '爱丝琳':{s0:['好梦调制'],s2:['请勿回头 · 友方','共食 · 友方']},
  '珐琅眼':{s2:['齐奏']},'纳西索斯':{s0:['无酒精畅饮']},
  '十四行诗':{s2:['劝勉·其九','劝勉·自身穿透','持有增益','仪式·持有增益']},
  '柏林以东':{s2:['注意墙外','目标处于削弱、异常或控制','小心袖口 · 目标削弱或异常']},
  '兔毛手袋':{s1:['固有习性·命中后']}
 };
 function sources(m){
  const out={...triggers[m.id]};
  const rows=E.rules(m);
  for(const spell of skills(m)){
   if(!out[spell.id]&&rows.some(x=>!x.event&&!x.cube&&x.name===spell.name&&x.target!=='self'))out[spell.id]=[spell.name];
  }
  return out;
 }
 function toggle(m,title,on,rank=1,duration=0){
  const row=E.rules(m).find(r=>!r.cube&&r.name===title);
  const id=row?.id||'角色·'+title;
  if(row)m.conditions[id]={...m.conditions[id],on,rank,stacks:1};
  else m.off=m.off.filter(x=>x!==id).concat(on?[]:[id]);
  m.timers??={};delete m.timers[id];
  if(on&&duration)m.timers[id]=duration;
 }
 function start(s){
  for(const m of s.team){
   for(const name of Object.values(sources(m)).flat())toggle(m,name,false);
  }
  Object.assign(s.params,{warm:0,aisHp:0,banquet:0,plan:0,mono:0,chorus:0,etiquette:0,used:0,pond:0,ready:0});
 }
 function after(s,c,desc,log){
  const m=s.team[c.i],q=s.params;
  const effects=sources(m)[c.id]||[],duration=Number(desc.match(/持续(\d+)回合/)?.[1]||1);
  for(const title of effects)toggle(m,title,true,c.rank,duration);
  if(effects.length)log.push(`${effects[0]} · ${duration} 回合`);
  if(c.name==='苦痛的盘桓'){q.warm=Math.min(15,q.warm+[4,6,10][c.rank-1]);log.push('暖意 '+q.warm+' 层')}
  if(c.name==='好手段')q.freshRank=c.rank;
  if(m.id==='爱丝琳'&&c.id==='s2'){q.aisRank=c.rank;q.aisHp=Math.min(4,q.aisHp+1)}
  if(m.id==='野树莓'&&c.ult){q.banquet=1;log.push('影子盛宴 · 本回合')}
  if(m.id==='莫莉德尔'&&c.id==='s2')q.ready=Math.min(50,q.ready+Number(desc.match(/获得(\d+)层【战备】/)?.[1]||0));
  if(c.ult){q.used=Math.min(30,q.used+5);q.pond=Math.min(20,q.pond+5)}
  if(m.id==='珐琅眼'&&c.ult){q.scale=0;q.cost=Math.min(20,q.cost+4)}
  if(c.name==='尤里卡时刻')q.energy=0;
  if(c.name==='原子汇能')q.energy=Math.min(30,q.energy+Number(desc.match(/获得(\d+)点/)?.[1]||4));
 }
 function replay(input,plan){
  const p=clean(plan,input);
  let s=copy(input),seed=p.seed,round=0,done=false,error='',valid=0;
  s.enemy.count=1;
  for(const m of s.team)m.override=null;
  if(p.auto)start(s);
  const deck=cards(s),hand=[],energy=p.opening.slice(),rounds=[],totals=[0,0,0,0];
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const gain=i=>energy[i]=Math.min(5,energy[i]+1);
  let r;
  function merge(log){
   for(let j=1;j<hand.length;){
    const a=hand[j-1],b=hand[j];
    if(key(a)!==key(b)||a.rank>=3||a.ult){j++;continue}
    a.rank++;hand.splice(j,1);gain(a.i);log.push(`${a.name} 合成 ${a.rank} 阶`);j=Math.max(1,j-1);
   }
  }
  const overrides=[];
  function deal(){
   r={actions:[],notes:[],events:[],total:0,start:valid,by:[0,0,0,0]};rounds.push(r);
   for(const [i,m] of s.team.entries())for(const row of E.rules(m)){
    if(!row.event)continue;
    const k=round+':'+i+':'+row.id,v=p.extras[k];
    if(v===undefined)continue;
    overrides.push({i,id:row.id,prior:m.conditions[row.id]});
    m.conditions[row.id]={...m.conditions[row.id],on:v>0,stacks:Math.max(1,Math.min(row.max,v))};
   }
   if(p.free)return;
   if(!round)hand.push(...copy(deck));
   {
    if(!round)for(const [i,v] of energy.entries())if(v===5)hand.splice(hand.findIndex(c=>c.i===i&&c.id==='s2'),1);
    energy.forEach((v,i)=>{
     if(v<5||hand.length>=8||hand.some(a=>a.i===i&&a.ult))return;
     const u=skills(s.team[i]).find(x=>x.ult);
     if(u)hand.push({i,id:u.id,name:u.name,rank:1,ult:true});
    });
    while(hand.length<8)hand.push({...deck[Math.floor(random()*deck.length)]});
    merge(r.notes);
   }
  }
  function add(i,v){r.total+=v;r.by[i]+=v;totals[i]+=v}
  function finish(){
   for(const [i,m] of s.team.entries()){
    if(!E.rules(m).some(t=>t.event&&t.on))continue;
    const x=E.calc(s,i);
    for(const a of x.additions){add(i,a.expected);r.events.push({i,...a})}
   }
   const next=E.nextRound(s,[0,0,0,0],'end');
   // 单回合改次数不会改写跨回合的默认值或阻止其计时。
   for(const {i,id,prior} of overrides){
    const left=s.team[i].timers?.[id];
    const m=next.state.team[i];
    if(left>1){
     m.timers[id]=left-1;
     if(prior)m.conditions[id]=prior;
     else delete m.conditions[id];
    }else{
     if(m.timers)delete m.timers[id];
     m.conditions[id]={...prior,on:false};
    }
   }
   overrides.length=0;
   r.notes.push(...next.lines);s=next.state;
   if(p.auto)s.params.banquet=0;
   r.closed=true;round++;if(round===5)done=true;else deal();
  }
  deal();
  for(const cmd of p.actions){
   if(done||r.actions.length>=4&&cmd!=='end'){error='当前回合没有剩余行动点';break}
   if(cmd==='end'){valid++;finish();continue}
   const log=[];
   if(cmd.startsWith('move')){
    const from=+cmd[4],to=+cmd[5];
    if(!hand[from]||!hand[to]||from===to||p.free){error='移牌位置无效';break}
    const [c]=hand.splice(from,1);hand.splice(to,0,c);if(!c.ult)gain(c.i);
    merge(log);r.actions.push({...c,move:true,name:`移牌 ${from+1} → ${to+1}`,damage:0,log});valid++;continue;
   }
   const [pick,pos]=cmd.split('@');
   const list=p.free?cards(s,+pick.at(-1),true):hand;
   const branch=!p.free&&s.team[+pick[0]].id==='诺谛卡'&&/s[34]-/.test(pick);
   const expected=branch?pick.replace(/s[34]/,'s2'):pick;
   let idx=+pos;
   if(!list[idx]||key(list[idx])!==expected)idx=list.findIndex(x=>key(x)===expected);
   if(idx<0){error='当前手牌无法按此顺序出牌';break}
   const c={...list[idx]},m=s.team[c.i];
   if(branch)c.id=pick.slice(1,3);
   const spell=skills(m).find(x=>x.id===c.id);
   c.name=spell.name;
   if(!p.free)hand.splice(idx,1);
   m.skill=c.id;m.rank=c.rank;
   if(c.ult){if(m.id==='虚构集'&&!p.free)s.params.moxie=5;energy[c.i]=0}
   else gain(c.i);
   if(c.name==='始祖的金牌鼓舞')energy.forEach((_,i)=>{if(i!==c.i)gain(i)});
   const desc=spell.desc[c.rank-1]||spell.desc[0];
   const attack=E.options(m).some(x=>x.id===c.id);
   let damage=0;
   if(attack){
    const x=E.calc(s,c.i);
    damage=x.replacesMain?0:x.targets.reduce((sum,t)=>sum+t.expected,0);
    if(x.replacesMain)log.push('同名追击已并入回合末');
    add(c.i,damage);
   }
   if(p.auto)after(s,c,desc,log);
   const next=E.nextRound(s,totals.map((_,i)=>+(i===c.i)),'action');
   s=next.state;log.push(...next.lines);
   if(!attack&&!log.length)log.push('未计直接伤害，特殊效果按配队开关');
   merge(log);
   r.actions.push({...c,damage,log});valid++;
  }
  return {state:s,rounds,round,done,error,valid,hand,energy,totals,total:totals.reduce((a,b)=>a+b,0)};
 }
 return {clean,base,replay,cards,key};
})();
if(typeof module==='object')module.exports=Battle;
