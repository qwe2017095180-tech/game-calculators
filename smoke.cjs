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
   await fill('params.blood',7);assert.match(await body(),/千万个春天/);assert.ok(await shown()<551968);
   await fill('params.blood',48);await action('portrait:5');assert.ok(await shown()>551968);
   await action('choose:s1');const rank1=await shown();await action('tier:3');assert.ok(await shown()>rank1);
   const rank3=await shown();await field('enemy.count').selectOption('3');assert.ok(Math.abs(await shown()-2*rank3)<=1);
   await action('details');assert.equal(await pg.locator('.target-row').count(),3);await fit('出手明细');await action('close');
   await action('override');await fill('custom.mult',235);await field('custom.damage').selectOption('本源');await action('applyCustom');
   assert.match(await body(),/本源创伤/);await action('override');await action('clearCustom');
   await action('reset');await action('confirmReset');assert.equal(await shown(),551968);
   await action('tab:3');await fit('条件效果');await action('effect:0');assert.notEqual(await shown(),551968);
   await action('onAll');assert.equal(await shown(),551968);
   await fill('personal.hp',1000);assert.ok(await shown()>551968);
   await action('zero:personal');await action('tab:0');assert.equal(await shown(),551968);
   await action('preset:1');assert.equal(await shown(),2443152);
   await field('amp2').selectOption('5');assert.ok(await shown()>2443152);
   await fill('params.energy',5);assert.ok(await shown()<2443152);
   await action('tab:2');await action('move:2:1');
   assert.equal(await field('buffTarget').inputValue(),'3');
   assert.match(await pg.locator('.chosen').getAttribute('data-name'),/双生舞伶/);
   await action('tab:0');await action('gear:cube2');assert.equal(await pg.locator('#collection button').count(),132);
   await pg.fill('#query','艺术原子能');assert.ok(await pg.locator('#collection button').first().isDisabled());
   await pg.fill('#query','最后的投掷');await pg.locator('#collection button').first().click();await fit('换心相');
   assert.match(await body(),/最后的投掷/);
   const twin=await shown();
   await action('preset:2');assert.equal(await shown(),309128);
   await fill('params.moxie',9);assert.ok(await shown()<309128);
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
   await action('tab:1');await fit('技能页');await action('tab:2');await fit('机制页');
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
     for(let j=0;j<3;j++){await action('preset:'+j);await fit('宽度 '+w+' 预设 '+j)}
    }
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'px · Offline, lineup, modifiers, presets, rotation, compare, import/export, library, layout');
   await pg.close();
  }
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});


