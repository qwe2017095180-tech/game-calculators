const fs=require('node:fs'), path=require('node:path')
const rows=require('./all.cjs')
const sharp=require('sharp')
const config={character:[256,87],portrait:[376,87],cone:[190,86],relic:[128,90],path:[104,90],element:[100,92],skill:[100,87],splash:[1450,89]}
const need=[]
async function convert(k,id,src){
 const input='raw/'+src, output='out/'+k+'/'+id+'.webp'
 if(fs.existsSync(output))return
 if(!fs.existsSync(input)){need.push(src);return}
 const [size,quality]=config[k]
 await sharp(input).resize({width:size,withoutEnlargement:true}).webp({quality,alphaQuality:92,effort:4,smartSubsample:true}).toFile(output)
}
async function run(){
 for(const [key,ls] of Object.entries(rows)){
   fs.mkdirSync('out/'+key,{recursive:true})
   let i=0
   await Promise.all(Array.from({length:5},async()=>{while(i<ls.length)await convert(key,...ls[i++])}))
   const files=fs.readdirSync('out/'+key)
   console.log(key,files.length,'/',ls.length,(files.reduce((s,f)=>s+fs.statSync('out/'+key+'/'+f).size,0)/1048576).toFixed(2)+' MB')
 }
 fs.writeFileSync('need.json',JSON.stringify([...new Set(need)]))
}
run().catch(e=>{console.error(e);process.exitCode=1})
