const fs=require('node:fs'), path=require('node:path'), rows=require('./all.cjs')
const sources=[
 ['GitHub raw','https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/'],
 ['GitHub API','https://api.github.com/repos/Mar-7th/StarRailRes/contents/'],
 ['gcore','https://gcore.jsdelivr.net/gh/Mar-7th/StarRailRes@master/'],
 ['fastly','https://fastly.jsdelivr.net/gh/Mar-7th/StarRailRes@master/'],
 ['jsdelivr','https://testingcf.jsdelivr.net/gh/Mar-7th/StarRailRes@master/'],
 ['github','https://github.com/Mar-7th/StarRailRes/raw/refs/heads/master/'],
 ['jsdelivr-latest','https://gcore.jsdelivr.net/gh/Mar-7th/StarRailRes/']
]
const queue=[],seen=new Set()
async function retry(src){
 const dest='raw/'+src
 if(fs.existsSync(dest))return
 fs.mkdirSync(path.dirname(dest),{recursive:true})
 let issues=[]
 for(const [name,root] of sources){
   if(fs.existsSync(dest))return
   try{
     const response=await fetch(root+src,{headers:{'Accept':name==='GitHub API'?'application/vnd.github.raw+json':'image/png','User-Agent':'hsr-local-catalog'},signal:AbortSignal.timeout(src.includes('portrait')?65000:12000)})
     if(!response.ok)throw Error(response.status+' '+(await response.text()).slice(0,80))
     const buf=Buffer.from(await response.arrayBuffer())
     if(buf.length<20||buf.readUInt32BE()!==0x89504e47)throw Error('format')
     fs.writeFileSync(dest,buf)
     console.log('OK',src,name,buf.length)
     return
   }catch(e){issues.push(name+':'+(e.cause?.code||e.message))}
 }
 console.log('FAIL',src,issues.join(' | '))
}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function main(){
 const until=Date.now()+6*60*1000
 for(;;){
   const log=fs.readFileSync('log.txt','utf8')
   const finished=log.includes('Failures ')||Date.now()>until
   const all=finished?Object.values(rows).flat().map(([id,src])=>src):[...log.matchAll(/^(\S+\.png)\s/gm)].map(m=>m[1])
   for(const src of all)if(!fs.existsSync('raw/'+src)&&!seen.has(src)){seen.add(src);queue.push(src)}
   async function worker(){while(queue.length)await retry(queue.shift())}
   await Promise.all(Array.from({length:5},worker))
   if(finished)return
   await wait(3500)
 }
}
main().catch(e=>{console.error(e);process.exitCode=1})
