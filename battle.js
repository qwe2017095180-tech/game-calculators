'use strict';
const Battle=(()=>{
 const E=typeof module==='object'?require('./engine'):window.RE;
 const data=typeof module==='object'?require('./db.json'):window.DB;
 const copy=x=>JSON.parse(JSON.stringify(x));
 const party=s=>s.team.map(m=>m.id).join('|');
 const toolIds=['回声谣','珐琅眼','双生舞伶','赫多涅'];
 const isTool=m=>toolIds.includes(m.id);
 const initial=m=>({'回声谣':30,'珐琅眼':E.has(m,2)?45:30,'双生舞伶':E.has(m,2)?100:70,'赫多涅':E.has(m,2)?100:75}[m.id]||0);
 const opening=m=>({'塞梅尔维斯':3,'爱丝琳':3,'虚构集':3,'纳西索斯':4}[m.id]||0);
 function spec(m){
  return skills(m).filter(t=>isTool(m)&&t.attr!=='energy').map(t=>[t.id,t.name]);
 }
 function setup(p,s){
  const opts={},num=(k,f,max=100)=>opts[k]=Number.isInteger(p?.opts?.[k])?Math.min(max,Math.max(0,p.opts[k])):f;
  num('spark',0,4);num('wine',2,4);num('volt',0,100);num('blood',0,80);num('faith',0,8);num('target',s.buffTarget,3);num('rate',10,100);num('loss',0,80);
  s.team.forEach((m,i)=>{
   num('hp'+i,100);num('sync'+i,initial(m));num('gain'+i,m.id==='赫多涅'&&E.has(m,1)?30:20);
   for(const [id] of spec(m))num('cost'+i+id,({珐琅眼:{s1:2,s2:0},赫多涅:{s1:0,s2:2},双生舞伶:{s1:0,s2:2,s4:0,s5:1},回声谣:{s1:1,s2:1}})[m.id][id]??0,9);
  });
  const timing={},tools={},assists={};
  for(const [key,v] of Object.entries(p?.assists||{})){
   if(!/^[0-4]:[0-6]$/.test(key)||!v)continue;
   const fix={};
   for(const [name,limit] of Object.entries({target:4,moxie:10,heal:100,loss:90,sync:100,blood:80,faith:8,rock:30,star:30})){
    fix[name]=Number.isInteger(v[name])?Math.max(0,Math.min(limit,v[name])):0;
   }
   assists[key]=fix;
  }
  for(const [k,v] of Object.entries(p?.timing||{}).slice(0,500))if(/^[0-4]:[0-3]:.{1,140}$/.test(k)&&Number.isInteger(v)&&v>=-1&&v<=6)timing[k]=v;
  for(let turn=0;turn<5;turn++)s.team.forEach((m,i)=>{
   const k=turn+':'+i,x=p?.tools?.[k]||{};
   tools[k]={id:spec(m).some(([id])=>id===x.id)?x.id:['auto','off'].includes(x.id)?x.id:'auto',
    order:Number.isInteger(x.order)&&x.order>=0&&x.order<4?x.order:i,ready:x.ready===true};
  });
  return {opts,timing,tools,assists};
 }
 function drawDeck(s){
  return s.team.flatMap((m,i)=>skills(m).filter(x=>isTool(m)?x.attr==='energy'&&x.name!=='复燃再燃':['s1','s2'].includes(x.id)).map(x=>({i,id:x.id,name:x.name,rank:1,ult:false,power:isTool(m)})));
 }
 const base=s=>({party:party(s),free:false,seed:1,...setup(null,s),opening:s.team.map(opening),actions:[],auto:true,extras:{}});
 const skills=m=>data.chars[m.id].skills;
 function clean(p,s){
  const d=base(s);
  if(p?.party!==d.party)return d;
  Object.assign(d,setup(p,s));
  d.free=p.free===true;d.auto=p.auto!==false;
  d.seed=Number.isSafeInteger(p.seed)?p.seed:1;
  d.opening=d.opening.map((_,i)=>Math.min(5,Math.max(0,Math.floor(+p.opening?.[i]||0))));
  if(Array.isArray(p.actions))d.actions=p.actions.slice(0,35).filter(x=>typeof x==='string'&&/^(end|reforge|move\d+,\d+|move[0-9][0-9]|[0-3]s\d{1,2}-[123](?:@\d{1,2})?)$/.test(x));
  for(const [k,v] of Object.entries(p.extras||{}).slice(0,500)){
   if(/^[0-4]:[0-3]:.{1,140}$/.test(k)&&Number.isInteger(v)&&v>=0&&v<=999)d.extras[k]=v;
  }
  return d;
 }
 const key=c=>`${c.i}${c.id}-${c.rank}`;
 function cards(s,rank=1,free=false){
  return s.team.flatMap((m,i)=>skills(m).filter(x=>free||['s1','s2'].includes(x.id)).filter(x=>!free||['s0','s1','s2'].includes(x.id)||E.options({...m,rank}).some(y=>y.id===x.id)||m.id==='诺谛卡'&&x.id==='s3'||x.name==='饮尽生者之色'||x.attr==='energy'||isTool(m)).map(x=>({i,id:x.id,rank:Math.min(x.desc.length,rank),name:x.name,ult:x.ult})));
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
  const deck=drawDeck(s),hand=[],energy=p.opening.slice(),rounds=[],totals=[0,0,0,0];
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const o=p.opts,idx=id=>s.team.findIndex(m=>m.id===id),nau=idx('诺谛卡'),hed=idx('赫多涅'),tw=idx('双生舞伶'),nar=idx('纳西索斯'),echo=idx('回声谣'),ear=idx('珐琅眼');
  const ap=tw>=0?5:4,limit=tw>=0?10:8;
  const caps=s.team.map(m=>m.id==='虚构集'?10:5);
  const hp=s.team.map((_,i)=>o['hp'+i]/100),sync=s.team.map((_,i)=>o['sync'+i]),spare=[0,0,0,0];
  const math=idx('37'),lucy=idx('露西'),jiu=idx('曲娘');
  const res={hp,sync,spark:o.spark,volt:o.volt,wine:3,drunk:false,blood:o.blood,faith:o.faith,partial:0,rock:0,star:0,wild:0,light:0,heal:0,overflow:0,guard:0,credit:0,ripple:false,flame:hed<0?0:E.has(s.team[hed],5)?6:E.has(s.team[hed],1)?4:2,unlocked:false};
  const stat=i=>E.calc(s,i,null,2).stats;
  const has=(i,t)=>i>=0&&E.has(s.team[i],t);
  const grant=(i,v)=>{if(i<0)return;sync[i]=Math.min(100,sync[i]+v)};
  function blood(v){
   v=Math.min(v,80-res.blood);if(v<=0)return;
   res.blood+=v;
   if(nau>=0){res.faith=Math.min(8,res.faith+1);if(res.guard)res.credit+=v}
  }
  function lose(i,rate,log,enemy=false){
   const delta=Math.min(Math.max(0,hp[i]-(i===nau?.15:.001)),hp[i]*rate);
   if(delta<=0)return;
   const amount=delta*stat(i).hp;
   hp[i]-=delta;res.partial+=amount*(enemy?.3:1);
   blood(Math.floor(res.partial/3000));res.partial%=3000;
   s.params.lossN=Math.min(20,s.params.lossN+1);
   if(log)log.push(s.team[i].id+' −'+Math.round(amount));
  }
  function heal(i,formula,log,single=false){
   const targets=single?[o.target]:[0,1,2,3];
   let used=0,waste=0;
   for(const j of targets){
    const max=stat(j).hp,amount=Math.max(0,formula(max,(1-hp[j])*max)),actual=Math.min(amount,(1-hp[j])*max);
    hp[j]=Math.min(1,hp[j]+actual/max);used+=actual;waste+=amount-actual;
   }
   res.heal+=used;res.overflow+=waste;r.heal+=used;
   if(i===nar){res.ripple=true;s.params.ripples=1}
   log.push(s.team[i].id+' 治疗 +'+Math.round(used)+' · 溢出 '+Math.round(waste));
  }
  function before(c,desc,log){
   const i=c.i,q=s.params;
   const hpCost=desc.match(/失去(?:当前生命的)?(\d+)%/);
   if(hpCost&&/当前生命/.test(desc)){
    const ids=/己方全体|所有单位/.test(desc)?[0,1,2,3]:[i];
    for(const j of ids)lose(j,+hpCost[1]/100,log);
   }
   q.loss=(1-hp[i])*100;
   if(i===nau&&c.ult)q.blood=res.blood;
   if(i===jiu&&c.ult){
    const enough=res.wine>=6;toggle(s.team[i],'消耗六层酒浆',enough);
    res.wine+=enough?-6:6;
   }
   if(i===lucy&&['s1','s2'].includes(c.id)){
    const ok=res.volt>=10;
    toggle(s.team[i],c.id==='s1'?'质量加速·消耗电能':'电荷制导·目标不足三个',ok);
    if(ok)res.volt-=10;
   }
  }
  function recover(c,desc,log,spent){
   const i=c.i,m=s.team[i],q=s.params;
   if(c.name==='饮尽生者之色'){
    heal(i,max=>max*res.blood/100,log);res.blood=0;
   }else if(/回复|恢复/.test(desc)&&/生命/.test(desc)&&!/若.*(?:回复|恢复)/.test(desc)){
    const a=stat(i),atk=Number(desc.match(/攻击[*×的]?(\d+)%/)?.[1]||0),max=Number(desc.match(/最大生命[*×的]?(\d+)%/)?.[1]||0),lost=Number(desc.match(/(\d+)%已损失生命/)?.[1]||0);
    if(atk||max||lost)heal(i,(_,missing)=>((i===echo&&has(i,4)?240:atk)*a.atk+max*a.hp+lost*missing)/100*(i===nar?1.1:1),log,!/己方全体|群体治疗/.test(desc));
   }
   if(c.name==='影子护卫队')q.shadow=Math.min(5000,q.shadow+hp[i]*stat(i).hp*.04*c.rank);
   if(i===nau){
    q.warm=Math.min(15,q.warm+1);
    if(c.id==='s3'){res.guard=has(i,4)?4:3;res.credit=0;log.push('地母加护 '+res.guard+' 回合')}
    if(c.ult){res.chant=true;res.faith=0;log.push('生祭 · 回合末结算')}
   }
   if(m.id==='莫莉德尔'&&c.id==='s2')ready.push([round+3,Number(desc.match(/获得(\d+)层【战备】/)?.[1]||0)]);
   if(i===math){res.spark+=c.ult?3:1;if(lucy>=0)res.volt+=c.ult?3:1}
   if(i===jiu&&c.id==='s2'){res.wine+=3*c.rank;res.drunk=true}
   if(i===lucy&&c.ult){
    const row=E.rules(m).find(x=>x.name==='数据迭代');
    m.conditions[row.id]={on:true,stacks:Math.min(row.max,(row.on?row.stacks:0)+1)};
    toggle(m,'领袖影响',true,1,2);
   }
   if(!c.ult)return;
   if(m.id==='塞梅尔维斯'){lose(i,.1,log);gain(i)}
   if(nar>=0)heal(nar,()=>Math.max(1,spent)*stat(nar).atk*.22,log);
   const fic=idx('虚构集');
   if(fic>=0&&fic!==i)gain(fic);
   if(idx('莫莉德尔')>=0&&spent)ready.push([round+3,spent]);
   if(p.auto){q.used=Math.min(30,q.used+spent);if(nar>=0&&!s.team[nar].off.includes('角色·无酒精畅饮'))q.pond=Math.min(20,q.pond+spent)}
  }
  const ready=[[2,10]],ghost=[],discount=[0,0,0,0];
  if(p.auto){
   Object.assign(s.params,{lossN:0,loss:0,shadow:0,ripples:0,scale:0,echo:0,record:0,spent:0});
   for(const [i,m] of s.team.entries()){
    for(const t of ({赫多涅:['赫赫之光','熔岩伤痕'],回声谣:['空躯干','恍然如故'],双生舞伶:['解限超频','高效转化','增幅脉冲']}[m.id]||[]))toggle(m,t,false);
    if(i===nau){lose(i,.5);blood(has(i,1)?16:8)}
    if(m.id==='塞梅尔维斯')lose(i,.2);
   }
  }
  function record(v){
   if(hed<0||!p.auto)return;
   s.params.record+=v*(has(hed,5)?.18:o.rate/100)*(s.team[hed].off.includes('角色·熔岩伤痕')?1:2);
  }
  function gain(i){
   if(i===nau||isTool(s.team[i]))return;
   if(energy[i]>=caps[i])spare[i]=Math.min(nar>=0?5:s.team[i].id==='野树莓'?3:0,spare[i]+1);
   else {energy[i]++;if(lucy>=0)res.volt+=i===lucy?2:1}
  }
  let r;
  function merge(log){
   for(let j=1;j<hand.length;){
    const a=hand[j-1],b=hand[j];
    if(key(a)!==key(b)||a.rank>=3||a.ult||a.power){j++;continue}
    a.rank++;hand.splice(j,1);gain(a.i);log.push(`${a.name} 合成 ${a.rank} 阶`);j=Math.max(1,j-1);
   }
  }
  const overrides=[];
  function deal(){
   r={fired:[],heal:0,actions:[],notes:[],events:[],total:0,start:valid,by:[0,0,0,0]};rounds.push(r);
   for(const [i,m] of s.team.entries())for(const row of E.rules(m)){
    if(!row.event)continue;
    const k=round+':'+i+':'+row.id,v=p.timing[k]===-1?0:p.extras[k];
    if(v===undefined)continue;
    overrides.push({i,id:row.id,prior:m.conditions[row.id]});
    m.conditions[row.id]={...m.conditions[row.id],on:v>0,stacks:Math.max(1,Math.min(row.max,v))};
   }
   if(p.auto){
    Object.assign(s.params,{lossN:0,cost:0,rock:0,stars:0,echo:ghost.reduce((a,[until,k])=>a+(round<until?k:0),0)});
    if(idx('莫莉德尔')>=0)s.params.ready=ready.reduce((a,[until,k])=>a+(round<until?k:0),0);
   }
   res.rock=res.star=res.wild=0;
   grant(ear,has(ear,2)?20:15);grant(echo,15);
   if(hed>=0&&!round)s.params.reforge=1;
   fire(6,'回合开始');
   if(p.free)return;
   if(!round)for(const [i,m] of s.team.entries()){
    const pool=deck.filter(c=>c.i===i);
    hand.push(...copy(m.id==='双生舞伶'?[pool[0],pool[1],pool[3],pool[4]]:pool.slice(0,2)));
   }
   {
    if(!round)for(const [i,v] of energy.entries())if((i===nau?res.faith>=8:v===5)&&nar<0&&!isTool(s.team[i]))hand.splice(hand.findIndex(c=>c.i===i&&c.id==='s2'),1);
    energy.forEach((v,i)=>{
     if(isTool(s.team[i])||(i===nau?res.faith<8:v<5)||nar<0&&hand.length>=limit||hand.some(a=>a.i===i&&a.ult))return;
     const u=skills(s.team[i]).find(x=>x.ult);
     if(u)hand.push({i,id:u.id,name:u.name,rank:1,ult:true});
    });
    while(hand.filter(c=>nar<0||!c.ult).length<limit)hand.push({...deck[Math.floor(random()*deck.length)]});
    merge(r.notes);
   }
  }
  function add(i,v){r.total+=v;r.by[i]+=v;totals[i]+=v}
  function fire(at,label,card=null){
   const fix=p.assists[round+':'+at];
   if(fix){
    const log=[];
    for(const i of [0,1,2,3]){
     if(fix.target!==4&&fix.target!==i)continue;
     if(fix.loss)lose(i,fix.loss/100,log);
     if(fix.heal){
      const max=stat(i).hp,amount=Math.min(1-hp[i],fix.heal/100);
      hp[i]+=amount;res.heal+=amount*max;r.heal+=amount*max;res.overflow+=(fix.heal/100-amount)*max;
      log.push(s.team[i].id+' 治疗 +'+Math.round(amount*max));
     }
     for(let k=0;k<fix.moxie;k++)gain(i);
     if(isTool(s.team[i]))grant(i,fix.sync);
    }
    blood(fix.blood);res.faith=Math.min(8,res.faith+fix.faith);res.rock+=fix.rock;res.star+=fix.star;
    r.events.push({i:fix.target===4?0:fix.target,name:'实战修正',expected:0,when:label,at,log});
   }
   const ordered=Array.from(s.team.entries()).sort(([i],[j])=>Number(i===math)-Number(j===math));
   for(const [i,m] of ordered){
    const rows=E.rules(m).filter(t=>t.event).sort((a,b)=>Number(b.name.startsWith('醉意'))-Number(a.name.startsWith('醉意')));
    for(const row of rows){
     const k=round+':'+i+':'+row.id;
     let count=row.on?row.stacks:0;
     const mother=row.event.cast==='mother',chase=row.event.cast==='chase';
     const auto=p.auto&&p.extras[k]===undefined&&!row.on&&p.timing[k]!==-1;
     let rank=row.rank;
     if(auto&&row.event.filter==='extra37'&&res.spark>=5){count=Math.floor(res.spark/5);res.spark%=5}
     else if(auto&&row.event.filter==='lucy'&&card?.i===lucy&&card.ult)count=1;
     else if(auto&&i===jiu&&row.name.startsWith('醉意')&&at===6&&res.drunk){count=1;res.drunk=false;card={i,id:'s1'}}
     else if(auto&&i===jiu&&row.name.includes('随机酒浆')&&card?.i===i&&card.id==='s1'&&res.wine>0){
      const used=Math.min(res.wine,o.wine,has(i,4)?4:3);rank=used+1;res.wine-=used;count=used?1:0;
     }else if(auto&&mother&&at>0&&at<=ap&&res.guard){
      const size=has(i,1)?6:8;count=Math.floor(res.credit/size);res.credit%=size;
     }else if(auto&&chase&&at===0&&!m.off.includes('角色·血红之域'))count=1;
     else if((p.timing[k]??0)!==at)continue;
     if(!count||p.timing[k]===-1)continue;
     const actor=copy(m);
     for(const t of rows)actor.conditions[t.id]={...actor.conditions[t.id],on:t.id===row.id,rank:t===row?rank:t.rank,stacks:t===row?count:t.stacks};
     if(p.auto)s.params.loss=(1-hp[i])*100;
     const x=E.calc({...s,team:s.team.map((a,j)=>j===i?actor:a)},i);
     if(x.additions.length)r.fired.push(i+':'+row.id);
     for(const a of x.additions){add(i,a.expected);record(a.expected);r.events.push({i,...a,when:label,at})}
     if(p.auto&&math>=0&&i!==math&&!/中毒|结算|回合末.*节奏/.test(row.name)&&x.additions.length){
      res.spark+=count;if(lucy>=0)res.volt+=count;
     }
     if(mother&&p.auto)s.params.warm=Math.min(15,s.params.warm+count);
    }
   }
  }
  function power(c,log){
   const t=c.name;
   if(t==='复燃再燃'){res.rock+=res.flame;res.flame=0;res.unlocked=false;s.params.reforge=0;return}
   const kind=t.startsWith('星')||t==='增幅脉冲'?'star':c.i===echo?'wild':'rock';
   let value=t.endsWith('Ⅱ')?2:1;
   if(t==='音程跳进'){value=has(ear,5)?3:2;s.params.scale=Math.min(has(ear,5)?50:30,s.params.scale+(has(ear,5)?20:10))}
   if(t==='光的生息')res.light++;
   if(['增幅脉冲','高效转化'].includes(t)){toggle(s.team[tw],t,true,1,1);if(has(tw,5))value++}
   res[kind]+=value;log.push(({star:'星',rock:'岩',wild:'混沌'})[kind]+' +'+value);
  }
  function forge(){
   if(hed<0||!s.params.reforge)return;
   const max=has(hed,5)?12:10;
   const pool=hand.filter(x=>x.power&&/交感能量/.test(x.name)).sort((a,b)=>Number(a.name.endsWith('Ⅱ'))-Number(b.name.endsWith('Ⅱ')));
   let melted=0;
   for(const c of pool.slice(0,3)){
    if(res.flame>=max||melted>=6)break;
    hand.splice(hand.indexOf(c),1);
    const v=c.name.endsWith('Ⅱ')?2:1;
    res.flame=Math.min(max,res.flame+v*(has(hed,5)?2:1));melted+=v;
   }
   if(melted){res.unlocked=true;toggle(s.team[hed],'赫赫之光',true,1,3);r.notes.push('复燃再燃 · 熔炼 '+melted+' 点')}
  }
  function devices(){
   if(p.free)return;
   const q=s.params,setting=i=>p.tools[round+':'+i];
   const order=[0,1,2,3].filter(i=>isTool(s.team[i])).sort((a,b)=>setting(a).order-setting(b).order);
   for(const i of order){
    const m=s.team[i],cfg=setting(i);
    const normal=()=>i===echo?(res.light?'s2':'s1'):i===ear?(m.off.includes('角色·齐奏')?'s2':'s1'):i===tw?(res.star>res.rock?'s5':res.rock+res.wild>=2?'s2':'s1'):res.rock+res.wild>=2?'s2':'s1';
    if(cfg.ready)sync[i]=100;
    let id=cfg.id==='auto'?(sync[i]>=100?'s0':normal()):cfg.id;
    if(id==='s0'&&sync[i]<100){r.notes.push(m.id+' 同调不足，未发动');continue}
    while(id!=='off'){
     const t=skills(m).find(x=>x.id===id);if(!t)break;
     const ult=id==='s0',all=ult&&i===tw,kind=i===tw&&id==='s5'?'star':'rock';
     if(i===echo&&id==='s2'&&!res.light){r.notes.push('久违的光不足');break}
     const raw=ult?0:o['cost'+i+id],cost=all?res.rock+res.star:Math.max(0,raw-(discount[i]?1:0));
     if(!all&&cost>res[kind]+res.wild)break;
     if(!ult&&raw&&discount[i])discount[i]--;
     const used=all?res.rock:Math.min(cost,res[kind]);
     if(all){res.star=res.rock=0;q.energy=cost}
     else{res[kind]-=used;res.wild-=cost-used}
     q.rock+=kind==='rock'?used:0;q.spent=Math.min(16,q.spent+cost);q.cost=Math.min(20,q.cost+cost);
     if(ear>=0)q.scale=Math.min(has(ear,5)?50:30,q.scale+cost);
     if(ult)sync[i]=0;
     else grant(i,i===tw&&has(i,2)?({s1:20,s2:10,s4:20,s5:6})[id]:o['gain'+i]);
     if(i===tw)grant(i,cost*(has(i,2)?2:1));grant(hed,cost);
     m.skill=id;m.rank=1;q.loss=(1-hp[i])*100;
     const c={name:t.name,id,i,rank:1,ult},log=[];
     const attack=E.options(m).some(x=>x.id===id);
     const x=attack?E.calc(s,i):null;
     const damage=x&&!x.replacesMain?x.targets.reduce((sum,t)=>sum+t.expected,0):0;
     add(i,damage);
     if(i===hed&&ult){q.record=0;q.reforge=1;discount[i]=1}
     else record(damage);
     if(i===tw&&attack)q.stars++;
     if(i===ear&&ult){q.scale=0;q.cost+=has(i,3)?6:4;discount[i]=3;if(i<3)discount[i+1]=3}
     if(i===ear&&id==='s2')toggle(m,'齐奏',true,1,has(i,1)?4:3);
     if(i===tw&&id==='s1')res.rock+=has(i,4)?6:4;
     if(i===tw&&id==='s4')toggle(m,'解限超频',true,1,1);
     if(i===hed&&id==='s1'&&!m.off.includes('角色·赫赫之光'))res.rock+=has(i,3)?3:2;
     if(i===hed&&id==='s2')toggle(m,'熔岩伤痕',true,1,4);
     if(i===echo){
      if(id==='s2'){res.light--;recover(c,t.desc[0],log,0)}
      else{
       const stacks=ult?(has(i,1)?10:5):1;
       ghost.push([round+2,stacks]);q.echo+=stacks;
       if(ult)for(const name of ['空躯干','恍然如故'])toggle(m,name,true,1,3);
      }
     }
     if(ult&&nar>=0)heal(nar,()=>stat(nar).atk*.22,log);
     r.events.push({i,name:c.name,count:1,expected:damage,when:'术具 · 耗能 '+cost+' · 同调 '+sync[i],log});
     if(ult)id=i===ear?'s1':i===hed?'s2':i===echo?normal():'off';
     else if(i===echo&&id==='s2'&&!res.light)id='s1';
     else if(t.desc[0].includes('【损耗】')||!raw)break;
    }
   }
   forge();
  }
  function finish(){
   devices();
   fire(0,'回合末');
   if(res.chant){
    const size=has(nau,5)?6:has(nau,2)?7:8;
    const groups=Math.min(has(nau,5)?10:has(nau,2)?9:8,Math.floor(res.blood/size));
    s.params.blood=groups*size;res.blood-=groups*size;res.chant=false;
    s.params.loss=(1-hp[nau])*100;
    const actor={...s.team[nau],skill:'s0',rank:1};
    const x=E.calc({...s,team:s.team.map((m,i)=>i===nau?actor:m)},nau,null,2);
    add(nau,x.expected);record(x.expected);
    r.events.push({i:nau,name:groups?'千万道伤痕':'千万个春天',expected:x.expected,when:'生祭 · 回合末消耗 '+groups*size+' 薪血'});
   }
   if(o.loss){
    hp.forEach((_,i)=>lose(i,o.loss/100,r.notes,true));
    const berry=idx('野树莓');
    if(berry>=0)heal(berry,()=>stat(berry).hp*.12,r.notes);
   }
   if(nar>=0&&!s.team[nar].off.includes('角色·无酒精畅饮'))gain(nar);
   spare.forEach((v,i)=>{const take=Math.min(caps[i]-energy[i],v);energy[i]+=take;spare[i]-=take});
   if(res.guard)res.guard--;
   const next=E.nextRound(s,[0,0,0,0],'end',r.fired);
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
   if(cmd==='reforge'&&!p.free&&!done&&res.unlocked){
    power({name:'复燃再燃'},r.notes);r.notes.push('复燃再燃 · 岩能量 '+res.rock);valid++;continue;
   }
   if(cmd==='reforge'){error='复燃再燃尚未解锁';break}
   if(done||r.actions.length>=ap&&cmd!=='end'){error='当前回合没有剩余行动点';break}
   if(cmd==='end'){valid++;finish();continue}
   const log=[];
   if(cmd.startsWith('move')){
    const [from,to]=(cmd.includes(',')?cmd.slice(4).split(','):cmd.slice(4).split('')).map(Number);
    if(!hand[from]||!hand[to]||from===to||p.free){error='移牌位置无效';break}
    const [c]=hand.splice(from,1);hand.splice(to,0,c);if(!c.ult)gain(c.i);
    merge(log);fire(r.actions.length+1,'移牌后');r.actions.push({...c,move:true,name:`移牌 ${from+1} → ${to+1}`,damage:0,log});valid++;continue;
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
   const spent=!c.ult||isTool(m)||c.i===nau?0:p.free?(m.id==='虚构集'?s.params.moxie:5):energy[c.i];
   if(c.ult){if(m.id==='虚构集')s.params.moxie=spent;energy[c.i]=0}
   else gain(c.i);
   if(c.name==='始祖的金牌鼓舞')energy.forEach((_,i)=>{if(i!==c.i)gain(i)});
   const desc=spell.desc[c.rank-1]||spell.desc[0];
   if(spell.attr==='energy')power(c,log);
   if(p.auto)before(c,desc,log);
   const chant=p.auto&&c.i===nau&&c.ult;
   const attack=!chant&&E.options(m).some(x=>x.id===c.id);
   let damage=0;
   if(attack){
    const x=E.calc(s,c.i);
    damage=x.replacesMain?0:x.targets.reduce((sum,t)=>sum+t.expected,0);
    if(x.replacesMain)log.push('同名追击按指定时机结算');
    add(c.i,damage);record(damage);
   }
   if(p.auto){after(s,c,desc,log);recover(c,desc,log,spent)}

   const next=E.nextRound(s,totals.map((_,i)=>+(i===c.i)),'action');
   s=next.state;log.push(...next.lines);
   if(!attack&&!log.length)log.push('未计直接伤害，特殊效果按配队开关');
   merge(log);fire(r.actions.length+1,'第 '+(r.actions.length+1)+' 动后',c);
   r.actions.push({...c,damage,log});valid++;
  }
  return {ap,res,caps,state:s,rounds,round,done,error,valid,hand,energy,totals,total:totals.reduce((a,b)=>a+b,0)};
 }
 // 枚举具体手牌位置。同名牌位置不同可能令两侧合牌，不能只按技能去重。
 function* optimize(input,plan,{mode='round',rank=1,moves=false,width=3}={}){
  const p=clean(plan,input),root=replay(input,p);
  if(root.done||root.error)return null;
  const goal=mode==='round'?root.round+1:5;
  let best=null,checked=0,nodes=0;
  const free=cards(input,rank,true).filter(c=>!(c.id==='s2'&&input.team[c.i].id==='诺谛卡')).map(key);
  function choices(b){
   const cmds=[];
   if(b.res.unlocked&&!p.free)cmds.push('reforge');
   if(b.rounds.at(-1).actions.length>=b.ap)return cmds;
   if(p.free)return free;
   for(const [j,c] of b.hand.entries()){
    if(input.team[c.i].id==='诺谛卡'&&c.id==='s2'){
     for(const id of ['s3','s4'])cmds.push(key({...c,id})+'@'+j);
    }else cmds.push(key(c)+'@'+j);
    if(moves)for(let k=0;k<b.hand.length;k++)if(j!==k)cmds.push('move'+j+','+k);
   }
   return cmds;
  }
  const info=()=>({best,checked,nodes,exact:false});
  function run(a){
   nodes++;
   const b=replay(input,{...p,actions:a});
   if(b.error||b.valid!==a.length)return null;
   if(b.round===goal){
    checked++;
    const total=b.total-(b.done?0:b.rounds[goal].total);
    if(!best||total>best.total)best={total,actions:a};
   }
   return b;
  }
  function* visit(a,b){
   const opts=choices(b);
   // 允许空过；先试打满行动点，尽早给出完整解。
   opts.push('end');
   for(const cmd of opts){
    const next=[...a,cmd],v=run(next);
    yield info();
    if(v&&v.round<goal)yield* visit(next,v);
   }
  }
  if(mode!=='quick')yield* visit(p.actions,root);
  else{
   let pool=[{a:p.actions,b:root}];
   for(let turn=root.round;turn<goal;turn++){
    let closed=[];
    while(pool.length){
     const children=[];
     for(const {a,b} of pool){
      for(const cmd of ['end',...choices(b)]){
       const path=[...a,cmd],v=run(path);yield info();if(!v)continue;
       if(cmd==='end')closed.push({a:path,b:v,score:v.total});
       else{
        const end=run([...path,'end']);yield info();
        children.push({a:path,b:v,score:end.total});
       }
      }
     }
     pool=children.sort((x,y)=>y.score-x.score).slice(0,width);
    }
    pool=closed.sort((x,y)=>y.score-x.score).slice(0,width);
   }
  }
  return {...info(),exact:mode!=='quick'};
 }
 return {clean,base,replay,cards,key,isTool,spec,optimize};
})();
if(typeof module==='object')module.exports=Battle;
