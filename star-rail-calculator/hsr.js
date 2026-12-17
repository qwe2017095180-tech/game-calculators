/* 星穹铁道 · 直伤与真实伤害。数值接口统一使用百分数，20 表示 20%。 */
(function (root) {
  'use strict';
  let db;
  const num=x=>Number.isFinite(+x)?+x:0;
  const clamp=(x,min,max)=>Math.min(max,Math.max(min,num(x)));
  const round=x=>Math.round(x*1e5)/1e5;
  const fmt=x=>Number(x.toFixed(2));
  const labels={atk:'攻击力',atkPct:'攻击力',hp:'生命值',hpPct:'生命值',def:'防御力',defPct:'防御力',
    spd:'速度',spdPct:'速度',crit:'暴击率',cd:'暴击伤害',dmg:'属性增伤',be:'击破特攻',heal:'治疗量加成',
    ehr:'效果命中',er:'效果抵抗',err:'能量恢复效率',pen:'抗性穿透',shred:'减防与无视防御',vuln:'易伤',final:'独立增伤',
    truePct:'真实伤害',elation:'欢愉度',merrymake:'增笑',dot:'持续伤害增伤',dotShred:'持续伤害无视防御',dotVuln:'持续伤害易伤',dotFinal:'持续伤害独立乘区',
    breakDmg:'击破伤害提高',breakVuln:'击破易伤',wbe:'弱点击破效率',joyVuln:'欢愉易伤',
    shield:'护盾量',mitigation:'受伤降低',advance:'行动提前',
    breakShred:'击破无视防御',superShred:'超击破额外无视防御',joyShred:'欢愉无视防御',energyGain:'恢复能量',hpRecovery:'回复生命上限',skillPoint:'恢复战技点',healPool:'累计治疗量'};
  const lvTable={
    1:54,2:58,3:62,4:67.5264,5:70.5094,6:73.5228,7:76.566,8:79.6385,9:82.7395,10:85.8684,
    20:139.7703,30:231.1992,40:363.6658,50:774.9041,
    60:1640.3068,61:1752.3215,62:1861.9011,63:1969.1242,64:2074.0659,65:2176.7983,
    66:2277.3904,67:2375.9085,68:2472.416,69:2566.9739,70:2659.6406,71:2780.3044,
    72:2898.6022,73:3014.6029,74:3128.3729,75:3239.9758,76:3349.473,77:3456.9236,
    78:3562.3843,79:3665.9099,80:3767.5533
  };
  const lvKnots=Object.keys(lvTable).map(Number).sort((a,b)=>a-b);
  function levelMult(lv){
    const n=clamp(Math.round(lv),1,80);
    if(lvTable[n]!=null)return lvTable[n];
    let lo=1,hi=80;
    for(const k of lvKnots){if(k<n)lo=k;else{hi=k;break}}
    const t=(n-lo)/(hi-lo);
    return round(lvTable[lo]*(1-t)+lvTable[hi]*t);
  }
  const elemBreak={Physical:2,Fire:2,Wind:1.5,Thunder:1,Ice:1,Quantum:.5,Imaginary:.5};
  const elemBreakDot={Physical:2,Fire:1,Wind:1,Thunder:2,Ice:1,Quantum:.6,Imaginary:0};
  const baseMain={atkPct:43.2,hpPct:43.2,defPct:54};
  const main=[{...baseMain,crit:32.4,cd:64.8,heal:34.56,ehr:43.2},{...baseMain,spd:25.032},{...baseMain,dmg:38.88},{...baseMain,be:64.8,err:19.44}];
  const zero=()=>Object.fromEntries(Object.keys(labels).map(k=>[k,0]));
  const propKey={HPAddedRatio:'hpPct',DefenceAddedRatio:'defPct',AttackAddedRatio:'atkPct',
    CriticalChanceBase:'crit',CriticalDamageBase:'cd',StatusProbabilityBase:'ehr',StatusResistanceBase:'er',
    BreakDamageAddedRatioBase:'be',HealRatioBase:'heal',SPRatioBase:'err',SpeedAddedRatio:'spdPct',
    ElationDamageAddedRatioBase:'elation',SpeedDelta:'spd',AttackDelta:'atk',DefenceDelta:'def',HPDelta:'hp',AllDamageTypeAddedRatio:'dmg'};
  const isFlat=k=>['atk','hp','def','spd','energyGain','skillPoint','healPool'].includes(k);
  function add(stats,changes){
    for(const [key,v] of Object.entries(changes||{})){
      if(!Object.hasOwn(labels,key)) continue;
      stats[key]=key==='final'||key==='dotFinal'?round((1+stats[key]/100)*(100+num(v))-100):round(stats[key]+num(v));
    }
  }
  function applyProps(stats,arr,element){
    for(const p of arr||[]){
      const key=p.type===element+'AddedRatio'?'dmg':propKey[p.type];
      if(key)add(stats,{[key]:num(p.value)*(isFlat(key)?1:100)});
    }
  }
  function promotion(level){
    return [20,30,40,50,60,70].filter(n=>level>=n).length;
  }
  function growth(entity,level,key){
    const values=entity?.values||[], val=values[Math.min(values.length-1,promotion(level))]?.[key];
    return val?num(val.base)+num(val.step)*(level-1):0;
  }
  const getChar=m=>db.chars[m.id];
  const getCone=m=>db.cones[m.cone];
  function limit(m,s){
    return Math.max(1,Math.min(s.level_cap||(s.type==='Normal'?6:10),num(s.max_level)||s.params?.length||1));
  }
  function level(m,s){
    if(!s)return 1;
    const ranks=getChar(m)?.ranks||[];
    let n=Math.trunc(clamp(m.levels?.[s.id]??limit(m,s),1,limit(m,s)));
    for(const rank of ranks){
      if(rank.rank>num(m.eidolon))continue;
      const up=rank.level_up_skills?.find(p=>String(p.id)===String(s.id));
      if(up)n+=num(up.num);
    }
    return Math.min(n,s.params?.length||num(s.max_level)||1);
  }
  const params=(m,s)=>s?.params?.[level(m,s)-1]||[];
  function desc(raw,p){
    return String(raw||'').replace(/#(\d+)\[(?:i|f(\d+)?)\](%?)/g,(match,k,d,pct)=>{
      const n=p[k-1]; if(n==null)return match;
      return (+((num(n)*(pct?100:1)).toFixed(num(d))))+pct;
    });
  }
  const getSkill=(m,type)=>getChar(m).skills.find(s=>s.type===type);
  function getBase(m){
    const stats=zero(),ch=getChar(m),lc=getCone(m),lv=clamp(m.level,1,80),lvW=clamp(m.coneLevel,1,80);
    const base={};
    for(const k of ['atk','hp','def','spd'])base[k]=growth(ch,lv,k)+growth(lc,lvW,k);
    stats.crit=100*growth(ch,lv,'crit_rate');
    stats.cd=100*growth(ch,lv,'crit_dmg');
    for(const t of ch.traces||[])if(num(t.promotion)<=promotion(lv)&&num(t.level)<=lv)applyProps(stats,t.properties,ch.element);
    if(lc&&lc.path===ch.path){const props=lc.properties?.[clamp(m.rank,1,5)-1]; applyProps(stats,props,ch.element); base.spd+=num(props?.find(p=>p.type==='BaseSpeed')?.value)}
    // 散搭两组不同的二件套时，各自只读取第一行常驻属性。
    const split=m.set2&&m.set2!==m.set;
    for(const id of (split?[m.set,m.set2,m.planar]:[m.set,m.planar])){
      const props=db.sets[id]?.properties||[];
      // 数据库未写入 properties 的常驻及入场数值，仅供面板查看。
      if(id==='106')add(stats,{mitigation:8});
      if(id==='128')add(stats,{shield:split?10:22});
      if(!split){
        if(id==='101')add(stats,{skillPoint:1});
        if(id==='103')add(stats,{shield:20});
        if(id==='129')add(stats,{joyShred:10});
      }
      for(const ps of (split&&id!==m.planar?props.slice(0,1):props))applyProps(stats,ps,ch.element);
    }
    add(stats,{hp:705.6,atk:352.8});
    (m.main||[]).forEach((k,i)=>add(stats,{[k]:main[i]?.[k]}));
    add(stats,m.sub);
    add(stats,m.personal);
    return {stats,base};
  }
  function panel(m,changes={}){
    const {stats,base}=getBase(m);
    add(stats,changes);
    return finish(stats,base);
  }
  function finish(stats,base){
    const out={...stats};
    for(const key of ['atk','def','hp','spd'])out[key]=Math.max(0,round(base[key]*(1+stats[key+'Pct']/100)+stats[key]));
    return out;
  }

  // 解析直伤、欢愉伤害、持续伤害与弱点击破选项。
  function options(m){
    const out=[],ch=getChar(m);
    for(const s of ch.skills){
      const p=params(m,s);
      if(!p.length||!s.desc||['MazeNormal','Maze'].includes(s.type)||s.type==='Assist'&&String(s.id)!=='151022')continue;
      const raw=s.desc, id=String(s.id);
      if(['1141521','122402','131402','150129','151204','120202','120204','800103','800203','122008','122009','1140712','122014','130814','130815','130816','130817'].includes(id))continue;
      const isElationSkill=s.type==='ElationDamage'||(ch.path==='Elation'&&/欢愉伤害/.test(raw)&&!/攻击力|生命上限|防御力/.test(raw.split(/[，。；\n]/).filter(g=>/属性伤害/.test(g)).join('')));
      if(isElationSkill){
        const em=[...raw.matchAll(/#(\d+)\[[if]\d*\]%的[^\s，。；]*?欢愉伤害/g)].map(a=>num(p[a[1]-1])).filter(v=>v>0&&v<100);
        let mult=em[0]||0,adj=0,far=0,random=0,info='';
        const aoe=s.effect==='AoEAttack'||/对敌方全体造成/.test(raw);
        const blast=s.effect==='Blast'||/相邻目标/.test(raw);
        if(blast)adj=em[1]||mult;
        else if(aoe)far=adj=mult;
        if(/由敌方全体均分/.test(raw)&&em.length===1){random=mult;mult=adj=far=0}
        switch(id){
          case '150120':{
            const hits=num(p[2]);
            mult=adj=far=num(p[1]);random=hits*num(p[0]);
            info='欢愉技：全体 '+fmt(p[1]*100)+'% + '+hits+' 段随机 '+fmt(p[0]*100)+'%'+(m.eidolon>=6?'（6 魂随笑点追加至多 40 段）':'')+'。';break;
          }
          case '150220':{
            const s6=m.eidolon>=6?2:1;
            mult=adj=far=num(p[1])*s6;random=num(p[4])*num(p[5])*s6;
            info='欢愉技：全体 + 5 次随机物理欢愉伤害'+(m.eidolon>=6?'（含 6 魂倍率翻倍）':'')+'。';break;
          }
          case '150520':mult=adj=far=num(p[1]);info='欢愉技：敌方全体物理欢愉伤害。';break;
          case '150621':mult=adj=far=0;random=num(p[1])*num(p[0]);info='强化欢愉技：6 次随机单体虚数欢愉伤害'+(m.eidolon>=4?'（含 4 魂额外 5 倍笑点）':'')+'。';break;
          case '151101':mult=num(p[0]);adj=far=0;break;
          case '151102':mult=adj=far=num(p[1]);info='战技追加攻击全体量子欢愉伤害。';break;
          case '151103':mult=adj=far=num(p[1]);random=num(p[2])*num(p[3]);info='终结技：全体 + 5 次随机量子欢愉伤害。';break;
          case '151120':mult=adj=far=num(p[0]);info='欢愉技：全体量子欢愉伤害（含阿哈时刻 20%/4 魂 25% 均分真伤）。';break;
          case '151320':mult=adj=far=num(p[0]);random=num(p[1])*num(p[2]);info='欢愉技：全体 60% + 10 次随机 18% 量子欢愉伤害。';break;
          case '151321':mult=adj=far=num(p[0]);random=num(p[2])*num(p[3]);info='强化欢愉技：全体 60% + 10 次随机 18% + 消耗【热意】额外弹射（可在增益调热意层数）。';break;
          case '800920':case '801020':mult=adj=far=0;random=num(p[0])*num(p[1])+num(p[2]);info='8 次随机单体 + 全体均分雷属性欢愉伤害。';break;
        }
        if(mult>0||random>0){
          const eTough=id==='151101'||id==='151102'?10:id==='151103'?20:20;
          out.push({id,type:s.type==='ElationDamage'?'欢愉技':(s.type_text||s.type),kind:s.type,dmgType:'elation',name:s.name,
            level:level(m,s),max:limit(m,s),stat:'elation',
            mult:round(mult*100),adj:round(adj*100),far:round(far*100),random:round(random*100),
            toughMain:eTough,toughAdj:aoe?eTough:0,toughFar:aoe?eTough:0,toughRandom:0,desc:desc(raw,p),info,manual:false});
        }
        continue;
      }
      const matches=[];
      for(const segment of raw.split(/[，。；\n]/)){
        if(!/造成|受到|伤害/.test(segment)||!/伤害/.test(segment))continue;
        if(/持续伤害|击破伤害|真实伤害|承受伤害|欢愉伤害/.test(segment)&&!segment.includes('属性伤害'))continue;
        const parts=segment.matchAll(/#(\d+)\[[if]\d*\]%[）)]?(攻击力|生命上限|防御力)|(攻击力|生命上限|防御力)(?:的)?#(\d+)\[[if]\d*\]%/g);
        for(const a of parts){
          const value=num(p[(a[1]||a[4])-1]);
          if(value<=0||value>100)continue;
          if(/(提供|抵消|吸收|护盾|恢复|回复|提高|降低|消耗)[^伤害]{0,24}$/.test(segment.slice(0,a.index))&&!/造成|伤害/.test(segment.slice(0,a.index)))continue;
          matches.push({stat:({'攻击力':'atk','生命上限':'hp','防御力':'def'})[a[2]||a[3]],mult:value});
        }
      }
      let stat=matches[0]?.stat||'atk', mult=matches[0]?.mult||0, adj=0, far=0, random=0, info='';
      const aoe=s.effect==='AoEAttack'||/对敌方全体造成/.test(raw);
      const blast=s.effect==='Blast'||/相邻目标/.test(raw);
      if(blast)adj=matches[1]?.mult||mult;
      else if(aoe)far=adj=mult;
      if(/由敌方全体均分/.test(raw)){random=mult;mult=adj=far=0}
      switch(id){
        case '100303':if(m.eidolon>=6)random=2*.4*p[0];break;
        case '110301':if(m.eidolon>=1)adj=.6*p[0];break;
        case '110304':adj=far=mult;info='按敌方全体都处于触电状态。';break;
        case '122204':mult=adj=far=p[1];random=num(p[7])+(m.eidolon>=6?2:0);info='浮元全体攻击 + 额外随机单体'+(m.eidolon>=6?' + 6 魂 4 次弹射':'')+'。';break;
        case '150103':stat='atk';mult=adj=far=p[1];info='终结技基础倍率另叠加 0.6 × 实时欢愉度及天赋全体欢愉伤害。';break;
        case '150108':stat='atk';mult=p[0];adj=p[1];info='强化普攻（可在增益调整【互动陷阱】叠加次数及天赋欢愉伤害）。';break;
        case '800303':case '800403':stat='atk';mult=adj=far=p[0];info='基础伤害另含 '+fmt(p[1]*100)+'% 防御力。';break;
        case '140208':mult=p[0]+p[2];adj=p[1]+p[3];info='阿格莱雅与衣匠按相同攻击力计算。';break;
        case '140603':mult=p[0]+p[3];adj=p[3];break;
        case '141508':mult=p[0]+p[2];adj=far=p[0];break;
        case '141303':mult=adj=far=p[0]*params(m,getSkill(m,'Talent'))[4];info='按长夜月的 50% 生命上限折算忆灵。';break;
        case '1141301':mult=p[0]*params(m,getSkill(m,'Talent'))[4];info='按 0 点忆质及长夜月的 50% 生命折算。';break;
        case '1141307':{
          const ratio=params(m,getSkill(m,'Talent'))[4];
          mult=p[0]*p[2]*ratio;adj=far=p[1]*p[2]*ratio;info='按 16 点忆质及长夜月的 50% 生命折算。';break;
        }
        case '800708':case '800808':mult=adj=far=p[0]+p[1];info='开拓者与迷迷按相同攻击力估算。';break;
        case '1800701':case '1800801':mult=adj=far=p[2];random=p[0]*p[1];break;
        case '150503':case '150702':random=p[1]*p[2];break;
        case '150803':mult=p[0];adj=far=p[1];break;
        case '150805':case '150905':info='仅计本角色造成的连携伤害。';break;
        case '150809':mult=adj=far=p[0];info='强化战技：全体 90% + 消耗【宝石能量】弹射（可在增益调整宝石能量档位）。';break;
        case '150403':info='终结技直伤 400%；强化天赋追击可在「宿怨，切齿奉还」中切换档位。';break;
        case '1151201':mult=adj=far=p[1]*params(m,getSkill(m,'Talent'))[0]*(m.eidolon>=6?2:1);info='按一名乐手及知更鸟 70% 生命上限折算'+(m.eidolon>=6?'（已计 6 魂翻倍）':'')+'。';break;
        case '110903':adj=far=0;break;
        case '130803':
          mult=p[5]; far=adj=p[6]; random=m.level>=70?1.5:0;
          info='按三次啼泽雨斩各消去 3 层集真赤，集中攻击同一主目标。'; break;
        case '122003': mult=p[3]; info='六次攻击均选取符合韧性状态的招式，计入最后一击。';break;
        case '122004': if(m.eidolon>=6)mult+=1.4; break;
        case '122002': info='仅计战技本体，天赋追加攻击可单独选择。'; break;
        case '130903': mult=p[3]; info='协奏触发一次附加伤害，按技能指定双暴计算。';break;
        case '111108': mult=p[0]*(promotion(m.level)>=6?4.5:3)+p[1];info='强化普攻直冲碎天拳'+(promotion(m.level)>=6?'（行迹粉碎斗志期望 4.5 段）':'')+'，并引爆裂伤。';break;
        case '122408': mult=p[0]*p[3];info='按初始段数计算，不含随机和终结技追加段数。';break;
        case '111202': case '111204': mult=id==='111202'?p[0]:p[1];break;
        case '122304': mult=p[2]+(m.eidolon>=6?.25:0);info='天赋追加攻击'+(m.eidolon>=6?'（含 6 魂 +25%）':'')+'（队友攻击猎物另触发 '+fmt(p[0]*100)+'% 雷伤）。';break;
        case '130404': random=p[2]*(p[1]+(m.eidolon>=4?3:0));mult=0;stat='def'; break;
        case '130214': random=p[1]*p[2];break;
        case '101403': random=p[1]*p[2];break;
        case '150902': if(m.eidolon>=2){mult+=1;adj+=.5;info='含 2 魂主目标 +100% / 相邻 +50%。'}break;
        case '150903': random=p[2]*(p[1]+(m.eidolon>=6?.8:0));if(m.eidolon>=6)info='含 6 魂弹射每段 +80%。';break;
        case '121404': random=3*p[1];mult=0;break;
        case '122103': {
          const hits=p[3]+(m.eidolon>=1?3:0);
          mult=p[0];adj=p[5];random=hits*p[6];info='按勘破•灭计入 '+hits+' 段弹射'+(m.eidolon>=1?'（含 1 魂 +3 段）':'')+'。';break;
        }
        case '1120503': mult=p[0]+p[4]*p[6]+(m.eidolon>=1?1.35:0);adj=p[2]+p[5]*p[6];info='累计已损失生命值取上限'+(m.eidolon>=1?'（含 1 魂主目标 +135%）':'')+'。';break;
        case '1120504': if(m.eidolon>=6){mult+=.5;adj+=.5;far+=.5;info='含 6 魂天赋追击额外 +50% 生命上限。'}break;
        case '1120508': if(m.eidolon>=1){mult+=1.35;info='含 1 魂满累计失血主目标 +135% 生命上限。'}break;
        case '140411': if(m.eidolon>=1){mult+=.3;adj=far=mult;info='含 1 魂主目标 +30% 且改为敌方全体等额伤害。'}break;
        case '131718': mult=2*p[0]+p[2];adj=2*p[1]+p[2];far=p[2];break;
        case '140102': case '140109': {
          const end=num(p[2]);mult=3*p[0]+end;adj=2*p[0]+end;far=p[0]+end;
          if(end)info='按三段扩散、一次群攻、主目标 42 层解读计算。';
          break;
        }
        case '140709':mult=adj=far=p[1]+p[2];stat='hp';info='遐蝶（'+fmt(p[1]*100)+'%）与死龙（'+fmt(p[2]*100)+'%）连携攻击。';break;
        case '1140702':{
          const extra=m.eidolon>=2?4:2;
          mult=adj=far=p[1]+p[2]+extra*p[3];stat='hp';
          info='按死龙连续喷吐 '+(extra+2)+' 次（'+(m.eidolon>=2?'含 2 魂 2 层炽意':'满血 4 口')+'）累计倍率估算，不含末尾自动触发的「灼掠幽墟的晦翼」。';
          break;
        }
        case '1140706':{
          const hits=p[1]+(m.eidolon>=6?3:0);
          random=p[0]*hits;mult=0;stat='hp';
          info='死龙消失自爆，共 '+hits+' 次弹射'+(m.eidolon>=6?'（含 6 魂额外 3 次）':'')+'。';
          break;
        }
        case '1140901':
          stat='healPool';mult=adj=far=p[0];
          info='按累计治疗数值结算（未手填时按风堇单轮终结技+战技满奶全队估算，可在「增益效果」填入实战累计治疗量）。';
          break;
        case '140809': random=p[2]*p[3];info='强化战技反击（可在增益调整【弑魂之炽】层数，4 魂默认额外 +4 层）。';break;
        case '151003':{
          const t3=promotion(m.level)>=6,e6=m.eidolon>=6;
          const pulses=t3?3:2,energy=t3?(e6?15:9):6;
          mult=adj=far=6*p[0]+pulses*p[2]+(t3&&e6?3.2:0);
          random=energy*(p[4]+(t3?.3:0))+p[5]*p[6];
          info=t3?(e6?'按 6 次超频粒子光束、15 点源能（2 次满 6 点 + 1 次 3 点轨道歼灭脉冲，含 6 魂追加全体伤害）及最后一击计算。':'按 6 次超频粒子光束、9 点源能（3 次满 3 点轨道歼灭脉冲，含行迹倍率提高）及最后一击计算。'):'按 6 次超频粒子光束、6 点源能（2 次轨道歼灭脉冲）及最后一击计算。';
          break;
        }
        case '151009':{
          const t3=promotion(m.level)>=6,e6=m.eidolon>=6,spend=e6?6:3;
          mult=adj=far=p[0]+(e6?1.6:0);
          random=spend*(p[2]+(t3?.3:0));
          info='按消耗 '+spend+' 点源能发动一次轨道歼灭脉冲'+(t3?'（含行迹随机单体倍率提高）':'')+(e6?'及 6 魂全体火伤':'')+'计算。';
          break;
        }
        case '151022':{
          const hits=p[4]+(m.eidolon>=1?1:0);
          mult=adj=far=p[3];random=hits*p[5];
          info='按姬子•启行自身施放计算（视为战技'+(m.eidolon>=1?'，含 1 魂额外 1 次随机伤害':'')+'）；队友呼唤时倍率为全体 '+fmt(p[0]*100)+'% + 弹射 '+fmt(p[1]*p[2]*100)+'%。';
          break;
        }
        case '1131009':mult=p[0];adj=p[1];info='计入击破特攻转化的技能倍率，仅计算直伤部分。'; break;
        case '120404': mult=p[1]*p[5];adj=mult*(p[4]+(m.eidolon>=1?.25:0));info='神君按 10 段均命中主目标计算'+(m.eidolon>=1?'（含 1 魂相邻 50%）':'')+'。';break;
        case '131203': mult=p[1]+(m.eidolon>=4?.06:0);random=9*mult;info='可在「增益效果」调整终结技攻击段数（默认 10 段，1 魂随敌方人数额外增加段数）。';break;
        case '110802':random=(p[0]+(m.eidolon>=1?1:0))*p[1];break;
        case '1141526':{
          const hits=num(p[1])+(m.eidolon>=1?12:0);
          mult=adj=far=0;random=hits*num(p[0]);
          info='献予「真我」之诗：额外弹射 '+hits+' 次'+(m.eidolon>=1?'（含 1 魂 +12 次）':'')+(m.eidolon>=4?'，4 魂可在增益调增伤层数':'')+'。';break;
        }
        case '141203':if(m.eidolon>=4){mult+=2.4;adj+=2.4;far+=2.4;info='含 4 魂终结技倍率 +240%。'}break;
        case '141204':mult=num(p[2])+(m.eidolon>=6?3:0);info='【军功】目标攻击触发风属性附加伤害'+(m.eidolon>=6?'（含 6 魂 +300%）':'')+'。';break;
        case '150714':if(m.eidolon>=6){mult*=1.5;adj*=1.5;far*=1.5;info='含 6 魂倍率提高至 150%。'}break;
        case '1100402':
          random=4*p[0];
          info='战技 1 次主目标 + 4 次弹射（天赋/行迹「审判」/1 魂附加伤可在增益开关）。';
          break;
        case '100902': case '800502': case '800602':
          random=(4+(m.eidolon>=1&&id==='100902'?1:0)+(m.eidolon>=6&&id.startsWith('8')?2:0))*p[0];
          break;
        case '140502':random=p[1]*p[0];break;
        case '132104':random=p[0]*(p[1]+(m.eidolon>=4?5:0));mult=0;info='天赋追击 '+(p[1]+(m.eidolon>=4?5:0))+' 次随机单体，每段自带 200%/250% 超击破。';break;
        case '150608':random=p[0]+p[3];mult=adj=far=0;info='持有【好活当赏】时全额转为虚数欢愉伤害并附带 3 次【头号补给盲盒】。';break;
        default:
          if(!matches.length)continue;
          if(s.effect==='Bounce'||/额外造成|每段攻击|附加伤害|伤害倍率提高/.test(raw))info='仅计基础直伤，特殊段数或附加伤害可手动修正。';
      }
      if(!(mult>0||random>0))continue;
      // 削韧值（v2.3+ 标准单位：普攻 10、单体/扩散战技 20/10、群攻终结技 20、单体终结技 30）
      let toughMain=s.type==='Normal'?10:s.type==='BPSkill'?(aoe?15:20):s.type==='Ultra'?(aoe||blast?20:30):10;
      let toughAdj=blast?10:aoe?toughMain:0, toughFar=aoe?toughMain:0, toughRandom=0;
      if(random>0&&mult===0){toughMain=0;toughAdj=0;toughFar=0;toughRandom=s.type==='Ultra'?30:20}
      switch(id){
        case '100902':toughMain=10;toughAdj=0;toughFar=0;toughRandom=(4+(m.eidolon>=1?1:0))*5;break;
        case '110304':case '110904':case '140204':case '1100404':case '120704':case '141204':toughMain=0;toughAdj=0;toughFar=0;break;
        case '1141526':toughMain=0;toughAdj=0;toughFar=0;toughRandom=(3+(m.eidolon>=1?12:0))*5;break;
        case '130404':toughMain=0;toughAdj=0;toughFar=0;toughRandom=round((7+(m.eidolon>=4?3:0))*10/3);break;
        case '110802':toughMain=10;toughAdj=0;toughFar=0;toughRandom=(4+(m.eidolon>=1?1:0))*5;break;
        case '110903':toughMain=30;toughAdj=0;toughFar=0;break;
        case '111108':toughMain=20;toughAdj=0;toughFar=0;break;
        case '141002':toughMain=10;toughAdj=10;toughFar=10;break;
        case '1131008':toughMain=15;toughAdj=0;toughFar=0;break;
        case '1131009':toughMain=30;toughAdj=15;toughFar=0;break;
        case '131508':toughMain=20;toughAdj=0;toughFar=0;break;
        case '131503':toughMain=30;toughAdj=0;toughFar=0;break;
        case '131718':toughMain=(m.eidolon>=2?30:20)+5;toughAdj=10+5;toughFar=5;break;
        case '132102':toughMain=10;toughAdj=10;toughFar=0;break;
        case '132103':toughMain=20;toughAdj=20;toughFar=20;break;
        case '132104':toughMain=0;toughAdj=0;toughFar=0;toughRandom=(5+(m.eidolon>=4?5:0))*3;break;
        case '122503':toughMain=20;toughAdj=20;toughFar=20;break;
        case '122508':toughMain=10;toughAdj=5;toughFar=0;break;
        case '800502':case '800602':toughMain=promotion(m.level)>=4?20:10;toughAdj=0;toughFar=0;toughRandom=(4+(m.eidolon>=6?2:0))*5;break;
        case '122202':toughMain=10;toughAdj=10;toughFar=10;break;
        case '122203':toughMain=20;toughAdj=20;toughFar=20;break;
        case '122204':toughMain=10;toughAdj=10;toughFar=10;toughRandom=10+(m.eidolon>=6?20:0);break;
        case '130108':toughMain=30;toughAdj=0;toughFar=0;break;
        case '130103':toughMain=20;toughAdj=20;toughFar=20;break;
        case '121403':toughMain=40;toughAdj=0;toughFar=0;break;
        case '121404':toughMain=0;toughAdj=0;toughFar=0;toughRandom=15;break;
        case '120602':toughMain=20;toughAdj=0;toughFar=0;break;
        case '120603':toughMain=30;toughAdj=0;toughFar=0;break;
        case '122408':toughMain=15;toughAdj=0;toughFar=0;break;
        case '150108':toughMain=20;toughAdj=10;toughFar=0;break;
        case '150201':toughMain=10;toughAdj=5;toughFar=0;break;
        case '150602':toughMain=10;toughAdj=10;toughFar=10;break;
        case '150608':toughMain=0;toughAdj=0;toughFar=0;toughRandom=30;break;
        case '1140706':toughMain=0;toughAdj=0;toughFar=0;toughRandom=(6+(m.eidolon>=6?3:0))*5;break;
        case '101403':toughMain=20;toughAdj=20;toughFar=20;toughRandom=20;break;
        case '120404':toughMain=50;toughAdj=0;toughFar=0;break;
        case '122003':toughMain=30;toughAdj=0;toughFar=0;break;
        case '122004':toughMain=5;toughAdj=0;toughFar=0;break;
        case '122103':toughMain=20;toughAdj=10;toughFar=0;toughRandom=(6+(m.eidolon>=1?3:0))*5;break;
        case '130214':toughMain=20;toughAdj=20;toughFar=20;toughRandom=30;break;
        case '131203':toughMain=10;toughAdj=0;toughFar=0;toughRandom=45;break;
        case '150903':toughMain=20;toughAdj=20;toughFar=20;toughRandom=50;break;
        case '140809':toughMain=10;toughAdj=10;toughFar=10;toughRandom=20;break;
        case '140811':toughMain=0;toughAdj=0;toughFar=0;toughRandom=30;break;
        case '121312':toughMain=40;toughAdj=20;toughFar=0;break;
        case '121310':toughMain=30;toughAdj=10;toughFar=0;break;
        case '121308':toughMain=20;toughAdj=0;toughFar=0;break;
      }
      out.push({id,type:s.type_text||s.type,kind:s.type,dmgType:'direct',name:s.name,level:level(m,s),max:limit(m,s),stat,
        mult:round(mult*100),adj:round(adj*100),far:round(far*100),random:round(random*100),
        toughMain,toughAdj,toughFar,toughRandom,desc:desc(raw,p),info,manual:false});
    }
    // 专属持续伤害（DoT）与特殊附加技能独立结算条目。
    const cid=String(ch.id);
    const addDot=(id,name,sType,mult,adj,far,info,stat='atk')=>{
      const s=ch.skills.find(x=>String(x.id)===sType)||getSkill(m,sType);
      out.push({id,type:'持续伤害',kind:'DoT',dmgType:'dot',name,level:s?level(m,s):1,max:s?limit(m,s):1,stat,
        mult:round(mult*100),adj:round(adj*100),far:round(far*100),random:0,
        toughMain:0,toughAdj:0,toughFar:0,toughRandom:0,desc:s?desc(s.desc,params(m,s)):info,info,manual:false});
    };
    if(cid==='1005'){const u=params(m,getSkill(m,'Ultra'));const r=num(u[3])+(m.eidolon>=6?1.56:0);addDot('1005-dot','触电（每跳）','Ultra',r,r,r,'卡芙卡终结技/天赋触电每跳持续伤害'+(m.eidolon>=6?'（含 6 魂 +156%）':'')+'。')}
    else if(cid==='1307'){const t=params(m,getSkill(m,'Talent'));const defN=m.eidolon>=2?30:7;addDot('1307-dot','奥迹（每跳）','Talent',num(t[0])+defN*num(t[2]),num(t[4]),0,'可在「增益效果」调整奥迹层数（1~50 层，2 魂默认 30 层，6 魂最高 80 层），主目标结算奥迹、相邻目标结算扩散风化。')}
    else if(cid==='1410'){const t=params(m,getSkill(m,'Talent')),u=params(m,getSkill(m,'Ultra'));const per=num(u[3])+(m.eidolon>=6?.2:0),hits=m.eidolon>=6?12:8,dots=m.eidolon>=1?8:4;const tot=dots*num(t[1])+hits*per;addDot('1410-dot','结界+天赋 DoT（单轮）','Ultra',tot,tot,tot,'含 '+dots+' 层天赋持续伤害 + 结界物理持续伤害（可在「增益效果」调整结界触发次数）。')}
    else if(cid==='1218'){const t=params(m,getSkill(m,'Talent'));const r=num(t[5])+(m.eidolon>=2?3:0);addDot('1218-dot','烬煨灼烧（每跳）','Talent',r,r,r,'椒丘天赋「烬煨」每跳火属性持续伤害'+(m.eidolon>=2?'（含 2 魂 +300%）':'')+'。')}
    else if(cid==='1108'){const t=params(m,getSkill(m,'Talent'));const r=5*(num(t[1])+(m.eidolon>=6?.15:0));addDot('1108-dot','风化 · 满层（每跳）','Talent',r,r,r,'桑博天赋满 5 层风化每跳伤害'+(m.eidolon>=6?'（含 6 魂每层 +15%）':'')+'。')}
    else if(cid==='1210'){const b=params(m,getSkill(m,'BPSkill'));const r=num(b[3])+(m.eidolon>=2?.4:0);addDot('1210-dot','灼烧（每跳）','BPSkill',r,r,0,'桂乃芬战技灼烧每跳伤害'+(m.eidolon>=2?'（含 2 魂 +40%）':'')+'。')}
    else if(cid==='1111'){const b=params(m,getSkill(m,'BPSkill'));addDot('1111-dot','裂伤（攻击力上限）','BPSkill',num(b[3]),0,0,'卢卡战技裂伤按攻击力上限 '+fmt(num(b[3])*100)+'% 估算（对高血首领通常触顶）。')}
    else if(cid==='1103'){const b=params(m,getSkill(m,'BPSkill'));const r=num(b[4]);addDot('1103-dot','触电（每跳）','BPSkill',r,r,m.eidolon>=4?r:0,'希露瓦战技触电每跳伤害。')}
    else if(cid==='1109'){const b=params(m,getSkill(m,'BPSkill'));const r=num(b[3]);addDot('1109-dot','灼烧（每跳）','BPSkill',r,m.eidolon>=4?r:0,0,'虎克战技灼烧每跳伤害。')}
    else if(cid==='1003'&&promotion(m.level)>=2){addDot('1003-dot','灼烧（每跳）','100304',.3,.3,.3,'姬子行迹「星火」灼烧每跳 30% 攻击力。')}
    else if(cid==='1009'&&promotion(m.level)>=2){addDot('1009-dot','灼烧（每跳）','Normal',.5*num(params(m,getSkill(m,'Normal'))[0]),0,0,'艾丝妲行迹「火花」普攻灼烧每跳。')}
    if(cid==='1303'){
      const t=params(m,getSkill(m,'Talent')),u=params(m,getSkill(m,'Ultra'));
      const tm=round((num(t[1])+(m.eidolon>=6?2:0))*100), um=round(num(u[4])*100);
      out.push({id:'1303-talent',type:'击破追伤',kind:'Talent',dmgType:'break',name:'分型的螺旋 · 冰击破',level:level(m,getSkill(m,'Talent')),max:limit(m,getSkill(m,'Talent')),stat:'be',mult:tm,adj:0,far:0,random:0,toughMain:0,toughAdj:0,toughFar:0,toughRandom:0,desc:'我方击破弱点时阮•梅额外造成冰属性击破伤害。',info:'天赋附加 '+fmt(tm)+'% 冰属性击破伤害'+(m.eidolon>=6?'（含 6 魂 +200%）':'')+'。',manual:false});
      out.push({id:'1303-ult',type:'击破追伤',kind:'Ultra',dmgType:'break',name:'残梅绽 · 冰击破',level:level(m,getSkill(m,'Ultra')),max:limit(m,getSkill(m,'Ultra')),stat:'be',mult:um,adj:0,far:0,random:0,toughMain:0,toughAdj:0,toughFar:0,toughRandom:0,desc:'敌方尝试恢复韧性时触发残梅绽冰属性击破伤害。',info:'终结技残梅绽附加 '+fmt(um)+'% 冰属性击破伤害。',manual:false});
    }
    if(cid==='1224'&&m.eidolon>=2){
      out.push({id:'1224-e2',type:'追加攻击',kind:'Talent',dmgType:'direct',name:'2 魂 · 白刃耀雪舞骇浪',level:1,max:1,stat:'atk',mult:60,adj:0,far:0,random:0,toughMain:10,toughAdj:0,toughFar:0,toughRandom:0,desc:'【师父】普攻或战技后发动追加攻击，造成 60% 攻击力虚数伤害。',info:'2 魂追加攻击（每回合最多触发 1 次）。',manual:false});
    }
    if(cid==='1101'&&m.eidolon>=4){
      const n1101=params(m,getSkill(m,'Normal'));
      out.push({id:'1101-e4',type:'追加攻击',kind:'Talent',dmgType:'direct',name:'4 魂 · 攻其不备',level:level(m,getSkill(m,'Normal')),max:limit(m,getSkill(m,'Normal')),stat:'atk',mult:round(num(n1101[0])*80),adj:0,far:0,random:0,toughMain:10,toughAdj:0,toughFar:0,toughRandom:0,desc:'我方其他角色对风弱点目标普攻后发动追加攻击，造成普攻倍率 80% 的风属性伤害。',info:'4 魂追加攻击（每回合 1 次，不触发行迹「号令」普攻必暴）。',manual:false});
    }
    if(cid==='1403'){
      const u1403=params(m,getSkill(m,'Ultra'));
      out.push({id:'1403-zone',type:'结界附加',kind:'Ultra',dmgType:'direct',name:'猜猜这里住着谁 · 结界附加伤',level:level(m,getSkill(m,'Ultra')),max:limit(m,getSkill(m,'Ultra')),stat:'hp',mult:round(num(u1403[2])*100),adj:0,far:0,random:0,toughMain:0,toughAdj:0,toughFar:0,toughRandom:0,desc:'我方攻击每命中 1 名敌人，对受击者中生命最高者触发 1 次量子附加伤害（2 魂额外 +1 次且伤害为原伤害 120%）。',info:'按全队群体命中当前全部敌方目标估算单次集中触发总倍率（含 2 魂及昔涟「门径之诗」额外次数）。',manual:false});
    }
    if(cid==='1406'&&m.eidolon>=4){
      out.push({id:'1406-e4',type:'附加伤害',kind:'Talent',dmgType:'direct',name:'4 魂 · 东窗事发一溜烟',level:1,max:1,stat:'atk',mult:50,adj:0,far:0,random:0,toughMain:0,toughAdj:0,toughFar:0,toughRandom:0,desc:'【老主顾】受到我方目标攻击后，赛飞儿对其造成 50% 攻击力的量子属性附加伤害。',info:'4 魂单次触发量子附加伤害。',manual:false});
    }
    if(cid==='1414'){
      const u1414=params(m,getSkill(m,'Ultra'));
      const dm=round(num(u1414[1])*100);
      out.push({id:'1414-dragon',type:'追加攻击',kind:'Talent',dmgType:'direct',name:'强化【龙灵】· 追加攻击',level:level(m,getSkill(m,'Ultra')),max:limit(m,getSkill(m,'Ultra')),stat:'atk',mult:dm,adj:dm,far:dm,random:0,toughMain:10,toughAdj:10,toughFar:10,toughRandom:0,desc:'强化【龙灵】行动发动群体物理追加攻击（【同袍】附带的对应属性附加伤害可在【同袍】视角开启增益结算）。',info:'仅计丹恒•腾荒自身物理群攻部分（削韧 10）；【同袍】附带群体 80%/2 魂 160% 及行迹单体 40%/80% 可在主 C 增益中开启。',manual:false});
    }
    if(cid==='1201'&&m.eidolon>=4){
      const enh=params(m,ch.skills.find(z=>z.id==='120108'));
      out.push({id:'1201-e4',type:'追加攻击',kind:'Talent',dmgType:'direct',name:'4 魂 · 不求人（强普追击）',level:level(m,ch.skills.find(z=>z.id==='120108')),max:limit(m,ch.skills.find(z=>z.id==='120108')),stat:'atk',mult:round(num(enh[0])*100),adj:round(num(enh[1])*100),far:0,random:0,toughMain:20,toughAdj:10,toughFar:0,toughRandom:0,desc:'触发【不求人】后施放强化普攻立即追加 1 次同倍率量子追加攻击。',info:'4 魂强化普攻触发的追加攻击（可享受追加攻击相关加成）。',manual:false});
    }
    if(cid==='1314'){
      const b1314=params(m,getSkill(m,'BPSkill'));
      const dm=round(num(b1314[2])*100);
      out.push({id:'1314-debt',type:'附加伤害',kind:'BPSkill',dmgType:'direct',name:'收债人 · 量子附加伤害',level:level(m,getSkill(m,'BPSkill')),max:limit(m,getSkill(m,'BPSkill')),stat:'atk',mult:dm,adj:dm,far:dm,random:0,toughMain:0,toughAdj:0,toughFar:0,toughRandom:0,desc:'【收债人】每次攻击每击中 1 名敌人，造成等同于翡翠攻击力 25% 的量子属性附加伤害。',info:'单次收债人攻击对全部命中目标触发的翡翠量子附加伤害。',manual:false});
    }
    // 全角色通用：单次弱点击破伤害
    out.push({id:'weakness_break',type:'弱点击破',kind:'Break',dmgType:'break',name:'弱点击破（单次破韧）',level:1,max:1,stat:'be',
      mult:100,adj:0,far:0,random:0,toughMain:0,toughAdj:0,toughFar:0,toughRandom:0,
      desc:'击破敌方目标弱点时触发的单次'+db.elements[ch.element].name+'属性击破伤害（受等级、敌人韧性上限与击破特攻影响）。',
      info:'单次弱点击破伤害按敌人韧性上限（可在敌人设置修改）与击破乘区结算，不暴击。',manual:false});
    if(!out.length)out.push({id:'custom',name:'自定义倍率',type:'自定义',kind:'Custom',dmgType:'direct',level:1,max:1,stat:'atk',mult:0,adj:0,far:0,random:0,toughMain:0,toughAdj:0,toughFar:0,toughRandom:0,desc:'此角色没有可识别的常规直伤倍率。',manual:true});
    return out;
  }

  const presetIds=[['1308','1218','1106','1304'],['1102','1306','1006','1208'],['1220','1309','1112','1304'],['1308','1415','8008','1403'],['1510','1004','1313','1414'],['1407','1413','1415','1409'],['1005','1307','1410','1217'],['1310','1321','1225','1222'],['1501','1502','1511','8010']];
  // 「开拓同行」阵营（星穹列车成员）与姬子•启行同行协议分支。
  const trailblazeJudge=new Set(['1002','1213','1414','1313','8001','8002','8003','8004','8005','8006','8007','8008','8009','8010']);
  const trailblazeBreak=new Set(['1004','1001','1224','1413','1003']);
  const isTrailblaze=id=>String(id)==='1510'||trailblazeJudge.has(String(id))||trailblazeBreak.has(String(id));
  // 全 99 名角色推荐配装：[光锥ID, 遗器ID, 饰品ID, 主词条, 可选副词条对象, 可选默认技能ID]
  // 预设 0~5 角色严格保持原有配装与词条不变。
  const recommended={
    1308:[23024,117,314],1218:[23029,116,317,'ehr spd dmg err'],1106:[21015,122,310,'ehr spd dmg err'],
    1304:[23023,103,310,'defPct spd defPct defPct'],1102:[23001,108,309],1306:[23021,121,310,'cd spd hpPct err'],
    1006:[23007,117,312,'ehr spd dmg err'],1208:[23011,113,310,'hpPct spd hpPct err'],
    1220:[23031,120,315],1309:[23026,102,302,'atkPct atkPct atkPct atkPct'],1112:[23016,115,315],
    1313:[23034,121,317,'cd spd hpPct err'],1403:[23038,124,319,'cd hpPct hpPct hpPct'],
    1407:[23040,124,319,'cd hpPct dmg hpPct'],1409:[23042,125,320,'heal spd hpPct err'],
    1413:[23049,127,319,'cd hpPct dmg hpPct'],1415:[23052,127,323,'hpPct spd hpPct hpPct'],
    1510:[23060,131,327,'crit atkPct dmg atkPct'],1004:[23004,132,327,'ehr spd dmg atkPct'],
    1414:[23051,128,317,'atkPct spd atkPct atkPct'],1512:[23063,127,323,'hpPct spd hpPct err'],
    8007:[24005,127,310,'cd spd hpPct err'],8008:[24005,127,310,'cd spd hpPct err'],
    1001:[23005,103,304,'defPct spd defPct err',{defPct:39,spd:14,ehr:23,er:16},'100103'],
    1002:[24001,122,306,'crit spd dmg atkPct',{crit:23,cd:58,atkPct:16,spd:5},'100203'],
    1003:[23000,115,315,'crit atkPct dmg atkPct',{atk:65,atkPct:16,crit:24,cd:60,spd:8,er:12},'100303'],
    1005:[23006,116,311,'ehr spd dmg atkPct',{atk:65,atkPct:20,spd:21,ehr:18,er:12},'1100503'],
    1008:[21012,122,309,'crit spd dmg atkPct',{crit:23,cd:58,atkPct:16,spd:5},'100802'],
    1009:[21004,114,302,'hpPct spd hpPct err',{hpPct:16,defPct:16,spd:18,er:22,be:20},'100902'],
    1013:[24004,115,306,'crit atkPct dmg atkPct',{crit:29,cd:58,atkPct:16},'101304'],
    1014:[23045,126,306,'cd spd dmg atkPct',{crit:29,cd:46,atkPct:16,spd:5},'101403'],
    1015:[23046,108,309,'crit atkPct dmg atkPct',{crit:35,cd:46,atkPct:16},'101502'],
    1101:[23003,121,310,'cd spd hpPct err',{cd:80,spd:18,er:22},'110101'],
    1103:[21013,122,306,'crit spd dmg atkPct',{atk:65,atkPct:16,crit:24,cd:56,spd:12,ehr:16},'110303'],
    1104:[23005,103,304,'defPct spd defPct err',{defPct:39,spd:18,er:16,ehr:16},'110402'],
    1105:[21000,101,302,'heal spd hpPct err',{hpPct:31,spd:18,er:16,defPct:20},'110501'],
    1107:[23002,124,306,'cd atkPct dmg atkPct',{crit:29,cd:58,atkPct:16},'110704'],
    1108:[21008,116,311,'ehr spd dmg atkPct',{atk:65,atkPct:20,spd:16,ehr:24,er:12},'110803'],
    1109:[24000,122,309,'crit atkPct dmg atkPct',{atk:65,atkPct:16,crit:24,cd:56,spd:8,er:12},'110903'],
    1110:[21014,101,310,'heal spd hpPct err',{hpPct:31,spd:18,er:23,defPct:10},'111001'],
    1111:[21015,116,311,'ehr spd dmg atkPct',{atk:65,atkPct:20,spd:16,ehr:20,be:20},'111108'],
    1201:[21034,108,309,'crit atkPct dmg atkPct',{crit:29,cd:58,atkPct:16},'120108'],
    1202:[21018,121,317,'atkPct spd atkPct err',{spd:24,atkPct:36,hpPct:16,er:16},'120201'],
    1203:[23008,125,310,'heal spd atkPct err',{atkPct:31,spd:18,er:23,hpPct:8},'120303'],
    1204:[23010,115,318,'crit spd dmg atkPct',{crit:23,cd:58,atkPct:16,spd:5},'120404'],
    1205:[23009,113,319,'cd hpPct dmg hpPct',{crit:23,cd:58,hpPct:23},'1120508'],
    1206:[21047,119,307,'atkPct spd atkPct be',{be:64,spd:16,atkPct:16,crit:12,cd:24},'120602'],
    1207:[21018,122,317,'crit spd dmg err',{crit:23,cd:46,spd:14,atkPct:16},'120703'],
    1209:[23012,122,311,'cd spd dmg atkPct',{crit:12,cd:70,atkPct:23,spd:5},'120903'],
    1210:[21008,116,311,'ehr spd dmg atkPct',{atk:65,atkPct:20,spd:16,ehr:24,er:12},'121003'],
    1211:[23013,125,310,'heal spd hpPct err',{hpPct:31,spd:18,er:23,defPct:10},'121101'],
    1212:[23014,122,319,'hpPct spd dmg hpPct',{crit:29,cd:35,hpPct:23,spd:5},'1121209'],
    1213:[23015,102,309,'crit atkPct dmg atkPct',{crit:29,cd:58,atkPct:16},'121312'],
    1214:[21042,108,307,'crit spd atkPct be',{crit:26,cd:56,be:48,spd:16,atkPct:12},'121403'],
    1215:[21018,121,317,'hpPct spd hpPct err',{spd:32,hpPct:23,er:16},'121502'],
    1217:[23017,125,317,'heal spd hpPct err',{hpPct:31,spd:23,er:16,defPct:10},'1121701'],
    1221:[23030,120,315,'crit atkPct dmg atkPct',{crit:35,cd:46,atkPct:16},'122103'],
    1222:[23032,119,316,'heal spd atkPct be',{be:56,spd:18,atkPct:20,er:12},'122204'],
    1223:[21010,117,315,'crit atkPct dmg atkPct',{crit:29,cd:58,atkPct:16},'122304'],
    1224:[21047,119,307,'atkPct spd atkPct be',{be:64,spd:18,crit:16,cd:32,atkPct:12},'122408'],
    1225:[23035,119,330,'ehr spd hpPct be',{be:56,spd:18,ehr:24,hpPct:12},'122503'],
    1301:[21035,119,316,'heal spd hpPct be',{be:56,spd:20,er:18,hpPct:12},'130108'],
    1302:[23018,122,306,'crit spd dmg atkPct',{crit:20,cd:100,atkPct:20,spd:8},'130214'],
    1303:[23019,118,317,'hpPct spd hpPct be',{be:60,spd:14,er:22,hpPct:16},'130301'],
    1305:[23020,117,315,'crit spd dmg atkPct',{crit:18,cd:100,atkPct:20,spd:8},'130504'],
    1307:[23022,116,311,'ehr spd dmg atkPct',{atk:65,atkPct:16,crit:8,cd:16,spd:15,er:12,ehr:43},'1130703'],
    1310:[23025,119,316,'atkPct spd atkPct be',{be:76,spd:12,atkPct:20,atk:65},'1131009'],
    1312:[24000,122,306,'crit spd dmg atkPct',{crit:25,cd:95,atkPct:20,spd:8},'131203'],
    1314:[23028,108,315,'crit atkPct dmg atkPct',{crit:25,cd:95,atkPct:25},'131404'],
    1315:[23027,119,307,'crit spd dmg be',{be:76,spd:18,crit:12,cd:24,atkPct:12},'131508'],
    1317:[23033,119,307,'atkPct spd atkPct be',{be:68,spd:18,atkPct:24,atk:65},'131718'],
    1321:[23050,119,316,'atkPct spd atkPct be',{be:76,spd:18,atkPct:16,hpPct:12},'132104'],
    1401:[23037,122,314,'crit atkPct dmg atkPct',{crit:18,cd:100,atkPct:20,spd:8},'140109'],
    1402:[23036,123,318,'crit spd dmg err',{crit:26,cd:64,spd:16,atkPct:16},'140208'],
    1404:[23039,122,319,'cd spd hpPct hpPct',{crit:28,cd:75,hpPct:35,spd:8},'140411'],
    1405:[23041,122,309,'crit spd dmg atkPct',{crit:25,cd:95,atkPct:20,spd:8},'140502'],
    1406:[23043,117,311,'cd spd dmg atkPct',{spd:28,cd:58,crit:12},'140604'],
    1408:[23044,126,321,'crit atkPct dmg atkPct',{crit:30,cd:95,atkPct:25,spd:4},'140811'],
    1410:[23047,116,322,'ehr atkPct dmg atkPct',{atk:65,atkPct:30,spd:18,ehr:32,er:12},'141003'],
    1412:[23048,121,317,'atkPct spd atkPct err',{atkPct:55,spd:18,atk:76},'141203'],
    1501:[23053,129,324,'crit atkPct atkPct atkPct',{atk:65,atkPct:32,crit:36,cd:60,spd:6},'150108'],
    1502:[23054,130,325,'crit spd hpPct err',{spd:24,crit:18,cd:54,hpPct:16,er:16},'150220'],
    1503:[23055,133,310,'defPct spd defPct err',{defPct:36,def:60,spd:18,er:16,hpPct:12},'150308'],
    1504:[23056,117,315,'crit spd dmg atkPct',{crit:28,cd:85,atkPct:22,spd:8},'150404'],
    1505:[23058,129,325,'cd atkPct dmg err',{crit:38,cd:72,atkPct:20,atk:65,spd:8},'150503'],
    1506:[23057,129,325,'crit spd hpPct hpPct',{spd:28,crit:24,cd:60,hpPct:16,er:12},'150608'],
    1507:[23059,113,319,'cd spd hpPct hpPct',{crit:29,cd:46,hpPct:23,spd:5},'150714'],
    1508:[23061,122,309,'crit spd dmg atkPct',{crit:30,cd:85,atkPct:15,spd:8},'150809'],
    1509:[23062,122,306,'crit spd dmg atkPct',{crit:35,cd:75,atkPct:15,spd:8},'150903'],
    1511:[23065,129,325,'crit spd hpPct hpPct',{spd:18,crit:32,cd:66,hpPct:16,er:12},'151103'],
    1513:[23064,129,325,'crit spd dmg err',{spd:18,crit:24,cd:66,atkPct:16,atk:50},'151321'],
    8001:[24000,122,306,'crit spd dmg atkPct',{crit:25,cd:95,atkPct:20,spd:8},'800108'],
    8002:[24000,122,306,'crit spd dmg atkPct',{crit:25,cd:95,atkPct:20,spd:8},'800208'],
    8003:[23005,103,310,'defPct spd defPct err',{defPct:39,spd:18,er:23,hpPct:8},'800303'],
    8004:[23005,103,310,'defPct spd defPct err',{defPct:39,spd:18,er:23,hpPct:8},'800403'],
    8005:[21004,118,307,'hpPct spd hpPct be',{be:76,spd:18,hpPct:12,er:12},'800502'],
    8006:[21004,118,307,'hpPct spd hpPct be',{be:76,spd:18,hpPct:12,er:12},'800602'],
    8009:[24006,133,325,'crit spd atkPct err',{spd:18,crit:24,cd:54,atkPct:16,atk:50,er:12},'800920'],
    8010:[24006,133,325,'crit spd atkPct err',{spd:18,crit:24,cd:54,atkPct:16,atk:50,er:12},'801020']
  };
  function member(id){
    id=String(id);
    const c=db.chars[id]; if(!c)throw new RangeError('角色 ID 无效');
    const [weapon,set,planar,keys,recSub,recSkill]=recommended[id]||[null,102,306];
    const cone=db.cones[weapon]?.path===c.path?String(weapon):Object.values(db.cones).find(w=>w.path===c.path&&w.rarity===4)?.id||'';
    const sub=recSub?{...recSub}:{atk:65,atkPct:16,crit:24,cd:56,spd:6,er:12};
    if(!recSub){
      if(keys?.startsWith('ehr'))Object.assign(sub,{ehr:43,spd:15,crit:8,cd:16});
      if(c.path==='Shaman'||c.path==='Knight'||c.path==='Priest')Object.assign(sub,{er:22,spd:14,crit:6,cd:25});
      if(id==='1309')Object.assign(sub,{spd:20,atkPct:25});
      if(['1101','1313','1306'].includes(id))sub.cd=80;
      if(id==='1304')sub.defPct=22;
      if(id==='1308')sub.crit=27;
      if(id==='1220')Object.assign(sub,{crit:26,cd:68});
      if(id==='1102')Object.assign(sub,{crit:14,cd:76});
      if(id==='1407')Object.assign(sub,{atk:0,atkPct:0,spd:0,hpPct:24,hp:160,crit:36,cd:64});
      if(id==='1403')Object.assign(sub,{atk:0,atkPct:0,spd:0,hpPct:22,hp:120,crit:24,cd:60});
      if(id==='1409')Object.assign(sub,{hpPct:24,spd:18,cd:54});
      if(id==='1413')Object.assign(sub,{atk:0,atkPct:0,hpPct:24,crit:26,cd:72,spd:8});
      if(id==='1415')Object.assign(sub,{atk:0,atkPct:0,hpPct:18,spd:24,crit:18,cd:54});
      if(id==='8007'||id==='8008')Object.assign(sub,{cd:72,spd:18,er:22,hpPct:16});
      if(id==='1510')Object.assign(sub,{crit:18,cd:72,atkPct:20});
      if(id==='1004')Object.assign(sub,{ehr:28,spd:14,crit:30,cd:54});
      if(id==='1414')Object.assign(sub,{atkPct:30,spd:14,er:18});
      if(id==='1512')Object.assign(sub,{hpPct:32,spd:16,cd:48});
    }
    const lcInfo=db.cones[cone];
    const autoS5=lcInfo&&(lcInfo.rarity===4||cone.startsWith('24')||cone.startsWith('22'));
    const m={id,level:80,eidolon:0,cone,coneLevel:80,rank:autoS5?5:1,set:String(set),planar:String(planar),
      skill:'',levels:{},gear:{},tiers:{},main:(keys||'crit atkPct dmg atkPct').split(' '),sub,off:[],override:null};
    for(const s of c.skills)m.levels[s.id]=limit(m,s);
    const a=options(m);
    const pickDef=id==='1407'?'1140706':id==='1409'?'1140901':recSkill;
    m.skill=pickDef&&a.some(s=>s.id===pickDef)?pickDef:(a.find(s=>s.kind==='Ultra')||a.find(s=>s.kind==='BPSkill')||a[0]).id;
    return m;
  }
  function preset(n=0){
    const team=(presetIds[n]||presetIds[0]).map(member);
    if(+n===3){team[2].eidolon=6;team[3].eidolon=1}
    if(+n===4){
      // 姬子•启行顶配列车队：默认启用「同行协议：歼破」（可在增益效果中一键切回「裁决」），瓦尔特触发名冶减防与助燃，丹恒•腾荒持盾触发隐士。
      team[0].off.push('1510-角色-同行协议：裁决');
      team[1].gear={'132':1,'132-team':1};
      team[3].gear={'128':1};
    }
    if(+n===5){
      // 遐蝶记忆队标配四记忆战舰（遐蝶 + 长夜月 + 昔涟 + 风堇）：风堇启用女武神甘霖，默认展示死龙自爆「灼掠幽墟的晦翼」。
      team[3].gear={'125':1};
    }
    if(+n===6){
      // 卡黑海瑟音 DoT 队：三位持续伤害手默认激活系囚 3 个持续伤害（18% 无视防御），黑天鹅/海瑟音默认展示核心 DoT 结算。
      team[0].gear={'116':3};team[1].gear={'116':3};team[2].gear={'116':3};
      team[1].skill='1307-dot';team[2].skill='1410-dot';
    }
    if(+n===8){
      // 星神阿哈欢愉队：火花默认展示欢愉技「花花世界」，全队开启阿哈命途升格与 40 点笑点。
      team[0].skill='150120';
    }
    const base={buffTarget:0,team,enemy:{level:95,res:0,broken:+n===7,count:[0,3,4,5,6,7,8].includes(+n)?3:1},extra:zero()};
    if(+n===7)base.enemy.maxToughness=120;
    if(+n===8)base.punchline=40;
    return base;
  }


  // 数据源把残梦、火种等特殊资源的上限也写在 max_sp 里。它们不是常规能量。
  const energyOf=c=>['1220','1308','1407','1408','1415','1506','1511'].includes(String(c.id))?0:num(c.max_sp);
  const scenarioKeys=['normal','critical','expected'];
  function totals(list){
    return Object.fromEntries(scenarioKeys.map(k=>[k,list.reduce((v,row)=>v+row[k],0)]));
  }
  // 所有真伤都从未叠加真伤的原始结果（含附加超击破/击破/DoT/欢愉追伤）或记录值独立计算，不能再次触发原本的乘区。
  function settleAll(targets,extraSources,trueEntries,dmgType='direct'){
    const direct=totals(targets);
    const extraDamage=totals(extraSources);
    const preTrueTargets=targets.map((t,i)=>{
      const ex=totals(extraSources.map(s=>s.rows[i]));
      return Object.fromEntries(scenarioKeys.map(k=>[k,t[k]+ex[k]]));
    });
    const preTrueTotal=totals(preTrueTargets);
    const sources=trueEntries.map(({name,desc,shares,rate,concentrated})=>{
      const rows=preTrueTargets.map((t,i)=>Object.fromEntries(scenarioKeys.map(k=>{
        const value=shares?shares[i]||0:concentrated?(i===0?preTrueTotal[k]:0)*rate/100:t[k]*rate/100;
        return [k,value];
      })));
      return {name,desc,rows,rate:rate??0,fixed:!!shares,...totals(rows)};
    });
    targets.forEach((t,i)=>{
      t.direct=Object.fromEntries(scenarioKeys.map(k=>[k,t[k]]));
      t.extraDamage=totals(extraSources.map(s=>s.rows[i]));
      t.trueDamage=totals(sources.map(s=>s.rows[i]));
      for(const k of scenarioKeys)t[k]=t.direct[k]+t.extraDamage[k]+t.trueDamage[k];
    });
    const trueRate=round(sources.reduce((sum,x)=>sum+x.rate,0));
    const trueFixed=totals(sources.filter(x=>x.fixed)).expected;
    const sumKind=kind=>totals(extraSources.filter(s=>s.kind===kind));
    const channels={
      direct:dmgType==='direct'?direct:{normal:0,critical:0,expected:0},
      dot:dmgType==='dot'?direct:sumKind('dot'),
      break:dmgType==='break'?direct:sumKind('break'),
      superBreak:sumKind('superBreak'),
      elation:dmgType==='elation'?direct:sumKind('elation'),
      trueDamage:totals(sources)
    };
    return {direct,extraDamage,extraSources,trueDamage:totals(sources),trueSources:sources,trueRate,trueFixed,dmgType,channels,...totals(targets)};
  }
  // runtime 为未来排轴引擎预留的状态覆盖入口（{ active: { [effectId]: { on, tier } } }），快照模式下为空。
  function calc(state,index=0,runtime=null){
    const {team,enemy={},extra={}}=state;
    const carry=Math.trunc(clamp(state.buffTarget??0,0,team.length-1))===index;
    const m=team[index], c=getChar(m),opts=options(m);
    const selected=opts.find(s=>s.id===String(m.skill))||opts[0],skill={...selected};
    let dmgType=skill.dmgType||'direct';
    if(m.override){
      const ov=m.override;
      skill.mult=clamp(ov.mult,0,100000);skill.adj=clamp(ov.adj,0,100000);
      skill.stat=['atk','hp','def','healPool','elation'].includes(ov.stat)?ov.stat:'atk';
      skill.far=clamp(ov.far??(selected.far?skill.adj:0),0,100000);skill.random=clamp(ov.random??0,0,100000);skill.manual=true;skill.info='使用自定义倍率。';
    }
    const count=Math.trunc(clamp(enemy.count??1,1,5)),effects=[],warnings=[],unique=new Set();
    const punchline=Math.trunc(clamp(state.punchline??20,0,9999));
    const maxToughness=clamp(enemy.maxToughness??120,10,1000);
    const {stats,base}=getBase(m),focus=zero(),special=zero(),panels=team.map(a=>a?.id?panel(a):null);
    const superEntries=[],breakProcs=[],dotProcs=[],elationProcs=[];
    let dahliaUnbrokenSB=false, fixedToughBonus={main:0,adj:0,far:0}, punchBonus=0, elationMultBoost=0;
    add(stats,extra);
    const full=()=>finish(stats,base);
    const matches=path=>team.filter(x=>x&&getChar(x)?.path===path).length;
    const on=(a,src,key)=>{const id=[a.id,src,key].join('-'),rt=runtime?.active?.[id];return rt?!!rt.on:!a.off?.includes(id)};
    const aha=team.find(q=>q?.id==='1511');
    const ascended=!!aha&&on(aha,'角色','欢愉万相★无中生有');
    const ascLv=aha&&num(aha.eidolon)>=2?2:1;
    const ascParam=ch=>ch.skills.find(z=>String(z.id).endsWith('29'))?.params?.[ascLv-1]||[];
    const cid=String(c.id), basic=skill.kind==='Normal', assist=skill.kind==='Assist',
      bp=skill.kind==='BPSkill'||cid==='1510'&&assist,ult=skill.kind==='Ultra',talent=skill.kind==='Talent',
      summon=skill.kind.startsWith('Memosprite'),
      fua=talent&&/追加攻击|反击/.test(skill.desc)||cid==='1220'&&ult&&m.level>=50||cid==='1112'&&(bp||basic&&m.level>=30)
        ||cid==='1223'&&ult&&m.level>=70||cid==='1221'&&ult||['151102','1224-e2','150504','132104','122204','1100504','1101-e4','1414-dragon','1201-e4','150805','150905'].includes(skill.id)
        ||(['151320','151321'].includes(skill.id)&&(matches('Elation')===1||ascended&&matches('Elation')===2))
        ||(ult&&team.some(q=>q?.id==='1507'&&num(q.eidolon)>=2)),
      ultimate=ult||cid==='1308'&&m.eidolon>=6&&(basic||bp)||cid==='1220'&&m.eidolon>=6&&talent;
    const recipient=Math.trunc(clamp(state.buffTarget??0,0,team.length-1));
    const hasBondmate=i=>i===recipient&&team.some((q,j)=>q?.id==='1414'&&j!==i);
    const hasSummon=ch=>ch.path==='Memory'||['1204','1112','1222','1414'].includes(ch.id);
    const hasSummonFor=(ch,i)=>hasSummon(ch)||hasBondmate(i);
    const trailblazeCount=team.filter(x=>x&&isTrailblaze(x.id)).length;
    const warn=s=>warnings.push(s);
    const trueEntries=[];
    const shield=team.find(a=>a?.id==='1304'&&on(a,'角色','坚垣筹码 · 持盾'));
    const sharedEr=shield?params(shield,getSkill(shield,'Talent'))[3]*100:0;
    const sharedEhr=team.some(a=>a?.id==='1106'&&a.level>=50&&on(a,'角色','秘策'))?10:0;
    // 条件只决定开关的初始状态。用户手选的档位优先，关闭时保留档位。
    const gearEffects=[],gearBonus=team.map(()=>zero()),auras=new Set();
    const stack=(n,make)=>Array.from({length:n},(_,i)=>make(i+1));
    function gear(owner,key,note,values,settings={}){
      const a=team[owner],code=String(key).split('-')[0],source=+code<300?'遗器':'饰品';
      const {target=owner,once=false,initial=true,fixed=false,personal,levels,display=false,duration=null,trigger='passive'}=settings;
      const id=[a.id,source,key].join('-'),choices=Array.isArray(values)?values:[values];
      const rt=runtime?.active?.[id];
      const manual=rt?num(rt.tier):num(a.gear?.[key]);
      const tier=Math.trunc(clamp(manual||settings.tier||choices.length,1,choices.length));
      const changes=choices[tier-1],enabled=fixed||(rt?!!rt.on:on(a,source,key)&&(manual>0||initial));
      const duplicate=once&&enabled&&auras.has(code);
      const affects=i=>target==='all'||i===target;
      if(enabled){
        if(!duplicate){
          if(once)auras.add(code);
          team.forEach((v,i)=>{if(v&&affects(i))add(gearBonus[i],changes)});
          if(affects(index))add(stats,changes);
        }
        // 甘霖等状态同时给装备者和全队加成。只对全队部分去重。
        if(personal){
          add(gearBonus[owner],personal);
          if(owner===index)add(stats,personal);
        }
      }
      if(affects(index)){
        const describe=obj=>Object.entries(obj).filter(([,v])=>v).map(([k,v])=>labels[k]+(v>0?' +':' ')+fmt(v)+(isFlat(k)?'':'%')).join(' · ');
        const own=owner===index&&personal?describe(personal)+' · ':'';
        const dest=target==='all'?'全队':target!==owner?getChar(team[target]).name+' ':'';
        const desc=own+(duplicate?'全队同名效果不叠加':dest+(describe(changes)||'当前技能无加成'))+(display?'（仅面板）':'');
        const name=db.sets[code].name+(note?' · '+note:'');
        const metaTarget=target==='all'?'all':target===owner?'self':'carry';
        gearEffects.push({owner,source,id,name,desc,on:enabled,changes:duplicate?{}:changes,gear:String(key),fixed,duplicate,tier,
          levels:levels||(choices.length>1?stack(choices.length,n=>n+' 层'):null),
          meta:{target:metaTarget,duration,trigger,maxStacks:choices.length}});
      }
      return enabled?changes:{};
    }
    const all={target:'all'},uniqueTeam={...all,once:true},fixed={fixed:true},panelOnly={display:true};
    // 先合并全队装备，再让各位置读取同一份速度、生命和击破面板。
    team.forEach((a,i)=>{
      if(!a)return;
      const ch=getChar(a),self=i===index,id=String(a.set),entry=panels[i],memory=ch.path==='Memory';
      const set=(note,values,config)=>gear(i,id,note,values,config);
      const pair=a.set2&&a.set2!==a.set;
      if(pair){
        for(const k of [id,String(a.set2)]){
          if(k==='115'&&self&&fua)gear(i,k+'-pair','追加攻击',{dmg:20},fixed);
          if(k==='117')gear(i,k+'-pair','目标有负面效果',{dmg:12});
        }
      }else switch(id){
        case '102':if(self&&basic)set('普攻',{dmg:10},fixed);break;
        case '104':set('终结技后',{cd:25});break;
        case '105':set('攻击或受击',stack(5,n=>({atkPct:n*5})));break;
        case '106':set('回合开始时生命值 ≤ 50%',{hpRecovery:8,energyGain:5},{...panelOnly,initial:false});break;
        case '107':
          if(self&&bp)gear(i,'107-skill','战技',{dmg:12},fixed);
          if(ch.element==='Fire')set('终结技后首次火伤',{dmg:12});break;
        case '108':
          set('无视防御',{shred:10},fixed);
          gear(i,'108-q','量子弱点',{shred:10});break;
        case '109':set('施放战技后',{atkPct:20});break;
        case '110':set('终结技后',{advance:25},{...panelOnly,initial:false});break;
        case '111':set('击破弱点时',{energyGain:3},{...panelOnly,initial:false});break;
        case '112':
          set('目标有负面效果',{crit:10});
          gear(i,'112-lock','目标被禁锢',{cd:20});break;
        case '113':set('受击或消耗生命',stack(2,n=>({crit:n*8})));break;
        case '114':set('对我方施放终结技',{spdPct:12},{...uniqueTeam,initial:false});break;
        case '115':
          if(self&&fua)gear(i,'115-fua','追加攻击',{dmg:20},fixed);
          set('追击命中',stack(8,n=>({atkPct:n*6})));break;
        case '116':set('持续伤害数量',stack(3,n=>({shred:n*6})),{tier:1,levels:['1 个','2 个','3 个']});break;
        case '117':{
          const debuff=set('目标负面效果',[{dmg:12},{dmg:12,cd:8},{dmg:12,cd:12}],{levels:['1 个','2 个','≥ 3 个']});
          if(debuff.dmg)gear(i,'117-2','已施加负面效果 · 翻倍',{crit:4,cd:debuff.cd||0});
          break;
        }
        case '118':set('对我方施放终结技',{be:30},{...uniqueTeam,initial:false});break;
        case '120':if(self&&ultimate)set('已施放追加攻击',{dmg:36});break;
        case '121':set('单体战技或终结技',stack(2,n=>({cd:n*18})),{target:recipient,initial:ch.path==='Shaman'&&i!==recipient});break;
        case '122':
          if(self&&(bp||ultimate))gear(i,'122-skill','战技与终结技',{dmg:20},fixed);
          if(self&&bp)set('终结技后首次战技',{dmg:25});break;
        case '123':
          set('忆灵在场',{spdPct:6},{initial:memory});
          gear(i,'123-cd','忆灵攻击后',{cd:30},{initial:memory});break;
        case '124':set('入场前速度',[{crit:20},{crit:32}],{initial:entry.spd<110,tier:entry.spd<95?2:1,levels:['< 110','< 95']});break;
        case '125':set('治疗其他目标后 · 甘霖',{cd:15},{...uniqueTeam,personal:{spdPct:6},initial:false});break;
        case '126':set('满层助力后施放终结技',{atkPct:48});break;
        case '127':set('忆灵在场且施放普攻或战技',{dmg:15},{...all,personal:{hpPct:24},initial:memory});break;
        case '128':set('持有装备者的护盾',{cd:15},{...all,initial:false});break;
        case '129':set('每 5 点笑点',stack(10,n=>({joyShred:n})),{initial:punchline>=5,tier:clamp(Math.floor(punchline/5),1,10)});break;
        case '130':
          set('入场前速度',[{crit:10},{crit:18}],{initial:entry.spd>=120,tier:entry.spd>=160?2:1,levels:['≥ 120','≥ 160']});
          gear(i,'130-joy','首次施放欢愉技',{elation:10},{...uniqueTeam,initial:ch.path==='Elation'});break;
        case '131':if(self&&(bp||ultimate))set('战技与终结技',stack(3,n=>({dmg:n*18})));break;
        case '132':
          set('目标防御降低',{cd:28},{initial:false});
          gear(i,'132-team','施加减防 · 助燃',{dmg:15},{...uniqueTeam,initial:false});break;
        case '133':
          if(i!==recipient)set('对其他单体施放战技或终结技',{elation:16},{target:recipient,initial:ch.path==='Elation'||ch.path==='Shaman'});
          gear(i,'133-team','单体增益且好活当赏 ≥ 10',{cd:12},{...all,initial:ch.path==='Elation'});break;
        case '134':
          if(self&&basic)gear(i,'134-basic','普攻',{dmg:36},fixed);
          set('施放普攻后',{atkPct:20});break;
      }
      if(a.planar==='323')gear(i,323,'忆灵在场',{spdPct:8},{...uniqueTeam,initial:memory});
    });
    const asta=team.find(a=>a?.id==='1009'&&on(a,'角色','星空祝言'));
    const mei=team.find(a=>a?.id==='1303'&&on(a,'角色','分型的螺旋'));
    team.forEach((a,i)=>{
      if(!a)return;
      const ch=getChar(a),id=String(a.planar),p=panel(a,gearBonus[i]);
      const spd=p.spd+(asta?params(asta,getSkill(asta,'Ultra'))[0]:0)+
        (mei&&a!==mei?getBase(a).base.spd*params(mei,getSkill(mei,'Talent'))[0]:0);
      const set=(note,values,config)=>gear(i,id,note,values,config);
      switch(id){
        case '302':set('速度 ≥ 120',{atkPct:8},{...all,initial:spd>=120});break;
        case '307':set('速度 ≥ 145',{be:20},{initial:spd>=145});break;
        case '310':set('效果抵抗 ≥ 30%',{cd:10},{...all,initial:p.er+sharedEr>=30});break;
        case '313':set('消灭敌人',stack(10,n=>({cd:n*4})));break;
        case '315':set('功勋',stack(5,n=>({cd:n===5?25:0,dmg:i===index&&fua?5*n:0})));break;
        case '316':set('击中火弱点',{be:40});break;
        case '317':if(i!==0)set('首位角色',{atkPct:12},{target:0});break;
        case '318':set('召唤物在场',{cd:32},{initial:hasSummonFor(ch,i)});break;
        case '324':set('单回合消耗 ≥ 3 点战技点',{cd:32});break;
        case '326':
          set('施放追加攻击后',{atkPct:24});
          gear(i,'326-team','消灭敌人后',{cd:12},uniqueTeam);break;
        case '327':set('两名开拓同行角色',{cd:32},{initial:isTrailblaze(ch.id)&&trailblazeCount>=2});break;
        case '330':set('速度 ≥ 145',{be:18},{...uniqueTeam,initial:spd>=145});break;
      }
    });
    team.forEach((a,i)=>{if(a)panels[i]=panel(a,gearBonus[i])});
    if(enemy.level>100)warn('敌人基础防御按 100 级封顶。');
    if(!m.override&&selected.manual)warn('此角色需要手动设置直伤倍率。');
    if(skill.info)warn(skill.info);
    
    // 把单体减防、易伤和暴伤保留在主目标乘区，不能直接套用到群攻的每个目标。
    let flatBaseBonus=0;
    function walk(fn){
      team.forEach((a,owner)=>{
        if(!a||!getChar(a))return;
        const ch=getChar(a),self=owner===index,lc=getCone(a),s=self?full():panels[owner];
        const effect=(source,key,name,changes,scope='',exclusive='')=>{
          const id=[ch.id,source,key].join('-');
          const rt=runtime?.active?.[id];
          const on=rt?!!rt.on:!a.off?.includes(id);
          const vals=Object.entries(changes).filter(([,v])=>Math.abs(num(v))>1e-7);
          if(!vals.length)return false;
          const desc=vals.map(([k,v])=>labels[k]+(num(v)>=0?' +':' ')+fmt(v)+(isFlat(k)?'':'%')).join(' · ')+(scope==='main'&&count>1?'（主目标）':'');
          if(exclusive&&unique.has(exclusive))return false;
          if(on){add(scope==='main'?focus:scope==='near'?special:stats,changes);if(exclusive)unique.add(exclusive)}
          effects.push({owner,source,id,name,desc,on,scope,changes,meta:{target:self?'self':'all',duration:null,trigger:'passive',maxStacks:1}});
          return on;
        };
        // 统一声明式 Buff 原语：快照模式自动生成开关/档位，同时透传排轴元数据（target/duration/trigger/maxStacks）。
        function buff(spec){
          const {
            source='角色',key,name,values,levels=null,tier:defaultTier,
            initial=true,scope='',exclusive='',personal=null,fixed=false,display=false,
            describe=null,target=self?'self':'all',duration=null,trigger='passive'
          }=spec;
          const id=[ch.id,source,key].join('-');
          const choices=Array.isArray(values)?values:[values];
          const rt=runtime?.active?.[id];
          const manual=rt?num(rt.tier):num(a.tiers?.[id]);
          const tier=Math.trunc(clamp(manual||(defaultTier??choices.length),1,choices.length));
          const rawVal=choices[tier-1];
          const changes=rawVal&&typeof rawVal==='object'?rawVal:{};
          const enabled=fixed||(rt?!!rt.on:(!a.off?.includes(id)&&(manual>0||initial)));
          const dup=!!(exclusive&&enabled&&unique.has(exclusive));
          const vals=Object.entries(changes).filter(([,v])=>Math.abs(num(v))>1e-7);
          const pVals=Object.entries(personal||{}).filter(([,v])=>Math.abs(num(v))>1e-7);
          if(!vals.length&&!pVals.length&&!describe)return {on:false,tier,value:rawVal,changes:{}};
          const merged={...(dup?{}:changes)};
          if(self&&pVals.length)for(const [k,v] of pVals)merged[k]=round(num(merged[k])+num(v));
          if(enabled){
            if(!dup&&exclusive)unique.add(exclusive);
            if(Object.keys(merged).length)add(scope==='main'?focus:scope==='near'?special:stats,merged);
          }
          const fmtObj=obj=>Object.entries(obj||{}).filter(([,v])=>Math.abs(num(v))>1e-7)
            .map(([k,v])=>labels[k]+(num(v)>=0?' +':' ')+fmt(v)+(isFlat(k)?'':'%')).join(' · ');
          const mainText=describe?describe(tier,rawVal):(dup?(self&&pVals.length?fmtObj(personal)+' · ':'')+'全队同名效果不叠加':fmtObj(merged));
          const desc=(mainText||'当前技能无加成')+(scope==='main'&&count>1?'（主目标）':'')+(display?'（仅面板）':'');
          const lvlList=levels||(choices.length>1?stack(choices.length,n=>n+' 层'):null);
          effects.push({
            owner,source,id,name,desc,on:enabled,scope,changes:merged,
            tierKey:lvlList||!initial?id:'',tier,levels:lvlList,fixed,duplicate:dup,
            meta:{target,duration,trigger,maxStacks:choices.length}
          });
          return {on:enabled,tier,value:rawVal,changes:merged};
        }
        const trace=(n)=>promotion(a.level)>=2*n;
        function trueEffect(key,name,rate,concentrated=false){
          const id=ch.id+'-真伤-'+key,rt=runtime?.active?.[id],enabled=rt?!!rt.on:!a.off?.includes(id);
          const desc=(concentrated?'本次攻击合计 × ':'各目标原伤害 × ')+fmt(rate)+'%'+(concentrated&&count>1?'，集中至主目标':'');
          effects.push({owner,source:'真伤',id,name,desc,on:enabled,scope:concentrated?'main':'',changes:{truePct:rate},
            meta:{target:concentrated?'all':'self',duration:null,trigger:'passive',maxStacks:1}});
          if(enabled&&rate>0)trueEntries.push({name:ch.name+' · '+name,rate,desc,concentrated});
          return enabled;
        }
        fn({a,ch,self,owner,lc,s,trace,effect,buff,trueEffect});
      });
    }
    walk(({a,ch,self,s,trace,effect,buff,owner,trueEffect})=>{
      const id=String(ch.id),e=num(a.eidolon),t=params(a,getSkill(a,'Talent')),u=params(a,getSkill(a,'Ultra')),b=params(a,getSkill(a,'BPSkill'));
      const fx=(name,obj,scope)=>effect('角色',name,name,obj,scope);
      const soul=(n,obj,scope)=>{if(e>=n)effect('星魂',n,n+' 魂 · '+(ch.ranks[n-1]?.name||ch.name),obj,scope)};
      switch(id){
        case '1308': {
          if(ultimate)soul(4,{vuln:8});
          if(!self)break;
          const others=matches('Warlock')-1;
          if(trace(2)&&others>0&&(basic||bp||ult))fx('奈落 · '+others+' 名虚无队友',{final:others>=2||e>=2?60:15});
          if(ult)fx('红叶时雨 · 终结技期间',{pen:t[1]*100});
          if(trace(3))buff({key:'雷心',name:'雷心',values:stack(3,n=>({dmg:n*30})),duration:3,trigger:'onSkill'});
          soul(1,{crit:18},'');if(ultimate)soul(6,{pen:20});
          break;
        }
        case '1218': {
          const layers=e>=6?9:t[3];
          fx('烬煨 · '+layers+' 层',{vuln:100*(t[1]+(layers-1)*t[2])});
          if(ultimate)fx('鼎阵妙法 · 结界',{vuln:u[2]*100});
          soul(1,{dmg:40});soul(6,{pen:layers*3});
          if(self&&trace(2))fx('举炊',{atkPct:60*clamp(Math.floor((panels[owner].ehr+sharedEhr+(self?num(extra.ehr):0)-80)/15),0,4)});
          break;
        }
        case '1106':
          if(trace(2))fx('秘策',{ehr:10});
          fx('领域压制 · 通解',{shred:u[1]*100});
          if(self&&trace(1))fx('痛击',{dmg:20});
          if(self&&trace(3))buff({key:'追歼',name:'追歼 · 解除增益后',values:{dmg:20},initial:false,trigger:'onDispel'});
          if(self&&e>=2)buff({source:'星魂',key:2,name:'2 魂 · 疾进不止',values:{spdPct:10},initial:false,duration:2,trigger:'onDispel'});
          if(c.element==='Ice')soul(4,{pen:12},'main');
          if(self&&e>=6&&['110601','110602','110603'].includes(skill.id)&&!m.override){
            const p6=buff({source:'星魂',key:6,name:'6 魂 · 疲弱追击',values:[40],trigger:'onAttack',describe:()=>'受击目标额外附加 40% 攻击力冰伤'});
            if(p6.on){skill.mult=round(skill.mult+40);if(skill.adj>0)skill.adj=round(skill.adj+40);if(skill.far>0)skill.far=round(skill.far+40)}
          }
          break;
        case '1304':
          fx('坚垣筹码 · 持盾',{er:t[3]*100});
          fx('惊惶',{cd:u[2]*100},'main');
          if(self&&trace(1))fx('杠杆',{crit:clamp(2*Math.floor((s.def-1600)/100),0,48)});
          soul(1,{cd:20});soul(2,{pen:12},'main');
          if(self){soul(4,{defPct:40});soul(6,{dmg:Math.max(0,Math.min(team.filter(Boolean).length-1,3))*50})}
          break;
        case '1102':
          if(self){
            fx('再现 · 增幅',{dmg:t[0]*100,pen:trace(2)?25:0});
            if(trace(1))buff({key:'夜行 · 消灭 3 名敌人',name:'夜行',values:stack(3,n=>({dmg:n*50})),levels:['消灭 1 名','消灭 2 名','消灭 3 名'],tier:3,duration:3,trigger:'onKill'});
            fx('归刃 · 加速',{spdPct:b[1]*100*(e>=2?2:1)});
            soul(1,{crit:15,shred:20});
          }break;
        case '1306':
          if(carry||e>=6)fx('梦游鱼',{cd:panels[owner].cd*(b[0]+(e>=6?.3:0))+b[1]*100});
          fx('幻相与谜诡 · 3 层',{vuln:(t[1]+u[2])*t[3]*100});
          if(trace(3))fx('夜想曲',{atkPct:45,pen:(carry||e>=6)&&on(a,'角色','梦游鱼')?10:0});
          soul(1,{atkPct:40,spdPct:self?15:0});soul(2,{shred:30});break;
        case '1006':
          fx('账号已封禁',{shred:u[2]*100});
          fx('缺陷 · 防御力',{shred:t[1]*100},'main');
          fx('是否允许更改 · 全属性减抗',{pen:b[5]*100},'main');
          if(index===0&&enemy.res>0)fx('植入新弱点',{pen:b[3]*100},'main');
          if(self&&trace(3))fx('旁注',{atkPct:Math.min(50,Math.floor(s.ehr/10)*10)});
          soul(2,{vuln:20});
          if(self&&e>=4&&skill.id==='1100603'&&!m.override){
            const r4=buff({source:'星魂',key:4,name:'4 魂 · 反弹端口',values:stack(5,n=>n*20),levels:stack(5,n=>n+' 个负面'),tier:5,trigger:'onUlt',describe:(_,v)=>'每目标额外量子附加伤 +'+v+'%'});
            if(r4.on){skill.mult=round(skill.mult+r4.value);skill.adj=round(skill.adj+r4.value);skill.far=round(skill.far+r4.value)}
          }
          if(self&&e>=6)buff({source:'星魂',key:6,name:'6 魂 · 重叠网络',values:stack(5,n=>({dmg:n*20})),levels:stack(5,n=>n+' 个负面'),tier:5,trigger:'passive'});break;
        case '1208':
          fx('穷观阵 · 鉴知',{crit:b[4]*100,hp:s.hp*b[3]});soul(1,{cd:30});
          if(self&&e>=6&&skill.id==='120803'&&!m.override){
            const r6=buff({source:'星魂',key:6,name:'6 魂 · 种陵',values:[60,120,180,240],levels:['25% 累计损血','50% 累计损血','75% 累计损血','满额 120% 生命上限'],tier:4,trigger:'onUlt',describe:(_,v)=>'终结技全体倍率额外 +'+v+'% 生命上限'});
            if(r6.on){skill.mult=round(skill.mult+r6.value);skill.adj=round(skill.adj+r6.value);skill.far=round(skill.far+r6.value)}
          }break;
        case '1220':
          if(self){
            fx('雷狩 · 追加攻击后',{dmg:t[4]*100});
            if(ult&&!enemy.broken)fx('终结技 · 未破韧削韧效率',{wbe:u[1]*100});
            if(trace(2)&&fua)fx('解形',{cd:36});
            if(trace(3))fx('电举 · 已施放战技',{atkPct:48});
            if(ult&&e>=1&&!m.override){
              const first=(u[3]-u[0])/6;
              soul(1,{final:100*(first*1.5+u[0]*.5)/u[3]});
            }
            soul(4,{spdPct:8,wbe:talent?100:0});if(ultimate)soul(6,{pen:20});
          }break;
        case '1309': {
          fx('翎之咏叹调',{dmg:b[0]*100});
          const lc=getCone(a);
          const atk=panels[owner].atk+getBase(a).base.atk*(lc?.id==='23026'&&on(a,'光锥',23026)?lc.params[a.rank-1][3]:0);
          fx('协奏',{atk:atk*u[0]+u[2]});
          fx('调性合颂',{cd:t[0]*100});
          if(fua&&trace(2))fx('即兴装饰',{cd:25});
          soul(1,{pen:24});soul(2,{spdPct:16});soul(4,{er:50});
          if(self&&skill.id==='130903'&&e>=6)buff({source:'星魂',key:6,name:'6 魂 · 月隐的午夜',values:[450],fixed:true,trigger:'onUlt',describe:()=>'协奏物理附加伤固定暴伤 150% → 600%'});
          break;
        }
        case '1112':
          if(fua){
            fx('负债证明',{vuln:b[1]*100},'main');
            if(e>=1)buff({source:'星魂',key:1,name:'1 魂 · 被执行',values:stack(2,n=>({cd:n*25})),tier:2,scope:'main',target:'all',trigger:'onFua'});
          }
          if(self&&trace(2))buff({key:'金融动荡',name:'金融动荡 · 火属性弱点',values:{dmg:15},initial:false,trigger:'passive'});
          if(self&&(bp||talent)&&!m.override){
            if(fx('涨幅惊人',{cd:u[1]*100}))skill.mult+=u[0]*100;
            soul(6,{pen:10});
          }break;
        case '1101':
          if(carry)fx('作战再部署',{dmg:b[0]*100});
          fx('贝洛伯格进行曲',{atkPct:u[0]*100,cd:panels[owner].cd*u[1]+u[2]*100});
          if(self&&basic&&trace(1))fx('号令',{crit:100});
          if(trace(2))fx('阵地',{defPct:20});
          if(trace(3))fx('军势',{dmg:10});if(carry)soul(2,{spdPct:30});break;
        case '1202':
          if(self&&trace(1))fx('驻晴',{spdPct:20});
          if(self&&basic&&trace(2))fx('止厄',{dmg:40});
          if(carry){
            fx('赐福',{atk:Math.min(base.atk*b[1],s.atk*b[3])});fx('庆云光覆仪祷',{dmg:u[2]*100});soul(1,{spdPct:20});
            if(!m.override&&dmgType==='direct'&&skill.stat==='atk'){
              const addM=round((num(b[0])+(e>=4?.2:0))*100);
              const bRes=buff({key:'赐福附加伤',name:'赐福 · 雷属性附加伤害',values:[addM],initial:false,target:'carry',trigger:'onAttack',
                describe:(_,v)=>'主目标附加 '+fmt(v)+'% 主 C 攻击力雷伤'+(e>=4?'（含 4 魂 +20%）':'')});
              if(bRes.on)skill.mult=round(skill.mult+bRes.value);
            }
          }break;
        case '1303':{
          if(self&&enemy.broken)soul(4,{be:100});
          const be=s.be+(trace(1)?20:0)+(e>=4&&enemy.broken?100:0);
          fx('弦外音',{dmg:b[0]*100+(trace(3)?6*clamp(Math.floor((be-120)/10),0,6):0),wbe:b[1]*100});
          fx('残梅绽',{pen:u[0]*100});if(!self)fx('分型的螺旋',{spdPct:t[0]*100});
          if(trace(1))fx('物体呼吸中',{be:20});
          soul(1,{shred:20});if(enemy.broken)soul(2,{atkPct:40});break;
        }
        case '1313':
          if(!carry)break;
          fx('纸与仪典的恩赐',{dmg:(b[1]+(hasSummonFor(c,index)?b[3]:0))*100});
          if(e>=6)buff({key:'倾诉之肉身',name:'倾诉之肉身（6 魂可叠 3 层）',values:stack(3,n=>({crit:round(n*t[0]*100)})),tier:3,duration:4,target:'carry',trigger:'onSkill'});
          else fx('倾诉之肉身',{crit:t[0]*100});
          if(!self)fx('蒙福者',{cd:u[1]*panels[owner].cd+u[3]*100});
          soul(1,{shred:summon?40:16});if(!self)soul(2,{dmg:30});break;
        case '1403':{
          fx('神启',{pen:b[0]*100});fx('结界',{vuln:u[1]*100});
          if(e>=1&&on(a,'角色','结界')&&skill.id!=='130903')trueEffect('tribbie','1 魂 · 拾起砂糖的祭典',24,true);
          if(self&&trace(1))buff({key:'城墙外的羊羔儿',name:'城墙外的羊羔儿',values:stack(3,n=>({dmg:n*72})),duration:3,trigger:'onFua'});
          if(self&&trace(2))fx('长翅膀的玻璃球',{hp:panels.reduce((v,q)=>v+num(q?.hp)*.09,0)});
          if(self&&skill.id==='1403-zone'&&!m.override){
            const cyrene=team.find(q=>q?.id==='1415');
            const gateAdd=cyrene&&on(cyrene,'角色','献予「门径」之诗')?1:0;
            const hits=count+(e>=2?1:0)+gateAdd;
            skill.mult=round(num(u[2])*100*hits);
            if(e>=2)soul(2,{final:20});
          }
          soul(4,{shred:18});if(self&&talent)soul(6,{dmg:729});break;
        }
        case '1406':
          if(self)fx('空手套白银',{atkPct:b[4]*100});
          if(trace(3))fx('偷天换日',{vuln:40,cd:self&&talent?100:0});
          if(self&&trace(1))fx('神行宝鞋',{crit:s.spd>=170?50:s.spd>=140?25:0});
          if(self)soul(1,{atkPct:80});soul(2,{vuln:30});
          if(self&&talent&&skill.id==='140604')soul(6,{dmg:350});break;
        case '1409':{
          fx('雨过天晴',{hpPct:u[2]*100+(e>=1?50:0),hp:u[3]});
          if(self&&summon)buff({key:'疗愈世间的晨曦',name:'疗愈世间的晨曦',values:stack(3,n=>({dmg:round(n*t[2]*100)})),duration:2,trigger:'onHeal',target:'memosprite'});
          if(self&&trace(1)){
            fx('阴云莞尔',{crit:100});
            buff({key:'阴云莞尔低血',name:'阴云莞尔 · 目标生命 ≤ 50%',values:{heal:25},initial:false,trigger:'onHealLowHp'});
          }
          if(self&&trace(2))fx('雷雨轻柔',{er:50});
          soul(2,{spdPct:30});
          if(self&&trace(3)){
            const curSpd=e>=4?full().spd:s.spd;
            if(curSpd>200){
              const over=clamp(Math.floor(curSpd-200),0,200);
              fx('暴风停歇',{hpPct:20,heal:over,cd:e>=4?over*2:0});
            }
          }
          soul(6,{pen:20});break;
        }
        case '1407':{
          fx('遗世冥域',{pen:u[3]*100});
          const roar=params(a,ch.skills.find(z=>z.id==='1140705'));
          if(roar[0])fx('震彻寂壤的怒啸',{dmg:roar[0]*100});
          if(e>=4)buff({source:'星魂',key:4,name:'4 魂 · 拥悲怜哀歌安眠',values:[20],target:'all',trigger:'passive',describe:()=>'受治疗回复量 +20%'});
          if(self){
            buff({key:'新蕊',name:'新蕊',values:stack(3,n=>({dmg:round(n*t[1]*100)})),duration:3,trigger:'onHpLoss'});
            if(trace(2))fx('倒置的火炬',{spdPct:40});
            if(trace(3)&&skill.id==='1140706'){
              buff({key:'西风的驻足',name:'西风的驻足',values:stack(6,n=>({dmg:n*30})),tier:e>=2?6:4,duration:1,trigger:'onSkill:1140702',target:'memosprite'});
            }else if(trace(3)&&skill.id==='1140702'){
              const p2=params(a,ch.skills.find(z=>z.id==='1140702'));
              const extra=e>=2?4:2,sum=p2[1]+p2[2]+extra*p2[3];
              const weighted=sum>0?(p2[1]*1+p2[2]*2+p2[3]*(e>=2?18:7))/sum:0;
              fx('西风的驻足 · 连喷各段均值',{dmg:round(weighted*30)});
            }
            if(['140709','1140701','1140702','1140706'].includes(skill.id)&&e>=1){
              buff({source:'星魂',key:1,name:'1 魂 · 雪地的圣女，付记忆入殓',values:[{final:20},{final:40}],levels:['≤ 80% 血','≤ 50% 血'],tier:2,trigger:'onTargetHp',target:'memosprite'});
            }
            soul(6,{pen:20});
          }
          break;
        }
        case '1414':{
          if(carry&&!self){
            if(trace(1))fx('同袍 · 神秀',{atk:s.atk*.15});
            soul(1,{pen:18});
            if(!m.override&&dmgType==='direct'&&skill.stat==='atk'){
              const mul2=e>=2?2:1, aoeD=round(num(u[7])*mul2*100), stD=trace(3)?round(40*mul2):0;
              const dRes=buff({key:'强化龙灵同袍伤',name:'强化【龙灵】· 同袍附加伤害',values:[aoeD+stD],initial:false,target:'carry',trigger:'onDragonFua',
                describe:()=>'全体 '+fmt(aoeD)+'%'+(stD?' + 主目标 '+fmt(stD)+'%':'')+' 同袍攻击力相应属性附加伤'});
              if(dRes.on){skill.mult=round(skill.mult+aoeD+stD);skill.adj=round(skill.adj+aoeD);skill.far=round(skill.far+aoeD)}
              if(e>=6){
                const e6Res=buff({source:'星魂',key:'6-ult',name:'6 魂 · 终结技同袍全体附加伤',values:[330],initial:false,target:'carry',trigger:'onUlt',
                  describe:()=>'丹恒开大触发全体 330% 同袍攻击力相应属性附加伤'});
                if(e6Res.on){skill.mult=round(skill.mult+330);skill.adj=round(skill.adj+330);skill.far=round(skill.far+330)}
              }
            }
          }
          soul(6,{vuln:20,shred:carry&&!self?12:0});break;
        }
        case '1412':
          if(!self&&carry){
            fx('军功',{atk:s.atk*t[1]});
            const peerOn=bp&&fx('爵位',{cd:b[0]*100,pen:b[4]*100});
            soul(1,{shred:16+(peerOn?20:0)});
            soul(2,{dmg:40});
          }
          if((self||carry)&&trace(3))fx('征服者',{spd:20});
          if(self){
            if(trace(1))fx('来者',{cd:clamp(Math.floor((full().atk-2000)/100)*18,0,360)});
            if(trace(2))fx('见者',{crit:100});
            soul(2,{dmg:160});
          }
          if(self||carry)soul(6,{pen:20});break;
        case '1217':
          if(!self)fx('终结技',{atkPct:u[1]*100+(trace(2)&&c.max_sp>=160?24:0)});
          soul(1,{spdPct:12,heal:self?20:0});
          if(self&&e>=4)buff({source:'星魂',key:4,name:'4 魂 · 坐卧不安（按目标损血）',values:[{heal:20},{heal:40},{heal:60},{heal:80}],levels:['25% 损血','50% 损血','75% 损血','满额 80%'],tier:2,initial:false,trigger:'onHeal'});
          soul(6,{dmg:50});break;
        case '1215':
          fx('承负',{dmg:(t[0]+(e>=6?.1:0))*100});
          if(self)soul(2,{spdPct:20});
          if(carry){
            if(trace(1))fx('录事',{atkPct:10});
            const spdSrc=s.spd+(e>=2?getBase(a).base.spd*.2:0);
            fx('终结技',{spd:spdSrc*u[2],atkPct:u[0]*100});
          }break;
        case '1009':{
          const st=buff({key:'蓄能',name:'天象学 · 蓄能',values:stack(t[1]||5,n=>({atkPct:round(n*t[0]*100),defPct:self&&trace(3)?n*6:0})),target:'all',trigger:'onAttack'});
          fx('星空祝言',{spd:u[0]});
          if(c.element==='Fire'&&trace(2))fx('点燃',{dmg:18});
          if(self&&e>=4&&st.on&&st.tier>=2)soul(4,{err:15});break;
        }
        case '1207':
          fx('鸣弦号令',{atkPct:b[1]*100});fx('贯云饮羽',{crit:u[1]*100,cd:u[2]*100});
          if(c.element==='Imaginary'&&trace(2))fx('迟彝',{dmg:12});
          soul(1,{spdPct:10});
          if(self){
            soul(4,{dmg:30});
            if(skill.id==='120701'&&!m.override){
              const yk=buff({key:'箭彻七札',name:'箭彻七札 · 强化普攻',values:[round(num(t[0])*100)],trigger:'onBasic',describe:(_,v)=>'普攻额外 +'+fmt(v)+'% 虚数伤害且削韧翻倍'});
              if(yk.on){skill.mult=round(skill.mult+yk.value);skill.toughMain*=2}
            }
          }break;
        case '1224':{
          if(!self&&carry){fx('师父',{spdPct:b[0]*100});if(trace(3))fx('斡波',{be:36,cd:60})}
          if(self){
            const shifu=team.find((q,j)=>q&&j!==owner&&j===recipient)||team.find((q,j)=>q&&j!==owner);
            const shifuPath=shifu?getChar(shifu).path:'';
            const isSupShifu=['Shaman','Warlock','Knight','Priest'].includes(shifuPath);
            if(shifu)soul(1,{spdPct:10});
            if(['122401','122408','1224-e2'].includes(skill.id)){
              if(isSupShifu){
                const res=buff({key:'师父削韧',name:'师父，请喝茶！· 削韧翻倍',values:[1],describe:()=>'普攻/强普/2魂追击基础削韧 +100%',trigger:'passive'});
                if(res.on)skill.toughMain*=2;
              }else if(shifu&&!m.override){
                const hits=skill.id==='122408'?3:1;
                const res=buff({key:'师父附加',name:'师父，请喝茶！· 附加伤害',values:[round(hits*b[1]*100)],describe:(_,v)=>'附加倍率 +'+fmt(v)+'%',trigger:'passive'});
                if(res.on)skill.mult=round(skill.mult+res.value);
              }
            }
            if(skill.id==='122408'){
              fx('师父，我悟了！',{dmg:t[1]*100});
              soul(6,{cd:50});
            }
          }break;
        }
        case '1223':
          if(fua&&trace(3))fx('猎物',{vuln:25},'main');soul(2,{cd:40},'main');if(self)soul(4,{dmg:30});break;
        case '1314':{
          if(!self&&carry)fx('收债人',{spd:b[0]});
          if(self){
            const dp=[15,30,50];
            const dRes=buff({key:'当品',name:'剔烁之牙 · 当品',values:dp.map(n=>({cd:round(n*t[0]*100),atkPct:trace(3)?round(n*.5):0})),levels:dp.map(n=>n+' 层'),tier:3,trigger:'passive'});
            if(talent)soul(1,{dmg:32});
            if(dRes.on&&dp[dRes.tier-1]>=15)soul(2,{crit:18});
            soul(4,{shred:12});soul(6,{pen:20});
            if(skill.id==='131404'&&!m.override){
              const enhM=round(num(u[0])*100);
              const uRes=buff({key:'终结技强化追击',name:'终结技强化 · 剔烁之牙',values:[enhM],trigger:'onUlt',describe:(_,v)=>'天赋全体追击倍率额外 +'+fmt(v)+'%'});
              if(uRes.on){skill.mult=round(skill.mult+enhM);skill.adj=round(skill.adj+enhM);skill.far=round(skill.far+enhM)}
            }
          }break;
        }
        case '1307':{
          if(trace(3))fx('烛影朕兆',{dmg:Math.min(72,.6*(panels[owner].ehr+sharedEhr+(self?num(extra.ehr):0)))});
          fx('沉醉于彼界的臂湾 · 揭露',{vuln:u[2]*100});
          soul(4,{vuln:20});
          fx('战技 · 防御降低',{shred:b[3]*100},trace(2)?'':'near');
          if(self&&skill.id==='1307-dot'){
            fx('无端命运的机杼 · 奥迹穿防',{dotShred:t[6]*100});
            const tiers=e>=6?[1,7,15,30,50,80]:[1,7,15,30,50];
            const res=buff({key:'奥迹层数',name:'奥迹层数',values:tiers,levels:tiers.map(n=>n+' 层'),tier:e>=2?4:2,
              describe:(_,n)=>'主目标奥迹倍率 '+fmt((num(t[0])+n*num(t[2]))*100)+'%',trigger:'passive'});
            if(res.on&&!m.override)skill.mult=round((num(t[0])+res.value*num(t[2]))*100);
          }
          if(['Wind','Physical','Fire','Thunder'].includes(c.element))soul(1,{pen:25});break;
        }
        case '1210':{
          const maxL=t[5]+(e>=6?1:0);
          buff({key:'吞火',name:'古来君子养艺人 · 吞火',values:stack(maxL,n=>({vuln:round(n*t[3]*100)})),target:'all',duration:3,trigger:'onBurn'});
          if(self&&trace(3))fx('逾锋 · 目标灼烧',{dmg:20});
          if(self&&skill.id==='121003'){
            const burnR=num(b[3])+(e>=2?.4:0),det=round(num(u[1])*burnR*100);
            const res=buff({key:'终结技引爆',name:'给您来段看家戏 · 引爆灼烧',values:[det],describe:(_,v)=>'全体立即结算灼烧 '+fmt(v)+'% 攻击力',trigger:'onUlt'});
            if(res.on)dotProcs.push({name:'桂乃芬 · 终结技引爆灼烧',desc:'立即引爆 '+fmt(u[1]*100)+'% 灼烧伤害',mult:det,adj:det,far:det});
          }break;
        }
        case '1111':{
          fx('终结技 · 易伤',{vuln:u[2]*100},'main');
          if(self){
            soul(1,{dmg:15});
            if(e>=4)buff({source:'星魂',key:4,name:'4 魂 · 百折不回',values:stack(4,n=>({atkPct:n*5})),trigger:'onWill'});
            if(skill.id==='111108'){
              const hits=trace(3)?4.5:3,rate=num(t[1])+(e>=6?hits*.08:0),det=round(rate*num(b[3])*100);
              const res=buff({key:'碎天拳引爆',name:'火花四溅 · 裂伤引爆',values:[det],describe:(_,v)=>'主目标立即引爆裂伤 '+fmt(v)+'% 攻击力',trigger:'onEnhBasic'});
              if(res.on)dotProcs.push({name:'卢卡 · 裂伤引爆',desc:'引爆 '+fmt(rate*100)+'% 裂伤（按攻击上限）',mult:det,adj:0,far:0});
            }
          }break;
        }
        case '1225':{
          const allFox=e>=6;
          if(allFox||carry){
            fx('狐祈',{be:b[1]*100});
            soul(1,{wbe:50});soul(4,{breakDmg:20});
          }
          fx('狐祈 · 防御降低',{shred:b[3]*100});
          if(self){
            if(trace(2))fx('涂山玄设',{be:30});
            soul(6,{wbe:50});
          }
          if(!self&&trace(3)){
            const fBe=panels[owner].be+(trace(2)?30:0);
            const per=6+(fBe>=220?12:0);
            buff({key:'玑星太素',name:'玑星太素 · 破韧击破',values:stack(2,n=>({be:n*per})),initial:!!enemy.broken,target:'all',duration:2,trigger:'onBreak'});
          }
          const sbRate=round(num(t[0])*100);
          const sbRes=buff({key:'云火昭超击破',name:'善盈后福，德气流布 · 超击破',values:[sbRate],target:'all',trigger:'passive',describe:(_,v)=>'全队超击破倍率 +'+fmt(v)+'%'});
          if(sbRes.on)superEntries.push({name:'忘归人 · 天赋超击破',mult:sbRate,bonus:0,desc:'攻击破韧目标转化 '+fmt(sbRate)+'% 超击破伤害'});
          break;
        }
        case '8005':case '8006':{
          fx('伴舞',{be:u[2]*100});
          if(self)soul(2,{err:25});
          if(!self)soul(4,{be:round((panels[owner].be+u[2]*100)*.15)});
          const t1Bonus=trace(1)?[60,50,40,30,20][clamp(count,1,5)-1]:0;
          const sbMult=round(num(u[1])*100);
          const sbRes=buff({key:'伴舞超击破',name:'喧嚣的舞灯巡游 · 伴舞超击破',values:[sbMult],target:'all',duration:3,trigger:'onUlt',
            describe:(_,v)=>'全队超击破 '+fmt(v)+'%'+(t1Bonus?' × (1 + '+t1Bonus+'% 卫我起舞)':'')});
          if(sbRes.on)superEntries.push({name:ch.name+' · 伴舞超击破',mult:sbMult,bonus:t1Bonus,desc:'伴舞 '+fmt(sbMult)+'%'+(t1Bonus?'（卫我起舞 +'+t1Bonus+'%）':'')});
          break;
        }
        case '1321':{
          const zoneRes=buff({key:'大丽花结界',name:'舔舐…背叛伸出火舌 · 结界',values:[{wbe:b[2]*100}],target:'all',duration:3,trigger:'onSkill'});
          if(zoneRes.on)dahliaUnbrokenSB=true;
          fx('败谢',{shred:u[2]*100});
          if(trace(1)&&!self)fx('又一场葬礼',{be:round(s.be*.24+50)});
          if(trace(3)){
            fx('弃旧，恋新 · 植入弱点加速',{spdPct:30});
            if(c.element==='Fire'&&(skill.id==='1131009'||skill.id==='132103')){
              const t3Fix=buff({key:'火弱固定削韧',name:'弃旧，恋新 · 固定削韧',values:[20],trigger:'onImplant',
                describe:(_,v)=>skill.id==='132103'?'植入弱点全体各额外固定削韧 +'+v:'植入弱点主/邻各额外固定削韧 +'+v});
              if(t3Fix.on){
                fixedToughBonus.main+=20;fixedToughBonus.adj+=20;
                if(skill.id==='132103')fixedToughBonus.far+=20;
              }
            }
          }
          const isDancer=self||carry;
          if(e>=1||isDancer){
            const sbRate=round(num(t[4])*100+(e>=1&&isDancer?40:0));
            const sbRes=buff({key:'共舞者超击破',name:'谁在害怕康士坦丝？· 共舞超击破',values:[sbRate],target:e>=1?'all':'carry',trigger:'passive',
              describe:(_,v)=>'超击破倍率 +'+fmt(v)+'%'});
            if(sbRes.on)superEntries.push({name:'大丽花 · 共舞者超击破',mult:sbRate,bonus:0,desc:(isDancer?'共舞者 ':'全队 ')+fmt(sbRate)+'% 超击破'});
          }
          if(self&&skill.id==='132104'){
            const fuaSB=round(num(t[2])*100);
            superEntries.push({name:'大丽花 · 追击专属超击破',mult:fuaSB,bonus:0,desc:'天赋追击额外 '+fmt(fuaSB)+'% 超击破'});
          }
          if(e>=1&&isDancer){
            const e1T=clamp(maxToughness*.25,10,300);
            const e1Res=buff({source:'星魂',key:1,name:'1 魂 · 固定削韧（每目标限 1 次）',values:[e1T],initial:false,trigger:'onAttack',describe:(_,v)=>'受击目标额外固定削韧 +'+fmt(v)});
            if(e1Res.on){fixedToughBonus.main+=e1T;fixedToughBonus.adj+=e1T;fixedToughBonus.far+=e1T}
          }
          soul(2,{pen:20});soul(4,{vuln:12});
          if(isDancer)soul(6,{be:150});
          break;
        }
        case '1507':
          fx('煞火缠身',{shred:u[6]*100,vuln:u[3]*100});
          if(self)fx('无量忿怒',{crit:u[1]*100,cd:u[2]*100});
          if(trace(3))fx('万淬心 · 结界',{dmg:(e>=4?100:50)+((matches('Warlock')>1?ultimate:self)?75:0)});
          soul(1,{pen:20});
          if(fua||ultimate)soul(2,{dmg:75});
          break;
        case '1004':{
          fx('失重',{shred:t[1]*100});
          if(trace(1))buff({key:'惩戒',name:'惩戒',values:stack(10,n=>({dmg:n*10})),duration:2,trigger:'onHitWeightless',target:'all'});
          soul(4,{pen:30});
          if(self&&(bp||ult))soul(6,{crit:30,cd:60});
          if(self&&trace(3))fx('裁决',{atkPct:clamp(Math.floor((s.ehr-40)/10)*20,0,80)});
          if(self&&!m.override&&['1100401','1100402','1100403'].includes(skill.id)){
            const tM=round(num(t[0])*100);
            const tRes=buff({key:'时空扭曲附加',name:'时空扭曲 · 减速附加伤害',values:[tM],initial:true,trigger:'onHitSlow',
              describe:()=>skill.id==='1100402'?'5 段每段命中附加 '+fmt(tM)+'% 攻击力虚数伤（共 '+fmt(tM*5)+'%）':'命中目标各附加 '+fmt(tM)+'% 攻击力虚数伤'});
            if(tRes.on){
              if(skill.id==='1100402'){skill.mult=round(skill.mult+tM);skill.random=round(skill.random+4*tM)}
              else{skill.mult=round(skill.mult+tM);if(skill.adj>0)skill.adj=round(skill.adj+tM);if(skill.far>0)skill.far=round(skill.far+tM)}
            }
            if(trace(2)&&(skill.id==='1100401'||skill.id==='1100402')){
              const jMult=skill.id==='1100401'?round(num(params(a,getSkill(a,'Normal'))[0])*80):round(num(b[0])*120);
              const jRes=buff({key:'审判附加',name:'审判 · 额外附加伤害',values:[jMult],initial:true,trigger:'onAttack',
                describe:(_,v)=>'额外造成 '+fmt(v)+'% 攻击力虚数附加伤害'});
              if(jRes.on)skill.mult=round(skill.mult+jRes.value);
            }
            if(e>=1&&(skill.id==='1100402'||skill.id==='1100403')){
              const e1M=round(num(u[0])*40);
              const e1Res=buff({source:'星魂',key:1,name:'1 魂 · 名的传承',values:[e1M],trigger:'onAttack',
                describe:(_,v)=>'每名【失重】目标额外 +'+fmt(v)+'% 攻击力虚数附加伤'});
              if(e1Res.on){skill.mult=round(skill.mult+e1M);if(skill.id==='1100403'){skill.adj=round(skill.adj+e1M);skill.far=round(skill.far+e1M)}}
            }
          }
          break;
        }
        case '1001':
          if(self&&e>=4&&skill.id==='100104'){
            const r4=buff({source:'星魂',key:4,name:'4 魂 · 不愿再失去',values:[round(full().def*.3)],trigger:'onCounter',describe:(_,v)=>'反击基础伤害值 +'+fmt(v)+'（30% 防御力）'});
            if(r4.on)flatBaseBonus+=r4.value;
          }break;
        case '1104':
          if(self&&trace(3))fx('战意',{atk:round(s.def*.35)});
          soul(4,{er:20});break;
        case '1105':
          if(self){
            if(trace(2))fx('医者',{heal:10});
            buff({key:'生机焕发',name:'生机焕发 · 目标生命 ≤ 30%',values:{heal:round(num(t[1])*100)},initial:false,trigger:'onHealLowHp'});
            if(e>=6&&skill.id==='110501'){
              const r6=buff({source:'星魂',key:6,name:'6 魂 · 医者仁心',values:[round(full().hp*.4)],trigger:'onBasic',describe:(_,v)=>'普攻基础伤害值 +'+fmt(v)+'（40% 生命上限）'});
              if(r6.on)flatBaseBonus+=r6.value;
            }
          }break;
        case '1110':
          if(carry)fx('求生反应',{hp:round(s.hp*(num(b[0])+(e>=6?.06:0))+num(b[1])),atk:e>=4?round(s.hp*.03):0,er:e>=6?30:0});
          if(self&&e>=1)buff({source:'星魂',key:1,name:'1 魂 · 踏雪寻迹（目标生命 ≤ 50%）',values:{heal:20},initial:false,trigger:'onHealLowHp'});break;
        case '1211':
          if(trace(1))fx('岐黄精义',{hpPct:10});
          if(self)soul(2,{heal:15});
          if(carry&&e>=4)buff({source:'星魂',key:4,name:'4 魂 · 肘后备急',values:stack(3,n=>({dmg:n*10})),tier:3,duration:2,target:'carry',trigger:'onSkillHeal'});break;
        case '8003':case '8004':
          if(self){
            if(trace(3))fx('行胜思',{atkPct:15});
            if(e>=6)buff({source:'星魂',key:6,name:'6 魂 · 城垒构筑',values:stack(3,n=>({defPct:n*10})),tier:3,trigger:'onAttack'});
            if(e>=1&&['800301','800401','800308','800408'].includes(skill.id)){
              const isEnh=['800308','800408'].includes(skill.id), defNow=full().def, addB=round(defNow*(isEnh?.5:.25));
              const r1=buff({source:'星魂',key:1,name:'1 魂 · 大地芯髓',values:[addB],trigger:'onBasic',describe:(_,v)=>'基础伤害值 +'+fmt(v)+'（'+(isEnh?50:25)+'% 防御力）'});
              if(r1.on)flatBaseBonus+=r1.value;
            }
          }break;
        case '1002':if(self){
          fx('天赋 · 风穿',{pen:t[0]*100});
          if(trace(2))fx('绝影',{spdPct:20});
          if(basic&&trace(3))fx('罡风 · 减速目标',{dmg:40});
          soul(1,{crit:12});
          if(skill.id==='100203'&&!m.override){
            const addU=round(num(u[1])*100);
            const sRes=buff({key:'减速终结技',name:'洞天幻化 · 减速额外倍率',values:[addU],trigger:'onTargetSlow',describe:(_,v)=>'终结技倍率额外 +'+fmt(v)+'%'});
            if(sRes.on)skill.mult=round(skill.mult+addU);
          }
        }break;
        case '1014':if(self){
          fx('炉心共鸣',{dmg:t[2]*100});
          if(trace(1))fx('龙之骑士',{crit:20});
          if(trace(3)){
            fx('星之冠冕 · 战技暴伤',{cd:50});
            buff({key:'星之冠冕叠层',name:'星之冠冕 · 炉心叠层',values:stack(8,n=>({cd:n*4})),tier:8,trigger:'passive'});
          }
          if(ult)soul(1,{dmg:60});
          if(e>=2)buff({source:'星魂',key:2,name:'2 魂 · 尘封的圆桌誓言',values:stack(15,n=>({shred:n})),tier:15,trigger:'passive'});
          if(e>=4)buff({source:'星魂',key:4,name:'4 魂 · 十六个冬日的奇遇',values:[{pen:8},{pen:12},{pen:16},{pen:20}],levels:['常驻 8%','1 层 (12%)','2 层 (16%)','满 3 层 (20%)'],tier:4,trigger:'onUlt'});
          if(ult)soul(6,{pen:20});
          if(skill.id==='101402'&&!m.override){
            const perC=round(num(b[3])*100+(e>=2?7:0));
            const cRes=buff({key:'炉心满能战技',name:'风王铁槌 · 消耗炉心满能',values:[4,8,12].map(n=>round(n*perC)),levels:['4 点炉心','8 点炉心','12 点炉心'],tier:2,trigger:'onSkill',describe:(_,v)=>'战技主/邻倍率额外 +'+fmt(v)+'%'});
            if(cRes.on){skill.mult=round(skill.mult+cRes.value);skill.adj=round(skill.adj+cRes.value)}
          }
          if(skill.id==='101408'&&!m.override&&count<=2){
            const p08=params(a,ch.skills.find(z=>z.id==='101408'));
            const extraM=round(num(count===1?p08[3]:p08[2])*100);
            skill.mult=round(skill.mult+extraM);skill.adj=round(skill.adj+extraM);skill.far=round(skill.far+extraM);
          }
        }break;
        case '1015':
          if(c.element==='Quantum')soul(2,{pen:20},'main');
          if(self){
            if(bp)buff({key:'回路连接',name:'回路连接 · 战技叠层',values:stack(e>=6?3:2,n=>({dmg:round(n*b[1]*100)})),tier:e>=6?3:2,trigger:'onSkill'});
            if(trace(3))fx('守护者',{cd:120});
            if(ult)soul(4,{dmg:150});
            if(bp)soul(6,{shred:20});
          }break;
        case '1205':if(self){
          fx('地狱变',{dmg:b[3]*100});if(talent&&trace(3))fx('坏劫隳亡',{dmg:20});
          soul(2,{crit:15});
          if(e>=4)buff({source:'星魂',key:4,name:'4 魂 · 泉台歧路',values:stack(2,n=>({hpPct:n*20})),tier:2,trigger:'onHpLoss'});
        }break;
        case '1212':if(self&&(ult||skill.id==='1121209')){
          fx('转魄',{crit:t[6]*100,dmg:ult&&trace(1)?20:0,er:trace(1)?35:0});
          const maxM=t[3]||5;
          buff({key:'月色',name:'月色 · 暴伤叠层',values:stack(maxM,n=>({cd:round(n*(t[2]*100+(e>=4?20:0)))})),tier:maxM,trigger:'onHpLoss'});
          if(trace(3))buff({key:'霜魄',name:'霜魄 · 朔望溢出穿防',values:{shred:25},trigger:'onOverflow'});
          if(e>=1){
            soul(1,{cd:36});
            if(!m.override){
              const e1M=buff({source:'星魂',key:'1-hit',name:'1 魂 · 额外 80% 生命冰伤',values:[80],trigger:'onAttack',describe:()=>'主目标额外造成 80% 生命上限冰伤'});
              if(e1M.on)skill.mult=round(skill.mult+80);
            }
          }
          if(skill.id==='1121209')soul(2,{dmg:80});
          soul(6,{pen:30});
        }break;
        case '1213':if(self){
          const hits=({'121312':7,'121310':5,'121308':3,'121301':2,'121303':3})[skill.id]||1;
          const maxK=(t[1]||6)+(e>=1?4:0), stepK=e>=1?2:1;
          let sumK=0;for(let k=0;k<hits;k++)sumK+=Math.min(maxK,k*stepK);
          fx('亢心 · 各段均值',{dmg:round((sumK/hits)*t[0]*100)});
          if(e>=4)fx('叱咤 · 4 魂满层',{cd:round((b[1]||4)*b[0]*100)});
          else if(hits>=4)fx('叱咤 · 各段均值',{cd:(hits-3)*(hits-2)*50*b[0]/hits});
          if(trace(3)&&enemy.res===0)fx('起蛰 · 虚数弱点',{cd:24});
          if(skill.id==='121312'&&e>=6)buff({source:'星魂',key:6,name:'6 魂 · 见谯',values:stack(3,n=>({pen:n*20})),levels:['1 次队友大招','2 次队友大招','3 次队友大招'],tier:3,trigger:'onAllyUlt'});
        }break;
        case '1201':if(self){
          const perB=round(b[1]*100+(trace(2)?10:0));
          buff({key:'海底捞月',name:'海底捞月 · 抽牌增伤',values:stack(b[2]||4,n=>({dmg:round(n*perB)})),tier:b[2]||4,trigger:'onSkill'});
          if(['120108','1201-e4'].includes(skill.id)||ult)fx('暗杠',{atkPct:t[0]*100});
          if(trace(3))fx('抢杠',{spdPct:10});
          if(ult)soul(1,{dmg:10});
        }break;
        case '1204':if(self){
          if(trace(1)&&talent)fx('破阵',{cd:25});if(trace(3))fx('遣将',{crit:10});
          if(basic||bp||ult)soul(2,{dmg:20});
          if(talent&&e>=6)buff({source:'星魂',key:6,name:'6 魂 · 威灵有应破敌雠',values:[{vuln:28.8},{vuln:36}],levels:['10 段对单均值 (28.8%)','满 3 层 (36%)'],tier:1,scope:'main',trigger:'onFua'});
        }break;
        case '1221':if(self){
          if(ult){fx('格挡 · 反击',{cd:u[1]*100});soul(1,{dmg:20});soul(4,{er:50});soul(6,{crit:15,pen:20})}
          if(fua){if(trace(3))fx('真刚',{atkPct:30});soul(2,{shred:20})}
        }break;
        case '1305':if(self){
          if(trace(1)){
            const maxI=6+(e>=1?4:0);
            buff({key:'归纳',name:'归纳',values:stack(maxI,n=>({crit:round(n*2.5),cd:n*5})),tier:maxI,trigger:'onSkill'});
          }
          if(trace(3))buff({key:'推理',name:'推理 · 敌方负面数量',values:[{dmg:30},{dmg:40},{dmg:50}],levels:['3 个负面','4 个负面','≥ 5 个负面'],tier:3,trigger:'passive'});
          if(e>=2&&talent&&!m.override){
            const r2=buff({source:'星魂',key:2,name:'2 魂 · 微而足道',values:stack(4,n=>n*20),levels:stack(4,n=>n+' 个负面'),tier:4,trigger:'onFua',describe:(_,v)=>'追击附加 '+v+'% 攻击力虚数伤害'});
            if(r2.on)skill.mult=round(skill.mult+r2.value);
          }
          if(talent)soul(6,{dmg:50});
        }break;
        case '1312':{
          soul(2,{shred:16});
          if(self){
            if(ult&&trace(2))fx('锁接',{ehr:60});
            if(trace(3))buff({key:'传冲',name:'传冲 · 目标冻结',values:{cd:30},initial:ult,trigger:'onFrozen'});
            if(ult)soul(6,{dmg:30});
            if(skill.id==='131203'&&!m.override){
              const perH=round((num(u[1])+(e>=4?.06:0))*100);
              const e1Add=e>=1?Math.min(count,5):0;
              const hOpts=[3,5,8,10];
              const hRes=buff({key:'终结技段数',name:'要…要迟到了！· 攻击段数',values:hOpts.map(h=>h+e1Add),levels:hOpts.map(h=>(h+e1Add)+' 段'+(e1Add?' (含 1 魂 +'+e1Add+')':'')),tier:4,trigger:'onUlt',
                describe:(_,tot)=>'首段 '+fmt(perH)+'% + 其余 '+(tot-1)+' 段随机共 '+fmt((tot-1)*perH)+'%'});
              if(hRes.on){skill.mult=perH;skill.random=round((hRes.value-1)*perH);skill.toughMain=10;skill.toughRandom=(hRes.value-1)*5}
            }
          }break;
        }
        case '8001':case '8002':if(self){
          buff({key:'牵制盗垒',name:'牵制盗垒',values:stack(2,n=>({atkPct:round(n*t[0]*100),defPct:trace(2)?n*10:0})),tier:2,trigger:'onBreak'});
          if(trace(3)&&['800102','800202','800109','800209'].includes(skill.id))fx('斗志',{dmg:25},'main');
          if(enemy.broken)soul(4,{crit:25});
        }break;
        case '1310':{
          if(self){
            const comb=['1131008','1131009'].includes(skill.id);
            if(trace(3)){
              const atkNow=full().atk;
              fx('过载核心',{be:round(Math.max(0,Math.floor((atkNow-1800)/10))*.8)});
            }
            if(comb){
              fx('火萤Ⅳ型-完全燃烧',{spd:u[2],wbe:u[1]*100,breakVuln:u[0]*100});
              fx('茧式源火中枢',{er:t[3]*100});
              if(trace(1))fx('完全燃烧 · 击破特攻',{be:25});
              if(skill.id==='1131009')soul(1,{shred:15});
              soul(4,{er:50});soul(6,{pen:20,wbe:50});
              if(trace(2)){
                const beNow=full().be;
                const sbRes=buff({key:'自限装甲',name:'β模组-自限装甲 · 超击破',values:[100,150],levels:['BE ≥ 150% (100%)','BE ≥ 300% (150%)'],
                  initial:beNow>=150,tier:beNow>=300?2:1,trigger:'passive',describe:(_,v)=>'完全燃烧超击破倍率 +'+v+'%'});
                if(sbRes.on)superEntries.push({name:'流萤 · β模组超击破',mult:sbRes.value,bonus:0,desc:'完全燃烧转化 '+sbRes.value+'% 超击破伤害'});
              }
            }
          }break;
        }
        case '1315':{
          if(self){
            fx('绝命对峙',{vuln:b[0]*100},'main');
            soul(1,{shred:16});soul(2,{be:30});soul(4,{vuln:12},'main');
            if(trace(1)){
              const beNow=full().be;
              fx('幽灵装填',{crit:round(Math.min(30,beNow*.1)),cd:round(Math.min(150,beNow*.5))});
            }
            if(skill.id==='131508'){
              const pock=buff({key:'优势口袋',name:'轮中五豆 · 优势口袋',values:[1,2,3],levels:['1 层','2 层','3 层'],tier:3,trigger:'onBreak',
                describe:(_,n)=>'强普削韧 +'+(n*50)+'%，破韧附加 '+fmt(t[n-1]*100)+'% 物理击破'});
              if(pock.on){
                skill.toughMain=round(20*(1+.5*pock.value));
                if(enemy.broken){
                  const bm=round(num(t[pock.value-1])*100);
                  breakProcs.push({name:'波提欧 · 优势口袋物理击破',elem:'Physical',toughCap:160,
                    mult:e>=6?round(bm*1.4):bm,adj:e>=6?round(bm*.7):0,far:0,
                    desc:pock.value+' 层口袋 '+fmt(bm)+'%'+(e>=6?'（6 魂主目标 ×1.4、相邻 ×0.7）':'')+'（韧性上限 160）'});
                }
              }
            }
          }break;
        }
        case '1317':{
          if(trace(3)&&enemy.broken){
            const atkR=panels[owner].atk;
            fx('忍法帖•枯叶 · 击破易伤',{breakVuln:round(2+clamp(Math.floor((atkR-2400)/100),0,8))});
          }
          const seal=skill.id==='131718';
          if(seal)soul(4,{spdPct:12});
          if(self&&seal){
            fx('忍道•极•爱死天流 · 结印',{wbe:u[0]*100,be:u[1]*100});
            soul(1,{shred:15});
            const maxC=e>=6?15:10, defC=e>=6?10:5;
            const chg=buff({key:'堪忍袋',name:'忍•科学•堪忍袋 · 充能',values:stack(maxC,n=>n),levels:stack(maxC,n=>n+' 点充能'),tier:defC,trigger:'onBreak',
              describe:(_,n)=>'第 3 段全体附加 '+fmt((num(t[2])+n*num(t[4]))*100)+'% 虚数击破与 +'+(2+n)+' 全体削韧'});
            if(chg.on){
              const extraT=2+chg.value;
              skill.toughMain+=extraT;skill.toughAdj+=extraT;skill.toughFar+=extraT;
              const bm=round((num(t[2])+chg.value*num(t[4]))*100);
              breakProcs.push({name:'乱破 · 堪忍袋全体虚数击破',elem:'Imaginary',mult:bm,adj:bm,far:bm,
                desc:chg.value+' 点充能触发 '+fmt(bm)+'% 全体虚数击破伤害'});
            }
            if(trace(2)){
              const sbRes=buff({key:'海鸣超击破',name:'忍法帖•海鸣 · 超击破',values:[60],trigger:'passive',describe:()=>'结印强化普攻 60% 超击破'});
              if(sbRes.on)superEntries.push({name:'乱破 · 海鸣超击破',mult:60,bonus:0,desc:'结印强普转化 60% 超击破伤害'});
            }
          }break;
        }
        case '1301':
          fx('鏖战正酣 · 酩酊',{breakVuln:t[0]*100});
          if(self&&trace(1))fx('崭新配方',{heal:round(Math.min(75,full().be*.5))});
          if(self){soul(1,{er:50});soul(6,{be:20,wbe:20})}
          if(carry)soul(2,{er:30});break;
        case '1401':
          if(self)fx('终结技 · 攻击力',{atkPct:u[3]*100});
          if(trace(2)&&matches('Mage')>=2)fx('视界外来信',{cd:80});
          if(self&&skill.id==='140109'&&!m.override){
            const lvls=[15,25,42], mul=(matches('Mage')>=2?2:1)*(e>=1?1.5:1);
            const r42=buff({key:'解读层数',name:'解读 · 强化战技层数',values:lvls,levels:lvls.map(k=>k+' 层'),tier:3,trigger:'onEnhSkill',
              describe:(_,k)=>'主目标 +'+fmt(100*k*mul*t[0])+'% / 其他 +'+fmt(100*k*mul*t[1])+'%'});
            if(r42.on){
              const effN=r42.value*mul;
              skill.mult=round(skill.mult+100*effN*t[0]);skill.adj=round(skill.adj+100*effN*t[1]);skill.far=round(skill.far+100*effN*t[1]);
              if(trace(1)&&r42.value>=42)fx('冷漠的诚实 · 42 层解读',{dmg:50});
            }
          }
          if(self&&ult&&!m.override){
            let extraU=e>=6?(count===1?400:count===2?250:140):0;
            if(trace(3)){
              const mRes=buff({key:'谜底层数',name:'谜底 · 终结技倍率叠层',values:[33,66,99],levels:['33 层 (+33%)','66 层 (+66%)','满 99 层 (+99%)'],tier:3,trigger:'onUlt',describe:(_,v)=>'全体倍率额外 +'+v+'%'});
              if(mRes.on)extraU+=mRes.value;
            }
            if(extraU){skill.mult=round(skill.mult+extraU);skill.adj=round(skill.adj+extraU);skill.far=round(skill.far+extraU)}
          }
          if(c.path==='Mage')soul(4,{spdPct:12});if(self)soul(6,{pen:20});break;
        case '1405':
          if(trace(2)&&(matches('Mage')>=2||e>=6))fx('必要的留白',{dmg:50});
          if(self){
            if(trace(2)&&(matches('Mage')===1||e>=6))fx('必要的留白 · 自身',{cd:140});
            if(bp)fx('战技 · 目标数量',{dmg:b[2]*100*count});
            fx('质性揭露',{dmg:t[0]*100});
            if(trace(3))buff({key:'质性的嬗变',name:'质性的嬗变 · 敌方弱点数',values:stack(7,n=>({shred:n*4})),levels:stack(7,n=>n+' 个弱点'),tier:7,trigger:'passive'});
          }
          soul(1,{shred:16});soul(2,{pen:20});
          if(self){
            if(e>=4)buff({source:'星魂',key:4,name:'4 魂 · 坠于深谷的星',values:stack(2,n=>({atkPct:n*30})),tier:2,duration:2,trigger:'onSkill'});
            soul(6,{final:30});
          }break;
        case '1408':if(self){
          const isGod=ult||+skill.id>=140808;
          fx('火种',{cd:t[0]*100});
          if(isGod){
            const p05=params(a,ch.skills.find(z=>z.id==='140805'));
            fx('命运•此躯即神',{atkPct:round(num(p05[3])*100),hpPct:round(num(p05[4])*100)});
            soul(1,{cd:50});soul(2,{pen:20});
          }
          if(trace(2))fx('身承炎炬万千',{dmg:45});
          if(trace(3))buff({key:'照见英雄本色',name:'照见英雄本色',values:[{atkPct:50},{atkPct:100}],levels:['1 层 (50%)','2 层 (100%)'],tier:1,trigger:'passive'});
          if(skill.id==='140809'&&!m.override){
            const defSt=clamp(1+count+(e>=4?4:0),1,10);
            const cRes=buff({key:'弑魂之炽',name:'灾厄•弑魂焚诏 · 弑魂之炽',values:stack(10,n=>n),levels:stack(10,n=>n+' 层 (×'+fmt(1+n*.2)+')'),tier:defSt,trigger:'onCounter',
              describe:(_,n)=>'反击总倍率提高至原倍率的 '+fmt((1+n*.2)*100)+'%'});
            if(cRes.on){
              const k=1+cRes.value*.2;
              skill.mult=round(skill.mult*k);skill.adj=round(skill.adj*k);skill.far=round(skill.far*k);skill.random=round(skill.random*k);
            }
          }
          if(e>=6&&skill.id==='140811')trueEffect('phainon','6 魂 · 支柱·死星天裁',36,true);
        }break;
        case '1003':
          if(self&&trace(2)&&bp)fx('灼热 · 目标灼烧',{dmg:20});
          if(self&&trace(3))fx('道标 · 生命 ≥ 80%',{crit:15});
          if(self){soul(1,{spdPct:20});soul(2,{dmg:15})}break;
        case '1005':{
          if(trace(1)&&panels[index].ehr+sharedEhr+num(extra.ehr)>=75)fx('折磨 · 效果命中 ≥ 75%',{atkPct:100});
          soul(1,{dotVuln:30});soul(2,{dot:33});
          if(self&&['1100502','1100503','1100504'].includes(skill.id)){
            const shock=num(u[3])+(e>=6?1.56:0);
            if(skill.id==='1100502'){
              const mDet=round(num(b[1])*shock*100),aDet=round(num(b[3])*shock*100);
              const res=buff({key:'战技引爆',name:'月光摩挲连绵 · 引爆触电',values:[mDet],describe:()=>'主 '+fmt(b[1]*100)+'% / 邻 '+fmt(b[3]*100)+'% 引爆自身触电',trigger:'onSkill'});
              if(res.on)dotProcs.push({name:'卡芙卡 · 战技引爆触电',desc:'立即结算自身触电（主 '+fmt(b[1]*100)+'% / 邻 '+fmt(b[3]*100)+'%）',mult:mDet,adj:aDet,far:0});
            }else if(skill.id==='1100503'){
              const det=round(num(u[4])*shock*100);
              const res=buff({key:'终结技引爆',name:'悲剧尽头的颤音 · 引爆触电',values:[det],describe:()=>'全体 '+fmt(u[4]*100)+'% 引爆自身触电',trigger:'onUlt'});
              if(res.on)dotProcs.push({name:'卡芙卡 · 终结技引爆触电',desc:'立即结算全体 '+fmt(u[4]*100)+'% 自身触电',mult:det,adj:det,far:det});
            }else if(skill.id==='1100504'&&trace(3)){
              const det=round(.8*shock*100);
              const res=buff({key:'追击引爆',name:'荆棘 · 追击引爆触电',values:[det],describe:()=>'主目标 80% 引爆自身触电',trigger:'onFua'});
              if(res.on)dotProcs.push({name:'卡芙卡 · 追击引爆触电',desc:'荆棘立即结算主目标 80% 自身触电',mult:det,adj:0,far:0});
            }
          }break;
        }
        case '1008':if(self){
          buff({key:'至痛至怒',name:'至痛至怒 · 已损生命增伤',values:[.25,.5,.75,1].map(r=>({dmg:round(r*t[0]*100)})),levels:['75% 血','50% 血','25% 血','濒死满额'],tier:4,trigger:'passive'});
          if(bp)soul(1,{dmg:10});
          if(ult&&e>=6){soul(6,{dmg:20});if(!m.override)skill.adj=skill.mult}
        }break;
        case '1013':if(self){
          if(bp)fx('战技 · 目标生命 ≥ 50%',{dmg:b[2]*100+(trace(1)?25:0)});
          if(ult&&trace(3))buff({key:'冰结',name:'冰结 · 目标冻结',values:{dmg:20},initial:false,trigger:'onFrozen'});
          if(basic&&e>=1&&!m.override){
            const h1=buff({source:'星魂',key:1,name:'1 魂 · 落井当下石',values:[40],trigger:'onTargetLowHp',describe:()=>'目标生命 ≤ 50% 普攻额外 +40% 冰伤'});
            if(h1.on)skill.mult=round(skill.mult+40);
          }
          if(e>=2)buff({source:'星魂',key:2,name:'2 魂 · 得胜必追击',values:stack(5,n=>({crit:n*3})),tier:5,trigger:'onFua'});
          if(talent)soul(4,{dmg:10});
          soul(6,{atkPct:25});
        }break;
        case '1103':if(self){if(trace(3))fx('击杀后',{atkPct:20});soul(6,{dmg:30})}break;
        case '1108':{
          fx('惊喜礼盒 · 持续易伤',{dotVuln:u[1]*100});
          if(self&&skill.id==='1108-dot'){
            const per=num(t[1])+(e>=6?.15:0);
            const res=buff({key:'风化层数',name:'风化层数',values:[1,2,3,4,5],levels:['1 层','2 层','3 层','4 层','5 层'],tier:5,
              describe:(_,n)=>'风化总倍率 '+fmt(n*per*100)+'%',trigger:'passive'});
            if(res.on&&!m.override){const tot=round(res.value*per*100);skill.mult=skill.adj=skill.far=tot}
          }
          if(self&&e>=4&&skill.id==='110802'){
            const ws=5*(num(t[1])+(e>=6?.15:0)),hits=5+(e>=1?1:0),det=round(hits*.08*ws*100);
            const res=buff({source:'星魂',key:4,name:'4 魂 · 战技风化引爆',values:[det],describe:(_,v)=>'满层风化引爆合计 '+fmt(v)+'% 攻击力（单目标全中）',trigger:'onSkill'});
            if(res.on)dotProcs.push({name:'桑博 · 4 魂风化引爆',desc:hits+' 段各引爆 8% 满层风化（按命中均摊）',mult:round(det/count),adj:round(det/count),far:round(det/count)});
          }break;
        }
        case '1109':
          if(self){if(skill.id==='110909')soul(1,{dmg:20});soul(6,{dmg:20})}break;
        case '1107':if(self){
          if(talent&&trace(3))fx('复仇',{dmg:30});soul(2,{atkPct:30});
          if(skill.id==='110702'&&!m.override){
            const m2=round(num(b[1])*100);
            const r2=buff({key:'反击标记战技',name:'反击标记 · 战技额外倍率',values:[m2],trigger:'onSkill',describe:(_,v)=>'全体额外 +'+fmt(v)+'% 物理伤害'});
            if(r2.on){skill.mult=round(skill.mult+m2);skill.adj=round(skill.adj+m2);skill.far=round(skill.far+m2)}
          }
          if(skill.id==='110704'&&!m.override){
            const uAdd=round(num(u[1])*100);
            const rU=buff({key:'大招强化反击',name:'是约定不是命令 · 强化反击',values:[uAdd],trigger:'onUlt',describe:(_,v)=>'主目标 +'+fmt(v)+'% 且扩散相邻 50%'});
            if(rU.on){skill.mult=round(skill.mult+uAdd);skill.adj=round(skill.mult*.5);skill.toughAdj=10}
          }
        }break;
        case '1203':
          soul(1,{atkPct:20});
          if(self&&e>=2)buff({source:'星魂',key:2,name:'2 魂 · 净庭赐礼（目标生命 < 50%）',values:{heal:30},initial:false,trigger:'onSkillLowHp'});
          soul(6,{pen:20});break;
        case '1206':{
          if(self){
            fx('终结技 · 攻击力',{atkPct:u[3]*100});
            const spdMax=e>=6?2:1;
            buff({key:'游刃若水',name:'游刃若水 · 加速',values:stack(spdMax,n=>({spdPct:round(n*t[0]*100)})),initial:!!enemy.broken||e>=6,tier:enemy.broken?spdMax:1,duration:2,trigger:'onBreak'});
            soul(4,{be:40});
            if(skill.id==='120602'&&!m.override){
              const sw=buff({key:'剑势',name:'云骑剑经 • 剑势附加',values:[round(b[1]*100),round(b[1]*(1+2*u[2])*100)],levels:['常规 1 次','大招后 3 次'],initial:!!enemy.broken,tier:2,
                describe:(_,v)=>'战技附加物理伤害 +'+fmt(v)+'%'});
              if(sw.on){
                skill.mult=round(skill.mult+sw.value);
                if(trace(2))buff({key:'逐寇',name:'逐寇 · 剑势增伤',values:stack(10,n=>({dmg:round(n*2.5)})),trigger:'onSwordStance'});
              }
            }
          }break;
        }
        case '1209':if(self){
          fx('智剑连心',{crit:t[0]*100,cd:t[1]*100,er:trace(2)?20:0,err:e>=2?10:0});
          buff({key:'快雨燕相逐',name:'快雨燕相逐 · 终结技双暴',values:{crit:round(u[0]*100),cd:round(u[1]*100)},initial:ult,duration:1,trigger:'onUlt'});
          if(trace(3))fx('轻吕',{spdPct:10});
          soul(4,{pen:12});
          if(!m.override){
            if(trace(1)){
              const rT1=buff({key:'颁冰',name:'颁冰 · 冰弱点附加伤害',values:[30],trigger:'onAttack',describe:()=>'主目标额外 +30% 攻击力冰伤'});
              if(rT1.on)skill.mult=round(skill.mult+30);
            }
            if(e>=1){
              const rE1=buff({source:'星魂',key:1,name:'1 魂 · 素刃（目标冻结）',values:[60],initial:false,trigger:'onFrozen',describe:()=>'攻击冻结目标额外 +60% 攻击力冰伤'});
              if(rE1.on)skill.mult=round(skill.mult+60);
            }
          }
        }break;
        case '1214':{
          if(self){
            if(ult)soul(4,{be:40});
            if(trace(1))fx('预兆机杼',{dmg:round(Math.min(full().be,240))});
            if(ult){
              buff({key:'终结技削韧',name:'天罚贯身 · 削韧增伤',values:stack(4,n=>({dmg:round(Math.min(u[2]*100,n*u[1]*100))})),
                levels:['10 削韧','20 削韧','30 削韧','满 40 削韧'],initial:!enemy.broken,tier:4,trigger:'onUlt'});
              if(trace(2))buff({key:'摧锋轴承',name:'摧锋轴承 · 目标韧性 ≥ 50%',values:{dmg:10},initial:!enemy.broken,trigger:'onUlt'});
            }
            if(talent)soul(1,{dmg:40});
          }break;
        }
        case '1222':{
          fx('幔亭缭霞 · 醇醉',{breakVuln:u[3]*100});
          if(self&&trace(1)){const lBe=full().be;fx('朱燎',{atkPct:round(Math.min(50,.25*lBe)),heal:round(Math.min(20,.1*lBe))})}
          if(self||enemy.broken)soul(1,{wbe:self?50:0,shred:enemy.broken?20:0});
          soul(2,{be:40});soul(6,{pen:20});break;
        }
        case '1302':if(self){
          const maxA=(t[2]||10)+(e>=4?2:0);
          buff({key:'升格',name:'崇高的客体 · 升格',values:stack(maxA,n=>({crit:round(n*t[1]*100),cd:e>=1?n*4:0})),tier:maxA,trigger:'onHit'});
          if(trace(3))buff({key:'勇气',name:'勇气 · 目标生命 ≤ 50%',values:{dmg:15},initial:false,trigger:'onTargetLowHp'});
          if(ult&&count>=3)soul(2,{atkPct:40});
          if(ult)soul(6,{shred:30});
        }break;
        case '1402':{
          soul(1,{vuln:15},'main');
          if(self){
            if(e>=2)buff({source:'星魂',key:2,name:'2 魂 · 行舟命运的眼睑',values:stack(3,n=>({shred:n*14})),tier:3,trigger:'onAction'});
            if(['140201','140208','1140201'].includes(skill.id)&&!m.override){
              const tM=round(num(t[0])*100);
              const tRes=buff({key:'金玫之指附加',name:'金玫之指 · 间隙织线附加伤',values:[tM],initial:skill.id!=='140201',trigger:'onAttack',describe:(_,v)=>'主目标额外 +'+fmt(v)+'% 攻击力雷伤'});
              if(tRes.on)skill.mult=round(skill.mult+tRes.value);
            }
            if(skill.id!=='140201'){
              const cloth=params(a,ch.skills.find(z=>z.id==='1140203')),maxSt=(cloth[2]||6)+(e>=4?1:0);
              const stRes=buff({key:'至高之姿',name:'至高之姿 · 速度层数',values:stack(maxSt,n=>({spdPct:round(n*u[0]*100)})),tier:maxSt,trigger:'onUlt'});
              const stacks=stRes.on?stRes.tier:0;
              const clothSpd=panels[owner].spd*num(t[3])+num(cloth[0])*stacks;
              if(trace(1))fx('短视之惩',{atk:round(full().spd*7.2+clothSpd*3.6)});
              if(e>=6){
                const tierD=v=>v>320?60:v>240?30:v>160?10:0;
                const jDmg=skill.id==='140208'?round((tierD(full().spd)+tierD(clothSpd))/2):0;
                soul(6,{pen:20,dmg:jDmg});
              }
            }
          }break;
        }
        case '1404':if(self){
          if(trace(3)){
            const steps=clamp(Math.floor((panels[index].hp-4000)/100),0,40);
            fx('血祥罩衫',{crit:round(steps*1.2),heal:round(steps*.75)});
          }
          if(['140409','140411','140403'].includes(skill.id)){
            fx('血仇',{hp:round(s.hp*t[4])});soul(2,{shred:15});soul(4,{cd:30});
          }
        }break;
        case '1410':{
          fx('战技 · 易伤',{vuln:b[2]*100});fx('终结技 · 结界',{shred:u[2]*100});
          if((self||e>=2)&&trace(3))fx('珍珠的琴弦',{dmg:clamp(Math.floor((panels[owner].ehr+sharedEhr+(self?num(extra.ehr):0)-60)/10)*15,0,90)});
          soul(1,{dotFinal:16});soul(4,{pen:20});
          const maxHits=e>=6?12:8, perHit=num(u[3])+(e>=6?.2:0), dots=e>=1?8:4;
          if(self&&skill.id==='1410-dot'){
            const hRes=buff({key:'结界触发',name:'绝海回涛 · 结界触发次数',values:stack(maxHits,n=>n),levels:stack(maxHits,n=>n+' 次'),tier:maxHits,
              describe:(_,n)=>'天赋 '+dots+' 层 + 结界 '+n+' 次 = '+fmt((dots*num(t[1])+n*perHit)*100)+'% 攻击力',trigger:'passive'});
            if(hRes.on&&!m.override){const tot=round((dots*num(t[1])+hRes.value*perHit)*100);skill.mult=skill.adj=skill.far=tot}
          }
          if(self&&skill.id==='141003'&&trace(2)){
            const det=round((1.5*dots*num(t[1])+maxHits*perHit)*100);
            const res=buff({key:'盛会的泡沫',name:'盛会的泡沫 · 终结技引爆 DoT',values:[det],describe:(_,v)=>'全体 150% 引爆自身 DoT + 结界物理 DoT 共 '+fmt(v)+'%',trigger:'onUlt'});
            if(res.on)dotProcs.push({name:'海瑟音 · 终结技引爆与结界 DoT',desc:'150% 引爆天赋 DoT + 结界满触发物理 DoT',mult:det,adj:det,far:det});
          }break;
        }
        case '1413':{
          const isMemoDmg=summon||['141303','800703','800803'].includes(skill.id);
          fx('至暗之谜',{vuln:u[3]*100,dmg:self?u[2]*100:0});
          if(self){
            const solo=params(a,ch.skills.find(z=>z.id==='1141303'));
            if(solo[0])fx('孤独，浮游，漆黑',{dmg:solo[0]*100});
            if(trace(1))fx('天黑黑，月寂寂',{crit:35,cd:15});
            fx('今夜与我同行',{cd:t[1]*100});
            soul(2,{cd:40});
            buff({key:'与你再见无期',name:'与你，再见，无期 · 消失加速',values:[{spdPct:10},{spdPct:26},{spdPct:50}],levels:['0 忆质 (+10%)','16 忆质 (+26%)','满 40 忆质 (+50%)'],tier:2,initial:false,trigger:'onMemoDisappear'});
          }
          if(isMemoDmg){
            const cyrene=team.find(q=>q?.id==='1415');
            const poemRatio=cyrene&&on(cyrene,'角色','献予「岁月」之诗')?num(params(cyrene,getChar(cyrene).skills.find(z=>z.id==='1141524'))[2]):0;
            const ownCd=panels[owner].cd+(a.planar==='319'&&panels[owner].hp>=5000&&on(a,'饰品',319)?28:0)+(on(a,'角色','今夜与我同行')?t[1]*100:0)+(trace(1)&&on(a,'角色','天黑黑，月寂寂')?15:0)+(e>=2?40:0);
            fx('忆灵强化'+(poemRatio?' · 含岁月之诗':''),{cd:ownCd*(b[0]+poemRatio)+(trace(3)?[0,5,15,50,65][clamp(matches('Memory'),0,4)]:0)});
            soul(1,{final:[50,30,25,20,20][count-1]});
            soul(4,{wbe:self?50:25});
          }
          soul(6,{pen:20});
          break;
        }
        case '1415':{
          fx('众愿啊，汇流如歌',{dmg:t[1]*100});
          const p03=params(a,ch.skills.find(z=>z.id==='1141503'));
          if(self&&skill.id!=='141501')fx('往昔的涟漪',{crit:u[2]*100,hpPct:round(num(p03[0])*100)});
          if(trace(3)&&s.spd>=180)fx('三相的因果',{dmg:20,pen:self?2*clamp(Math.floor(s.spd-180),0,60):0});
          const recipients=e>=2?Math.trunc(clamp(a.blessed??team.length,0,Math.min(team.length,4))):0;
          trueEffect('cyrene','战技结界'+(e>=2?' · 2 魂 '+recipients+' 人':''),round(num(b[0])*100+6*recipients));
          soul(6,{shred:20});
          if(self&&e>=4&&skill.id==='1141526'&&!m.override){
            const hits=3+(e>=1?12:0);
            const e4Res=buff({source:'星魂',key:4,name:'4 魂 · 花与箭的舞曲叠层',values:stack(24,n=>round(n*6*hits)),levels:stack(24,n=>n+' 层 (+'+(n*6)+'%×'+hits+')'),tier:6,trigger:'onMemoSkill:1141501',
              describe:(_,v)=>'真我之诗总弹射倍率额外 +'+fmt(v)+'%'});
            if(e4Res.on)skill.random=round(skill.random+e4Res.value);
          }
          // 全 12 名黄金裔专属忆灵技诗篇与非黄金裔通用诗篇
          const poem=pid=>params(a,ch.skills.find(z=>z.id===pid));
          const chrysosAll=['1402','1403','1404','1405','1406','1407','1408','1409','1410','1412','1413','1414','1415','8007','8008'];
          if(cid==='1407'&&skill.id==='1140706'&&!m.override){
            const p17=poem('1141517'),hits=6+(m.eidolon>=6?3:0);
            const overflows=[20,50,80,100];
            const perPt=(num(p17[1])+(count<=2?num(p17[4]):0))*hits*100;
            const res=buff({
              key:'献予「生死」之诗',name:'献予「生死」之诗',
              values:overflows.map(ov=>round(ov*perPt)),
              levels:['120% 新蕊','150% 新蕊','180% 新蕊','200% 满溢'],tier:4,
              duration:null,trigger:'onMemoSkill:1141517',target:'carry',
              describe:(_,v)=>'死龙自爆弹射总倍率 +'+fmt(v)+'%'+(count<=2?'（≤ 2 目标额外强化）':'')
            });
            if(res.on)skill.random=round(skill.random+res.value);
          }
          if(cid==='1413'&&skill.id==='1141307'){
            const p24=poem('1141524');
            fx('献予「岁月」之诗',{dmg:num(p24[0])*100});
          }else if(team.some(q=>q?.id==='1413')&&(summon||['141303','800703','800803'].includes(skill.id))){
            const p24=poem('1141524');
            buff({key:'献予「岁月」之诗',name:'献予「岁月」之诗',values:[num(p24[2])*100],target:'all',trigger:'onMemoSkill:1141524',
              describe:(_,v)=>'长夜月战技忆灵暴伤转化率 +'+fmt(v)+'%'});
          }
          if(cid==='1409'&&skill.id==='1140901'){
            const p19=poem('1141519');
            buff({key:'献予「天空」之诗',name:'献予「天空」之诗',values:[num(p19[0])*100],target:'carry',trigger:'onMemoSkill:1141519',
              describe:(_,v)=>'计入小伊卡的治疗数值额外 +'+fmt(v)+'%'});
          }
          if(cid==='1403')fx('献予「门径」之诗',{shred:num(poem('1141515')[1])*100});
          if(['8007','8008'].includes(cid)){
            const p13=poem('1141513');
            fx('献予「创世」之诗',{atk:panels[owner].hp*num(p13[0]),crit:clamp(panels[owner].crit+50,0,100)*num(p13[1])});
          }
          if(hasBondmate(index))fx('献予「大地」之诗',{dmg:num(poem('1141525')[0])*100});
          if(cid==='1402'){
            const p14=poem('1141514');
            fx('献予「浪漫」之诗',{dmg:round(num(p14[1])*100),shred:round(num(p14[2])*100)});
          }
          if(cid==='1404'&&skill.id==='140411'){
            fx('献予「纷争」之诗',{cd:round(num(poem('1141516')[0])*100)});
          }
          if(team.some(q=>q?.id==='1405')&&c.path==='Mage'){
            const p18=poem('1141518');
            fx('献予「理性」之诗',{atkPct:round(num(p18[2])*100),dmg:bp?round(num(p18[1])*100):0});
            if(cid==='1405'&&skill.id==='140502'&&!m.override&&on(a,'角色','献予「理性」之诗')){
              const b1405=params(m,getSkill(m,'BPSkill'));
              skill.random=round(skill.random+num(p18[0])*num(b1405[0])*100);
            }
          }
          if(team.some(q=>q?.id==='1406')){
            const p20=poem('1141520');
            if(cid==='1406')fx('献予「诡计」之诗 · 增伤',{dmg:round(num(p20[0])*100)});
            const baseShred=round(num(p20[2])*100), mainExtra=round((num(p20[1])-num(p20[2]))*100);
            fx('献予「诡计」之诗 · 敌方减防',{shred:baseShred});
            if(mainExtra>0)fx('献予「诡计」之诗 · 老主顾额外减防',{shred:mainExtra},'main');
          }
          if(cid==='1408'){
            const p21=poem('1141521');
            fx('献予「负世」之诗 · 暴击',{crit:round(num(p21[0])*100)});
            buff({key:'负世溢出暴伤',name:'献予「负世」之诗 · 溢出火种暴伤',values:stack(6,n=>({cd:round(Math.min(num(p21[6]),n*num(p21[5]))*100)})),levels:stack(6,n=>'溢出 '+n+' 点'),tier:6,trigger:'onMemoSkill:1141521'});
            if(['140808','140809','140811'].includes(skill.id)&&!m.override){
              const fireAdd=round(num(p21[2])*num(p21[3])*100);
              const fRes=buff({key:'负世附加火伤',name:'献予「负世」之诗 · 附加火伤',values:[fireAdd],trigger:'onAttack',describe:(_,v)=>'攻击后 5 次随机火伤合计 +'+fmt(v)+'%'});
              if(fRes.on)skill.random=round(skill.random+fRes.value);
            }
          }
          if(cid==='1410'){
            const p22=poem('1141522');
            fx('献予「海洋」之诗',{dmg:round(num(p22[0])*100)});
            if(skill.id==='141001'||skill.id==='141002'){
              const rate=skill.id==='141001'?num(p22[1]):num(p22[2]);
              const tH=params(m,getSkill(m,'Talent')),uH=params(m,getSkill(m,'Ultra'));
              const dots=m.eidolon>=1?8:4, det=round(rate*dots*num(tH[1])*100);
              const oRes=buff({key:'海洋诗篇引爆',name:'献予「海洋」之诗 · 引爆 DoT',values:[det],trigger:'onAttack',describe:(_,v)=>'立即结算 '+fmt(rate*100)+'% 自身 DoT（'+fmt(v)+'%'+(skill.id==='141002'?' 全体':' 单体')+'）'});
              if(oRes.on)dotProcs.push({name:'昔涟 · 海洋之诗引爆 DoT',desc:'立即结算 '+fmt(rate*100)+'% 海瑟音天赋 DoT',mult:det,adj:skill.id==='141002'?det:0,far:skill.id==='141002'?det:0});
            }
          }
          if(carry&&cid!=='1412'&&team.some(q=>q?.id==='1412')){
            fx('献予「律法」之诗',{cd:round(num(poem('1141523')[0])*100)});
          }
          if(carry&&!self&&!chrysosAll.includes(cid)){
            fx('此诗，献予一切生命',{dmg:num(poem('1141502')[1])*100});
          }
          break;
        }
        case '1501':{
          if(self&&trace(1))fx('甜蜜！笑点签售会',{elation:round(clamp(Math.floor((full().atk-2000)/100)*5,0,80))});
          if(trace(3))buff({key:'沸腾！真伪调色盘',name:'沸腾！真伪调色盘',values:stack(10,n=>({cd:n*8})),levels:stack(10,n=>n+' 笑点'),tier:clamp(punchline,1,10),target:'all',trigger:'passive'});
          if(ascended){
            const ap=ascParam(ch), sh=round(num(ap[0])*100), boost=round(num(ap[4])*100);
            const ascRes=buff({key:'欢愉万相★兔子戏法',name:'欢愉万相★兔子戏法',values:[{shred:sh}],target:'all',trigger:'onUlt',
              describe:()=>'减防与无视防御 +'+fmt(sh)+'%'+(self&&skill.id==='150120'?' · 欢愉技倍率 +'+fmt(boost)+'%':'')});
            if(ascRes.on&&self&&skill.id==='150120')elationMultBoost+=num(ap[4]);
          }
          if(e>=1)soul(1,{pen:round(clamp(punchline,0,10)*1.5)});
          if(self){
            if(e>=2)buff({source:'星魂',key:2,name:'2 魂 · 消耗爆点',values:stack(4,n=>({cd:n*10})),duration:2,trigger:'onSpendBomb'});
            soul(4,{elation:36});soul(6,{pen:20});
            if(skill.id==='150120'&&e>=6&&!m.override){
              const p20=params(a,ch.skills.find(z=>z.id==='150120'));
              skill.random=round(skill.random+Math.min(20,punchline)*num(p20[0])*100);
            }
            if(skill.id==='150108'&&!m.override){
              const p09=params(a,ch.skills.find(z=>z.id==='150109'));
              const kRes=buff({key:'互动陷阱',name:'互动陷阱叠加次数',values:stack(20,n=>n),levels:stack(20,n=>n+' 次'),tier:4,trigger:'onSkill',
                describe:(_,k)=>'强普主目标 +'+fmt(k*p09[3]*100)+'%、相邻 +'+fmt(k*p09[4]*100)+'%，天赋额外 '+k+' 段欢愉伤'});
              const k=kRes.on?kRes.value:0;
              if(k>0){skill.mult=round(skill.mult+k*num(p09[3])*100);skill.adj=round(skill.adj+k*num(p09[4])*100)}
              const tRes=buff({key:'幕后花手强普',name:'幕后花手 · 强化普攻欢愉伤',values:[1],trigger:'onEnhBasic',
                describe:()=>'主 '+fmt(t[2]*100)+'% / 邻 '+fmt(t[3]*100)+'% + '+k+'×'+fmt(t[0]*100)+'% 火属性欢愉伤害'});
              if(tRes.on)elationProcs.push({name:'火花 · 幕后花手欢愉伤',desc:'强普附带天赋火属性欢愉伤害',mult:round(num(t[2])*100),adj:round(num(t[3])*100),far:0,random:round(k*num(t[0])*100)});
            }
            if(skill.id==='150103'){
              const tRes=buff({key:'幕后花手终结技',name:'幕后花手 · 终结技欢愉伤',values:[round(num(t[1])*100)],trigger:'onUlt',
                describe:(_,v)=>'全体附加 '+fmt(v)+'% 火属性欢愉伤害'});
              if(tRes.on)elationProcs.push({name:'火花 · 幕后花手终结技欢愉伤',desc:'终结技附带全体 '+fmt(tRes.value)+'% 火属性欢愉伤害',mult:tRes.value,adj:tRes.value,far:tRes.value});
            }
          }break;
        }
        case '1502':{
          const ySpd=panels[owner].spd, t1El=trace(1)&&ySpd>=120?30+clamp(Math.floor(ySpd-120),0,200):0;
          if(self&&t1El>0)fx('开屏有礼',{elation:t1El});
          if(self&&trace(2))fx('神闲意满',{cd:60});
          const ownEl=panels[owner].elation+t1El;
          fx('十方光映 · 结界',{elation:round(ownEl*num(b[1]))});
          fx('霓裳铁羽 · 全属性穿透',{pen:u[1]*100});
          const p20=params(a,ch.skills.find(z=>z.id==='150220'));
          if(p20[2])fx('凶星低语',{vuln:num(p20[2])*100});
          soul(1,{joyShred:20});soul(2,{spdPct:12,elation:16});
          if(e>=4&&skill.kind==='ElationDamage')buff({source:'星魂',key:4,name:'4 魂 · 阿哈额外回合欢愉技强化',values:{final:50},initial:false,target:'all',trigger:'onUlt'});
          soul(6,{merrymake:25});
          if(dmgType==='direct'){
            const ascM=ascended?1+num(ascParam(ch)[0]):1;
            const dMult=round(num(t[0])*ascM*100);
            const dj=buff({key:'大吉大利',name:'屏开千光 · 大吉大利',values:[dMult,round(dMult*2)],levels:['常规 1 次','耗战技点 2 次'],initial:false,target:'all',trigger:'onAttack',
              describe:(_,v)=>'随机受击目标附加 '+fmt(v)+'% 欢愉伤害'});
            if(dj.on)elationProcs.push({name:'爻光 · 大吉大利',desc:'攻击附带 '+fmt(dj.value)+'% 欢愉伤害',mult:0,adj:0,far:0,random:dj.value});
          }break;
        }
        case '1503':{
          const pDef=panels[owner].def, t1El=trace(1)&&pDef>=2400?32+clamp(Math.floor((pDef-2400)/100)*3,0,108):0;
          if(self&&t1El>0)fx('洞察万物',{elation:t1El,heal:round((panels[owner].elation+t1El)*.2)});
          if(trace(2))fx('感知容差',{er:50});
          const ec=matches('Elation');
          if(e>=1&&ec>=2)soul(1,{elation:ec>=4?60:ec===3?20:10});
          soul(2,{merrymake:15});soul(6,{pen:20});
          if(self&&skill.id==='150308'){
            const p08=params(a,ch.skills.find(z=>z.id==='150308'));
            const m1=round(num(p08[4])*100), m2=round((num(u[1])+(e>=6?2.4:0))*100);
            const r1=buff({key:'真珠强普欢愉',name:'行笔幻造 · 欢愉追伤',values:[m1+m2],trigger:'onEnhBasic',
              describe:()=>'全体附加 '+fmt(m1)+'% + 美学底本 '+fmt(m2)+'% 冰属性欢愉伤害'});
            if(r1.on)elationProcs.push({name:'真珠 · 强普与美学底本欢愉伤',desc:'全体 '+fmt(m1+m2)+'% 冰属性欢愉伤害',mult:m1+m2,adj:m1+m2,far:m1+m2});
          }
          if(dmgType==='direct'&&ec>=1){
            const p20=params(a,ch.skills.find(z=>z.id==='150320'));
            const pm=round(num(p20[Math.min(3,ec-1)])*(e>=4?2:1)*100);
            const r20=buff({key:'真珠欢愉技赋能',name:'渲染理性 · 附加欢愉伤害',values:[pm],initial:false,target:'all',trigger:'onElation',
              describe:(_,v)=>'下一次攻击附带全体 '+fmt(v)+'% 对应属性欢愉伤害'});
            if(r20.on)elationProcs.push({name:'真珠 · 欢愉技赋能',desc:'附带 '+fmt(pm)+'% 欢愉伤害',mult:pm,adj:skill.adj>0?pm:0,far:skill.far>0?pm:0});
          }break;
        }
        case '1504':{
          fx('饲饵',{shred:b[3]*100});
          if(trace(3))fx('头狼',{cd:fua?120:40});
          if(e>=1)buff({source:'星魂',key:1,name:'1 魂 · 猎犬易伤',values:[{vuln:24},{vuln:36}],levels:['常规 (24%)','目标生命 ≤ 50% (36%)'],tier:1,target:'all',trigger:'passive'});
          soul(6,{pen:20});
          if(self){
            const maxG=e>=2?18:12;
            if(fua&&trace(2)){
              const gSteps=e>=2?[6,12,18]:[4,8,12];
              buff({key:'影肢',name:'影肢 · 婪酣层数',values:gSteps.map(n=>({dmg:80+n*10})),levels:gSteps.map(n=>n+' 层婪酣'),tier:gSteps.length,trigger:'onFua'});
            }
            soul(4,{atkPct:40});
            if(e>=6)buff({source:'星魂',key:'6-dmg',name:'6 魂 · 累计婪酣增伤',values:stack(6,n=>({dmg:n*20})),levels:stack(6,n=>(n*5)+' 层 (+'+(n*20)+'%)'),tier:6,trigger:'passive'});
            if(skill.id==='150402'&&!m.override){
              const bAdd=round(num(b[2])*100);
              const rB=buff({key:'已有饲饵战技',name:'鞭哨 · 目标已有饲饵',values:[bAdd],trigger:'onSkill',describe:(_,v)=>'战技额外 +'+fmt(v)+'% 雷伤'});
              if(rB.on)skill.mult=round(skill.mult+bAdd);
            }
            if(skill.id==='150404'&&!m.override){
              const uSeg=round(num(u[3])*100), segs=e>=2?[0,1,2,3,4]:[0,1,2,3];
              const rF=buff({key:'强化天赋追击',name:'宿怨 · 终结技消耗婪酣段数',values:segs.map(k=>round(k*uSeg)),
                levels:segs.map(k=>k===0?'普通追击 (200%)':'强化 '+(k*4)+' 层 (+'+(k*uSeg)+'%)'),tier:segs.length,trigger:'onUlt',
                describe:(_,v)=>v>0?'强化追击总倍率 '+fmt(skill.mult+v)+'%':'普通天赋追击 200%'});
              if(rF.on&&rF.value>0)skill.mult=round(skill.mult+rF.value);
            }
          }break;
        }
        case '1505':{
          if(self){
            if(trace(1))fx('瞰众乐',{crit:30});
            soul(1,{pen:20});soul(2,{cd:36});soul(4,{shred:15});
            fx('青春•韶华无限 · 暴伤转欢愉',{elation:round(full().cd*num(t[4]))});
            if(e>=6)buff({source:'星魂',key:6,name:'6 魂 · 增笑（含好活当赏）',values:[{merrymake:15},{merrymake:23},{merrymake:25},{merrymake:35}],levels:['保底 15%','480 点 (23%)','500 点 (25%)','满 1000 点 (35%)'],tier:2,trigger:'passive'});
            if(ascended){
              const ap=ascParam(ch);
              fx('欢愉万相★书中折花',{shred:round(num(ap[1])*100),final:skill.id==='150503'?round(num(ap[0])*100):0});
            }
            if(skill.id==='150503'){
              const extraHits=trace(1)?(count===1?4:count===2?2:1):0;
              if(extraHits&&!m.override){skill.random=round(skill.random+extraHits*u[2]*100);warn('弹射次数已计入瞰众乐。')}
              const totalHits=num(u[1])+extraHits, ascMul=ascended?1+num(ascParam(ch)[0]):1;
              const aoeE=round(num(t[5])*ascMul*100), rndE=round(totalHits*num(t[7])*ascMul*100);
              const eRes=buff({key:'终结技欢愉伤',name:'青春•韶华无限 · 终结技欢愉伤',values:[aoeE+rndE],trigger:'onUlt',
                describe:()=>'全体 '+fmt(aoeE)+'% + '+totalHits+' 段弹射 '+fmt(rndE)+'% 物理欢愉（保底 480 好活当赏）'});
              if(eRes.on)elationProcs.push({name:'绯英 · 终结技天赋欢愉伤',desc:'保底 480 好活当赏计算',mult:aoeE,adj:aoeE,far:aoeE,random:rndE,punch:Math.max(punchline,480)});
            }else if(skill.id==='150502'){
              const m2=round(num(t[6])*100);
              const eRes=buff({key:'战技欢愉伤',name:'青春•韶华无限 · 战技欢愉伤',values:[m2],trigger:'onSkill',describe:(_,v)=>'受击目标 '+fmt(v)+'% 物理欢愉伤害'});
              if(eRes.on)elationProcs.push({name:'绯英 · 战技天赋欢愉伤',desc:'扩散目标各 '+fmt(m2)+'% 物理欢愉伤害',mult:m2,adj:m2,far:0});
            }else if(skill.id==='150504'){
              const m4=round(num(t[1])*100);
              const eRes=buff({key:'追击欢愉伤',name:'青春•韶华无限 · 狐狸老师欢愉伤',values:[m4],trigger:'onFua',describe:(_,v)=>'全体 '+fmt(v)+'% 物理欢愉伤害'});
              if(eRes.on)elationProcs.push({name:'绯英 · 狐狸老师欢愉伤',desc:'全体 '+fmt(m4)+'% 物理欢愉伤害',mult:m4,adj:m4,far:m4});
            }
          }
          if(trace(2))fx('行裁断',{vuln:12});break;
        }
        case '1506':{
          soul(1,{vuln:20});
          if(e>=6)soul(6,{pen:enemy.res>0?enemy.res:20});
          if(self){
            const sSpd=full().spd;
            if(trace(1)&&sSpd>=160)fx('假结局速通攻略',{elation:round(50+clamp(Math.floor(sSpd-160),0,100)*2)});
            if(ascended)fx('欢愉万相★全息幻象',{cd:round(num(ascParam(ch)[2])*100)});
            const hScores=[60,120,180,300], baseC=full().crit;
            buff({key:'隐藏分',name:'有我在，把把都是顺风局 · 隐藏分',values:hScores.map(hs=>{
              const needC=Math.max(0,100-baseC), usedForC=Math.min(hs,needC/(num(t[3])*100));
              return {crit:round(usedForC*num(t[3])*100),cd:round(Math.max(0,hs-usedForC)*num(t[5])*100)};
            }),levels:['60 隐藏分','120 隐藏分','180 隐藏分','300 隐藏分'],tier:3,trigger:'passive'});
            if(skill.id==='150621'&&e>=4)punchBonus+=5*punchline;
            if(skill.id==='150608'){
              const p08=params(a,ch.skills.find(z=>z.id==='150608'));
              buff({key:'狼尊独立增伤',name:'狼尊时刻 · 隐藏分独立增伤',values:[{final:round(num(p08[7])*100)},{final:round(2*num(p08[7])*100)}],levels:['60 分 (+15%)','≥120 分 (+30%)'],tier:2,trigger:'onEnhBasic'});
              if(e>=6)fx('6 魂 · 强化普攻增笑',{merrymake:50});
              const conv=buff({key:'好活当赏转欢愉',name:'好活当赏 · 强普转欢愉与 3 次盲盒',values:[1],trigger:'onEnhBasic',describe:()=>'强普 340% 转为虚数欢愉伤 + 3 次盲盒（270% 均分）'});
              if(conv.on){
                dmgType='elation';skill.stat='elation';
                const boxTot=round(3*num(u[2])*100);
                elationProcs.push({name:'银狼LV.999 · 3 次头号补给盲盒',desc:'3 次均分 '+fmt(num(u[2])*100)+'% 虚数欢愉伤害',mult:0,adj:0,far:0,random:boxTot});
                const swTrue=buff({key:'超超超大剑',name:'盲盒 · 超超超大剑真伤（1/3 触发）',values:[round(num(u[4])*100)],initial:false,trigger:'onBlindBox',describe:(_,v)=>'触发大剑时集中真伤 '+fmt(v)+'%'});
                if(swTrue.on)trueEffect('sw999','超超超大剑',swTrue.value,true);
              }
            }else if(['150601','150602'].includes(skill.id)){
              const mT=round(num(t[2])*100);
              const tRes=buff({key:'顺风局欢愉',name:'顺风局 · 普攻/战技欢愉伤',values:[mT],trigger:'onAttack',describe:(_,v)=>'受击目标附加 '+fmt(v)+'% 虚数欢愉伤害'});
              if(tRes.on)elationProcs.push({name:'银狼LV.999 · 天赋欢愉伤',desc:'受击目标 '+fmt(mT)+'% 虚数欢愉伤害',mult:mT,adj:skill.id==='150602'?mT:0,far:skill.id==='150602'?mT:0});
            }
          }break;
        }
        case '1511':{
          if(carry&&!self)fx('此乃令使，阿哈认证™',{elation:b[0]*100});
          fx('与祂共演，奇迹新篇',{cd:t[8]*100});
          soul(1,{merrymake:15});
          const ap=ascParam(ch);
          buff({key:'欢愉万相★无中生有',name:'欢愉万相★无中生有',values:[self?{crit:round(num(ap[2])*100),shred:round(num(ap[1])*100)}:{shred:0}],
            target:'all',trigger:'onUlt',describe:()=>self?'全队命途升格 · 自身暴击 +'+fmt(ap[2]*100)+'% · 穿防 +'+fmt(ap[1]*100)+'%':'全队「欢愉」命途升格（Lv.'+ascLv+'）'});
          if(self){
            const aSpd=full().spd;
            if(trace(3)&&aSpd>=125)fx('盒中蕴藏的世界',{elation:aSpd>=150?150:120});
            if(e>=4){
              const e4P=buff({source:'星魂',key:4,name:'4 魂 · 计入队友【好活当赏】总和',values:[20,40,60,100],levels:['+20 点','+40 点','+60 点','+100 点'],tier:2,trigger:'passive',describe:(_,v)=>'阿哈欢愉伤额外计入 +'+v+' 点笑点'});
              if(e4P.on)punchBonus+=e4P.value;
            }
            if(skill.id==='151102'&&trace(1)){
              const envRes=buff({key:'愚弄众神的玩笑',name:'愚弄众神的玩笑 · 令使追伤',values:[20],trigger:'onSkill',describe:()=>'额外造成令使 20% 欢愉伤害'});
              if(envRes.on)elationProcs.push({name:'星神★阿哈 · 令使附加欢愉伤',desc:'战技追击附带 20% 全体欢愉伤',mult:20,adj:20,far:20});
            }
            if(skill.id==='151120'){
              const p20=params(a,ch.skills.find(z=>z.id==='151120'));
              const tr=round(num(p20[1])*100*(e>=4?1.25:1));
              trueEffect('aha','满月 · 阿哈时刻真伤',tr,false);
            }
          }break;
        }
        case '1508':{
          fx('终结技 · 易伤',{vuln:u[4]*100});
          if(self&&e>=4)buff({key:'宝石魔术',name:'宝石魔术（4 魂可叠 2 层）',values:[{cd:round(num(t[2])*100)},{cd:round(2*num(t[2])*100)}],tier:2,duration:2,trigger:'onSPChange'});
          else fx('宝石魔术',{cd:round(num(t[2])*100)});
          if((self||cid==='1015')&&trace(1))fx('秉持优雅',{atkPct:150,pen:15});
          if(self&&trace(2))fx('淑女风范',{spdPct:20});
          if(bp)soul(2,{final:30,dmg:self?30:0});
          if(self){
            soul(6,{pen:20});
            if(skill.id==='150809'&&!m.override){
              const p09=params(a,ch.skills.find(z=>z.id==='150809')), perG=round(num(p09[2])*100);
              const gRes=buff({key:'宝石能量',name:'第二魔法实验 · 宝石能量',values:[0,5,10,20,33],levels:['0 能 (0 段)','15 能 (5 段)','30 能 (10 段)','60 能 (20 段)','满 99 能 (33 段)'],tier:3,trigger:'onEnhSkill',
                describe:(_,k)=>'额外 '+k+' 段随机单体共 +'+fmt(k*perG)+'%'});
              if(gRes.on&&gRes.value>0)skill.random=round(skill.random+gRes.value*perG);
            }
          }break;
        }
        case '1509':{
          if(self||e>=1)fx('王来承认',{shred:round(num(b[4])*100),atkPct:self&&e>=1?60:0});
          if(self&&ult)fx('王来背负',{dmg:round(num(t[2])*100)});
          if(self)buff({key:'兴致',name:'兴致 · 加速',values:stack(10,n=>({spdPct:round(n*t[3]*100)})),tier:5,trigger:'onUlt'});
          if(self&&trace(2))buff({key:'英雄的孤傲',name:'英雄的孤傲',values:stack(6,n=>({cd:n*25})),tier:6,trigger:'passive'});
          if(trace(3)){const bonus=20+clamp(c.max_sp-140,0,100);fx('王霸的竞逐',{atkPct:bonus,cd:bonus})}
          if(cid==='1014'&&ult)fx('连携后终结技',{final:100});
          if(self)soul(4,{err:20});
          soul(6,{pen:20});
          if(self&&ult&&e>=6)buff({source:'星魂',key:'6-gold',name:'6 魂 · 黄金律终结技暴伤',values:stack(3,n=>({cd:n*100})),levels:['1 点 (+100%)','2 点 (+200%)','3 点 (+300%)'],tier:3,trigger:'onUlt'});
          break;
        }
        case '1510':{
          fx('领航旗语',{dmg:b[0]*100});
          if(self||e>=4)fx('共赴灼热的远征',{cd:self?t[0]*100:0,pen:t[1]*100+(self&&e>=4?10:0)});
          const hasJudge=team.some(x=>x&&x!==a&&trailblazeJudge.has(String(x.id)));
          const hasBreak=team.some(x=>x&&x!==a&&trailblazeBreak.has(String(x.id)));
          let judgeOn=false,breakOn=false;
          if(hasJudge&&self){
            const p25=params(a,ch.skills.find(z=>z.id==='151025'));
            judgeOn=fx('同行协议：裁决',{dmg:p25[7]*100+(ultimate?p25[9]*100:0)});
          }
          if(hasBreak){
            const p26=params(a,ch.skills.find(z=>z.id==='151026'));
            breakOn=fx('同行协议：歼破',{cd:p26[7]*100+(bp?p26[9]*100:0)});
          }
          if(judgeOn&&breakOn)warn('「同行协议：裁决」与「同行协议：歼破」同场仅可生效 1 种，请在「增益效果」中关闭未选用的一项。');
          if(self){
            if(ultimate||assist)soul(2,{final:30});
            soul(6,{pen:20,dmg:assist?75:0});
          }
          break;
        }
        case '1512':{
          const maxMood=e>=2?70:50,mood=clamp(a.mood??maxMood,0,maxMood);
          const memoTalent=params(a,ch.skills.find(z=>z.id==='1151203'));
          fx('Fever · '+mood+' 点气氛值',{shred:100*(t[7]+mood*t[8]),dmg:self?100*(memoTalent[0]+mood*memoTalent[1]):0});
          if(memoTalent[4])buff({key:'晴空乐手 · 3 名在场',name:'晴空乐手在场',values:[{vuln:round(100*memoTalent[2])},{vuln:round(100*memoTalent[3])},{vuln:round(100*memoTalent[4])}],levels:['1 名','2 名','3 名'],tier:3,target:'all',trigger:'passive'});
          if(trace(1))fx('偏离和弦',!self&&panels[index].atk>s.atk?{atk:s.hp*(.16+mood*.004)}:{cd:40+mood*1.5});
          if(self&&trace(3))fx('重构谐乐',{crit:50});
          soul(2,{pen:18});
          if(self&&summon)soul(4,{spdPct:round(20+mood*.5)});
          break;
        }
        case '1513':{
          if(self)fx('终结技 · 加速',{spdPct:u[3]*100});
          const sSpd=self?full().spd:panels[owner].spd;
          if(self&&trace(1)&&sSpd>=140)fx('极乐派对',{elation:round(30+clamp(Math.floor(sSpd-140),0,200))});
          if(trace(2)&&matches('Elation')>=2){
            fx('纵享惊涛 · 多欢愉光环',{elation:20+(self?80:0)});
          }
          if(trace(3)){
            if(self)fx('旧梦淘金 · 自身常驻',{cd:48});
            fx('旧梦淘金 · 队友已攻击',{cd:48});
          }
          if(ascended&&matches('Elation')===2)fx('欢愉万相★三赌牌局',{spdPct:round(num(ascParam(ch)[1])*100)});
          if(self)soul(1,{pen:24});
          soul(4,{shred:18});
          if(self){
            soul(6,{merrymake:25});
            if(skill.id==='151321'&&!m.override){
              const p21=params(a,ch.skills.find(z=>z.id==='151321'));
              const heats=e>=2?[10,20,30,40,50]:[10,20,30];
              const hRes=buff({key:'热意',name:'All in · 消耗【热意】',values:heats,levels:heats.map(n=>n+' 点热意'),tier:heats.length,trigger:'onElation',
                describe:(_,n)=>'额外 '+n+' 次弹射共 +'+fmt(n*p21[1]*100)+'% 量子欢愉伤害'});
              if(hRes.on)skill.random=round(skill.random+hRes.value*num(p21[1])*100);
            }
            if(skill.id==='151302'||skill.id==='151303'){
              const em=round(num(skill.id==='151302'?t[1]:t[2])*100);
              const tRes=buff({key:'戏浪欢愉伤',name:'天赋 · 附加量子欢愉伤害',values:[em],trigger:'onAttack',describe:(_,v)=>'全体附加 '+fmt(v)+'% 量子欢愉伤害'});
              if(tRes.on)elationProcs.push({name:'砂金•戏浪 · 天赋欢愉伤',desc:'全体 '+fmt(em)+'% 量子欢愉伤害',mult:em,adj:em,far:em});
            }
          }break;
        }
        case '8009':case '8010':{
          const ap=ascParam(ch);
          if(self&&trace(1))fx('快哉快哉',{elation:round(clamp(Math.floor((full().atk-1000)/200)*10,0,60))});
          if(self&&trace(2))fx('跟你爆了',{crit:15});
          if(ascended)fx('放心飞 · 升格全队暴伤',{cd:round((num(u[0])+num(ap[0]))*100)});
          else if(carry)fx('放心飞，开拓永相随！',{cd:round(num(u[0])*100)});
          if(carry)soul(2,{elation:12});
          soul(4,{vuln:10});
          if(self){
            soul(6,{cd:100});
            if(ascended&&['800920','801020'].includes(skill.id)){
              const aRes=buff({key:'主角光环升格',name:'欢愉万相★主角光环 · 欢愉技强化',values:[round(num(ap[1])*100)],initial:false,trigger:'onUlt',
                describe:(_,v)=>'终结技触发阿哈前额外欢愉技倍率 +'+fmt(v)+'%'});
              if(aRes.on)elationMultBoost+=num(ap[1]);
            }
            if(['800902','801002'].includes(skill.id)){
              const em=round(num(t[2])*100);
              const tRes=buff({key:'英雄一笑欢愉伤',name:'英雄一笑 · 战技欢愉伤害',values:[em],trigger:'onSkill',describe:(_,v)=>'全体附加 '+fmt(v)+'% 雷属性欢愉伤害'});
              if(tRes.on)elationProcs.push({name:ch.name+' · 战技天赋欢愉伤',desc:'全体 '+fmt(em)+'% 雷属性欢愉伤害',mult:em,adj:em,far:em});
            }
          }break;
        }
        case '8007':case '8008':{
          const bonus=params(a,ch.skills.find(z=>z.name==='伙伴！一起！'));
          fx('伙伴！一起！',{cd:panels[owner].cd*bonus[0]+bonus[1]*100});
          const isMemo=summon||['800703','800803','141303'].includes(skill.id);
          if(self&&ult)soul(6,{crit:100});
          if(carry&&(!isMemo||e>=1)){
            const mem=params(a,ch.skills.find(z=>z.id==='1800707'));
            const energy=energyOf(c);
            const energyBonus=energy===0&&e>=4?6:trace(3)?clamp(Math.floor((energy-100)/10)*2,0,20):0;
            const joint=['800708','800808','140208'].includes(skill.id)&&e<1;
            const castoriceJoint=skill.id==='140709'&&e<1;
            const share=joint?.5:castoriceJoint?.375:1;
            const rate=(100*num(mem[0])+energyBonus)*share;
            if(trueEffect('mem','迷迷的声援'+(energyBonus?' · 能量加成 '+energyBonus+'%':'')+(share<1?' · 仅本体':''),round(rate)))soul(1,{crit:10});
          }break;
        }
        default:if(self||['Shaman','Warlock','Memory','Elation'].includes(ch.path))warn(ch.name+'的特殊机制请按技能说明手动补充。');
      }
    });

    walk(({a,ch,self,s,lc,effect,buff})=>{
      if(!lc)return;
      if(lc.path!==ch.path){warn(ch.name+'与光锥命途不符，仅计入光锥基础属性。');return}
      const id=String(lc.id),p=lc.params?.[clamp(a.rank,1,5)-1]||[];
      const pc=i=>100*num(p[i]);
      const fx=(obj,note='',scope='',exclusive=false)=>effect('光锥',id,lc.name+(note?' · '+note:''),obj,scope,exclusive?id:'');
      const own=(obj,note)=>self&&fx(obj,note);
      const lcBuff=(note,values,cfg={})=>buff({source:'光锥',key:cfg.key||id,name:lc.name+(note?' · '+note:''),values,...cfg});
      const same=ch.element===c.element;
      switch(id){
        case '20000':case '20016':own({crit:pc(0)});break;
        case '20002':if(bp||basic)own({dmg:pc(0)});break;
        case '20003':own({defPct:pc(2)},'低生命');break;
        case '20004':own({ehr:pc(0)});break;
        case '20005':fx({atkPct:pc(0)},'','',true);break;
        case '20006':case '21013':if(ultimate)own({dmg:pc(0)});break;
        case '20007':case '20020':own({atkPct:pc(0)});break;
        case '20009':case '20011':own({dmg:pc(0)});break;
        case '20014':own({spdPct:pc(0)});break;
        case '20019':fx({spd:p[0]});break;
        case '20022':own({dmg:pc(0)*p[1]},'满层');break;
        case '20024':own({cd:pc(1)});break;
        case '21001':own({dmg:pc(0)*p[1]},'3 个负面效果');break;
        case '21003':if(count<=2)own({crit:pc(1)});break;
        case '21005':own({atkPct:3*pc(0)},'3 层');break;
        case '21006':if(fua)own({dmg:pc(0)+pc(2)},'目标生命不高于 50%');break;
        case '21010':own({dmg:pc(0)*p[1]},'满层');break;
        case '21011':if(same)fx({dmg:pc(0)});break;
        case '21012':case '21022':case '21026':case '21038':own({dmg:pc(1)});break;
        case '21015':fx({shred:pc(1)},'攻陷','',true);break;
        case '21017':if(bp||basic)own({dmg:pc(0)+pc(1)},'能量已满');break;
        case '21019':own({crit:pc(1)},'击杀后');break;
        case '21020':case '21040':case '21044':own({cd:pc(1)});break;
        case '21024':own({spdPct:pc(0),dmg:pc(1)});break;
        case '21025':if(carry&&!self)fx({dmg:pc(0)},'下一个行动者');break;
        case '21027':own({atkPct:pc(1)*p[2]},'满层');break;
        case '21034':own({dmg:pc(0)*Math.min(ch.max_sp,p[1])});break;
        case '21036':fx({dmg:pc(0)});break;
        case '21037':own({cd:pc(1)*p[2]},'满层');break;
        case '21039':own({dmg:Math.min(pc(3),pc(2)*Math.floor(s.def/p[1]))});break;
        case '21041':own({dmg:pc(0)*p[1],atkPct:s.ehr>=pc(3)?pc(4):0},'满层');break;
        case '21042':own({crit:pc(1)});break;
        case '21043':own({dmg:pc(1)*team.filter(Boolean).length},'全队持盾');break;
        case '21045':case '21047':own({spdPct:pc(1)});break;
        case '21046':if(matches(c.path)>=2)fx({cd:pc(1)},'','',true);break;
        case '21050':case '21053':case '21055':fx({dmg:pc(1)});break;
        case '21051':if(basic)own({dmg:pc(1)});break;
        case '21052':own({dmg:pc(1)});break;
        case '21057':if(summon)own({cd:pc(1)});break;
        case '21058':if(bp||ultimate)own({dmg:pc(1)});break;
        case '21060':if(fua||ultimate)own({dmg:pc(1)});break;
        case '21061':fx({vuln:pc(2)},'','',true);break;
        case '21062':if(bp||fua)own({dmg:pc(1)});break;
        case '23000':own({atkPct:pc(1)*count,dmg:enemy.broken?pc(0):0});break;
        case '23001':{
          const stacks=clamp(Math.floor((s.spd-100)/p[1]),0,p[4]);
          own({dmg:bp||basic?pc(2)*stacks:0,cd:ultimate?pc(3)*stacks:0},stacks+' 层');break;
        }
        case '23002':case '23009':own({dmg:pc(2)});break;
        case '23003':if(carry&&!self)fx({dmg:pc(1)},'下一位队友');break;
        case '23004':own({dmg:pc(0),atkPct:bp?pc(2):0,ehr:bp?pc(1):0});break;
        case '23005':own({defPct:pc(3)},'受击后');break;
        case '23006':own({spdPct:pc(2)*p[3]},'满层');break;
        case '23007':fx({vuln:pc(2)},'以太编码','main',true);if(self)effect('光锥',id+'-crit',lc.name+' · 3 个负面效果',{crit:pc(4)});break;
        case '23008':fx({spd:p[1]});break;
        case '23010':own({dmg:(bp||ultimate?pc(1):0)+(fua?pc(2):0)});break;
        case '23011':fx({dmg:pc(1)});break;
        case '23012':own({crit:pc(1)});break;
        case '23014':own({dmg:p[1]*pc(2),shred:pc(3)},'月蚀满层');break;
        case '23015':own({atkPct:p[2]*pc(3)},'龙吟满层');break;
        case '23016':fx({cd:pc(2)*p[3]},'温驯满层','main');if(self&&fua)effect('光锥',id+'-fua',lc.name+' · 追击',{dmg:pc(1)});break;
        case '23017':fx({atkPct:pc(2)*p[3]},'满层');break;
        case '23018':if(ultimate)own({dmg:pc(1)*Math.min(ch.max_sp,p[2])});break;
        case '23019':fx({dmg:pc(1)});break;
        case '23020':own({cd:pc(1)*p[2],dmg:pc(3),shred:fua?pc(4):0},'论辩与 3 个负面效果');break;
        case '23021':if(!self)fx({crit:pc(4),cd:pc(1)},'假面');break;
        case '23022':if(self)lcBuff('先知',stack(p[3]||4,n=>({atkPct:round(n*pc(1)),dotShred:round(n*pc(2))})),{trigger:'onHitDoT'});break;
        case '23023':fx({vuln:pc(4),cd:self?pc(1):0},'持盾且追击已命中全体');break;
        case '23024':own({dmg:pc(1)+(ultimate?pc(2):0)},'泡影');break;
        case '23025':if(self)lcBuff('溃败',{breakVuln:pc(1)},{exclusive:id,duration:2,trigger:'onBreakDmg'});break;
        case '23026':fx({dmg:pc(2),atkPct:self?pc(3):0},'华彩');break;
        case '23027':
          if(self)lcBuff('常驻击破穿防',{breakShred:pc(2)},{key:id+'-shred',fixed:true});
          if(self&&s.be>=pc(1))fx({spdPct:pc(3)},'击破特攻达标');break;
        case '23028':own({dmg:fua?clamp(Math.floor((s.cd-pc(1))/pc(2)),0,p[4])*pc(3):0,shred:fua||ultimate?pc(5):0});break;
        case '23029':fx({vuln:pc(2)+pc(5)},'穷寇','',true);break;
        case '23030':if(fua)own({dmg:pc(2)*p[1]},'火舞满层');break;
        case '23031':if(ultimate)own({shred:pc(1)*p[2]},'流光满层');break;
        case '23032':fx({vuln:pc(1)+(s.be>=pc(2)?pc(3):0)});break;
        case '23035':lcBuff('焚灼',stack(p[4]||2,n=>({breakVuln:round(n*pc(2))})),{target:'all',duration:2,trigger:'onBreak'});break;
        case '20018':if(self&&basic)warn('「'+lc.name+'」战技后普攻额外附加伤害未计入直伤倍率。');break;
        case '20023':if(self)lcBuff('阿哈时刻',{elation:pc(0)},{initial:false,trigger:'onAhaTime'});break;
        case '21008':if(self)lcBuff('常驻持续增伤',{dot:pc(1)},{fixed:true});break;
        case '21029':if(self&&(basic||bp))warn('「'+lc.name+'」额外附加伤害未计入直伤倍率。');break;
        case '21030':
          if(self&&ultimate){
            const res=lcBuff('终结技防御附加',[round(s.def*num(p[1]))],{trigger:'onUlt',describe:(_,v)=>'基础伤害值 +'+fmt(v)});
            if(res.on)flatBaseBonus+=res.value;
          }break;
        case '21032':
          lcBuff('随机增益',[{atkPct:pc(0)},{cd:pc(1)},{err:pc(2)}],{
            levels:['全队攻击力','全队暴击伤害','全队充能效率'],tier:2,exclusive:id,target:'all',duration:1,trigger:'onTurnStart'
          });break;
        case '21056':lcBuff('击破伤害提高',{breakDmg:pc(0)},{target:'all',exclusive:id,trigger:'passive'});break;
        case '21064':lcBuff('欢愉易伤',{joyVuln:pc(1)},{target:'all',duration:2,trigger:'onElation'});break;
        case '21065':if(self)lcBuff('欢愉技',stack(2,n=>({elation:round(n*pc(1))})),{trigger:'onElation'});break;
        case '21066':if(self)lcBuff('欢愉技期间',{joyShred:pc(1)},{trigger:'onElation'});break;
        case '22001':if(self)lcBuff('施放战技后',{heal:pc(1)},{display:true,duration:2,trigger:'onSkill'});break;
        case '22002':if(self)lcBuff('终结技后',{dmg:pc(1)},{duration:1,trigger:'onUlt'});break;
        case '22003':if(self)lcBuff('血量变化后',{cd:pc(1)},{duration:2,trigger:'onHpChange'});break;
        case '22004':if(self)lcBuff('敌方弱点数量',stack(7,n=>({dmg:round(n*pc(1))})),{levels:stack(7,n=>n+' 个弱点'),tier:3,trigger:'passive'});break;
        case '22005':if(self)lcBuff('施放战技后',stack(3,n=>({atkPct:round(n*pc(1))})),{trigger:'onSkill'});break;
        case '22006':
          if(['8007','8008'].includes(ch.id)){
            lcBuff('开拓者•记忆',{dmg:pc(1)+(self&&['800708','800808'].includes(skill.id)?pc(2):0)},{target:'all',trigger:'passive'});
          }break;
        case '22007':lcBuff('终结技后',{elation:pc(1)},{target:'all',duration:1,trigger:'onUlt'});break;
        case '22008':if(self)lcBuff('追加攻击后',stack(10,n=>({cd:round(n*pc(1))})),{duration:2,trigger:'onFua'});break;
        case '22009':if(self)lcBuff('欢愉队友',{cd:round(matches('Elation')*pc(0)+(team.some(q=>q?.id==='1511')?pc(1):0))},{trigger:'passive'});break;
        case '23034':if(carry&&!self)lcBuff('圣咏',stack(p[2]||3,n=>({dmg:round(n*pc(1))})),{target:'carry',duration:3,trigger:'onAllyTarget'});break;
        case '23036':own({cd:pc(2)*p[1],dmg:basic?pc(3)*p[1]:0},'织锦满层');break;
        case '23037':if(bp||ultimate)own({dmg:pc(3)});break;
        case '23038':fx({cd:pc(3)},'谕示');break;
        case '23039':if(bp||ultimate)own({dmg:pc(2)+(s.hp*p[1]>p[3]?pc(4):0)});break;
        case '23040':own({shred:pc(1)},'冥花');break;
        case '23041':fx({shred:pc(1),dmg:self?pc(2):0},'添加弱点','',true);break;
        case '23042':fx({vuln:pc(3)},'忆灵技','',true);break;
        case '23043':fx({shred:pc(2)+(s.spd>=p[6]?pc(5):0)},s.spd>=p[6]?'茫然与失窃':'茫然','',true);break;
        case '23044':own({shred:pc(1),dmg:pc(2)},'烈阳');break;
        case '23045':own({atkPct:pc(5)+(num(ch.max_sp)>=p[2]?pc(1):0)});break;
        case '23046':own({atkPct:pc(3)*p[4]+(team.some(q=>['1306','1508'].includes(q?.id))?pc(2):0)},'满层');break;
        case '23047':
          lcBuff('魂迷',stack(p[4]||6,n=>({dotVuln:round(n*pc(3)),spdPct:pc(5)})),{target:'all',exclusive:id,duration:3,trigger:'onDebuff'});break;
        case '23048':if(bp&&!self&&carry)fx({dmg:pc(3)});break;
        case '23049':if(summon||skill.id==='141303')fx({shred:pc(1)},'夜色 · 忆灵无视防御','',true);if(self)effect('光锥',id+'-self',lc.name+' · 夜色',{dmg:pc(2)});break;
        case '23050':if(self||carry)lcBuff('击破伤害提高',{breakDmg:pc(1)},{target:'carry',exclusive:id,trigger:'passive'});break;
        case '23051':fx({dmg:pc(1)+(hasSummonFor(c,index)?pc(2):0)},'卫戍');break;
        case '23052':fx({cd:pc(1)*(1+p[3]),vuln:pc(2)*(1+p[3])},'空白与诗行');break;
        case '23054':fx({crit:pc(1),cd:pc(2),err:self?pc(4):0},'上上签');break;
        case '23055':fx({vuln:pc(3)});break;
        case '23056':fx({vuln:pc(4),atkPct:self?pc(3):0},'影噬','',true);break;
        case '23058':fx({vuln:pc(1)},'欢愉技','',true);break;
        case '23059':fx({cd:pc(3)+(self?pc(4):0)},'炼狱');break;
        case '23053':
          if(self)lcBuff('消耗战技点',stack(4,n=>({joyShred:round(n*pc(5))})),{trigger:'onSpendSP'});
          lcBuff('推流',{elation:pc(3)},{key:id+'-team',exclusive:id,initial:false,target:'all',trigger:'onSpendSP4'});break;
        case '23057':if(self)lcBuff('常驻',{joyShred:pc(1)},{fixed:true});break;
        case '23060':
          if(self)lcBuff('启航',stack(3,n=>({dmg:round((assist?n*pc(3):0)+(ultimate&&n>=3?n*pc(5):0))})),{
            personal:{shred:pc(6)},duration:2,trigger:'onAssist'
          });break;
        case '23061':fx({shred:pc(4)},'闪耀王冠','',true);if(self&&bp)effect('光锥',id+'-bp',lc.name+' · 战技',{dmg:pc(1)});break;
        case '23062':fx({cd:pc(4)},'王之娱乐','',true);if(self&&ultimate)effect('光锥',id+'-ult',lc.name+' · 终结技',{dmg:Math.min(pc(5),energyOf(ch)*pc(2))});break;
        case '23063':fx({spdPct:pc(2)},'新声');break;
        case '23064':own({spdPct:pc(1),elation:pc(2)},'风口与潮流');break;
        case '23065':fx({shred:pc(3)},'','',true);break;
        case '24000':if(self)lcBuff('叠层',stack(p[1]||4,n=>({atkPct:round(n*pc(0)),dmg:enemy.broken?pc(2):0})),{trigger:'onAttack'});break;
        case '24001':own({crit:pc(2),atkPct:pc(3)},'已击杀且目标半血以下');break;
        case '24003':if(self)lcBuff('终结技后',{dot:pc(1)},{duration:2,trigger:'onUlt'});break;
        case '24004':own({atkPct:pc(1)*Math.min(count,p[2]),spdPct:count>=p[2]?pc(3):0});break;
        case '24005':fx({dmg:pc(1)});break;
        case '24006':if(carry&&!self)lcBuff('单体技能后',{elation:pc(1)},{target:'carry',duration:2,trigger:'onAllyTarget'});break;
        case '20001':case '20008':case '20010':case '20012':case '20013':case '20015':case '20017':case '20021':
        case '21000':case '21002':case '21004':case '21007':case '21009':case '21014':case '21016':
        case '21018':case '21021':case '21023':case '21028':case '21031':case '21033':case '21035':case '21048':
        case '21054':case '22000':case '23013':case '23033':
        case '24002':break;
        default:warn('「'+lc.name+'」仅计常驻面板词条，其他效果需手动补充。');
      }
    });

    // 依赖当前出手者技能和战斗面板的档位。未达门槛也可以手动打开。
    if(!m.set2||m.set2===m.set){
      if(m.set==='119'){
        gear(index,119,'击破特攻 ≥ 150%',{breakShred:10},{initial:stats.be>=150});
        gear(index,'119-super','击破特攻 ≥ 250%',{superShred:15},{initial:stats.be>=250});
      }
    }
    const p=full(),planar=(note,values,config)=>gear(index,m.planar,note,values,config);
    switch(m.planar){
      case '301':planar('速度 ≥ 120',{atkPct:12},{initial:p.spd>=120});break;
      case '303':if(p.ehr>0)planar('效果命中转攻击',{atkPct:clamp(p.ehr*.25,0,25)},fixed);break;
      case '304':planar('效果命中 ≥ 50%',{defPct:15},{initial:p.ehr>=50});break;
      case '305':planar('暴伤 ≥ 120% · 首次攻击',{crit:60},{initial:p.cd>=120});break;
      case '306':if(ultimate||fua)planar('暴击率 ≥ 50% · 终结技或追击',{dmg:15},{initial:p.crit>=50});break;
      case '308':planar('速度 ≥ 120 · 入场',{advance:40},{...panelOnly,initial:p.spd>=120});break;
      case '309':if(basic||bp)planar('暴击率 ≥ 70% · 普攻或战技',{dmg:20},{initial:p.crit>=70});break;
      case '311':planar('速度档位',[{dmg:12},{dmg:18}],{initial:p.spd>=135,tier:p.spd>=160?2:1,levels:['≥ 135','≥ 160']});break;
      case '314':planar('有同命途队友',{crit:12},{initial:matches(c.path)>=2});break;
      case '319':planar('生命上限 ≥ 5000',{cd:28},{initial:p.hp>=5000});break;
      case '320':planar('速度档位',[{heal:12},{heal:20}],{...panelOnly,initial:p.spd>=135,tier:p.spd>=180?2:1,levels:['≥ 135','≥ 180']});break;
      case '321':{
        const n=Math.min(8,team.filter(Boolean).length+matches('Memory')+(team.some(x=>x?.id==='1512')?2:0)),counts=[1,2,3,5,6,7,8];
        planar('在场目标',counts.map(k=>({dmg:k<4?(4-k)*12:(k-4)*9})),{initial:n!==4,tier:n===4?4:counts.indexOf(n)+1,levels:counts.map(k=>k+' 名')});
        break;
      }
      case '322':planar('攻击力档位',[{dot:12},{dot:24}],{initial:p.atk>=2400,tier:p.atk>=3600?2:1,levels:['≥ 2400','≥ 3600']});break;
      case '325':planar('欢愉度首次达标',[{cd:20},{cd:32}],{initial:p.elation>=40,tier:p.elation>=80?2:1,levels:['≥ 40%','≥ 80%']});break;
      case '328':if(energyOf(c)>200)planar('能量上限',{dmg:Math.min(32,(energyOf(c)-200)*.2)},fixed);break;
      case '329':planar('欢愉度 ≥ 40% · 入场',{advance:40},{...panelOnly,initial:p.elation>=40});break;
    }
    team.forEach((a,i)=>{
      if(a?.planar==='312'&&i!==index&&getChar(a).element===c.element)
        gear(i,312,'同属性队友',{dmg:10},{target:index});
    });
    effects.push(...gearEffects);

    if(skill.id==='1131009'&&!m.override){
      const be=clamp(stats.be,0,360);skill.mult+=be*.2;skill.adj+=be*.1;
    }
    if(skill.id==='150103'&&!m.override){
      const u1501=params(m,getSkill(m,'Ultra'));
      const addEl=round(num(u1501[2])*Math.max(0,stats.elation));
      skill.mult=round(skill.mult+addEl);skill.adj=round(skill.adj+addEl);skill.far=round(skill.far+addEl);
    }
    if(['8007','8008'].includes(cid)&&m.eidolon>=6&&ult)stats.crit=100;
    if(cid==='1101'&&basic&&m.level>=30)stats.crit=100;
    const sundayE6=team.find(q=>q?.id==='1313'&&num(q.eidolon)>=6&&on(q,'角色','倾诉之肉身'));
    if(carry&&sundayE6&&stats.crit>100){
      const ovCd=round(2*(stats.crit-100));
      stats.cd=round(stats.cd+ovCd);
      effects.push({owner:team.indexOf(sundayE6),source:'星魂',id:'1313-星魂-6-溢出转暴伤',name:'6 魂 · 溢出暴击转暴伤',desc:'暴击伤害 +'+fmt(ovCd)+'%',on:true,scope:'',changes:{cd:ovCd},fixed:true,meta:{target:'carry',duration:4,trigger:'passive',maxStacks:1}});
    }
    if(skill.random)warn('随机或均分段总倍率 '+fmt(skill.random)+'% 按 '+count+' 个目标均摊。');
    const defFactor=shred=>(m.level*1+20)/(m.level*1+20+(clamp(enemy.level??95,1,100)+20)*Math.max(0,1-shred/100));
    const effPunch=clamp(punchline+punchBonus,0,9999);
    const elationScale=dmgType==='elation'&&skill.kind==='ElationDamage'?1+elationMultBoost:1;
    const targets=[];
    for(let i=0;i<count;i++){
      const raw={...stats};
      if(i===0)add(raw,focus);
      if(i<3)add(raw,special);
      const finalStats=finish(raw,base);
      if(skill.stat==='healPool'){
        const manualPool=num(m.healPool);
        if(manualPool>0){
          finalStats.healPool=round(manualPool);
        }else if(cid==='1409'){
          const bH=params(m,getSkill(m,'BPSkill')),uH=params(m,getSkill(m,'Ultra'));
          const allies=Math.max(1,team.filter(Boolean).length+Math.max(0,matches('Memory')-1)+(team.some(q=>q?.id==='1512')?2:0));
          const rawHeal=allies*(finalStats.hp*(num(bH[0])+num(uH[0]))+num(bH[1])+num(uH[1]))+(finalStats.hp*(num(bH[2])+num(uH[5]))+num(bH[3])+num(uH[6]));
          const cyrene=team.find(q=>q?.id==='1415');
          const skyBonus=cyrene&&on(cyrene,'角色','献予「天空」之诗')?num(params(cyrene,getChar(cyrene).skills.find(z=>z.id==='1141519'))[0]):0;
          const recvBonus=team.some(q=>q?.id==='1407'&&num(q.eidolon)>=4&&on(q,'星魂',4))?.2:0;
          finalStats.healPool=round(rawHeal*(1+Math.max(0,finalStats.heal)/100)*(1+recvBonus)*(1+skyBonus));
        }
      }
      if(skill.id==='130903'){finalStats.crit=100;finalStats.cd=m.eidolon>=6?600:150}
      const mult=num(i===0?skill.mult:i<=2?skill.adj:skill.far)+num(skill.random)/count;
      const resF=1-clamp(num(enemy.res)-finalStats.pen,-100,90)/100;
      const toughF=enemy.broken?1:.9;
      const finalF=Math.max(0,1+finalStats.final/100);
      let factors,normal,critical,expected;
      if(dmgType==='dot'){
        factors={
          base:finalStats[skill.stat]*mult/100,
          dmg:Math.max(0,1+(finalStats.dmg+finalStats.dot)/100),
          def:defFactor(finalStats.shred+finalStats.dotShred),
          res:resF,
          vuln:Math.max(0,1+(finalStats.vuln+finalStats.dotVuln)/100),
          tough:toughF,
          final:round(finalF*Math.max(0,1+finalStats.dotFinal/100))
        };
        normal=critical=expected=factors.base*factors.dmg*factors.def*factors.res*factors.vuln*factors.tough*factors.final;
      }else if(dmgType==='break'){
        const elemCoeff=elemBreak[skill.breakElem||c.element]??1;
        const capT=skill.toughCap?Math.min(maxToughness,skill.toughCap):maxToughness;
        factors={
          base:mult>0?levelMult(m.level)*elemCoeff*(.5+capT/40)*mult/100:0,
          be:Math.max(0,1+finalStats.be/100),
          breakDmg:Math.max(0,1+finalStats.breakDmg/100),
          def:defFactor(finalStats.shred+finalStats.breakShred),
          res:resF,
          vuln:Math.max(0,1+(finalStats.vuln+finalStats.breakVuln)/100),
          tough:toughF,
          final:finalF
        };
        normal=critical=expected=factors.base*factors.be*factors.breakDmg*factors.def*factors.res*factors.vuln*factors.tough*factors.final;
      }else if(dmgType==='elation'){
        factors={
          base:2*levelMult(m.level)*(mult*elationScale)/100,
          elation:Math.max(0,1+finalStats.elation/100),
          punchline:1+(5*effPunch)/(effPunch+240),
          merrymake:Math.max(0,1+finalStats.merrymake/100),
          crit:1+clamp(finalStats.crit,0,100)*Math.max(0,finalStats.cd)/10000,
          def:defFactor(finalStats.shred+finalStats.joyShred),
          res:resF,
          vuln:Math.max(0,1+(finalStats.vuln+finalStats.joyVuln)/100),
          tough:toughF,
          final:finalF
        };
        normal=factors.base*factors.elation*factors.punchline*factors.merrymake*factors.def*factors.res*factors.vuln*factors.tough*factors.final;
        critical=normal*(1+Math.max(0,finalStats.cd)/100);
        expected=normal*factors.crit;
      }else{
        factors={
          base:finalStats[skill.stat]*mult/100+(mult>0?flatBaseBonus:0)+(!m.override&&['800303','800403'].includes(skill.id)?finalStats.def*params(m,getSkill(m,'Ultra'))[1]:0),
          dmg:Math.max(0,1+finalStats.dmg/100),
          crit:1+clamp(finalStats.crit,0,100)*Math.max(0,finalStats.cd)/10000,
          def:defFactor(finalStats.shred),
          res:resF,
          vuln:Math.max(0,1+finalStats.vuln/100),
          tough:toughF,
          final:finalF
        };
        normal=factors.base*factors.dmg*factors.def*factors.res*factors.vuln*factors.tough*factors.final;
        critical=normal*(1+Math.max(0,finalStats.cd)/100);
        expected=normal*factors.crit;
      }
      targets.push({mult,normal,critical,expected,stats:finalStats,factors});
    }
    // 结算附带副伤害（超击破、击破追伤、DoT 结算、天赋欢愉追伤），可被真实伤害正常放大。
    const extraSources=[];
    const canSuperBreak=dmgType==='direct'&&(enemy.broken||dahliaUnbrokenSB)&&superEntries.length>0;
    if(canSuperBreak){
      for(const sb of superEntries){
        const rows=targets.map((t,i)=>{
          const baseT=num(i===0?skill.toughMain:i<=2?skill.toughAdj:skill.toughFar)+num(skill.toughRandom)/count;
          const hit=t.mult>0||baseT>0;
          const fixT=i===0?fixedToughBonus.main:i<=2?fixedToughBonus.adj:fixedToughBonus.far;
          const tDmg=hit?baseT*(1+Math.max(0,t.stats.wbe)/100)+fixT:0;
          if(tDmg<=0)return {normal:0,critical:0,expected:0};
          const v=levelMult(m.level)*(tDmg/10)*(sb.mult/100)*(1+num(sb.bonus)/100)
            *Math.max(0,1+t.stats.be/100)*Math.max(0,1+t.stats.breakDmg/100)
            *defFactor(t.stats.shred+t.stats.breakShred+t.stats.superShred)
            *(1-clamp(num(enemy.res)-t.stats.pen,-100,90)/100)
            *Math.max(0,1+(t.stats.vuln+t.stats.breakVuln)/100)
            *(enemy.broken?1:.9)*Math.max(0,1+t.stats.final/100);
          return {normal:v,critical:v,expected:v};
        });
        const sum=totals(rows);
        if(sum.expected>0)extraSources.push({kind:'superBreak',name:sb.name,desc:sb.desc,rows,...sum});
      }
    }
    for(const bpEntry of breakProcs){
      const elemCoeff=elemBreak[bpEntry.elem||c.element]??1;
      const capT=bpEntry.toughCap?Math.min(maxToughness,bpEntry.toughCap):maxToughness;
      const rows=targets.map((t,i)=>{
        const pct=num(i===0?bpEntry.mult:i<=2?bpEntry.adj:bpEntry.far);
        if(pct<=0)return {normal:0,critical:0,expected:0};
        const v=levelMult(m.level)*elemCoeff*(.5+capT/40)*(pct/100)
          *Math.max(0,1+t.stats.be/100)*Math.max(0,1+t.stats.breakDmg/100)
          *defFactor(t.stats.shred+t.stats.breakShred)
          *(1-clamp(num(enemy.res)-t.stats.pen,-100,90)/100)
          *Math.max(0,1+(t.stats.vuln+t.stats.breakVuln)/100)
          *(enemy.broken?1:.9)*Math.max(0,1+t.stats.final/100);
        return {normal:v,critical:v,expected:v};
      });
      const sum=totals(rows);
      if(sum.expected>0)extraSources.push({kind:'break',name:bpEntry.name,desc:bpEntry.desc,rows,...sum});
    }
    for(const dpEntry of dotProcs){
      const rows=targets.map((t,i)=>{
        const pct=num(i===0?dpEntry.mult:i<=2?dpEntry.adj:dpEntry.far);
        if(pct<=0)return {normal:0,critical:0,expected:0};
        const v=t.stats[dpEntry.stat||'atk']*(pct/100)
          *Math.max(0,1+(t.stats.dmg+t.stats.dot)/100)
          *defFactor(t.stats.shred+t.stats.dotShred)
          *(1-clamp(num(enemy.res)-t.stats.pen,-100,90)/100)
          *Math.max(0,1+(t.stats.vuln+t.stats.dotVuln)/100)
          *(enemy.broken?1:.9)*Math.max(0,1+t.stats.final/100)*Math.max(0,1+t.stats.dotFinal/100);
        return {normal:v,critical:v,expected:v};
      });
      const sum=totals(rows);
      if(sum.expected>0)extraSources.push({kind:'dot',name:dpEntry.name,desc:dpEntry.desc,rows,...sum});
    }
    for(const epEntry of elationProcs){
      const pVal=clamp(epEntry.punch??effPunch,0,9999);
      const rows=targets.map((t,i)=>{
        const pct=num(i===0?epEntry.mult:i<=2?epEntry.adj:epEntry.far)+num(epEntry.random)/count;
        if(pct<=0)return {normal:0,critical:0,expected:0};
        const baseE=2*levelMult(m.level)*(pct/100);
        const norm=baseE*Math.max(0,1+t.stats.elation/100)*(1+(5*pVal)/(pVal+240))*Math.max(0,1+t.stats.merrymake/100)
          *defFactor(t.stats.shred+t.stats.joyShred)
          *(1-clamp(num(enemy.res)-t.stats.pen,-100,90)/100)
          *Math.max(0,1+(t.stats.vuln+t.stats.joyVuln)/100)
          *(enemy.broken?1:.9)*Math.max(0,1+t.stats.final/100);
        const critF=1+clamp(t.stats.crit,0,100)*Math.max(0,t.stats.cd)/10000;
        return {normal:norm,critical:norm*(1+Math.max(0,t.stats.cd)/100),expected:norm*critF};
      });
      const sum=totals(rows);
      if(sum.expected>0)extraSources.push({kind:'elation',name:epEntry.name,desc:epEntry.desc,rows,...sum});
    }
    for(const [name,rate] of [['个人补充',m.personal?.truePct],['全队补充',extra.truePct]]){
      if(rate>0)trueEntries.push({name,rate:num(rate),desc:'各目标原伤害 × '+fmt(num(rate))+'%'});
    }
    // 手动记录的数值为释放前的最终记录，不再套用暴击、防御、抗性、易伤等。
    if(m.fixedTrue>0)trueEntries.push({name:'固定真伤',shares:[num(m.fixedTrue)],desc:'每次出手计入主目标'});
    if(skill.id==='140603'){
      const tally=clamp(m.tally,0,1e12),p=params(m,getSkill(m,'Ultra')),hits=Math.min(count,3);
      if(tally>0){
        const shares=Array.from({length:hits},(_,j)=>tally*((j===0?p[1]:0)+p[2]/hits));
        trueEntries.push({name:'赛飞儿 · 天赋记录',shares,desc:'主目标 '+fmt(100*p[1])+'%，余下 '+fmt(100*p[2])+'% 由 '+hits+' 个目标均分'});
      }else warn('请在「增益效果」填写赛飞儿终结技释放前的天赋记录值。');
    }
    if(skill.id==='1151201'&&m.eidolon>=1){
      const maxMood=m.eidolon>=2?70:50,rate=11+clamp(m.mood??maxMood,0,maxMood)*.1;
      if(m.tally>0)trueEntries.push({name:'知更鸟•晴歌 · 1 魂',shares:[num(m.tally)*rate/100],desc:'记录值 × '+fmt(rate)+'%，集中至主目标'});
      else warn('请在「增益效果」填写晴空乐手的非真实伤害记录值。');
    }
    // 乱蝶是在挂上后受到后续攻击时触发。未提供前次终结技伤害时不假设已有标记。
    const seele=team.find(a=>a?.id==='1102'&&a.eidolon>=6);
    if(seele&&seele.markDamage>0&&skill.id!=='130903'&&num(targets[0].mult)>0){
      trueEntries.push({name:'希儿 · 6 魂乱蝶',shares:[num(seele.markDamage)*.30],desc:'主目标已有乱蝶，前次终结技伤害 × 30%'});
    }
    if(count>1&&trueEntries.some(x=>x.concentrated||x.name.includes('晴歌')))warn('按主目标为命中敌人中生命值最高者估算集中真伤。');
    return {...settleAll(targets,extraSources,trueEntries,dmgType),stats:targets[0].stats,skill,targets,
      factors:targets[0].factors,effects,warnings:[...new Set(warnings)],punchline:effPunch};
  }
  const api={init(data){db=data;return api},main,labels,level,limit,desc,options,member,preset,calc,panel};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.HSR=api;
})(typeof window!=='undefined'?window:null);
