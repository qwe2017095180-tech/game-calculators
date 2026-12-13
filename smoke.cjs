'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),url=require('node:url');
const {chromium}=require('playwright');
const shell=process.env.CHROME_PATH;
const file=process.argv[2]||path.join(__dirname,'dist','reverse-1999.html');
const capture=process.env.PREVIEW;
async function run(){
 const b=await chromium.launch(shell?{executablePath:shell}:{});
 try{
  for(const width of [1440,390]){
   const pg=await b.newPage({viewport:{width,height:width===390?844:1024},offline:true});
   pg.setDefaultTimeout(5000);
   const errors=[];
   pg.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
   pg.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('外部请求 '+req.url().slice(0,60))});
   const action=k=>pg.locator(`[data-a="${k}"]`).first().click();
   const field=k=>pg.locator(`[data-k="${k}"]`).first();
   const fill=async(k,v)=>{const el=field(k);await el.fill(String(v));await el.blur()};
   const shown=async()=>Number((await pg.locator('.figure').innerText()).replaceAll(',',''));
   const body=async()=>pg.locator('#app').innerText();
   const snap=async name=>{if(capture)await pg.screenshot({path:path.join(capture,name+width+'.png')})};
   async function fit(label){
    const result=await pg.evaluate(async()=>{
     await Promise.all(Array.from(document.images).map(i=>i.decode().catch(()=>null)));
     const d=document.querySelector('dialog[open]');
     return {page:document.documentElement.scrollWidth-window.innerWidth,dialog:d?d.scrollWidth-d.clientWidth:0,bad:[...document.images].filter(i=>!i.naturalWidth).length};
    });
    assert.deepEqual(result,{page:0,dialog:0,bad:0},label+JSON.stringify(result));
   }
   await pg.goto(url.pathToFileURL(path.resolve(file)).href);
   assert.equal(await shown(),551968);
   await fit('薪血队');await snap('main');
   assert.equal(await pg.locator('#editor .tabs button').count(),3);
   assert.doesNotMatch(await body(),/队伍机制/);
   await action('tab:2');await fit('合并后的增益面板');await snap('buffs');
   assert.equal(await pg.locator('.sources button').count(),4);
   await field('enemy.count').selectOption('3');const totalRandom=await shown();
   await field('mainFocus').selectOption('3');assert.equal(await shown(),totalRandom);
   const split=await pg.locator('.enemy-distribution b').allTextContents();assert.notEqual(split[0],split[2]);
   await field('mainFocus').selectOption('0');await field('enemy.count').selectOption('1');
   await fill('params.blood',7);assert.ok(await shown()<551968);
   await fill('params.blood',48);await action('tab:0');await action('portrait:5');assert.ok(await shown()>551968);
   await action('choose:s1');const rank1=await shown();await action('tier:3');assert.ok(await shown()>rank1);
   const rank3=await shown();await field('enemy.count').selectOption('3');assert.ok(Math.abs(await shown()-2*rank3)<=1);
   await action('details');assert.equal(await pg.locator('.target-row').count(),3);await fit('出手明细');await action('close');
   await action('override');await fill('custom.mult',235);await field('custom.damage').selectOption('本源');await action('applyCustom');
   assert.match(await body(),/本源创伤/);await action('override');await action('clearCustom');
   await action('reset');await action('confirmReset');assert.equal(await shown(),551968);
   await action('tab:2');await fit('条件效果');await pg.getByRole('switch',{name:'暖意',exact:true}).click();assert.notEqual(await shown(),551968);
   await pg.getByRole('switch',{name:'暖意',exact:true}).click();assert.equal(await shown(),551968);
   await action('source:1');assert.equal(await pg.locator('.chosen').getAttribute('data-name'),'诺谛卡');
   await fill('params.loss',0);assert.ok(await shown()<551968);
   await fill('params.loss',50);await action('source:0');await action('fold:personal');
   await pg.locator('[data-section="personal"] summary').filter({hasText:'生命、防御与减防'}).click();
   await fill('personal.hp',1000);assert.ok(await shown()>551968);
   await action('zero:personal');await action('tab:0');assert.equal(await shown(),551968);
   await action('preset:1');assert.equal(await shown(),2443152);
   await field('amp2').selectOption('5');assert.ok(await shown()>2443152);
   await action('tab:2');await fill('params.energy',5);assert.ok(await shown()<2443152);
   await action('fold:position');await action('move:2:1');
   assert.equal(await field('buffTarget').inputValue(),'3');
   assert.match(await pg.locator('.chosen').getAttribute('data-name'),/双生舞伶/);
   await action('tab:0');await action('gear:cube2');assert.equal(await pg.locator('#collection button').count(),132);
   await pg.fill('#query','艺术原子能');assert.ok(await pg.locator('#collection button').first().isDisabled());
   await pg.fill('#query','最后的投掷');await pg.locator('#collection button').first().click();await fit('换心相');
   assert.match(await body(),/最后的投掷/);
   const twin=await shown();
   await action('preset:2');assert.equal(await shown(),309128);
   await action('tab:2');await fill('params.moxie',9);assert.ok(await shown()<309128);
   await action('mode:1');await action('rotation');await fit('出手编辑');
   for(let j=0;j<4;j++)await fill('rotCount.'+j,j===0?2:0);
   await action('applyRotation');const total=await shown();
   await action('mode:0');assert.ok(Math.abs(await shown()*2-total)<=1);
   await action('mode:1');await action('save');await pg.fill('#saveName','仪式 <A>');await action('commit');
   await action('saved');await fit('我的方案');assert.match(await pg.locator('.saved-item').innerText(),/仪式 <A>/);
   const [download]=await Promise.all([pg.waitForEvent('download'),action('export')]);
   const fileData=fs.readFileSync(await download.path());
   assert.equal(JSON.parse(fileData)[0].config.counts[0],2);
   await action('compare:0');await fit('方案对比');await snap('compare');
   assert.ok((await body()).includes('0%'));
   await field('compare').selectOption('p1');assert.match(await body(),/双生舞伶/);
   await action('page:calc');await action('preset:1');assert.equal(await shown(),twin);
   await pg.reload();assert.equal(await shown(),twin);
   await action('saved');await action('delete:0');await action('remove:0');
   await pg.locator('#file').setInputFiles({name:'test.json',mimeType:'application/json',buffer:fileData});
   await action('load:0');assert.equal(await shown(),total);
   await action('swap:1');await fit('更换角色');await snap('pick');
   await pg.fill('#query','苏芙比');await pg.locator('#collection button').first().click();assert.match(await body(),/苏芙比/);
   await action('tab:1');await fit('技能页');await action('tab:2');await fit('自由组队增益');
   await action('source:1');await action('addBuff:body:');
   await fit('手动增益弹窗');await pg.fill('#buffName','朋友的加成');await field('newTarget').selectOption('team');
   const preBuff=await shown();await fill('mod.dmg',20);await action('applyBuff');
   const boosted=await shown();assert.ok(boosted>preBuff);
   await action('switchAdded:0');assert.equal(await shown(),preBuff);await action('switchAdded:0');
   await pg.reload();assert.equal(await shown(),boosted);
   await action('tab:2');await action('source:1');await action('adjust:0');await action('deleteBuff');
   assert.equal(await shown(),preBuff);
   await action('pick:0');await action('mode:0');
   await action('swap:1');await pg.fill('#query','柏林以东');await pg.locator('#collection button').first().click();
   await action('pick:0');await action('tab:2');await action('source:1');
   const unbuffed=await shown();await pg.getByRole('switch',{name:'注意墙外'}).click();assert.ok(await shown()>unbuffed);
   const low=await shown();await field('rTier.1').selectOption('3');assert.ok(await shown()>low);
   await action('fold:portrait');await action('setTier:2');await fit('塑造效果');
   await action('source:0');await action('setTier:5');const tier5=await shown();
   await pg.getByRole('switch',{name:'5 塑',exact:true}).click();assert.ok(await shown()<tier5);
   await action('addBuff:portrait:');await fill('mod.atk',100);await field('newLevel').selectOption('2');const beforeManual=await shown();await action('applyBuff');
   assert.ok(await shown()>beforeManual);await action('setTier:0');await fit('低塑造');
   await action('tab:0');await action('gear:cube');await pg.fill('#query','跳房子游戏');await pg.locator('#collection button').first().click();
   await action('tab:2');const init=await shown();await pg.getByRole('switch',{name:'击败敌人'}).click();assert.ok(await shown()>init);
   const one=await shown();await pg.getByLabel('击败敌人层数').fill('4');await pg.getByLabel('击败敌人层数').blur();assert.ok(await shown()>one);
   const finalStack=await shown();
   await pg.getByRole('button',{name:'击败敌人减少一层'}).click();assert.ok(await shown()<finalStack);
   await pg.getByRole('button',{name:'击败敌人设为满层'}).click();assert.equal(await shown(),finalStack);
   await action('save');await pg.fill('#saveName','自定义增益');await action('commit');
   await action('saved');const [customExport]=await Promise.all([pg.waitForEvent('download'),action('export')]);
   const customData=fs.readFileSync(await customExport.path());await action('close');
   await action('resetBuffs');await action('confirmBuffs');assert.equal(await pg.getByRole('switch',{name:'击败敌人'}).getAttribute('aria-checked'),'false');
   await fit('重置增益');
   await action('saved');await pg.locator('#file').setInputFiles({name:'buffs.json',mimeType:'application/json',buffer:customData});
   await pg.waitForFunction(()=>document.querySelectorAll('#modal .saved-item').length===4);
   await action('load:0');assert.equal(await shown(),finalStack);
   await action('tab:2');assert.equal(await pg.getByLabel('击败敌人层数').inputValue(),'4');
   await action('swap:0');await pg.fill('#query','红弩箭');
   await pg.locator('#collection button').filter({hasText:'红弩箭'}).last().click();
   await action('pick:0');await action('tab:2');await action('source:0');
   await field('eBranch').selectOption('2');await field('eStage').selectOption('3');
   await fit('狂想与追击');
   const follow=pg.getByRole('switch',{name:'侧风起飞 · 暴击追击',exact:true});
   const start=await shown();await follow.click();const once=await shown();assert.ok(once>start);
   await pg.getByRole('button',{name:'侧风起飞 · 暴击追击增加一次'}).click();
   assert.ok(Math.abs((await shown())-2*once+start)<=2);await fit('追击次数');
   await action('fold:timing');await pg.getByLabel('侧风起飞 · 暴击追击持续回合').selectOption('2');
   await fit('持续回合');await pg.reload();await action('tab:2');await action('source:0');
   assert.equal(await field('eBranch').inputValue(),'2');
   assert.equal(await pg.getByLabel('侧风起飞 · 暴击追击次数').inputValue(),'2');
   await action('previewRound');await fit('预览回合');await action('advanceRound');
   assert.equal(await follow.getAttribute('aria-checked'),'true');assert.match(await body(),/第 2 回合/);
   await action('previewRound');await action('advanceRound');
   assert.equal(await follow.getAttribute('aria-checked'),'false');assert.match(await body(),/第 3 回合/);
   await action('swap:0');await pg.fill('#query','牙仙');await pg.locator('#collection button').first().click();
   await action('tab:2');await action('source:0');await action('toggleDream');
   assert.match(await body(),/狂想塑造/);await field('enemy.count').selectOption('3');
   await pg.getByLabel('即兴咒语 · 随机命中随机目标').selectOption('2');await fit('狂想选敌');
   await pg.getByRole('switch',{name:'即兴咒语 · 随机命中',exact:true}).click();await fit('随机落点');
   await pg.reload();await action('tab:2');await action('source:0');
   assert.equal(await pg.getByLabel('即兴咒语 · 随机命中随机目标').inputValue(),'2');
   await action('page:book');await fit('角色图鉴');assert.equal(await pg.locator('#collection button').count(),142);
   await field('filter.element').selectOption('灵');await pg.fill('#query','诺谛卡');await pg.locator('#collection button').first().click();
   assert.match(await pg.locator('.modal-body').innerText(),/神圣之尤伊克/);await fit('图鉴说明');await action('close');
   await action('book:cube');assert.equal(await pg.locator('#collection button').count(),139);await fit('心相图鉴');
   await pg.fill('#query','掠影');await pg.locator('#collection button').first().click();assert.match(await pg.locator('.modal-body').innerText(),/仅供图鉴/);await action('close');
   await action('page:calc');await action('help');await fit('帮助');await action('close');
   if(width===390){
    await pg.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));await pg.waitForSelector('#quick.visible');await action('jump');
    for(const w of [320,360,412,680,820,896,1040,1210]){
     await pg.setViewportSize({width:w,height:890});
     for(let j=0;j<3;j++){await action('preset:'+j);await fit('宽度 '+w+' 预设 '+j);await action('tab:2');await fit('增益宽度 '+w+' 预设 '+j)}
    }
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'px · Offline, lineup, modifiers, presets, rotation, compare, import/export, library, layout');
   await pg.close();
  }
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});


