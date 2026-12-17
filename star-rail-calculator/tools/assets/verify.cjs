const fs=require('node:fs'),path=require('node:path'),hash=require('node:crypto')
const rows=require('./all.cjs')
const sharp=require('sharp')
async function audit(){
 const report={}, missing=[], warnings=[], manifest={}
 let count=0
 for(const [category,list] of Object.entries(rows)){
  let sum=0,processed=0,idx=0
  await Promise.all(Array.from({length:4},async()=>{
   while(idx<list.length){
    const [id,src]=list[idx++],dest=category+'/'+id+'.webp'
    if(!fs.existsSync('out/'+dest)){missing.push(dest);continue}
    const buf=fs.readFileSync('out/'+dest), meta=await sharp(buf).metadata()
    if(!meta.hasAlpha||meta.format!=='webp'||meta.width<42||meta.height<42)warnings.push([dest,meta.width,meta.height,meta.hasAlpha])
    await sharp(buf).ensureAlpha().raw().toBuffer()
    manifest[dest]={src,width:meta.width,height:meta.height,bytes:buf.length,sha256:hash.createHash('sha256').update(buf).digest('hex')}
    sum+=buf.length;processed++;count++
   }
  }))
  report[category]={count:processed,total:list.length,bytes:sum}
 }
 console.log(report,{count,missing,warnings})
 fs.writeFileSync('manifest.json',JSON.stringify({source:'https://github.com/Mar-7th/StarRailRes',version:require('../../data/raw/info.json').version,report,missing,warnings,files:Object.fromEntries(Object.entries(manifest).sort())},null,2))
 if(missing.length)process.exitCode=1
}
audit().catch(e=>{console.error(e);process.exitCode=1})
