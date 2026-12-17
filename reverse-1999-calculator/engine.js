(function(){'use strict';let db;
const B=typeof window==='undefined'?require('./buffs.js'):window.BuffRules;
const has=B.has,rules=m=>B.rules(m,db);

const labels={atk:'攻击力',hp:'最大生命',atkPct:'攻击提升',hpPct:'生命提升',crit:'暴击率',cd:'暴击创伤',dmg:'创伤加成',pen:'穿透率',shred:'防御降低',ult:'仪式威力',incant:'术法威力',tool:'术具威力',genesis:'本源增伤',final:'独立增伤',realShred:'现实减防',mentalShred:'精神减防',overflow:'溢暴转暴伤',multBonus:'追加倍率',pureAtk:'攻击转本源',pureHp:'生命转本源',flat:'固定追加',def:'现实防御力',defPct:'现实防御提升',pureDef:'防御转本源'};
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
 ['@ritual','throwPassion','出手时激情',0,10,5,'点','最后的投掷按本次出手前持有的激情计算仪式威力。虚构集使用仪式激情。'],
 ['虚构集','moxie','仪式激情',5,10,10,'点','虚构集每额外消耗 1 点激情提高仪式威力。消耗 10 点时仪式威力加成翻倍。'],
 ['虚构集','mono','独白',0,40,10,'层','每层对主目标追加 50% 现实创伤，二塑后为 70%。'],
 ['虚构集','chorus','群像',0,40,10,'层','每层对全体追加强度为 25% 的现实创伤，二塑后为 35%。'],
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
 const needed={throwPassion:['最后的投掷'],hits:['心音墓志铭'],loss:['心音墓志铭'],lossN:['来自最深处'],spent:['光之外的梦','圣歌应缄默'],used:['最后的投掷','家庭指导员']};
 const list=[];
 for(const [id,key,label,min,max,d,unit,desc] of triggers){
   const owners=[];
   for(const [owner,m] of s.team.entries()){
     if(key==='throwPassion'&&m.id==='虚构集')continue;
     if(m.id===id&&key!=='hits')owners.push({owner,cube:''});
     else for(const [cube] of equipment(m))if(needed[key]?.includes(cube))owners.push({owner,cube});
   }
   for(const {owner,cube} of owners)list.push({owner,cube,key,label,min,max,default:d,step:1,unit,
      desc:(owners.length>1?'队伍共享。':'')+desc});
 }
 return list;
}
function portraitMatch(line){
 return line.match(/^【([^】]+)】(?:在咒语1\/2\/3阶时?，)?(?:对敌方全体)?造成的?(?:现实|精神|本源)创伤提升至(\d+(?:\/\d+){0,2})%(?:[；。，,]|$)/);
}
// 同一塑造可同时改写多张牌，也可只改写其中几阶。只匹配基础创伤，附加段单独处理。
function ratioAt(line,name,rank,max){
 const tail=line.split('【'+name+'】')[1];
 if(!tail)return;
 const m=tail.replaceAll('%/','/').match(/^(?:在(?:咒语)?([123](?:\/[123])*)阶时?[，,]?)?(?:对敌方全体)?造成的?(?:现实|精神|本源)创伤提升至(\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)*)%/);
 if(!m)return;
 const values=m[2].split('/').map(Number);
 if(name==='下现实主义迷宫'&&values.length===2)return values[0];
 if(!m[1])return values.length===max?values[rank-1]:undefined;
 const tiers=m[1].split('/').map(Number);
 return tiers.length===values.length?values[tiers.indexOf(rank)]:undefined;
}
function options(m){
 const c=ch(m),out=[];
 for(const s of c.skills){
   const max=B.T.rankCount(s),rank=cap(m.rank,1,max),desc=s.desc[rank-1],name=s.name;
   const matches=desc.match(/(\d+(?:\.\d+)?)\s*%\s*的?(现实|精神|本源)(?:创伤|伤害)/);
   const nau=name==='神圣之尤伊克';
   if(!nau&&name!=='献身于裂隙'&&(!matches||!/(攻击|造成|追击|附加)/.test(desc)))continue;
   if(!nau&&/^(群体|单体|自我)(治疗|增强|削弱)/.test(desc))continue;
   let mult=Number(matches?.[1]||100);
   const custom={
    '铁名片':[4,260,390,630],'午夜恶作剧':[3,180,270,450],'将过往摧毁':[1,150,225,375],
    '词的意象':[4,150,225,375],'乘隙而入':[3,220,280,450],'发条鼠患':[4,135,200,325]
   }[name];
   if(custom&&has(m,custom[0]))mult=custom[rank];
   const alternate=B.T.dream(m);
   if(!(alternate.stage&&alternate.branch.portraits))c.portray.forEach((line,j)=>{
    if(has(m,j+1))mult=ratioAt(line,name,rank,max)??mult;
   });
   mult=B.T.printedRatio(m,s.id,rank,mult,has);
   if(name==='魔像诉以沉默'&&has(m,4))mult=1200;
   if(name==='极限俯冲'&&has(m,2))mult=300*rank;
   if(name==='虫虫黑莓唤回术')mult=has(m,5)?5000:has(m,2)?3000:1500;
   if(name==='未来，近在咫尺')mult=B.counterRatio(m);
   if(name==='荒唐的目击证词')mult=has(m,5)?800:has(m,1)?725:650;
   if(name==='扑捉夜色的生灵'&&has(m,1))mult=800;
   const targets=nau?99:/群体攻击|敌方全体|所有敌方/.test(desc)?Number(desc.match(/(\d+)名(?:敌|目标)/)?.[1]||99):1;
   const ritual=s.ult||desc.includes('视为至终的仪式');
   out.push({id:s.id,name,kind:ritual?'ult':'incant',type:ritual?'仪式':tool(m)?'术具':'咒术',damage:matches?.[2]||c.type,rank,max,mult,targets,desc,manual:false});
 }
 if(m.id==='塞梅尔维斯')out.push({id:'chase',name:'真实显露',kind:'incant',type:'追加',damage:'现实',max:1,rank:1,mult:has(m,3)?120:80,targets:99,desc:'野性状态下的回合末攻击。失血次数可在增益效果中调整。'});
 if(m.id==='诺谛卡')out.push({id:'mother',name:'地母之口',kind:'incant',type:'追加',damage:'现实',max:1,rank:1,mult:150,targets:99,desc:'地母加护期间的全体追加攻击，包含按自身最大生命结算的附加段。'});
 if(!out.length)out.push({id:'manual',name:'手动倍率',type:'自定义',kind:'incant',damage:c.type,rank:1,max:1,mult:0,targets:1,desc:'此角色没有可识别的直接攻击，输入自定义倍率可作估算。',manual:true});
 return out;
}
function member(id){
 const c=db.chars[id];if(!c)throw Error('未知角色');
 const m={id,portrait:0,rank:1,cube:recommended[id]||'大娱乐至上',amp:1,cube2:id==='双生舞伶'?'科学编舞法':'',amp2:1,personal:blank(),conditions:{},added:[],off:[],override:null};
 const list=options(m);m.skill=(list.find(s=>s.id==='chase')||list.find(s=>s.kind==='ult')||list[0]).id;
 return m;
}
function preset(i=0){
 return {team:presets[i].map(member),enemy:{count:1,real:600,mental:600,critRes:0,critDef:0,afflatus:'无',reduce:0},params:{...defaults},extra:blank(),buffTarget:i===1?2:0};
}
// 新方案以满增益开始，旧方案和基础数值校验继续沿用原始条件。
function fullMember(m){
 m.fullBuffs=true;
 const d=B.T.dream(m);
 if(d.branch)m.conditions[B.T.dreamKey]={on:true,rank:d.list.indexOf(d.branch)+1,stacks:4};
 return m;
}
function fullPreset(i=0){
 const state=preset(i);
 state.team.forEach(fullMember);
 // 记录伤害不是增益，已损生命 80% 即达到血红之域上限。
 for(const [,key,,,max] of triggers){
  if(key!=='record')state.params[key]=key==='loss'?80:max;
 }
 return state;
}
function equipment(m){return [[m.cube,m.amp],...(m.id==='双生舞伶'&&m.cube2&&m.cube2!==m.cube?[[m.cube2,m.amp2]]:[])]}
function hasStats(a){return !!a&&Number.isFinite(a.atk)&&Number.isFinite(a.hp)}
function isMaterial(a){return !!a?.desc?.some(s=>/用于心相印刻|心相增幅材料/.test(s))}
function equippable(a){return hasStats(a)&&!isMaterial(a)}
function panel(m){
 const c=ch(m),s={...blank(),atk:c.atk,hp:c.hp,def:c.def,crit:c.critTech/30,cd:130+c.critTech/20};
 const stat={'暴击创伤':'cd','暴击率':'crit','创伤加成':'dmg','仪式威力':'ult','术法威力':'incant'};
 for(const [id] of equipment(m)){
  const a=db.psychubes[id];if(!equippable(a))continue;
  s.atk+=a.atk+(a.stat==='攻击'?c.atk*a.value/100:0);
  s.def+=a.rdef+(a.stat==='现实防御'?c.def*a.value/100:0);
  s.hp+=a.hp+(a.stat==='生命'?c.hp*a.value/100:0);
  if(stat[a.stat])s[stat[a.stat]]+=a.value;
 }
 for(const k in labels)s[k]+=Number(m.personal?.[k]||0);
 return s;
}

function calc(state,index=0,event=null,mainOrdinal=1){
 const dream=a=>{
  const d=B.T.dream(a);
  if(a.id==='梅兰妮'&&!a.conditions?.[B.T.dreamKey])d.stage=(state.params?.dream??1)?4:0;
  return d;
 };
 const stage=dream(state.team[index]).stage;
 const baseBoosts=[],pending=[];
 let extraLife=0,mainCrit=0,clay=0,mercury=0;

 const {team,enemy:e}=state,m=team[index],c=ch(m),q={...defaults,...state.params};
 if(stage<3&&m.id==='虚构集'){q.mono=Math.min(q.mono,20);q.chorus=Math.min(q.chorus,20)}
 const opt=options(m),s={...(opt.find(v=>v.id===m.skill)||opt[0])};
 if(event&&!event.cast)Object.assign(s,{id:event.filter||'follow',name:event.title,kind:event.kind||'incant',damage:event.damage||c.type,mult:event.mult[event.rank-1],targets:event.targets,manual:false,rank:event.rank});
 const printed=s.mult;
 if(event?.bonus)s.mult+=event.bonus[event.rank-1]||0;
 if(m.override)Object.assign(s,m.override,{manual:true});
 const name=s.name,ult=s.kind==='ult',hand=!!m.override,carry=index===state.buffTarget;
 const count=cap(e.count,1,5),effects=[],warnings=[],notes=[];
 if(stage)notes.push('狂想 · '+dream(m).branch.name+' '+stage+' 阶，按启用的词条与专属公式结算。');
 if(!recommended[m.id]&&!hand)notes.push('按图鉴基础倍率和已配置的效果计算。请核对天赋、塑造和额外段，未计入的部分可在增益效果中补充。');
 const transfers=[];
 const improv=name==='即兴咒语'||s.id==='improv',ordinal=event?.ordinal||mainOrdinal;
 let stable=0,limited=0;
 // 只对主动选择的技能使用手动标签，独立事件依据各自的来源判断。
 const action=event?'auto':m.action||'auto';
 const poison=s.id==='turnPoison';
 const insight=s.id==='insight37'||action==='insight';
 const periodic=poison||['shell','beat','lead','bone'].includes(s.id);
 const counter=action==='counter'||action==='auto'&&(!!event?.counter||s.id==='counterJ'||name==='未来，近在咫尺');
 const chase=action==='chase'||action==='auto'&&!counter&&!periodic&&!insight&&!improv&&(
  ['chase','mother','extra37','lucy'].includes(s.id)||m.id==='阿尔古斯'&&s.id==='s4'||
  !!event&&/追击|更尽一杯|回收贝壳|断金/.test(event.title));
 const isFollow=counter||chase||action==='extra'||action==='auto'&&!!event&&!periodic&&!improv&&!insight;
 const single=s.targets===1;
 const isSpecial=(!event||event.cast)&&/主格特殊咒语/.test(s.desc||'');
 const segment={count,isFollow,counter,chase,insight,poison,improv,single,isSpecial,periodic};
 const ignored=[];
 let forcedAffinity=0,allyAffinity=0,extraMain=0,guaranteed=!!event?.guarantee&&event.guarantee===s.rank;
 const S=team.map(a=>panel(a)),v=S[index];
 for(const z of S)for(const k in labels)z[k]+=Number(state.extra?.[k]||0);
 const describe=d=>Object.entries(d).map(([k,n])=>labels[k]+' '+(n>=0?'+':'')+round(n)+(['atk','hp','flat','def'].includes(k)?'':'%')).join(' · ');
 // 用户指定的条件先计入各角色面板，再计算生命、攻击等派生量。
 for(const [owner,a] of team.entries()){
   for(const row of [...rules(a),...B.customRules(a)]){
     if(!row.on||(hand&&row.intrinsic))continue;
     if(row.special==='nerve'||row.special==='teeth'||row.special==='inspire'){
      if(!improv)continue;
      const cap=has(a,5)?5:has(a,2)?4:3;
      if(row.special!=='inspire'){
       limited=Math.max(limited,cap);
       if(ordinal>cap)continue;
      }
      if(row.special==='nerve'){stable=Math.max(stable,has(a,5)?.5:has(a,2)?.4:.3);continue}
     }
     if(row.special==='paradox'&&s.id==='insight37'){stable=Math.max(stable,has(a,5)?.8:has(a,2)?.6:.4);continue}
     if(row.event){if(!event&&mainOrdinal===1&&owner===index)pending.push(row);continue}
     if(row.name==='不足三名敌人·缺少人数'&&count===2&&row.stacks===2){
      row.stacks=1;row.values.multBonus/=2;
     }
     if(row.id&&B.restricted(row,segment)){
      if(B.applies(row,state,owner,index,s,db))ignored.push({owner,name:row.name,source:row.cube||'角色'});
      continue;
     }
     if((row.name.includes('仅额外行动')||row.name==='同乘·额外行动'&&rules(m).some(r=>r.event&&r.on)||row.name==='风速·力场下额外行动')&&!isFollow)continue;
     if((row.name.includes('仅反击')||row.name==='新浪潮·反击')&&!counter)continue;
     if(row.special==='mushroom'&&rules(a).some(x=>x.on&&row.name.includes(x.name)&&x.group==='body'))continue;
     if(row.group==='dream'&&row.name.startsWith('即兴')&&name!=='即兴咒语'&&s.id!=='improv')continue;
     if(event&&!event.cast&&owner===index&&row.intrinsic)continue;
     if(event&&['光晕·回合末结算','砍创·基础结算','灵魂溶剂·转化中毒','毒咒·基础结算'].includes(row.name))continue;
     if(event&&!event.cast&&owner===index&&row.name==='普通咒语强化')continue;
     if(event?.filter==='interlude'&&owner===index&&row.name==='幕间曲或终曲')continue;
     for(const [j,z] of S.entries()){
       if(!B.applies(row,state,owner,j,s,db))continue;
       if(row.special==='excludeTarget'&&state.buffTarget===j)continue;
       if(j===index&&!hand){
        if(row.special==='clay')clay=row.stacks*(has(a,4)?80:50);
        if(row.special==='mercury')mercury+=row.values.multBonus;
        if(row.special==='mainCrit')mainCrit=row.values.crit;
       }
       if(row.boost&&j===index&&!hand){
        baseBoosts.push(printed*row.boost/100*(row.special==='knight'?count*(event?.automatic?1:2):1));
        if(row.name==='双重底牌'||row.name==='永生之血达到三阶')guaranteed=true;
       }
       if(row.shareHP||row.special==='share37'||row.sumLife||row.poisonAtk){
        if(j===index)transfers.push({owner,a,row});
        continue;
       }
       if(row.special==='main'){
        if(j===index)extraMain+=row.values.multBonus;
       }else if(row.special==='allyAffinity'){
        if(j===index)allyAffinity=has(a,2)?.2:.1;
       }else if(row.special==='strong'){
        if(j===index)forcedAffinity=has(a,2)?1.5:1.4;
       }else if(['shareCd','shareDmg','empathy','ride'].includes(row.special)){
        if(j===index)transfers.push({owner,a,row});
        continue;
       }
       const changes={...row.values};
       if(row.special==='feather'){
        if(!ult){delete changes.multBonus;delete changes.pen}
        else if(row.stacks===10&&j===index)guaranteed=true;
       }
       if(!['main','mainCrit','mercury'].includes(row.special))for(const [key,value] of Object.entries(changes))z[key]+=value;
       if(j===index)effects.push({owner,id:row.id||row.name,manual:true,on:true,source:row.cube||({body:'本体天赋',portrait:'塑造'})[row.group],name:row.name,desc:describe(changes)||row.hint});
     }
   }
 }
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
  const z=S[i],self=i===index;
  for(const line of ch(a).insight){
    const match=line.match(/^进入战斗时，(造成伤害|暴击创伤|攻击力?|最大生命|暴击率|穿透率)(?:提升|提高|\+)(\d+(?:\.\d+)?)%$/);
    if(!match)continue;
    const stat={'造成伤害':'dmg','暴击创伤':'cd','攻击':'atkPct','攻击力':'atkPct','最大生命':'hpPct','暴击率':'crit','穿透率':'pen'}[match[1]];
    effect(i,'角色','洞悉 · 入场',{[stat]:Number(match[2])},z);
  }
  if(a.id==='诺谛卡')effect(i,'角色','暖意',{hpPct:q.warm*(has(a,1)?3:2),...(dream(a).stage?{dmg:q.warm}:{})},z);
  if(a.id==='爱丝琳')effect(i,'角色','请勿回头 · 自身',{hpPct:has(a,4)?30*Math.min(q.aisHp,2):12*q.aisHp},z);
  for(const [id,amp] of equipment(a)){
   const cube=db.psychubes[id],d=cube?.desc[amp-1]||'';
   if(!equippable(cube)){warnings.push('「'+id+'」仅供图鉴查看，未计入伤害。');continue}
   const f=Array.from(d.matchAll(/(\d+(?:\.\d+)?)%/g),l=>+l[1]);
   const on=(changes,all=false,suffix='')=>effect(i,'心相',id+suffix,changes,all?v:z);
   switch(id){
    case '心音墓志铭':
      if(ch(a).afflatus==='灵')on({hpPct:f[0]},false,' · 灵感');
      on({crit:q.hits*f[1]},false,' · 受击');
      if(q.loss>20)on({cd:f[3]},false,' · 薪血上限至少 50');break;
    case '来自最深处':on({incant:Math.min(q.lossN,10)*f[0]});break;
    case '食梦者之梦':
      if(ch(a).afflatus==='灵')on({hpPct:f[0]},false,' · 灵感');
      break;
    case '流浪即兴曲':break;
    case '最后的投掷':on({ult:(a.id==='虚构集'?q.moxie:q.throwPassion)*f[0],cd:ch(a).afflatus==='岩'?Math.min(16,q.used)*f[1]:0});break;
    case '家庭指导员':if(ch(a).afflatus==='兽')on({cd:f[1]*q.used},true);break;
    case '大娱乐至上':break;
    case '拢于心潮间':on({ult:f[1]},true,' · 力场中');break;
    case '艺术原子能':on({cd:equipment(a).some(([k])=>k==='科学编舞法')?f[0]:0,tool:ch(a).afflatus.includes('星')&&name!=='聚合射线'?f[1]:0});break;
    case '科学编舞法':on({crit:equipment(a).some(([k])=>k==='艺术原子能')?f[0]:0,dmg:ch(a).afflatus.includes('岩')&&name!=='迈向群星'?f[1]:0});break;
    case '碑文已逝':if(c.afflatus.includes('岩'))on({dmg:f[0]*team.filter(x=>ch(x).afflatus.includes('岩')).length},true);break;
    case '圣歌应缄默':
      on({tool:f[1]*q.spent},true);
      if(ch(a).afflatus.includes('岩'))on({dmg:f[0]},false,' · 岩灵感');
      break;
    case '光之外的梦':on({cd:f[1]*q.spent},true);break;
    default:break;
   }
  }
  z.atk=Math.max(0,z.atk*pct(z.atkPct));z.hp=Math.max(0,z.hp*pct(z.hpPct));z.def=Math.max(0,z.def*pct(z.defPct));
 }
 const ais=partner('爱丝琳'),berry=partner('野树莓');
 if(ais>=0&&q.aisHp){
   const hp=S[ais].hp*(11+q.aisRank)/100;
   if(active(ais,'角色','请勿回头 · 友方',{hp},'',ais!==index))S.forEach((a,j)=>{if(j!==ais)a.hp+=hp});
 }
 if(berry>=0&&q.shadow>0){
   const full=has(team[berry],5);
   const shadowAt=j=>{
     const main=!q.banquet||state.buffTarget===j?q.shadow:0;
     const more=q.banquet&&state.buffTarget===j?Math.floor(q.shadow*(team.length-1)*(has(team[berry],1)?.35:.2)):0;
     const gain=threshold=>Math.floor(main/threshold)+Math.floor(more/threshold)*(has(team[berry],1)?1:.8);
     return {hp:main+more,cd:gain(full?100:200),ult:gain(full?200:300)};
   };
   if(active(berry,'角色','影子行头',shadowAt(index)))S.forEach((z,j)=>{const d=shadowAt(j);for(const k in d)z[k]+=d[k]});
 }
 for(const [i,a] of team.entries()){
  const own=i===index,eu=dream(a).stage;
  const fx=(key,x)=>effect(i,'角色',key,x);
  switch(a.id){
   case '塞梅尔维斯':
    fx('血红之域',{dmg:Math.min(8,Math.floor(q.loss/10))*(has(a,1)?7.5:5)});
    fx('好手段',{dmg:[15,20,30][q.freshRank-1]+(carry?(eu>=2?20:10):0),crit:carry?(eu>=2?20:15):0,...(eu>=2&&carry?{cd:20}:{})});break;
   case '爱丝琳':{
    if(carry)fx('共食 · 友方',{dmg:has(a,2)?45:30});
    const up=(has(a,2)?20:15)*(1+q.snack);
    if(active(i,'角色','好梦调制',{ult:up,incant:up,crit:up})){
     v.ult+=up;v.incant+=up;v.crit+=up;
     meal=S.reduce((t,j)=>t+j.hp,0)*q.feast*(has(a,1)?.015:.01)*(1+q.snack);
    }
    break;
   }
   case '回声谣':{
    const lv=Math.min(has(a,1)?20:15,q.echo),val=has(a,3)?15:10;
    fx('空躯干',{shred:val,cd:val});
    if(lv)fx('往日幽影',{dmg:S[i].atk*(has(a,5)?.012:has(a,2)?.008:.006)+lv*(has(a,5)?2:has(a,2)?1.5:1)});
    if(tool(m))fx('恍然如故',{cd:lv*2});
    break;
   }
   case '珐琅眼':
    if(tool(m))fx('听觉记忆',{tool:has(a,2)?60:40});
    fx('齐奏',{crit:has(a,1)?50:40,cd:Math.min(has(a,1)?72:48,panel(a).cd*(has(a,1)?.3:.2))});
    if(own&&ult)fx('音阶拾级',{ult:Math.min(has(a,5)?50:30,q.scale)});
    if(m.id==='双生舞伶'&&i+1!==index)warnings.push('珐琅眼不在双生舞伶前方相邻位，术具调谐Ⅰ不会直接授予舞伶。');
    break;
   case '双生舞伶':if(own){
     fx('解限超频',{crit:has(a,4)?30:20,cd:has(a,4)?60:40});
     if(!ult)fx(name==='聚合射线'?'高效转化':'增幅脉冲',{tool:has(a,5)?50:30});
     if(ult&&q.energy>=6)fx('尤里卡 · 6 点',{crit:has(a,5)?150:100});
     if(ult&&q.energy>=9)fx('尤里卡 · 9 点',{pen:has(a,5)?100:70});
     if(ult&&q.energy>=12&&active(i,'角色','尤里卡 · 12 点',{},'溢出暴击率转为暴击创伤'))overflow=has(a,5)?1.2:1;
   }break;
   case '赫多涅':{
    const power=has(a,2)?20:10,ear=partner('珐琅眼'),extra=ear>=0&&!team[ear].off.includes('角色·听觉记忆')?(has(team[ear],2)?60:40):0;
    const chant=team.find(h=>h.cube==='圣歌应缄默'&&!h.off.includes('心相·圣歌应缄默'));
    const bonus=chant?(0.5+chant.amp*.1)*q.spent:0;
    fx('赫赫之光',{tool:power,dmg:Math.min(has(a,2)?75:65,power+extra+bonus+panel(a).tool)});
    if(tool(m))fx('熔岩伤痕',{dmg:has(a,4)?16:8});break;
   }
   case '虚构集':if(own&&ult){
    fx('额外激情',{ult:(q.moxie-5)*(has(a,5)?6:3)*(eu>=2?2:1)});
    mightDouble=q.moxie===10&&!a.off.includes('角色·额外激情');
   }break;
   case '莫莉德尔':
    if(ult&&q.ready>=20)fx('战备部署',{dmg:q.ready*(has(a,2)?2.5:2)*(eu>=2?1.2:1)});
    if(ult&&q.etiquette)fx('礼仪 · 暴击创伤',{cd:3*q.etiquette});
    if(q.ready>=30&&active(i,'角色','武装整修',{crit:(has(a,2)?40:30)*(eu>=2?1.2:1)})){v.crit+=(has(a,2)?40:30)*(eu>=2?1.2:1);if(ult)overflow=Math.max(overflow,1)}
    break;
   case '梅兰妮':if(ult&&(own||eu>=2))fx('既定计划',{crit:eu>=2?6*q.plan:0,cd:eu>=2?6*q.plan:0,ult:12*q.plan});break;
   case '纳西索斯':
    if(ult&&q.ripples)fx('涟漪',{crit:has(a,5)?40:has(a,2)?30:20,cd:has(a,5)?100:has(a,2)?80:60});
    fx('无酒精畅饮',{ult:(has(a,5)?50:has(a,1)?40:30)*(1+.05*q.pond)});break;
   default:break;
  }
 }


 // 先快照来源面板，避免转赠效果互相放大。
 for(const {owner,a,row,gain} of transfers.map(t=>{
   const {owner,a,row}=t,z=S[owner];
   const gain=row.shareHP?{hp:z.hp*row.shareHP/100}:
    row.special==='share37'?{atk:Math.min(has(a,3)?600:500,z.atk*(has(a,3)?.24:.2))}:
    row.sumLife?{pureAtk:S.reduce((sum,x)=>sum+x.hp,0)*row.sumLife/Math.max(1,v.atk)}:
    row.poisonAtk?{genesis:Math.floor(z.atk/100)*row.poisonAtk}:
    row.special==='ride'?{atk:z.atk*(has(a,5)?.08:.05)}:
    row.special==='empathy'?{atk:z.hp*(has(a,3)?.30:.20)*row.rank/4*(has(a,1)?.13:.10)}:
    row.special==='shareCd'?{cd:z.cd*(has(a,2)?.15:.10)}:
    {dmg:Math.min(has(a,2)?90:78,Math.max(0,z.dmg)*(has(a,2)?1.6:1.4))};
   return {...t,gain};
 })){
   for(const [k,n] of Object.entries(gain))v[k]+=n;
   effects.push({owner,id:row.id,manual:true,on:true,source:'本体天赋',name:row.name,desc:describe(gain)});
 }
 let mult=s.mult,main=0,hp=0,bonusHP=0,randomHits=0,randomHP=0,stored=0;
 if(!hand)switch(name){
 case '神圣之尤伊克':{
   const k=has(m,5)?6:has(m,2)?7:8;
   randomHits=Math.min(has(m,5)?30:has(m,2)?27:24,Math.floor(q.blood/k)*3);
   if(randomHits){randomHP=has(m,5)?.35:has(m,2)?.275:.25;hp=.5;mult=100;
     notes.push('千万道伤痕 · '+randomHits+' 段随机攻击，每段以 '+round(100*randomHP)+'% 最大生命代替攻击，再对全体结算一次 50% 最大生命段。随机段'+(m.focus>0&&m.focus<=count?'集中在目标 '+m.focus:'按目标数均摊')+'。');
   }else{mult=500;bonusHP=has(m,2)?.5:.25;notes.push('薪血不足一组，按千万个春天的攻击段与生命追加段计算。')}
   break;
 }
 case '苦痛的盘桓':bonusHP=[.1,.15,.25][s.rank-1];break;
 case '地母之口':bonusHP=has(m,3)?.25:.15;break;
 case '献身于裂隙':hp=[.1,.15,.25][s.rank-1]*(has(m,4)?2:1);mult=(team.length+count)*50;break;
 case '扑捉夜色的生灵':case '“一，二，三”':case '午夜恶作剧':hp=.2;break;
 case '真实显露':if(stage>=3)extraLife=.3;mult+=q.lossN*(has(m,5)?60:has(m,2)?45:30);break;
 case '尤里卡时刻':{
  const k=[6,9,12].filter(x=>q.energy>=x).length;
  mult=(2600+q.energy*260+1300*k)*(has(m,1)?1.6:1);notes.push('消耗 '+q.energy+' 点交感能量，触发 '+k+' 档强化。岩、星两种灵感均可触发克制。');break;
 }
 case '聚合射线':mult=(540+q.rock*(q.rock>=6?180:90))*(has(m,3)?1.6:has(m,2)?1.3:1);break;
 case '迈向群星':mult=(270+q.stars*(q.stars>=4?90:45))*(has(m,3)?1.6:has(m,2)?1.3:1);break;
 case '雕于躯壳的唱名':mult=has(m,3)?1440:960;main=Math.min(q.scale,has(m,5)?50:30)*(has(m,3)?96:64);break;
 case '指法深造':mult=(480+120*q.cost)*(has(m,4)?1.5:1);break;
 case '第十三项壮举':mult=(has(m,4)?1200:800)+800*q.reforge;stored=q.record;notes.push('力量美学按手动记录的数值结算，稳态本源不重复应用暴击和增伤。');break;
 case '以荣光铸就':mult=(has(m,3)?800:500)+(m.off.includes('角色·赫赫之光')?0:500);break;
 case '下现实主义迷宫':{
   const base=has(m,5)?650:has(m,3)?550:450;
   mult=base*(stage>=2?2:1)+q.chorus*(has(m,2)?35:25)*(stage>=3?2:1);
   main=base*(stage>=2?2:1)+q.mono*(has(m,2)?70:50)*(stage>=3?2:1);
   if(stage>=3)v.dmg+=q.chorus+q.mono;
   notes.push('群像 '+q.chorus+' 层，全体倍率 '+mult+'%。独白 '+q.mono+' 层，主目标另加 '+main+'%。'+(mightDouble?'消耗 10 点激情，仪式威力加成翻倍。':''));
   break;
 }
 case '不再迷失的归途者':mult=(has(m,4)?500:400)+(event?.counter&&stage<3?0:has(m,5)?600:300);notes.push(event?.counter?'按反击仪式计算。':'按主动释放仪式计算。');break;
 }
 if(baseBoosts.length&&!hand)notes.push('狂想追加倍率 '+round(baseBoosts.reduce((sum,x)=>sum+x,0))+'%。');
 if(hand)notes.push('已使用自定义倍率，覆盖默认附加段。');
 if(s.manual&&!hand)warnings.push('没有识别到可用的直接攻击，可调整倍率后估算。');
 if(ult&&m.id==='诺谛卡'&&!hand)s.summary=randomHits?randomHits+' 段随机攻击 + 全体终击':'千万个春天';
 if(meal&&(hp||bonusHP))notes.push('每段以最大生命替代攻击时，计入饱餐致意的额外攻击 '+round(meal)+'。');
 if(!hand){
  if(name==='苦痛的盘桓'&&stage>=2)bonusHP*=1.1;
  if(name==='献身于裂隙'&&stage>=2)mult*=1.5;
  if(name==='地母之口'&&stage>=4)bonusHP*=1.15;
  if(name==='神圣之尤伊克'&&stage>=3&&hp){mult*=1.15;randomHits*=1.15}
  if(name==='荒唐的目击证词'&&stage>=3)mult+=q.plan*50;
  mult+=baseBoosts.reduce((a,b)=>a+b,0);
 }
 if(!hand){
  main+=extraMain+clay;
  mult+=clay+Math.min(250,mercury);
  if(clay)notes.push('黏土为全体追加 '+clay+'%，主目标另加 '+clay+'%。');
  if(mercury)notes.push('行动区高阶咒语共追加 '+Math.min(250,mercury)+'%（上限 250%）。');
  if(mainCrit)notes.push('主目标额外暴击率 +'+mainCrit+'%，溢出部分转为暴击创伤。副目标独立计算。');
 }
 if(event?.repeat){
  const scale=event.repeat>=3?1:.5;
  mult+=printed*scale;
  if(event.repeat>=2)for(const row of rules(m))if(row.on){
   if(row.name==='戏剧性时刻 · 目标异常种数')mult+=row.values.multBonus*scale;
   if(row.name==='目标异常层数')v.pen+=row.values.pen*scale;
  }
 }
 if(improv&&!hand&&m.id==='鹭鸶剪'&&count<3){
  const bonus=(3-count)*(has(m,1)?50:25);
  mult+=bonus;
  notes.push('敌人数量修正，当前即兴额外倍率 +'+bonus+'%。');
 }
 if(event?.average||name==='即兴咒语'){
  for(const key of ['atk','cd','crit','dmg','pen','incant'])v[key]=S.reduce((total,a)=>total+a[key],0)/S.length;
 }
 const strong={'木':'星','星':'岩','岩':'兽','兽':'木','灵':'智','智':'灵'};
 const el=name==='聚合射线'?'岩':name==='迈向群星'?'星':c.afflatus;
 const isStrong=el.split('/').some(x=>strong[x]===e.afflatus);
 const genesis=s.damage==='本源';
 const shred=v.shred+(s.damage==='精神'?v.mentalShred:v.realShred);
 const defense=genesis?0:(s.damage==='精神'?e.mental:e.real)*Math.max(0,1-shred/100)*(1-cap(v.pen,0,100)/100);
 const hit=guaranteed?1:cap(v.crit-e.critRes,0,100)/100;
 const baseCd=v.cd,conversion=Math.max(overflow,v.overflow/100);
 v.cd+=Math.max(0,v.crit-e.critRes-100)*conversion;
 const critFactor=genesis?1:Math.max(1,(v.cd-e.critDef)/100);
 const crit=1+hit*(critFactor-1);
 const primaryHit=mainCrit&&!guaranteed?cap(v.crit+mainCrit-e.critRes,0,100)/100:hit;
 const primaryFactor=mainCrit?Math.max(1,(baseCd-e.critDef+Math.max(0,v.crit+mainCrit-e.critRes-100)*Math.max(1,conversion))/100):critFactor;
 const primaryCrit=1+primaryHit*(primaryFactor-1);
 const dmg=Math.max(0,genesis?pct(v.genesis):pct(v.dmg-e.reduce));
 const both=stage>=2&&m.id==='未锈铠'||stage>=1&&dream(m).branch?.id===303201||stage>=4&&m.id==='露西';
 const other=ult?(stage>=3&&m.id==='贝丽尔'?v.incant:0):both?v.ult:0;
 const might=genesis?1:Math.max(0,pct((ult?v.ult*(mightDouble?2:1):v.incant)+other+(tool(m)?v.tool:0)));
 const afflatus=genesis?1:forcedAffinity||(isStrong||!hand&&name==='虫虫黑莓唤回术'?1.3+allyAffinity:1),final=Math.max(0,pct(v.final));
 const coefficient=dmg*might*afflatus*final*(event?.scale||1);
 const base=ratio=>Math.max(0,(ratio?ratio*v.hp+meal:v.atk)-defense);
 const extra=(extraLife?base(extraLife):0)+(bonusHP?base(bonusHP):0);
 const focus=m.focus>0&&m.focus<=count?m.focus:0;
 if(v.multBonus&&!(event&&!event.cast&&event.pure!==undefined&&!printed)){
  mult=Math.max(0,mult+v.multBonus);
  notes.push('各命中目标追加倍率 '+round(v.multBonus)+'%，计入技能倍率。');
 }
 if(event?.pure)v.pureAtk+=event.pure;
 const pure=Math.max(0,(v.atk*v.pureAtk+v.hp*v.pureHp+v.def*v.pureDef)/100)*Math.max(0,pct(v.genesis))*final*(event?.scaleMight?might:1);
 const canCrit=!genesis&&(event?.canCrit||['37','爱兹拉'].includes(m.id)||m.id==='蓝手帕'&&ult);
 if(v.pureDef)notes.push('本次现实防御 '+round(v.def)+'，按 '+round(v.pureDef)+'% 换算。');
 if(pure)notes.push('每个命中目标另外结算 '+round(pure)+' 本源创伤'+(canCrit?'，可暴击。':'，不暴击。'));
 const targets=Array.from({length:Math.min(s.targets,count)},(_,j)=>{
  const k=(mult+(j?0:main))/100;
  const random=randomHits?base(randomHP)*randomHits*(focus?Number(j===focus-1):1/count):0;
  const x=base(hp)*k+extra+random,y=Math.max(0,stored*(j?.5:1)+v.flat);
  const rate=j?crit:primaryCrit,criticalRate=j?critFactor:primaryFactor;
  return {raw:x,direct:base(hp)*k*coefficient*rate,life:extra*coefficient*rate,random:random*coefficient*rate,fixed:y,pure:pure*(canCrit?rate:1),mult:k*100,hit:j?hit:primaryHit,
    normal:x*coefficient+y+pure,critical:x*coefficient*criticalRate+y+pure*(canCrit?criticalRate:1),expected:x*coefficient*rate+y+pure*(canCrit?rate:1)};
 });
 s.mult=mult+main;
 if(stable)for(const target of targets){
  target.fixed+=target.expected*stable;
  for(const k of ['normal','critical','expected'])target[k]*=1+stable;
 }
 const sum=k=>targets.reduce((a,x)=>a+x[k],0);
 const replacesMain=!hand&&pending.some(r=>r.event.exclusive&&r.event.cast===s.id);
 if(replacesMain)notes.push('当前出手已列入追击次数，仅计入下方追加总额。');
 const additions=[];
 for(const row of pending){
  const def=row.event,rank=Math.min(row.rank,def.mult.length);
  const actor={...m,override:null,skill:def.cast||m.skill,rank:Math.min(3,rank)};
  const next={...state,team:team.map((a,i)=>i===index?actor:a)};
  if(def.cast&&!options(actor).some(o=>o.id===def.cast))continue;
  if(def.repeatBoost){
   const times=[1,1,Math.max(0,row.stacks-2)];
   for(let j=0;j<Math.min(3,row.stacks);j++){
    const x=calc(next,index,{...def,rank,title:row.name,repeat:j+1});
    additions.push({name:row.name+(j===2?' · 第三次起':' · 第'+(j+1)+'次'),count:times[j],distribution:x.distribution.map(t=>t*times[j]),normal:x.normal*times[j],critical:x.critical*times[j],expected:x.expected*times[j]});
   }
   continue;
  }
  const part=calc(next,index,{...def,rank,title:row.name});
  const first=part.limited?Math.min(row.stacks,part.limited):row.stacks,rest=row.stacks-first;
  const tail=rest?calc(next,index,{...def,rank,title:row.name,ordinal:first+1}):part;
  const subtotal=k=>part[k]*first+tail[k]*rest;
  const distribution=Array(count).fill(0);
  const pick=m.conditions[row.id]?.focus||0,focus=pick<=count?pick:0;
  part.targets.forEach((t,j)=>{
   const value=t.expected*first+tail.targets[j].expected*rest;
   const min=def.random==='second'?1:0;
   if(def.random&&j===min){
    if(focus>min)distribution[focus-1]+=value;
    else for(let i=min;i<count;i++)distribution[i]+=value/(count-min);
   }else distribution[j]+=value;
  });
  additions.push({name:row.name,count:row.stacks,normal:subtotal('normal'),critical:subtotal('critical'),expected:subtotal('expected'),distribution});
 }
 const distribution=Array(count).fill(0);
 targets.forEach((t,i)=>distribution[i]=t.expected);
 if(!event&&improv&&count>1){
  const choice=m.focus||0;
  distribution.fill(0);
  if(choice>0&&choice<=count)distribution[choice-1]=sum('expected');
  else distribution.fill(sum('expected')/count);
 }
 if(replacesMain)distribution.fill(0);
 const total=k=>(replacesMain?0:sum(k))+additions.reduce((n,a)=>n+a[k],0);
 const postLimit=!event&&mainOrdinal===1&&limited&&!replacesMain?calc(state,index,null,limited+1):null;
 return {postLimit,limited,distribution,usesHp:!!hp,replacesMain,normal:total('normal'),critical:total('critical'),expected:total('expected'),additions,targets,stats:v,effects,ignored,warnings,notes,skill:s,
  factors:{raw:targets[0].raw,dmg,crit:primaryCrit,might,afflatus,final},defense,hit:primaryHit};
}
// 取最终命中的分项，重复时只有主出手乘次数，超出限次的部分使用失效后的面板。
function parts(x,count=1){
 const tail=x.postLimit?Math.max(0,count-x.limited):0;
 const take=(v,key)=>v.targets.reduce((a,t)=>a+t[key],0);
 const rows=['direct','life','random','pure','fixed'].map(key=>{
  const value=x.replacesMain?0:take(x,key)*(count-tail)+(tail?take(x.postLimit,key)*tail:0);
  return {key,value};
 });
 for(const a of x.additions)rows.push({key:'event',name:a.name,count:a.count,value:a.expected});
 return rows;
}
function repeated(x,count,key='expected'){
 const events=x.additions.reduce((sum,a)=>sum+a[key],0);
 const tail=x.postLimit?Math.max(0,count-x.limited):0;
 return (x[key]-events)*(count-tail)+(x.postLimit?.[key]||0)*tail+events;
}
function nextRound(state,counts,phase='round',fired=null){
 const next=JSON.parse(JSON.stringify(state)),q=next.params,lines=[];
 next.team.forEach(B.T.migrate);
 const action=phase==='action',end=phase==='end';
 const all=next.team.map((a,i)=>rules(a).filter(x=>!action||!x.event).map(x=>
  end&&fired&&x.event&&!fired.includes(i+':'+x.id)?{...x,on:false}:x));
 const r=(i,name)=>all[i].find(a=>a.name===name);
 const n=a=>a?.on?a.stacks:0;
 const change=(key,value,label,max)=>{
  const v=Math.max(0,Math.min(max,value));
  if(v!==q[key])lines.push(`${label} ${q[key]} → ${v}`);
  q[key]=v;
 };
 function write(i,row,value){
  if(!row)return;
  const after=Math.min(row.max,Math.max(0,value));
  if(after===n(row))return;
  const actor=next.team[i];
  actor.conditions[row.id]={...actor.conditions[row.id],on:after>0,stacks:after||1};
  lines.push(`${actor.id} · ${row.name} ${n(row)} → ${after}`);
 }
 const ult=next.team.map((m,i)=>{
  const s=options(m).find(s=>s.id===m.skill);
  const hits=all[i].filter(x=>x.event?.cast==='s0'&&!x.event.exclusive&&x.on&&ch(m).skills.some(y=>y.id==='s0'&&y.ult));
  return {casts:(!end&&(s?.kind==='ult'||ch(m).skills.find(x=>x.id===m.skill)?.ult)&&m.id!=='新巴别塔'?counts[i]:0)+hits.reduce((a,x)=>a+x.stacks,0),single:ch(m).skills.find(x=>x.ult)?.desc[0].includes('单体攻击')};
 });
 for(const [i,m] of next.team.entries()){
  const before=name=>n(r(i,name)),add=(name,delta)=>write(i,r(i,name),before(name)+delta);
  if(m.id==='莫莉德尔'&&ult[i].casts){
   const counter=action?0:before('战备 · 反击仪式');
   change('etiquette',q.etiquette+6*ult[i].casts+counter*Math.floor(q.ready/4),'礼仪 · 暴击创伤',100);
   if(counter)write(i,r(i,'教条'),1);
  }
  if(m.id==='梅兰妮')change('plan',q.plan+2*ult[i].casts,'既定计划',6);
  if(m.id==='虚构集'){
   const cap=B.T.dream(m).stage>=3?40:20;
   for(const [key,single,label] of [['mono',true,'独白'],['chorus',false,'群像']]){
    const gained=ult.reduce((sum,x,j)=>sum+(j!==i&&!!x.single===single?5*x.casts:0),0);
    change(key,(ult[i].casts?0:q[key])+gained,label,cap);
   }
  }
  if(!action&&m.id==='露西')add('数据迭代',before('本回合敌方退场')*(has(m,3)?2:1));
  if(!action&&m.id==='曲娘')add('上回合酒浆转酣畅',before('回合末获得酒浆'));
  if(!action&&m.id==='伊索尔德'&&before('回合末燃烧结算'))write(i,r(i,'上回合保留燃烧'),Math.floor(before('上回合保留燃烧')/2));
  if(!action&&m.id==='爱兹拉')change('blood',q.blood+6*before('上回合仪式 · 薪血增加')+before('上回合成熟蘑菇'),'薪血',80);
  if(m.id==='程和光'){
   const gained=(m.skill==='s1'?counts[i]*m.rank:0)+(r(i,'额外释放 · 裁风')?.rank||1)*before('额外释放 · 裁风')+before('戮力同心 · 断金');
   write(i,r(i,'羽刃'),(ult[i].casts?0:before('羽刃'))+gained*(has(m,4)?2:1));
  }
  if(m.id==='未锈铠'&&B.T.dream(m).stage>=2){
   for(const [id,title,label,tier] of [['s1','公义','公义 · 礼仪层数',2],['s2','荣耀','荣耀 · 礼仪层数',4]]){
    const extra=r(i,'额外释放 · '+title),gain=rank=>(has(m,tier)?[10,12,14]:[8,10,12])[rank-1];
    const gained=(m.skill===id?counts[i]*gain(m.rank):0)+(extra?.on?extra.stacks*gain(extra.rank):0);
    write(i,r(i,label),(ult[i].casts?0:before(label))+gained);
   }
  }
  if(action)continue;
  for(const row of all[i])if((row.on||end&&row.event&&m.conditions[row.id]?.on)&&!m.timers?.[row.id]&&(row.event||['wine','fallen','bloodGain','burn'].includes(row.special)))write(i,row,0);
  // 只处理本轮已开启的项目。
  for(const [key,left] of Object.entries(m.timers||{})){
   const row=all[i].find(a=>a.id===key);
   if(row&&!row.on&&!(end&&row.event&&m.conditions[key]?.on)||!row&&(key.startsWith('本体·')||m.off.includes(key)))continue;
   const title=row?.name||key;
   if(left>1){
    m.timers[key]=left-1;
    lines.push(`${m.id} · ${title} 剩余 ${left-1} 回合`);
   }else{
    if(row)m.conditions[key]={...m.conditions[key],on:false};
    else m.off.push(key);
    delete m.timers[key];
    lines.push(`${m.id} · ${title} 到期关闭`);
   }
  }
  for(const a of m.added||[])if(a.on&&a.turns){
   a.turns--;
   if(!a.turns)a.on=false;
   lines.push(`${m.id} · ${a.name} ${a.turns?'剩余 '+a.turns+' 回合':'到期关闭'}`);
  }

 }
 return {state:next,lines};
}

function perEnemy(x,count=1){
 const tail=x.postLimit?Math.max(0,count-x.limited):0;
 const out=x.distribution.map((t,i)=>t*(count-tail)+(x.postLimit?.distribution[i]||0)*tail);
 for(const a of x.additions){
  if(a.distribution)a.distribution.forEach((v,j)=>out[j]+=v);
  else for(let j=0;j<out.length;j++)out[j]+=a.expected/out.length;
 }
 return out;
}
const api={fullMember,fullPreset,ratioAt,parts,perEnemy,nextRound,repeated,has,rules,portraitMatch,equipment,init(data){db=data;return api},labels,member,preset,options,controls,calc,panel,hasStats,isMaterial,equippable};
if(typeof module!=='undefined')module.exports=api;
if(typeof window!=='undefined')window.RE=api;


})();
