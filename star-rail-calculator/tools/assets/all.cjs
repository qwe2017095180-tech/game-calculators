const {runList,base}=require('./gather.cjs')
const db=(name)=>Object.values(require('../../data/raw/'+name+'.json'))
const rows={
 character:db('characters').map(d=>[d.id,d.icon]),
 portrait:db('characters').map(d=>[d.id,d.preview]),
 cone:db('light_cones').map(d=>[d.id,d.preview]),
 relic:db('relic_sets').map(d=>[d.id,d.icon]),
 path:db('paths').map(d=>[d.id,d.icon]),
 element:db('elements').map(d=>[d.id,d.icon]),
 skill:db('character_skills').map(d=>[d.id,d.icon]),
 splash:db('characters').filter(d=>base.includes(d.id)).map(d=>[d.id,d.portrait])
}
if(require.main===module){
 const list=Object.entries(rows).flatMap(([k,ls])=>ls.map(([id,path])=>[path, k==='element'|| k==='path' || base.some(b=>id.startsWith(b))?1: k==='skill'?5:k==='splash'?6:2]))
 const urls=[...new Set(list.sort((a,b)=>a[1]-b[1]).map(d=>d[0]))]
 runList(urls,12)
}
module.exports=rows
