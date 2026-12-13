(function(){'use strict';let db;
const labels={atk:'攻击力',hp:'最大生命',atkPct:'攻击提升',hpPct:'生命提升',crit:'暴击率',cd:'暴击创伤',dmg:'创伤加成',pen:'穿透率',shred:'防御降低',ult:'仪式威力',incant:'术法威力',tool:'术具威力',genesis:'本源增伤',final:'独立增伤'};
const presets=[['诺谛卡','塞梅尔维斯','爱丝琳','野树莓'],['回声谣','珐琅眼','双生舞伶','赫多涅'],['虚构集','莫莉德尔','梅兰妮','纳西索斯']];
const defaultCubes=['心音墓志铭','来自最深处','食梦者之梦','流浪即兴曲','光之外的梦','圣歌应缄默','艺术原子能','碑文已逝','最后的投掷','家庭指导员','大娱乐至上','拢于心潮间'];
const recommended=Object.fromEntries(presets.flat().map((id,i)=>[id,defaultCubes[i]]));
const cap=(n,l,h)=>Math.max(l,Math.min(h,Number(n)||0)),pct=x=>1+x/100,round=x=>Math.round(x*100)/100;
const blank=()=>Object.fromEntries(Object.keys(labels).map(k=>[k,0]));
const ch=m=>db.chars[m.id],tool=m=>presets[1].includes(m.id);
const triggers=[
 ['诺谛卡','blood','薪血消耗',0,80,48,'点','每 8 点换取 3 点生祭，二塑和五塑分别降至 7 和 6 点。达到上限后不再增加。'],
 ['诺谛卡','warm','暖意',0,15,10,'层','每层增加 2% 最大生命，一塑后为 3%。'],
 ['塞梅尔维斯','loss','已损生命',0,100,50,'%','设定出手者当前损失的生命比例，每损失 10% 提高血红之域的加成。'],
 ['塞梅尔维斯','lossN','失血次数',0,20,6,'次','用于真实显露和来自最深处，按此前队友损失生命的次数估算。'],
 ['爱丝琳','feast','饱餐致意',0,2,1,'层','好梦调制期间，以最大生命代替攻击的伤害段获得全队最大生命总值的额外加成。'],
 ['爱丝琳','snack','小零食',0,1,1,'','强化好梦调制。按施放仪式时已消耗小零食计算。'],
 ['爱丝琳','aisHp','请勿回头',0,4,2,'层','爱丝琳每层提升自身最大生命 12%，四塑后每层 30%、至多 2 层。友方加成取决于下方「请勿回头阶次」。'],
 ['塞梅尔维斯','freshRank','好手段',1,3,1,'阶','分别提供全队 15%、20%、30% 创伤加成，新血目标另有额外加成。'],
 ['爱丝琳','aisRank','请勿回头阶次',1,3,1,'阶','友方按爱丝琳最大生命的 12%、13%、14% 追加生命。'],
 ['野树莓','shadow','影子行头',0,5000,1200,'点','每位队员在影子盛宴发动前持有的数值。默认按四人持有相同点数估算。'],
 ['野树莓','banquet','影子盛宴',0,1,0,'','清空其他队员的影子行头，将其中 20% 集中给单体增益目标，额外部分的暴伤与仪式威力按 80% 计算。一塑起分别为 35% 和 100%。'],
 ['诺谛卡','hits','心音叠层',0,16,10,'层','心音墓志铭的受击叠层。低生命时假设薪血上限已到 50。'],
 ['双生舞伶','energy','交感能量',0,30,12,'点','尤里卡时刻消耗的岩、星能量总和，6、9、12 点逐档提升伤害与额外效果。'],
 ['双生舞伶','rock','已耗岩能量',0,30,6,'点','影响聚合射线。达到 6 点后，每点增加的倍率翻倍。'],
 ['双生舞伶','stars','术具攻击',0,30,4,'次','迈向群星按本回合这件术具已攻击的次数结算。'],
 ['珐琅眼','scale','音阶拾级',0,50,20,'层','影响珐琅眼的仪式倍率与威力。未达五塑时至多 30 层。'],
 ['珐琅眼','cost','术具耗能',0,20,8,'级','每级为指法深造增加倍率，最多 20 级。'],
 ['回声谣','echo','往日幽影',0,20,5,'层','回声谣未达一塑时至多 15 层。'],
 ['赫多涅','record','力量美学',0,99999999,0,'','填入已记录的伤害值。赫多涅仪式对主目标附加 100%，其他目标 50%。不从其他成员重复推算。'],
 ['赫多涅','reforge','手持复燃再燃',0,1,1,'','咒语区已有复燃再燃时，第十三项壮举额外造成 800% 现实创伤。'],
 ['@tool','spent','近期累计耗能',0,16,12,'点','用于圣歌应缄默、光之外的梦，假设持续时间内的有效叠层均保留。'],
 ['虚构集','moxie','仪式激情',5,10,10,'点','虚构集每额外消耗 1 点激情提高仪式威力。消耗 10 点时仪式威力加成翻倍。'],
 ['虚构集','mono','独白',0,20,10,'层','每层对主目标追加 50% 现实创伤，二塑后为 70%。'],
 ['虚构集','chorus','群像',0,20,10,'层','每层对全体追加强度为 25% 的现实创伤，二塑后为 35%。'],
 ['莫莉德尔','ready','战备',0,50,30,'层','20 层触发战备部署，30 层触发武装整修与仪式溢暴转化。'],
 ['莫莉德尔','etiquette','礼仪',0,100,6,'层','每层增加 3% 仪式暴击创伤。'],
 ['梅兰妮','plan','既定计划',0,6,6,'层','每层提供 12% 仪式威力。开启狂想后对全队生效并提供仪式双暴。'],
 ['梅兰妮','dream','梅兰妮狂想',0,1,1,'','开启既定计划的全队仪式强化。其他角色按基础技能计算。'],
 ['纳西索斯','pond','力场耗激情',0,20,10,'点','无酒精畅饮期间，按此前已消耗的激情数计算。'],
 ['纳西索斯','ripples','持有涟漪',0,1,1,'','仪式攻击获得额外暴击率和暴击创伤。'],
 ['@ritual','used','累计耗激情',0,30,16,'点','估算最后的投掷和家庭指导员的已触发叠层。']
];
const defaults=Object.fromEntries(triggers.map(([,k,,,max,d])=>[k,d]));
function controls(s){
 const names=s.team.map(m=>m.id);
 const gear=s.team.flatMap(m=>equipment(m).map(([id])=>id));
 const needed={hits:['心音墓志铭'],loss:['心音墓志铭'],lossN:['来自最深处'],spent:['光之外的梦','圣歌应缄默'],used:['最后的投掷','家庭指导员']};
 return triggers.filter(([id,key])=>names.includes(id)||(id==='@tool'&&s.team.some(tool))||(id==='@ritual'&&names.some(x=>presets[2].includes(x)))||needed[key]?.some(x=>gear.includes(x))).map(([,key,label,min,max,d,unit,desc])=>({key,label,min,max,default:d,step:1,unit,desc}));
}
function options(m){
 const c=ch(m),out=[];
 for(const s of c.skills){
   const max=s.desc.length,rank=cap(m.rank,1,max),desc=s.desc[rank-1],name=s.name;
   const matches=desc.match(/(\d+(?:\.\d+)?)\s*%\s*的?(现实|精神|本源)(?:创伤|伤害)/);
   const nau=name==='神圣之尤伊克';
   if(!nau&&name!=='献身于裂隙'&&(!matches||!/(攻击|造成|追击|附加)/.test(desc)))continue;
   if(!nau&&/^(群体|单体|自我)(治疗|增强|削弱)/.test(desc))continue;
   let mult=Number(matches?.[1]||100);
   const custom={
    '铁名片':[4,260,390,630],'午夜恶作剧':[3,180,270,450],'将过往摧毁':[1,150,225,375],
    '词的意象':[4,150,225,375],'乘隙而入':[3,220,280,450],'发条鼠患':[4,135,200,325]
   }[name];
   if(custom&&m.portrait>=custom[0])mult=custom[rank];
   if(!recommended[m.id])for(const line of c.portray.slice(0,m.portrait)){
    if(!line.startsWith('【'+name+'】'))continue;
    const match=line.match(/^【[^】]+】(?:在咒语1\/2\/3阶时，)?造成的(?:现实|精神|本源)创伤提升至(\d+(?:\/\d+){0,2})%[；。]?$/);
    if(match&&match[1].split('/').length===max)mult=Number(match[1].split('/')[rank-1]);
   }
   if(name==='荒唐的目击证词')mult=m.portrait>=5?800:m.portrait>=1?725:650;
   if(name==='扑捉夜色的生灵'&&m.portrait)mult=800;
   const targets=nau?99:/群体攻击|敌方全体|所有敌方/.test(desc)?Number(desc.match(/(\d+)名(?:敌|目标)/)?.[1]||99):1;
   out.push({id:s.id,name,kind:s.ult?'ult':'incant',type:s.ult?'仪式':tool(m)?'术具':'咒术',damage:matches?.[2]||c.type,rank,max,mult,targets,desc,manual:false});
 }
 if(m.id==='塞梅尔维斯')out.push({id:'chase',name:'真实显露',kind:'incant',type:'追加',damage:'现实',max:1,rank:1,mult:m.portrait>=3?120:80,targets:99,desc:'野性状态下的回合末攻击。失血次数可在队伍机制中调整。'});
 if(m.id==='诺谛卡')out.push({id:'mother',name:'地母之口',kind:'incant',type:'追加',damage:'现实',max:1,rank:1,mult:150,targets:99,desc:'地母加护期间的全体追加攻击，包含按自身最大生命结算的附加段。'});
 if(!out.length)out.push({id:'manual',name:'手动倍率',type:'自定义',kind:'incant',damage:c.type,rank:1,max:1,mult:0,targets:1,desc:'此角色没有可识别的直接攻击，输入自定义倍率可作估算。',manual:true});
 return out;
}
function member(id){
 const c=db.chars[id];if(!c)throw Error('未知角色');
 const m={id,portrait:0,rank:1,cube:recommended[id]||'大娱乐至上',amp:1,cube2:id==='双生舞伶'?'科学编舞法':'',amp2:1,personal:blank(),off:[],override:null};
 const list=options(m);m.skill=(list.find(s=>s.id==='chase')||list.find(s=>s.kind==='ult')||list[0]).id;
 return m;
}
function preset(i=0){
 return {team:presets[i].map(member),enemy:{count:1,real:600,mental:600,critRes:0,critDef:0,afflatus:'无',reduce:0},params:{...defaults},extra:blank(),buffTarget:i===1?2:0};
}
function equipment(m){return [[m.cube,m.amp],...(m.id==='双生舞伶'&&m.cube2&&m.cube2!==m.cube?[[m.cube2,m.amp2]]:[])]}
function hasStats(a){return !!a&&Number.isFinite(a.atk)&&Number.isFinite(a.hp)}
function isMaterial(a){return !!a?.desc?.some(s=>/用于心相印刻|心相增幅材料/.test(s))}
function equippable(a){return hasStats(a)&&!isMaterial(a)}
function panel(m){
 const c=ch(m),s={...blank(),atk:c.atk,hp:c.hp,crit:c.critTech/30,cd:130+c.critTech/20};
 const stat={'暴击创伤':'cd','暴击率':'crit','创伤加成':'dmg','仪式威力':'ult','术法威力':'incant'};
 for(const [id] of equipment(m)){
  const a=db.psychubes[id];if(!equippable(a))continue;
  s.atk+=a.atk+(a.stat==='攻击'?c.atk*a.value/100:0);
  s.hp+=a.hp+(a.stat==='生命'?c.hp*a.value/100:0);
  if(stat[a.stat])s[stat[a.stat]]+=a.value;
 }
 for(const k in labels)s[k]+=Number(m.personal?.[k]||0);
 return s;
}

function calc(state,index=0){
 const {team,enemy:e}=state,m=team[index],p=m.portrait,c=ch(m),q={...defaults,...state.params};
 const opt=options(m),s={...(opt.find(v=>v.id===m.skill)||opt[0])};
 if(m.override)Object.assign(s,m.override,{manual:true});
 const name=s.name,ult=s.kind==='ult',hand=!!m.override,carry=index===state.buffTarget;
 const count=cap(e.count,1,5),effects=[],warnings=[],notes=[];
 const S=team.map(a=>panel(a)),v=S[index];
 for(const z of S)for(const k in labels)z[k]+=Number(state.extra?.[k]||0);
 const describe=d=>Object.entries(d).map(([k,n])=>labels[k]+' '+(n>=0?'+':'')+round(n)+(['atk','hp'].includes(k)?'':'%')).join(' · ');
 function active(i,source,title,d,desc='',listing=true){
   const a=team[i],id=source+'·'+title,on=!a.off.includes(id);
   if(listing)effects.push({id,owner:i,source,name:title,desc:desc||describe(d),on});
   return on;
 }
 function effect(i,source,title,d,z=v){
  if(active(i,source,title,d,'',z===v))for(const k in d)z[k]+=d[k];
 }
 let overflow=0,mightDouble=false,meal=0;
 const partner=n=>team.findIndex(a=>a.id===n);
 for(const [i,a] of team.entries()){
  const r=a.portrait,z=S[i],self=i===index;
  for(const line of ch(a).insight){
    const match=line.match(/^进入战斗时，(造成伤害|暴击创伤|攻击力?|最大生命|暴击率|穿透率)(?:提升|提高|\+)(\d+(?:\.\d+)?)%$/);
    if(!match)continue;
    const stat={'造成伤害':'dmg','暴击创伤':'cd','攻击':'atkPct','攻击力':'atkPct','最大生命':'hpPct','暴击率':'crit','穿透率':'pen'}[match[1]];
    effect(i,'角色','洞悉 · 入场',{[stat]:Number(match[2])},z);
  }
  if(a.id==='诺谛卡')effect(i,'角色','暖意',{hpPct:q.warm*(r>=1?3:2)},z);
  if(a.id==='爱丝琳')effect(i,'角色','请勿回头 · 自身',{hpPct:r>=4?30*Math.min(q.aisHp,2):12*q.aisHp},z);
  for(const [id,amp] of equipment(a)){
   const cube=db.psychubes[id],d=cube?.desc[amp-1]||'';
   if(!equippable(cube)){warnings.push('「'+id+'」仅供图鉴查看，未计入伤害。');continue}
   const f=Array.from(d.matchAll(/(\d+(?:\.\d+)?)%/g),l=>+l[1]);
   const on=(changes,all=false,suffix='')=>effect(i,'心相',id+suffix,changes,all?v:z);
   switch(id){
    case '心音墓志铭':
      if(ch(a).afflatus==='灵')on({hpPct:f[0]},false,' · 灵感');
      on({crit:q.hits*f[1],cd:q.loss>20?f[3]:0},false,' · 受击');break;
    case '来自最深处':on({incant:Math.min(q.lossN,10)*f[0]});break;
    case '食梦者之梦':
      if(ch(a).afflatus==='灵')on({hpPct:f[0]},false,' · 灵感');
      on({cd:f[1]*4},true,' · 满层');break;
    case '流浪即兴曲':on({ult:f[1]*6},true,' · 满层');break;
    case '最后的投掷':on({ult:(a.id==='虚构集'?q.moxie:5)*f[0],cd:ch(a).afflatus==='岩'?Math.min(16,q.used)*f[1]:0});break;
    case '家庭指导员':if(ch(a).afflatus==='兽')on({cd:f[1]*q.used},true);on({ult:f[0]*3},false,' · 反击三层');break;
    case '大娱乐至上':if(ch(a).skills.some(x=>x.ult&&/单体攻击/.test(x.desc[0])))on({dmg:f[0]*3},false,' · 三层');break;
    case '拢于心潮间':on({ult:f[1]},true,' · 力场中');break;
    case '艺术原子能':on({cd:equipment(a).some(([k])=>k==='科学编舞法')?f[0]:0,tool:ch(a).afflatus.includes('星')&&name!=='聚合射线'?f[1]:0});break;
    case '科学编舞法':on({crit:equipment(a).some(([k])=>k==='艺术原子能')?f[0]:0,dmg:ch(a).afflatus.includes('岩')&&name!=='迈向群星'?f[1]:0});break;
    case '碑文已逝':if(c.afflatus.includes('岩'))on({dmg:f[0]*team.filter(x=>ch(x).afflatus.includes('岩')).length},true);break;
    case '圣歌应缄默':on({tool:f[1]*q.spent,dmg:self&&c.afflatus.includes('岩')?f[0]:0},true);break;
    case '光之外的梦':on({cd:f[1]*q.spent},true);break;
    default:if(d)warnings.push('「'+id+'」仅计面板词条，条件效果可手动补入。');
   }
  }
  z.atk=Math.max(0,z.atk*pct(z.atkPct));z.hp=Math.max(0,z.hp*pct(z.hpPct));
 }
 const ais=partner('爱丝琳'),berry=partner('野树莓');
 if(ais>=0&&q.aisHp){
   const hp=S[ais].hp*(11+q.aisRank)/100;
   if(active(ais,'角色','请勿回头 · 友方',{hp},'',ais!==index))S.forEach((a,j)=>{if(j!==ais)a.hp+=hp});
 }
 if(berry>=0&&q.shadow>0){
   const rank=team[berry].portrait,full=rank>=5;
   const shadowAt=j=>{
     const main=!q.banquet||state.buffTarget===j?q.shadow:0;
     const more=q.banquet&&state.buffTarget===j?Math.floor(q.shadow*(team.length-1)*(rank>=1?.35:.2)):0;
     const gain=threshold=>Math.floor(main/threshold)+Math.floor(more/threshold)*(rank>=1?1:.8);
     return {hp:main+more,cd:gain(full?100:200),ult:gain(full?200:300)};
   };
   if(active(berry,'角色','影子行头',shadowAt(index)))S.forEach((z,j)=>{const d=shadowAt(j);for(const k in d)z[k]+=d[k]});
 }
 for(const [i,a] of team.entries()){
  const r=a.portrait,own=i===index;
  const fx=(key,x)=>effect(i,'角色',key,x);
  switch(a.id){
   case '塞梅尔维斯':
    fx('血红之域',{dmg:Math.min(8,Math.floor(q.loss/10))*(r>=1?7.5:5)});
    fx('好手段',{dmg:[15,20,30][q.freshRank-1]+(carry?10:0),crit:carry?15:0});break;
   case '爱丝琳':{
    if(carry)fx('共食 · 友方',{dmg:r>=2?45:30});
    const up=(r>=2?20:15)*(1+q.snack);
    if(active(i,'角色','好梦调制',{ult:up,incant:up,crit:up})){
     v.ult+=up;v.incant+=up;v.crit+=up;
     meal=S.reduce((t,j)=>t+j.hp,0)*q.feast*(r>=1?.015:.01)*(1+q.snack);
    }
    break;
   }
   case '回声谣':{
    const lv=Math.min(r>=1?20:15,q.echo),val=r>=3?15:10;
    fx('空躯干',{shred:val,cd:val});
    if(lv)fx('往日幽影',{dmg:S[i].atk*(r>=5?.012:r>=2?.008:.006)+lv*(r>=5?2:r>=2?1.5:1)});
    if(tool(m))fx('恍然如故',{cd:lv*2});
    break;
   }
   case '珐琅眼':
    if(tool(m))fx('听觉记忆',{tool:r>=2?60:40});
    fx('齐奏',{crit:r?50:40,cd:Math.min(r?72:48,panel(a).cd*(r?.3:.2))});
    if(own&&ult)fx('音阶拾级',{ult:Math.min(r>=5?50:30,q.scale)});
    if(m.id==='双生舞伶'&&i+1!==index)warnings.push('珐琅眼不在双生舞伶前方相邻位，术具调谐Ⅰ不会直接授予舞伶。');
    break;
   case '双生舞伶':if(own){
     fx('解限超频',{crit:r>=4?30:20,cd:r>=4?60:40});
     if(!ult)fx(name==='聚合射线'?'高效转化':'增幅脉冲',{tool:r>=5?50:30});
     if(ult&&q.energy>=6)fx('尤里卡 · 6 点',{crit:r>=5?150:100});
     if(ult&&q.energy>=9)fx('尤里卡 · 9 点',{pen:r>=5?100:70});
     if(ult&&q.energy>=12&&active(i,'角色','尤里卡 · 12 点',{},'溢出暴击率转为暴击创伤'))overflow=r>=5?1.2:1;
   }break;
   case '赫多涅':{
    const power=r>=2?20:10,ear=partner('珐琅眼'),extra=ear>=0&&!team[ear].off.includes('角色·听觉记忆')?(team[ear].portrait>=2?60:40):0;
    const chant=team.find(h=>h.cube==='圣歌应缄默'&&!h.off.includes('心相·圣歌应缄默'));
    const bonus=chant?(0.5+chant.amp*.1)*q.spent:0;
    fx('赫赫之光',{tool:power,dmg:Math.min(r>=2?75:65,power+extra+bonus+panel(a).tool)});
    if(tool(m))fx('熔岩伤痕',{dmg:r>=4?16:8});break;
   }
   case '虚构集':if(own&&ult){
    fx('额外激情',{ult:(q.moxie-5)*(r>=5?6:3)});
    mightDouble=q.moxie===10;
   }break;
   case '莫莉德尔':
    if(ult&&q.ready>=20)fx('战备部署',{dmg:q.ready*(r>=2?2.5:2)});
    if(ult&&q.etiquette)fx('礼仪 · 暴击创伤',{cd:3*q.etiquette});
    if(q.ready>=30&&active(i,'角色','武装整修',{crit:r>=2?40:30})){v.crit+=r>=2?40:30;if(ult)overflow=Math.max(overflow,1)}
    break;
   case '梅兰妮':if(ult&&(own||q.dream))fx('既定计划',{crit:q.dream?6*q.plan:0,cd:q.dream?6*q.plan:0,ult:12*q.plan});break;
   case '纳西索斯':
    if(ult&&q.ripples)fx('涟漪',{crit:r>=5?40:r>=2?30:20,cd:r>=5?100:r>=2?80:60});
    fx('无酒精畅饮',{ult:(r>=5?50:r>=1?40:30)*(1+.05*q.pond)});break;
   default:if(own&&!recommended[a.id])warnings.push(c.name+'按图鉴基础倍率计算，未单独建模的塑造、被动与追击可手动补入。');
  }
 }


 let mult=s.mult,main=0,hp=0,bonusHP=0,randomHits=0,randomHP=0,stored=0;
 if(!hand)switch(name){
 case '神圣之尤伊克':{
   const k=p>=5?6:p>=2?7:8;
   randomHits=Math.min(p>=5?30:p>=2?27:24,Math.floor(q.blood/k)*3);
   if(randomHits){randomHP=p>=5?.35:p>=2?.275:.25;hp=.5;mult=100;
     notes.push('千万道伤痕 · '+randomHits+' 段随机攻击，每段以 '+round(100*randomHP)+'% 最大生命代替攻击，再对全体结算一次 50% 最大生命段。随机段按目标数均摊。');
   }else{mult=500;bonusHP=p>=2?.5:.25;notes.push('薪血不足一组，按千万个春天的攻击段与生命追加段计算。')}
   break;
 }
 case '苦痛的盘桓':bonusHP=[.1,.15,.25][s.rank-1];break;
 case '地母之口':bonusHP=p>=3?.25:.15;break;
 case '献身于裂隙':hp=[.1,.15,.25][s.rank-1]*(p>=4?2:1);mult=(team.length+count)*50;break;
 case '扑捉夜色的生灵':case '“一，二，三”':case '午夜恶作剧':hp=.2;break;
 case '真实显露':mult+=q.lossN*(p>=5?60:p>=2?45:30);break;
 case '尤里卡时刻':{
  const k=[6,9,12].filter(x=>q.energy>=x).length;
  mult=(2600+q.energy*260+1300*k)*(p>=1?1.6:1);notes.push('消耗 '+q.energy+' 点交感能量，触发 '+k+' 档强化。岩、星两种灵感均可触发克制。');break;
 }
 case '聚合射线':mult=(540+q.rock*(q.rock>=6?180:90))*(p>=3?1.6:p>=2?1.3:1);break;
 case '迈向群星':mult=(270+q.stars*(q.stars>=4?90:45))*(p>=3?1.6:p>=2?1.3:1);break;
 case '雕于躯壳的唱名':mult=p>=3?1440:960;main=Math.min(q.scale,p>=5?50:30)*(p>=3?96:64);break;
 case '指法深造':mult=(480+120*q.cost)*(p>=4?1.5:1);break;
 case '第十三项壮举':mult=(p>=4?1200:800)+800*q.reforge;stored=q.record;notes.push('力量美学按手动记录的数值结算，稳态本源不重复应用暴击和增伤。');break;
 case '以荣光铸就':mult=(p>=3?800:500)+(m.off.includes('角色·赫赫之光')?0:500);break;
 case '下现实主义迷宫':{
   const base=p>=5?650:p>=3?550:450;
   mult=base+q.chorus*(p>=2?35:25);main=base+q.mono*(p>=2?70:50);
   notes.push('群像 '+q.chorus+' 层，全体倍率 '+mult+'%。独白 '+q.mono+' 层，主目标另加 '+main+'%。'+(mightDouble?'消耗 10 点激情，仪式威力加成翻倍。':''));
   break;
 }
 case '不再迷失的归途者':mult=(p>=4?500:400)+(p>=5?600:300);notes.push('按主动释放仪式计算。');break;
 }
 if(hand)notes.push('已使用自定义倍率，覆盖默认附加段。');
 if(s.manual&&!hand)warnings.push('没有识别到可用的直接攻击，可调整倍率后估算。');
 if(ult&&m.id==='诺谛卡'&&!hand)s.summary=randomHits?randomHits+' 段随机攻击 + 全体终击':'千万个春天';
 if(meal&&(hp||bonusHP))notes.push('每段以最大生命替代攻击时，计入饱餐致意的额外攻击 '+round(meal)+'。');
 const strong={'木':'星','星':'岩','岩':'兽','兽':'木','灵':'智','智':'灵'};
 const el=name==='聚合射线'?'岩':name==='迈向群星'?'星':c.afflatus;
 const isStrong=el.split('/').some(x=>strong[x]===e.afflatus);
 const genesis=s.damage==='本源';
 const defense=genesis?0:(s.damage==='精神'?e.mental:e.real)*Math.max(0,1-v.shred/100)*(1-cap(v.pen,0,100)/100);
 const hit=cap(v.crit-e.critRes,0,100)/100;
 v.cd+=Math.max(0,v.crit-e.critRes-100)*overflow;
 const critFactor=genesis?1:Math.max(1,(v.cd-e.critDef)/100);
 const crit=1+hit*(critFactor-1);
 const dmg=Math.max(0,genesis?pct(v.genesis):pct(v.dmg-e.reduce));
 const might=genesis?1:Math.max(0,pct((ult?v.ult*(mightDouble?2:1):v.incant)+(tool(m)?v.tool:0)));
 const afflatus=isStrong&&!genesis?1.3:1,final=Math.max(0,pct(v.final));
 const coefficient=dmg*might*afflatus*final;
 const base=ratio=>Math.max(0,(ratio?ratio*v.hp+meal:v.atk)-defense);
 const extra=(bonusHP?base(bonusHP):0)+(randomHits?base(randomHP)*randomHits/count:0);
 const targets=Array.from({length:Math.min(s.targets,count)},(_,j)=>{
  const k=(mult+(j?0:main))/100,x=base(hp)*k+extra,y=stored*(j?.5:1);
  return {raw:x,fixed:y,mult:k*100,normal:x*coefficient+y,critical:x*coefficient*critFactor+y,expected:x*coefficient*crit+y};
 });
 s.mult=mult+main;
 const sum=k=>targets.reduce((a,x)=>a+x[k],0);
 return {normal:sum('normal'),critical:sum('critical'),expected:sum('expected'),targets,stats:v,effects,warnings,notes,skill:s,
  factors:{raw:targets[0].raw,dmg,crit,might,afflatus,final},defense,hit};
}
const api={init(data){db=data;return api},labels,member,preset,options,controls,calc,panel,hasStats,isMaterial,equippable};
if(typeof module!=='undefined')module.exports=api;
if(typeof window!=='undefined')window.RE=api;


})();


