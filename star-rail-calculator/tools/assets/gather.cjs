const fs=require('node:fs'), path=require('node:path'), cp=require('node:child_process')
process.chdir(__dirname)
async function download(src){
 const dest='raw/'+src
 if(fs.existsSync(dest))return dest
 fs.mkdirSync(path.dirname(dest),{recursive:true})
 let reasons=[]
 for(const root of ['https://gcore.jsdelivr.net/gh/Mar-7th/StarRailRes@master/','https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/','https://cdn.jsdelivr.net/gh/Mar-7th/StarRailRes@master/']){
  try{
    const r=await fetch(root+src,{signal:AbortSignal.timeout(20000)})
    if(!r.ok)throw Error('HTTP '+r.status)
    const buf=Buffer.from(await r.arrayBuffer())
    if(src.endsWith('.png')&&buf.readUInt32BE()!=0x89504e47)throw Error('bad PNG')
    fs.writeFileSync(dest,buf);return dest
  }catch(e){reasons.push(e.cause?.code||e.message)}
 }
 throw Error(src+'  '+reasons.join(', '))
}
const base=['1308','1218','1106','1304']
const samples=base.flatMap(id=>['icon/character/','image/character_preview/','image/character_portrait/'].map(s=>s+id+'.png')).concat(['image/light_cone_preview/23024.png','icon/light_cone/23024.png','icon/relic/117.png','icon/element/Thunder.png','icon/path/Nihility.png','LICENSE','info.json'])
async function runList(urls,k=7){
 const failed=[]
 let count=0
 async function worker(){
   while(count<urls.length){
      const url=urls[count++]
      try{ const result=await download(url); if(urls.length<30||count%80===1)console.log(count,urls.length,result) }
      catch(e){ console.log(e.message); failed.push(url) }
   }
 }
 await Promise.all(Array.from({length:k},worker))
 if(failed.length){fs.writeFileSync('failed.json',JSON.stringify(failed)); process.exitCode=1}
 console.log('Failures',failed.length)
}
if(require.main===module)runList(samples)
module.exports={runList,base,download}


