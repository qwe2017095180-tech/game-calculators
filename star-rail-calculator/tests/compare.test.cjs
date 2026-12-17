'use strict';
const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const formatSrc=fs.readFileSync(path.join(__dirname,'../format.js'),'utf8');
const source=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8').replace(/\nrender\(\);\s*$/,'');
function fixture(){
  const E=require('../hsr.js'), DB=require('../data/db.json');E.init(DB);
  const plans=[{id:'first',name:'方案甲',config:{state:E.preset(0),slot:0,mode:'single',counts:[1,1,1,1],preset:0}},{id:'second',name:'方案乙',config:{state:E.preset(1),slot:0,mode:'team',counts:[1,1,1,1],preset:1}}];
  const map=new Map([['astra.calc.v2.saves',JSON.stringify(plans)],['astra.calc.v2.compare',JSON.stringify('second')]]);
  const el={innerHTML:'',textContent:'',open:false,close(){},showModal(){},classList:{toggle(){},add(){},remove(){}},getBoundingClientRect(){return {bottom:100}},addEventListener(){},querySelector(){return {focus(){}}}};
  const window={DB,HSR:E,SYMBOLS:{},innerWidth:1280,addEventListener(){}};
  const ctx=vm.createContext({window,innerWidth:1280,setTimeout:()=>0,clearTimeout:()=>{},document:{querySelector:()=>el,querySelectorAll:()=>[],addEventListener(){}},localStorage:{getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}});
  const run=s=>vm.runInContext(s,ctx);
  run(formatSrc);
  run(source);
  return {el,map,run};
}
test('方案对比可选两份已保存配置，不影响当前队伍，旧右侧选择兼容',()=>{
  const {el,map,run}=fixture();
  const before=run('JSON.stringify(current)');
  run("change({type:'change',target:{dataset:{k:'compareLeft'},value:'0'}})");
  assert.match(el.innerHTML,/<h3>方案甲<\/h3>[\s\S]*<h3>方案乙<\/h3>/);
  assert.match(el.innerHTML,/计算模式不同/);
  const expected=run('n(result(saved[0].config).expected)');
  const right=run('n(result(saved[1].config).expected)');
  assert.ok(el.innerHTML.includes('<strong>'+expected+'</strong>'));
  assert.ok(el.innerHTML.includes('<strong>'+right+'</strong>'));
  assert.equal(run('JSON.stringify(current)'),before);
  assert.equal(map.get('astra.calc.v2.current'),undefined);
  assert.equal(JSON.parse(map.get('astra.calc.v2.compareLeft')),'first');
  run("change({type:'change',target:{dataset:{k:'compare'},value:'0'}})");
  assert.doesNotMatch(el.innerHTML,/计算模式不同/);
  assert.match(el.innerHTML,/<h3>方案甲<\/h3>[\s\S]*<h3>方案甲<\/h3>/);
});
test('已删除的左侧方案回到当前配置，空列表仍有示例基准',()=>{
  const {el,run}=fixture();
  run("compareLeft='first';saved=[];renderCompare()");
  assert.match(el.innerHTML,/<h3>当前配置<\/h3>[\s\S]*<h3>黄泉虚无队（示例）<\/h3>/);
});
test('姬子启行队预设可载入且裁决/歼破同行协议单选互斥',()=>{
  const {run}=fixture();
  const snap=()=>JSON.parse(run('JSON.stringify(E.calc(state(),0).effects.filter(e=>e.name.startsWith("同行协议")).map(e=>[e.name,e.on]))'));
  run('current=fresh(4)');
  assert.equal(run('presetLabel()'),'姬子启行队');
  assert.deepEqual(snap(),[['同行协议：裁决',false],['同行协议：歼破',true]]);
  run('toggleEffect(E.calc(state(),0).effects.find(e=>e.id==="1510-角色-同行协议：裁决"),true)');
  assert.deepEqual(snap(),[['同行协议：裁决',true],['同行协议：歼破',false]]);
  run('toggleEffect(E.calc(state(),0).effects.find(e=>e.id==="1510-角色-同行协议：歼破"),true)');
  assert.deepEqual(snap(),[['同行协议：裁决',false],['同行协议：歼破',true]]);
});
test('遐蝶记忆队预设可正常载入并结算直伤与真伤',()=>{
  const {run}=fixture();
  run('current=fresh(5)');
  assert.equal(run('presetLabel()'),'遐蝶记忆队');
  const r=JSON.parse(run('JSON.stringify(result())'));
  assert.ok(r.direct.expected>500000&&r.trueDamage.expected>150000);
});
test('统一档位下拉框、initial:false 开关、tiers 持久化与动态默认不冻结',()=>{
  const {run}=fixture();
  run('current=fresh(5)');
  const html=run('otherEffects(E.calc(state(),0))');
  assert.match(html,/data-gear="1407-角色-西风的驻足"/);
  assert.match(html,/class="select gear-levels"/);
  const idx=run('E.calc(state(),0).effects.findIndex(f=>f.id==="1407-角色-西风的驻足")');
  const dmg4=run('result().expected');
  run(`change({type:'change',target:{dataset:{k:'tier.${idx}'},value:'1'}})`);
  assert.equal(run('state().team[0].tiers["1407-角色-西风的驻足"]'),1);
  assert.ok(run('result().expected')<dmg4);
  // cleanConfig 导入导出保留 tiers
  assert.equal(run('cleanConfig(clone(current)).state.team[0].tiers["1407-角色-西风的驻足"]'),1);
  // 关闭未手动选档的动态默认效果，升 2 魂再打开仍自动升至 6 层
  run('state().team[0].tiers={};toggleEffect(E.calc(state(),0).effects.find(f=>f.id==="1407-角色-西风的驻足"),false)');
  assert.equal(run('state().team[0].tiers["1407-角色-西风的驻足"]'),undefined);
  run('state().team[0].eidolon=2;toggleEffect(E.calc(state(),0).effects.find(f=>f.id==="1407-角色-西风的驻足"),true)');
  assert.equal(run('E.calc(state(),0).effects.find(f=>f.id==="1407-角色-西风的驻足").tier'),6);
  // initial:false 光锥开关可正常开启、关闭、再开启
  run('state().team[0]=E.member("1501");state().team[0].cone="20023";state().team[0].rank=1');
  assert.equal(run('E.calc(state(),0).effects.find(f=>f.id==="1501-光锥-20023").on'),false);
  run('toggleEffect(E.calc(state(),0).effects.find(f=>f.id==="1501-光锥-20023"),true)');
  assert.equal(run('E.calc(state(),0).effects.find(f=>f.id==="1501-光锥-20023").on'),true);
  run('toggleEffect(E.calc(state(),0).effects.find(f=>f.id==="1501-光锥-20023"),false)');
  assert.equal(run('E.calc(state(),0).effects.find(f=>f.id==="1501-光锥-20023").on'),false);
  run('toggleEffect(E.calc(state(),0).effects.find(f=>f.id==="1501-光锥-20023"),true)');
  assert.equal(run('E.calc(state(),0).effects.find(f=>f.id==="1501-光锥-20023").on'),true);
});
test('三大新体系预设（DoT/超击破/欢愉）与韧性上限、笑点交互持久化',()=>{
  const {run}=fixture();
  // 预设 6 DoT 队
  run('current=fresh(6)');
  assert.equal(run('presetLabel()'),'卡黑海瑟音 DoT 队');
  const r6=JSON.parse(run('JSON.stringify(result())'));
  assert.ok(r6.extraDamage.expected>100000);
  assert.match(run('extraDetail(E.calc(state(),0))'),/卡芙卡 · 终结技引爆触电/);
  // 预设 7 超击破队 + 敌人韧性上限持久化
  run('current=fresh(7)');
  assert.equal(run('presetLabel()'),'流萤超击破队');
  assert.equal(run('state().enemy.maxToughness'),120);
  const r7=JSON.parse(run('JSON.stringify(result())'));
  assert.ok(r7.extraDamage.expected>1500000);
  assert.match(run('extraDetail(E.calc(state(),0))'),/流萤 · β模组超击破/);
  run("change({type:'change',target:{dataset:{k:'enemy.maxToughness'},value:'240'}})");
  assert.equal(run('state().enemy.maxToughness'),240);
  assert.equal(run('cleanConfig(clone(current)).state.enemy.maxToughness'),240);
  // 预设 8 欢愉队 + 笑点输入与持久化
  run('current=fresh(8)');
  assert.equal(run('presetLabel()'),'星神阿哈欢愉队');
  assert.equal(run('state().punchline'),40);
  assert.match(run('buffs()'),/全队笑点/);
  const dmg40=run('result().expected');
  run("change({type:'change',target:{dataset:{k:'punchline'},value:'100'}})");
  assert.equal(run('state().punchline'),100);
  assert.ok(run('result().expected')>dmg40);
  assert.equal(run('cleanConfig(clone(current)).state.punchline'),100);
  // 全队模式能正确累加 extraDamage
  run("current.mode='team'");
  const teamR=JSON.parse(run('JSON.stringify(result())'));
  assert.ok(teamR.expected>dmg40);
});
test('切角色自动保存配装，换回时完整恢复装备、遗器、词条与开关，支持单人恢复默认',()=>{
  const {el,map,run}=fixture();
  // 编辑 0 号位黄泉：2 魂、叠影 5、2+2 散搭、自定义主副词条、技能等级、个人修正与档位
  run('current=fresh(0);current.slot=0');
  run("state().team[0].eidolon=2;rememberBuild(state().team[0])");
  run("change({type:'change',target:{dataset:{k:'rank'},value:'5'}})");
  run("change({type:'change',target:{dataset:{k:'set2'},value:'108'}})");
  run("change({type:'change',target:{dataset:{k:'main.0'},value:'cd'}})");
  run("change({type:'change',target:{dataset:{k:'sub.crit'},value:'42.5'}})");
  run("change({type:'change',target:{dataset:{k:'sub.cd'},value:'118.4'}})");
  run("change({type:'change',target:{dataset:{k:'personal.dmg'},value:'25'}})");
  run("change({type:'change',target:{dataset:{k:'levels.130803'},value:'9'}})");
  const beforeAcheron=JSON.parse(run('JSON.stringify(state().team[0])'));
  // 切换为飞霄（1220），再编辑飞霄的词条与星魂
  run("applyGear('char','1220',0)");
  assert.equal(run('state().team[0].id'),'1220');
  assert.ok(JSON.parse(map.get('astra.calc.v2.builds'))['1308']);
  // 角色选择列表为已保存且未上阵的黄泉显示「已存配装」标记
  run("editing={type:'char',index:0};browse={type:'char',q:'黄泉',element:'',path:'',rarity:''};updateCollection()");
  assert.match(el.innerHTML,/已存配装/);
  run("state().team[0].eidolon=1;change({type:'change',target:{dataset:{k:'sub.cd'},value:'99.5'}})");
  const beforeFeixiao=JSON.parse(run('JSON.stringify(state().team[0])'));
  // 切回黄泉：完整恢复黄泉的星魂、光锥叠影、2+2 散搭、主副词条、技能等级、个人修正
  run("applyGear('char','1308',0)");
  const afterAcheron=JSON.parse(run('JSON.stringify(state().team[0])'));
  assert.equal(afterAcheron.eidolon,2);
  assert.equal(afterAcheron.rank,5);
  assert.equal(afterAcheron.set2,'108');
  assert.equal(afterAcheron.main[0],'cd');
  assert.equal(afterAcheron.sub.crit,42.5);
  assert.equal(afterAcheron.sub.cd,118.4);
  assert.equal(afterAcheron.personal.dmg,25);
  assert.equal(afterAcheron.levels['130803'],9);
  assert.deepEqual(afterAcheron.sub,beforeAcheron.sub);
  // 再切回飞霄：飞霄的自定义配装同样保留
  run("applyGear('char','1220',0)");
  const afterFeixiao=JSON.parse(run('JSON.stringify(state().team[0])'));
  assert.equal(afterFeixiao.eidolon,1);
  assert.equal(afterFeixiao.sub.cd,beforeFeixiao.sub.cd);
  // 切换到其他预设后，仍可干净载入预设且换入黄泉时依然恢复她的已存配装
  run('current=fresh(5)');
  assert.equal(run('state().team[0].id'),'1407');
  run("applyGear('char','1308',0)");
  assert.equal(run('state().team[0].eidolon'),2);
  assert.equal(run('state().team[0].sub.crit'),42.5);
  // 恢复单人推荐配装：清除黄泉已存配装，不影响飞霄已存配装
  run("delete savedBuilds['1308'];storeLocal('.builds',savedBuilds);state().team[0]=E.member('1308')");
  assert.equal(run('state().team[0].eidolon'),0);
  assert.equal(JSON.parse(map.get('astra.calc.v2.builds'))['1308'],undefined);
  assert.ok(JSON.parse(map.get('astra.calc.v2.builds'))['1220']);
  // 损坏的缓存条目可安全降级回默认配装不崩溃
  run("savedBuilds['1102']={id:'1102',cone:'bad_cone',level:NaN}");
  run("applyGear('char','1102',0)");
  assert.equal(run('state().team[0].id'),'1102');
  assert.equal(run('state().team[0].level'),80);
});

