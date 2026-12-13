(function(){
'use strict';
const upgrades={
 "300301": [
  {"name":"石中绿","stats":{"dmg":15,"pen":15},"target":"target","level":1},
  {"name":"攻击石化单位","stats":{"pen":25},"target":"team","level":3}
 ],
 "300302": [
  {"name":"新芽","stats":{"crit":15,"cd":30},"target":"team","level":2},
  {"name":"新芽·第一层以外","stats":{"crit":1.5,"cd":3},"max":9,"target":"team","level":2},
  {"name":"生生不息·前方相邻","stats":{"pen":40},"target":"target","level":3},
  {"name":"全队创伤叠层","stats":{"dmg":6},"max":10,"target":"team","level":4}
 ],
 "300401": [
  {"name":"溢暴转化","stats":{"overflow":100},"level":1,"enabled":true},
  {"name":"此前暴击触发礼仪","stats":{"ult":3},"max":100,"filter":"ult","level":2},
  {"name":"礼仪·仪式追加","stats":{"multBonus":30},"max":15,"filter":"ult","level":4}
 ],
 "300402": [
  {"name":"术法强化","stats":{"incant":5},"level":1},
  {"name":"本回合已触发两次锐利子弹","stats":{"incant":20},"level":4}
 ],
 "300701": [
  {"name":"普通咒语强化","stats":{},"filter":"incant","level":2,"enabled":true,"boost":100},
  {"name":"仪式·敌方人数","stats":{},"max":5,"filter":"s0","level":3,"boost":60},
  {"name":"目标每剩余20%生命","stats":{"crit":8},"max":5,"level":4}
 ],
 "300901": [
  {"name":"中毒·每100攻击","stats":{},"level":3,"poisonAtk":2}
 ],
 "302001": [
  {"name":"目标负面状态","stats":{"dmg":10},"level":3},
  {"name":"仪式穿透","stats":{"pen":30},"filter":"ult","level":4,"enabled":true},
  {"name":"仪式前·暴防降低","stats":{"cd":20},"target":"team","level":4}
 ],
 "302502": [
  {"name":"狂欢与不眠夜","stats":{},"filter":"s0","level":4,"enabled":true,"boost":120}
 ],
 "303201": [
  {"name":"全胜将军·消耗激情","stats":{"multBonus":[240,360,600]},"filter":"s1","level":2,"byRank":true},
  {"name":"户外明星·消耗激情","stats":{"multBonus":[180,270,450]},"filter":"s2","level":3,"byRank":true}
 ],
 "303202": [
  {"name":"普通咒语强化","stats":{},"filter":"incant","level":2,"enabled":true,"boost":100},
  {"name":"真人秀·脉络点","stats":{},"max":10,"filter":"s0","level":3,"boost":400}
 ],
 "303901": [
  {"name":"捉鬼时间·敌方异常","stats":{"dmg":15},"level":3}
 ],
 "304101": [
  {"name":"即兴暴击","stats":{"crit":15},"target":"team","level":1},
  {"name":"即兴暴伤条件","stats":{"cd":20},"target":"team","level":1},
  {"name":"即兴暴伤强化","stats":{"cd":30},"target":"team","level":2},
  {"name":"即兴暴击额外提升","stats":{"crit":15,"cd":50},"target":"team","level":3}
 ],
 "304102": [
  {"name":"天才习作","stats":{},"filter":"s1","level":2,"enabled":true,"boost":200},
  {"name":"众望瞩目","stats":{},"filter":"s2","level":3,"enabled":true,"boost":200},
  {"name":"仪式强化","stats":{},"filter":"s0","level":4,"enabled":true,"boost":200},
  {"name":"全队暴击","stats":{"crit":[25,50,75,100]},"target":"team","level":2},
  {"name":"自身攻击","stats":{"atkPct":[15,25,50,80]},"level":3}
 ],
 "304301": [
  {"name":"队伍子弹种类","stats":{"multBonus":40},"max":5,"filter":"s0","level":2}
 ],
 "304701": [
  {"name":"敌方暴防与抗暴降低","stats":{"crit":30,"cd":40},"target":"team","level":2},
  {"name":"仪式·每损失10%生命","stats":{"pureHp":15},"max":9,"filter":"ult","level":4}
 ],
 "305101": [
  {"name":"生命消耗·全队生命转本源","stats":{},"level":1,"sumLife":7},
  {"name":"生命共享","stats":{},"target":"others","level":2,"enabled":true,"shareHP":5},
  {"name":"每损失10%生命","stats":{"crit":4,"cd":6},"max":5,"target":"team","level":4}
 ],
 "305102": [
  {"name":"永生之血·薪血档位","stats":{"hpPct":[10,30,60]},"level":1},
  {"name":"永生之血达到三阶","stats":{},"filter":"s0","level":3,"boost":100}
 ],
 "305201": [
  {"name":"每300护盾","stats":{"crit":1},"max":99,"target":"team","level":2},
  {"name":"新浪潮·反击","stats":{"dmg":25},"target":"team","level":3}
 ],
 "305301": [
  {"name":"即兴咒语·前三次","stats":{"dmg":4},"target":"team","level":1},
  {"name":"本回合即兴强化","stats":{"dmg":20},"target":"team","level":3}
 ],
 "305601": [
  {"name":"白绒毯·术法强化","stats":{"incant":30},"filter":"s1","level":3}
 ],
 "305602": [
  {"name":"仅中毒伤害","stats":{"genesis":10},"target":"team","level":4}
 ],
 "306301": [
  {"name":"前方相邻·额外行动","stats":{"dmg":[15,30]},"target":"target","level":4}
 ],
 "306501": [
  {"name":"普通咒语强化","stats":{},"filter":"incant","level":2,"enabled":true,"boost":100},
  {"name":"仪式强化","stats":{},"filter":"s0","level":2,"enabled":true,"boost":100},
  {"name":"精读课·三阶额外穿透","stats":{"pen":30},"filter":"s1","level":2}
 ],
 "306601": [
  {"name":"普通咒语强化","stats":{},"filter":"incant","level":3,"enabled":true,"boost":100}
 ],
 "307001": [
  {"name":"普通咒语强化","stats":{},"filter":"incant","level":1,"enabled":true,"boost":40},
  {"name":"仪式强化","stats":{},"filter":"s0","level":1,"enabled":true,"boost":40}
 ],
 "307002": [
  {"name":"普通咒语强化","stats":{},"filter":"incant","level":3,"enabled":true,"boost":400},
  {"name":"仪式强化","stats":{},"filter":"s0","level":4,"enabled":true,"boost":150},
  {"name":"术具耗能等级","stats":{"ult":2},"max":20,"filter":"s0","level":4,"boost":25}
 ],
 "307201": [
  {"name":"此前友方仪式·礼仪","stats":{"ult":3},"max":100,"target":"target","level":3}
 ],
 "307202": [
  {"name":"见习舞术","stats":{},"filter":"s1","level":2,"enabled":true,"boost":100},
  {"name":"通灵之媒额外易伤","stats":{"dmg":80},"target":"team","level":2},
  {"name":"仪式强化","stats":{},"filter":"s0","level":3,"enabled":true,"boost":700},
  {"name":"脉络点 · 主目标追加","stats":{"multBonus":800},"max":10,"filter":"s0","level":4,"special":"main"},
  {"name":"仪式主目标","stats":{"multBonus":1750},"filter":"s0","level":3,"enabled":true,"special":"main"}
 ],
 "307301": [
  {"name":"振奋·仪式","stats":{"crit":5,"atkPct":3},"max":10,"filter":"ult","level":2},
  {"name":"小拳击手","stats":{},"filter":"s1","level":3,"enabled":true,"boost":100},
  {"name":"仪式·目标燃烧","stats":{"ult":2},"max":30,"filter":"s0","level":4,"boost":5}
 ],
 "307701": [
  {"name":"实用论调","stats":{},"filter":"s2","level":2,"enabled":true,"boost":100},
  {"name":"故此证明·尺度","stats":{},"max":55,"filter":"s1","level":3,"boost":4}
 ],
 "307901": [
  {"name":"暴防降低","stats":{"cd":30},"target":"team","level":1},
  {"name":"抗暴降低","stats":{"crit":20},"target":"team","level":1},
  {"name":"易伤","stats":{"dmg":20},"target":"team","level":1},
  {"name":"现实减防","stats":{"realShred":20},"target":"team","level":1},
  {"name":"精神减防","stats":{"mentalShred":20},"target":"team","level":1},
  {"name":"增伤","stats":{"dmg":20},"target":"target","level":2},
  {"name":"额外行动","stats":{"dmg":20},"target":"target","level":2},
  {"name":"穿透","stats":{"pen":20},"target":"target","level":2},
  {"name":"术法","stats":{"incant":30},"target":"target","level":2},
  {"name":"仪式","stats":{"ult":30},"target":"target","level":2},
  {"name":"本源","stats":{"genesis":30},"target":"target","level":2},
  {"name":"仪式强化","stats":{},"filter":"s0","level":4,"enabled":true,"boost":100}
 ],
 "308101": [
  {"name":"间奏曲·余辉档位","stats":{"incant":[10,20,30]},"filter":"interlude","level":3},
  {"name":"间奏曲·穿透","stats":{"pen":30},"filter":"interlude","level":3},
  {"name":"间奏曲·余辉点数","stats":{"multBonus":2},"max":999,"filter":"interlude","level":4}
 ],
 "308301": [
  {"name":"上回合酒浆转酣畅","stats":{"ult":4},"max":12,"filter":"ult","level":2}
 ],
 "308401": [
  {"name":"术阵剩余回合","stats":{"ult":13.5},"max":10,"target":"team","filter":"real","level":1}
 ],
 "308601": [
  {"name":"升华·三级电场电能","stats":{"multBonus":8},"max":30,"filter":"incant","level":4}
 ],
 "308801": [
  {"name":"自身生命","stats":{"hpPct":50},"level":1,"enabled":true},
  {"name":"生命共享","stats":{},"target":"others","level":1,"enabled":true,"shareHP":10},
  {"name":"血红之域·额外行动","stats":{"dmg":[15,30]},"target":"team","level":4},
  {"name":"额外行动追加增伤","stats":{"dmg":[10,20]},"target":"team","level":4}
 ],
 "309401": [
  {"name":"硬度测试","stats":{},"filter":"s1","level":2,"enabled":true,"boost":100},
  {"name":"飞跃海特街","stats":{},"filter":"s0","level":3,"enabled":true,"boost":100},
  {"name":"自身燃烧·仪式","stats":{"ult":2.5},"max":45,"filter":"ult","level":3}
 ],
 "309501": [
  {"name":"他者的喧嚷·二阶算一层三阶算两层","stats":{"multBonus":100},"max":10,"filter":"s1","level":1},
  {"name":"宇宙能量","stats":{"ult":3},"max":99,"filter":"s0","level":3,"boost":20}
 ],
 "309701": [
  {"name":"仪式·目标勘破","stats":{},"filter":"s0","level":3,"boost":80},
  {"name":"落葬枪声·额外倍率","stats":{"multBonus":50},"filter":"s4","level":4}
 ],
 "309801": [
  {"name":"仅中毒易伤","stats":{"genesis":20},"target":"team","level":3}
 ],
 "310001": [
  {"name":"灵与肉","stats":{"atkPct":2},"target":"pair","level":1},
  {"name":"骨与血","stats":{"ult":6},"target":"pair","level":1},
  {"name":"形与影·额外行动","stats":{"dmg":10},"target":"pair","level":1},
  {"name":"尽头回音·两回合内","stats":{},"filter":"s1","level":3,"boost":300},
  {"name":"灵与肉·餍足的一餐","stats":{"multBonus":400},"filter":"s1","level":4}
 ],
 "310201": [
  {"name":"双重底牌","stats":{},"filter":"s1","level":2,"enabled":true,"boost":20},
  {"name":"持有子弹种数","stats":{"dmg":5,"incant":5,"ult":5},"max":8,"level":4}
 ],
 "310701": [
  {"name":"上回合超出密钥·电能角色","stats":{"multBonus":90},"max":10,"target":"team","filter":"real","level":3}
 ],
 "311001": [
  {"name":"神行","stats":{"incant":5},"max":20,"filter":"incant","level":2},
  {"name":"雷电急call","stats":{"multBonus":600},"filter":"s0","level":3,"enabled":true}
 ],
 "311601": [
  {"name":"目标异常种数","stats":{},"max":20,"filter":"s0","level":4,"boost":20},
  {"name":"仪式穿透条件","stats":{"pen":20},"filter":"ult","level":4}
 ],
 "312001": [
  {"name":"逆境Ⅰ与地母加护并存","stats":{"ult":15},"filter":"ult","level":3}
 ],
 "312101": [
  {"name":"仪式强化","stats":{},"filter":"s0","level":3,"enabled":true,"boost":100},
  {"name":"持有连续行动Ⅰ","stats":{},"filter":"s1","level":3,"boost":100}
 ],
 "312501": [
  {"name":"午夜恶作剧","stats":{},"filter":"s1","level":2,"enabled":true,"boost":100},
  {"name":"影子护卫队·每4000最大生命","stats":{"dmg":12},"max":5,"target":"target","level":4}
 ],
 "313401": [
  {"name":"仪式强化","stats":{},"filter":"s0","level":3,"enabled":true,"boost":100}
 ]
};

const catalog=typeof window==='undefined'?require('./euphoria.json'):window.DB.euphoria;
const dreamKey='本体·狂想分支';
function dream(m){
 const cfg=m.conditions?.[dreamKey]||{},list=catalog[m.id]||[],branch=list[cfg.rank-1]||list[0];
 return {list,branch,stage:cfg.on&&branch?Math.max(1,Math.min(4,cfg.stacks||4)):0};
}
// 狂想专属塑造覆盖原塑造。基础倍率和额外倍率分别替换，避免新版总倍率再乘原狂想强化。
function printedRatio(m,skill,rank,base,has){
 const {stage,branch}=dream(m);
 if(!stage||!branch.portraits)return base;
 const p=i=>has(m,i),j=rank-1;
 switch(branch.id){
 case 306601:
  if(stage>=3&&p(3)&&skill!=='s0')return (skill==='s1'?[150,225,375]:[80,120,200])[j];
  break;
 case 308101:if(skill==='s1'&&p(4))return [200,300,400][j];break;
 case 307002:
  if(skill==='s0'&&stage>=4&&p(3))return 720;
  if(skill!=='s0'&&stage>=3&&p(4))return skill==='s1'?210:165;
  break;
 case 302502:
  if(skill==='s1')return p(2)?560:p(1)?400:320;
  if(skill==='s2')return p(3)?420:p(1)?300:240;
  if(stage>=4&&p(5))return 450;
  break;
 case 300701:
  if(skill==='s0')return p(5)?650:p(1)?550:400;
  if(skill==='s1'&&p(2))return [240,335,600][j];
  if(skill==='s2'&&p(4))return [200,200,300][j];
  break;
 case 305301:
  if(skill==='s0'&&p(1))return 600;
  if(skill==='s1'&&p(3))return [170,280,500][j];
 }
 return base;
}
const legacyEvents={
 '格林杜尔':['无影猎手·勇士尘酿鹰追击','勇士尘酿鹰 · 独立追击'],
 '坎吉拉':['中毒结算次数','中毒 · 回合末'],
 '苏芙比':['中毒结算次数','中毒 · 回合末']
};
function migrate(m){
 const pair=legacyEvents[m.id];if(!pair)return;
 const [old,key]=pair.map(x=>'本体·'+x),cfg=m.conditions?.[old];
 if(!cfg)return;
 if(cfg.on&&!m.conditions[key]?.on)m.conditions[key]={...cfg,on:true,...(m.id==='格林杜尔'?{rank:m.rank}: {})};
 delete m.conditions[old];
}

const filters={insight37:'仅洞知咒语',ge:'仅诫',improv:'仅即兴咒语',interlude:'仅间奏曲',counterJ:'仅高温回火',lucy:'仅动能守恒',peak:'仅峰电位',shell:'仅石棉鳞片',beat:'仅海浪节奏',extra37:'仅补充算式',turnPoison:'仅回合中毒'};
function extend(m,db,has,push,rows){
 const {branch,stage}=dream(m),p=t=>has(m,t),id=branch?.id;
 for(const d of upgrades[id]||[]){
  if(d.level>stage)continue;
  let hint='';
  if(d.shareHP)hint=`获得来源最大生命的 ${d.shareHP}%`;
  if(d.sumLife)hint='全队最大生命之和的 7%';
  if(d.poisonAtk)hint='每 100 攻击提升 2% 中毒伤害';
  push({...d,hint,group:'dream',branch:id});
 }
 function turn(name,stats,max,filter='any',opts={}){
  push({name,stats,max,filter,group:'turn',...opts});
 }
 function hit(name,mult,targets=1,opt={}){
  const arr=Array.isArray(mult)?mult:[mult];
  push({name,stats:{},max:99,group:'event',event:{mult:arr,targets,...opt},
   options:opt.options||arr.map((v,i)=>`${i+1} 阶`),hint:opt.note||''});
 }
 function cast(skillId,title,extra={}){
  const s=db.chars[m.id].skills.find(x=>x.id===skillId);
  if(s)hit(title||s.name,Array(rankCount(s)).fill(0),1,{cast:skillId,...extra});
 }
 function find(name){return rows.find(r=>r.name===name)}

 function pure(name,ratio,filter='turnPoison',opt={}){
  hit(name,0,1,{filter,pure:ratio,...opt});
 }
 switch(m.id){
 case '37':{
  const k=p(4)?2:p(2)?1.5:1;
  if(stage>=3)find('咒语附加本源').values.pureAtk*=2;
  if(stage>=4){
   const r=find('本源的运算·入场');r.target='team';r.values.crit*=1.5;
   const a=find('数维的感知');a.special='share37';a.values={};a.hint='按 37 攻击的 20% 转赠，上限 500';
  }
  hit('补充算式',120*k*(stage>=3?2.5:1),99,{filter:'extra37',pure:40*k*(stage>=3?2.5:1),canCrit:true,note:'灵光满后追击全体，本源段可暴击'});break;
 }
 case '红弩箭':
  hit('侧风起飞 · 暴击追击',[80,120,200]);
  if(stage>=3)hit('钟型摆动 · 狂想追击',[80,120,200]);break;
 case '曲娘':{
  const unit=p(2)?90:60,cap=p(4)?4:3;
  hit('更尽一杯 · 随机酒浆',[unit*(p(4)?3.15:2.2),...Array.from({length:cap},(_,i)=>(i+1)*unit)],1,
   {options:['概率期望',...Array.from({length:cap},(_,i)=>(i+1)+' 层')],note:'按酒浆充足时的消耗概率，也可指定层数'});
  cast('s1','醉意 · 次回合更尽一杯');break;
 }
 case '伊索尔德':{
  turn('上回合保留燃烧',{multBonus:p(5)?20:p(3)?16:p(1)?13:10,...(stage>=3?{incant:1.5}:{})},30,'interlude');
  turn('仪式 · 主目标燃烧溢出',{incant:15},30,'interlude');
  hit('间奏曲',50,99,{filter:'interlude',note:'回合结束或仪式触发，燃烧层数在跨回合中设置'});break;
 }
 case 'J':
  const cap=p(3)?45:30;
  turn('攻击时自身燃烧',{atkPct:(p(4)?1.5:p(2)?1:.5)*(stage?2:1)},cap);
  if(stage>=4)turn('高温回火 · 自身燃烧',{multBonus:p(1)?7.5:5},cap,'counterJ');
  else turn('高温回火 · 每损失10%生命',{multBonus:p(1)?15:10},9,'counterJ');
  if(stage>=1)turn('至少30层燃烧 · 仅反击',{dmg:1},cap,'any',{target:'team'});
  if(stage>=2)rows.splice(rows.indexOf(find('硬度测试·自身燃烧层数')),1);
  hit('高温回火',(p(1)?40:30)*(stage>=4?10:1),99,{filter:'counterJ'});break;
 case '葛天':
  if(stage>=4){
   const r=find('谶语之域·诫');r.values.crit*=2;r.values.cd*=2;
   hit('谶语之域 · 仪式触发诫',820,99,{kind:'ult',filter:'ge',note:'仅计入术阵下仪式额外触发的诫'});
  }
  find('谶语之域·诫').filter='ge';
  hit('识骨 · 诫',p(3)?150:120,99,{filter:'ge',kind:stage?'ult':'incant',note:'按全体持有骨相结算'});
  pure('骨相 · 受击本源',30,'bone');break;
 case '露西':
  hit('动能守恒',p(4)?200:p(1)?150:100,99,{filter:'lucy'});
  turn('动能守恒 · 消耗电能',{pen:50},1,'lucy');
  turn('升华 · 目标低生命',{multBonus:p(1)?100:50},1,'lucy');break;
 case '伽菈波那':
  for(const [skill,title,bonus] of [['s1','土星 · 体术吟咏',[80,120,160,200]],['s2','火星 · 古法观星',[50,80,120,150]]]){
   const enhanced=id===307001&&stage>=3;
   const options=['一颗','两颗','三颗'];
   if(enhanced&&p(1))options.push('四颗');
   hit(title,options.map(()=>0),1,{cast:skill,options,bonus:enhanced?bonus:null});
  }break;
 case '阿尔古斯':cast('s4','落葬枪声 · 追击',{guarantee:3});break;
 case '乌尔里希':
  hit('峰电位',150,99,{kind:'ult',filter:'peak'});
  turn('上回合两种分析的密钥总数',{multBonus:p(4)?25:15},30,'peak');break;
 case '纳西索斯':
  turn('回合内仪式消耗激情',{pureAtk:p(4)?22.5:15},5,'beat');
  pure('海浪节奏 · 回合末',0,'beat',{canCrit:true,kind:'ult',scaleMight:true,note:'按已设置的消耗激情层数结算一名持有者'});break;
 case '冷周六':
  turn('石棉鳞片 · 当次层数',{pureAtk:20},99,'shell');
  turn('本轮已释放0维爆炸',{},1,'shell',{hint:'每层石棉鳞片改为攻击的 '+(p(5)?130:p(3)?100:70)+'%'});
  if(find('本轮已释放0维爆炸').on){
   const shell=find('石棉鳞片 · 当次层数');
   shell.values.pureAtk=(p(5)?130:p(3)?100:70)*shell.stacks;
  }
  pure('石棉鳞片 · 回合末',50,'shell',{canCrit:true,kind:'ult',scaleMight:true});break;
 case '塞梅尔维斯':hit('回合末 · 真实显露',0,99,{cast:'chase',note:'按总次数结算'});break;
 case '格林杜尔':hit('勇士尘酿鹰 · 独立追击',p(3)?[160,240,400]:[80,120,200],2,{note:'主目标和另一名敌人，可指定第二目标'});break;
 case '图图石子':cast('s1','回收贝壳 · 致裂痕');break;
 case '程和光':hit('戮力同心 · 断金',p(4)?350:300);break;
 case '新巴别塔':cast('s0','獠牙伙伴 · 额外反击');break;
 case '诺谛卡':hit('地母加护 · 地母之口',0,99,{cast:'mother'});break;
 case '伊芙琳':cast('s0','回合末 · 自动仪式');break;
 case '莫莉德尔':cast('s0','战备 · 反击仪式',{counter:true});break;
 case '洁西卡':case '苏芙比':case '坎吉拉':case '爱宠':case '蓝手帕':case '笃笃骨':
  pure('中毒 · 回合末',m.id==='蓝手帕'?20:m.id==='笃笃骨'?(p(2)?40:20):m.id==='苏芙比'?(p(5)?50:p(2)?40:30):30,'turnPoison',{note:'一次代表一名敌人的一层中毒结算'});
  if(m.id==='笃笃骨'&&stage>=3)find('毒咒·基础结算').values.pureAtk*=2;
  if(m.id==='蓝手帕'&&stage>=1)find('请进、请进·中毒个数').values.pureAtk*=2;
  break;
 case '拉莫纳':pure('中毒 · 回合末',p(3)?50:40,'turnPoison',{note:'一次代表一名敌人的一层中毒结算'});break;
 case '铅玻璃':pure('放射治疗 · 回合末',p(5)?140:p(4)?130:p(3)?120:p(1)?110:100,'lead');break;
 }
 if(stage&&[302501,303902,304801,305301,304101].includes(id)){
  turn('即兴 · 本回合累计启示',{multBonus:15},99,'improv');
  hit('即兴咒语 · 随机命中',200,1,{filter:'improv',average:true,damage:id===303902?'现实':'精神',note:'按全队平均面板估算，填入本回合总命中次数'});
  if(id===304801){
   hit('奇数次 · 分裂命中',200,1,{filter:'improv',average:true,scale:.3,note:'只填额外目标实际受到的命中次数'});
   if(stage>=4){const a=find('仪式·目标明昧');a.on=m.conditions[a.id]?.on??true}
  }
  if(id===303902&&stage>=2)turn('上清道符 · 即兴威力',{incant:52.5},1,'improv');
 }
 function resize(name,cap,factor){
  const a=find(name),old=a.stacks;
  a.max=cap;a.stacks=Math.max(1,Math.min(cap,m.conditions[a.id]?.stacks||(m.fullBuffs?cap:1)));
  for(const k in a.values)a.values[k]*=factor(old,a.stacks);
 }
 if(m.id==='贝丽尔'&&stage>=3)turn('波光粼粼之夜 · 当前余辉',{multBonus:2},999,'s0');
 if(m.id==='玛蒂尔达'&&stage>=4&&id===304102)cast('s0','贝丽尔仪式后 · 追加仪式');
 if(m.id==='洛佩拉'&&stage>=4)resize('军火库·触发子弹的种类',8,()=>1);
 if(m.id==='洛佩拉'&&stage>=4)find('军火库·触发子弹的种类').values.overflow=(p(1)?65:40)+10*find('军火库·触发子弹的种类').stacks;
 if(id===305601&&stage>=2)resize('白绒毯·中毒层数',5,(a,b)=>(1+b)/(1+a));
 if(id===302502&&stage>=3)turn('洗洗耳朵 · 术具唤起等级',{multBonus:64},20,'s1');
 if(id===302502&&stage>=3)turn('晒晒眼睛 · 术具唤起等级',{multBonus:48},20,'s2');
 if(id===311001&&stage>=4){
  cast('s0','回合开始 · 自动仪式');
  turn('强梁既出 · 仪式强化',{ult:100},1,'ult');
  turn('强梁既出 · 剩余回合',{},10,'s1',{boost:15});
 }
 if(id===308601&&stage>=4){
  const base=p(4)?200:p(1)?150:100;
  turn('升华 · 涌动电场档位',{multBonus:[.5*base,.7*base,1.2*base]},1,'incant');
 }
 if(id===307701&&stage===4){
  const r=find('尺度');r.max=55;r.stacks=Math.min(55,Math.max(1,m.conditions[r.id]?.stacks||(m.fullBuffs?55:1)));r.values={crit:3*r.stacks,cd:3*r.stacks};
 }
 if(id===308701&&stage>=3){

  turn('鲁萨尔卡 · 木灵智无阶仪式',{multBonus:p(4)?260:p(2)?230:200},1,'ult',{target:'target',special:'main'});
  if(stage>=4)turn('鼓舞之歌 · 其他友方同样持有歌曲',{crit:p(3)?40:p(1)?30:20,cd:p(3)?40:p(1)?30:20},1,'any',{target:'others',special:'excludeTarget'});
 }
 if(id===307301&&stage>=2)rows.splice(rows.indexOf(find('振奋')),1);
 if(id===307401&&stage){
  turn('回合开始 · 蘑菇易损生效',{dmg:25},1,'any',{target:'team',special:'mushroom'});
  turn('回合开始 · 蘑菇明辨生效',{cd:40},1,'any',{target:'team',special:'mushroom'});
 }
 if(id===307402&&stage){
  turn('上回合仪式 · 薪血增加',{},1,'any',{special:'bloodGain',hint:'推进回合时向薪血队增加 6 点薪血'});
  if(stage>=4)turn('上回合成熟蘑菇',{},4,'any',{special:'bloodGain',hint:'推进回合时每株增加 1 点薪血'});
 }
 if(m.id==='菲林士多'){
  turn('戏剧性时刻 · 目标异常种数',{multBonus:(p(4)?120:100)*(stage>=3?2:1)},5,'s0');
  if(stage>=3)push({name:'戏剧性时刻 · 基础强化',group:'dream',level:3,branch:id,enabled:true,boost:100,filter:'s0',stats:{}});
  cast('s0','鬼才灵感 · 重复仪式',{repeatBoost:stage>=4,note:'只计首次之后的额外释放次数'});
 }
 if(m.id==='露西')turn('本回合敌方退场',{},5,'any',{hint:'推进回合时增加数据迭代，三塑起每次获得两层',special:'fallen'});
 if(m.id==='曲娘'&&stage>=3)turn('回合末获得酒浆',{},12,'any',{special:'wine',hint:'推进回合时转为等量酣畅'});
 if(m.id==='伊索尔德')turn('回合末燃烧结算',{},1,'any',{special:'burn',hint:'推进后燃烧层数减半，向下取整'});

 // 允许玩家直接指定追击或重放的技能。重复释放不会递归触发子事件。
 if(stage&&branch.portraits){
  const mod=(name,stats,max=1,target='self',filter='any',extra={})=>push({branch:id,group:'dream',name,stats,max,target,filter,...extra});
  const drop=name=>{const i=rows.findIndex(r=>r.name===name);if(i>=0)rows.splice(i,1)};
  switch(id){
  case 306601:{
   if(stage>=3&&p(3))find('咒语附加本源').values.pureAtk=[100,150,250][m.rank-1];
   if(p(4))find('启迪').values.genesis=200;
   if(stage>=4&&p(3))find('数维的感知').hint='按 37 攻击的 24% 转赠，上限 600';
   const weakness=p(5)?100:p(2)?70:40;
   mod('弱点洞穿 · 全队易伤',{dmg:weakness},1,'team');
   mod('弱点洞穿 · 洞知额外易伤',{dmg:weakness},1,'team','insight37');
   mod('两分悖论',{},1,'team','insight37',{special:'paradox',hint:'按当次洞知伤害的 '+(p(5)?80:p(2)?60:40)+'% 附加稳态本源'});
   hit('归谬 · 洞知咒语',p(5)?1000:p(2)?900:800,99,{filter:'insight37'});
   break;
  }
  case 308101:{
   const defense=find('意愿的自由'),bonus=find('意愿的自由·目标燃烧');
   defense.values.mentalShred=defense.values.realShred=p(3)?25:15;
   bonus.values.mentalShred=5;
   if(p(3))defense.values.cd=[35,50,70][defense.rank-1];
   const fire=find('上回合保留燃烧');
   fire.values.multBonus=10*fire.stacks;
   if(stage>=2){
    drop('激昂');
    mod('短倚音或长倚音',{dmg:p(1)?25:18},1,'team');
    mod('长倚音 · 余辉点数',{dmg:p(1)?.4:.3},300,'team');
   }
   if(p(4))find('仪式 · 主目标燃烧溢出').values.incant=20*find('仪式 · 主目标燃烧溢出').stacks;
   if(stage>=3&&p(5)){
    fire.values.incant=2.5*fire.stacks;
    const tier=find('间奏曲·余辉档位');tier.values.incant=15*tier.rank;
    const glow=find('间奏曲·余辉点数');if(glow)glow.values.multBonus=3*glow.stacks;
   }
   break;
  }
  case 307002:{
   if(stage>=2){
    const n=p(2)?30:24;
    const saturn=find('土星占卜'),mars=find('火星占卜');
    saturn.excludes=mars.id;mars.excludes=saturn.id;
    if(saturn.on)mars.on=false;
    for(const [key,stat] of [['土星占卜','dmg'],['火星占卜','cd'],['盈月占卜','incant']]){
     const row=find(key);row.values[stat]=n*row.stacks;
    }
    mod('土星 · 暴击创伤',{cd:p(1)?30:18},p(1)?4:3);
    mod('火星 · 创伤加成',{dmg:p(1)?30:18},p(1)?4:3);
    if(p(3))mod('启明的一瞬 · 攻击提升',{atkPct:12},3);
   }
   if(stage>=3)mod('额外消耗岩交感能量',{},2,'self','incant',{boost:500,hint:'每层消耗 2 点'});
   if(stage>=4&&p(5)){
    const cost=find('术具耗能等级');cost.values.ult=6*cost.stacks;
   }
   break;
  }
  case 302502:{
   if(stage>=3){
    const a=find('洗洗耳朵 · 术具唤起等级'),b=find('晒晒眼睛 · 术具唤起等级');
    a.values.multBonus=a.stacks*(p(2)?112:p(1)?80:64);
    b.values.multBonus=b.stacks*(p(3)?84:p(1)?60:48);
   }
   break;
  }
  case 300701:{
   cast('s0','美德 · 回合初仪式',{automatic:true});
   if(stage>=2){
    turn('公义 · 礼仪层数',{ult:3},100,'ult');
    turn('荣耀 · 礼仪层数',{cd:3},100,'ult');
   }
   if(stage>=3){
    const a=find('仪式·敌方人数');a.special='knight';a.boost=p(3)?80:60;
    a.hint='按实际敌人数，主动释放翻倍';a.max=1;a.stacks=1;
    a.on=m.conditions[a.id]?.on??true;
   }
   if(stage>=4){
    drop('敌方每损失20%生命');
    const a=find('目标每剩余20%生命');a.values.dmg=a.values.pen=10*a.stacks;
   }
   break;
  }
  case 305301:{
   drop('乳牙收藏家·消耗五颗');
   if(stage>=2)drop('明昧');
   const cap=p(5)?5:p(2)?4:3;
   mod('坏齿',{crit:p(5)?13.5:10,cd:p(5)?13.5:10},p(2)?7:5,'team');
   const r=find('即兴咒语·前三次');
   r.name='乳牙 · 本回合消耗';r.max=5;r.stacks=Math.min(5,m.conditions[r.id]?.stacks||(m.fullBuffs?5:1));
   r.values.dmg=(p(3)?8:4)*r.stacks;r.special='teeth';r.hint='仅前 '+cap+' 次即兴攻击增伤，启示另计';
   mod('乳牙 · 追加启示',{multBonus:(p(4)?3:2)*15},5,'team','any',{special:'inspire',hint:'按消耗颗数，仅用于未计入累计启示的部分'});
   if(stage>=4)mod('神经痛',{},1,'team','any',{special:'nerve',hint:'前 '+cap+' 次即兴攻击附加 '+(p(5)?50:p(2)?40:30)+'% 稳态本源'});
   break;
  }
  }
 }

 const improv=db.chars[m.id].skills.find(s=>s.name==='即兴咒语');
 if(improv)cast(improv.id,'即兴咒语 · 随机命中',{note:'按队伍平均面板，填写实际命中总次数。已作为主出手时只填额外次数。'});
 for(const row of rows){
  if(!row.event)continue;
  const ev=row.event;
  ev.exclusive=!!ev.cast&&(['chase','mother'].includes(ev.cast)||['新巴别塔','阿尔古斯'].includes(m.id)||db.chars[m.id].skills.find(s=>s.id===ev.cast)?.name==='即兴咒语');
  if(ev.exclusive)row.hint='同名出手只按这里的总次数计算。';
  if(ev.filter==='improv'||ev.cast&&db.chars[m.id].skills.some(s=>s.id===ev.cast&&s.desc[0].includes('随机1名敌方')))ev.random='one';
  if(row.name==='勇士尘酿鹰 · 独立追击')ev.random='second';
 }
 const candidates=db.chars[m.id].skills.filter(s=>!s.ult&&s.desc.some(t=>/造成[\d.]+%的?(现实|精神)创伤/.test(t))&&!rows.some(r=>r.event?.cast===s.id));
 for(const s of candidates)cast(s.id,'额外释放 · '+s.name,{generic:true,note:'按所选阶次独立结算，不重复触发其他追击'});
}
function rankCount(skill){
 const missing=skill.desc.findIndex(t=>!t||!t.replace(/["\s]/g,''));
 return missing>0?missing:skill.desc.length;
}
const api={rankCount,migrate,printedRatio,extend,dream,dreamKey,filters};
if(typeof module!=='undefined')module.exports=api;
if(typeof window!=='undefined')window.TurnEffects=api;
})();
