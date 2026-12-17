import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const formatDesc=runInNewContext(readFileSync('format.js','utf8')+'\nformatDesc');
const hashes={};
function read(name) {
  const data=readFileSync('raw/'+name+'.json');
  hashes[name]=createHash('sha256').update(data).digest('hex');
  return JSON.parse(data);
}
const {version,timestamp}=read('info');
const meta={version,timestamp,source:'https://github.com/Mar-7th/StarRailRes',license:'AGPL-3.0',locale:'cn'};
const paths=read('paths'), elements=read('elements'), properties=read('properties');
const characters=read('characters'), abilities=read('character_skills'), tree=read('character_skill_trees'), eidolons=read('character_ranks'), promotions=read('character_promotions');
const lightCones=read('light_cones'), superimpositions=read('light_cone_ranks'), conePromotions=read('light_cone_promotions');
const sets=read('relic_sets'), main=read('relic_main_affixes'), sub=read('relic_sub_affixes');
const chars={},cones={};
for (const base of Object.values(characters)) {
  const {id,tag,path,element,rarity,max_sp,icon}=base;
  const enhanced=base.ranks.every(k=>'1'+k in eidolons);
  const protagonist=id.startsWith('8');
  const nickname=+id%2?'穹':'星';
  const name=protagonist?nickname+'·'+paths[path].name:['1001','1224'].includes(id)?'三月七·'+paths[path].name:base.name;
  const alias=protagonist?'开拓者 '+paths[path].name+'主 '+elements[element].name+'主':base.name.replace(/[•·&]/g,'');
  const nodes=base.skill_trees.filter(k=>!enhanced||k.startsWith('1'+id)).map(k=>tree[k]);
  const traces=nodes.filter(t=>t.name&&t.max_level===1).map(t=>{
    const {id,name,desc,params,icon,levels:[{promotion,level,properties}]}=t;
    return {id,name,desc,params,icon,promotion,level,properties};
  });
  const skills=[];
  const skillIds=base.skills.filter(k=>!enhanced||k.startsWith('1'+id));
  // Both Trailblazers use the same Mem. The female form only references Mem through the nodes.
  if(id==='8008')for(const n of nodes)for(const {id:k} of n.level_up_skills)if(abilities[k]&&!skillIds.includes(k))skillIds.push(k);
  for (const k of skillIds) {
    const {simple_desc,...s}=abilities[k];
    if (!s.name||s.type==='MazeNormal') continue;
    // The 4.7 dump includes three internal duplicates with no description.
    if (!s.desc && skillIds.some(key=>abilities[key].name===s.name && abilities[key].desc)) continue;
    const node=nodes.find(n=>n.level_up_skills.some(v=>v.id===k));
    s.level_cap=node?.max_level??(s.type_text==='固有行迹'?1:Math.min(s.max_level,s.type==='Normal'||s.type.startsWith('Memosprite')?6:10));
    s.level_cap=Math.min(s.max_level,s.level_cap);
    if (node) s.tree_id=node.id;
    if (k==='1140710'||k==='1140711')s.desc=s.desc.replace('#5[i]%','#1[i]%');
    skills.push(s);
  }
  const ranks=base.ranks.map(k=>{
    const {materials,...r}=eidolons[enhanced?'1'+k:k];
    r.desc=r.desc.replace(/#\{series_ref_skill_desc:[^,]*,(\d+),(\d+)\}/g,(_,idx,lvl)=>formatDesc(abilities[idx].desc,abilities[idx].params[lvl-1]));
    return r;
  });
  const values=promotions[id].values;
  chars[id]={id,name,alias,tag,path,element,rarity,max_sp,icon,enhanced,values,skills,traces,ranks};
}
for(const c of Object.values(lightCones)) {
  const {id,name,rarity,path,icon}=c;
  cones[id]={id,name,rarity,path,icon,values:conePromotions[id].values,...superimpositions[id]};
}
const db={meta,chars,cones,sets,paths,elements,properties,main,sub};
const cs=Object.values(chars),ls=Object.values(cones),rs=Object.values(sets);
for(const c of cs){
  assert.ok(paths[c.path]&&elements[c.element]&&c.values.length===7&&c.ranks.length===6&&c.skills.length>=5&&c.traces.length>=13,c.name);
  assert.ok(c.traces.filter(t=>t.properties.length).length===10,c.name);
  for(const s of c.skills){
    assert.ok(s.name&&s.desc,s.id);
    assert.ok(s.level_cap>=1&&s.level_cap<=s.max_level,s.id);
    if(s.params.length)assert.equal(s.params.length,s.max_level,s.id);
  }
  for (const r of c.ranks)for(const level of r.level_up_skills)assert.ok(c.skills.some(s=>s.id===level.id),r.id);
}
for(const lc of ls)assert.ok(paths[lc.path]&&lc.params.length===5&&lc.properties.length===5&&lc.values.length===7,lc.name);
for(const item of [...ls,...cs.flatMap(c=>[...c.skills,...c.traces,...c.ranks])]){
  for(const params of item.params?.length?item.params:[[]]){
    const text=formatDesc(item.desc,params);
    assert.ok(!text.includes('—')&&!/#(\{|\d+\[)/.test(text),item.id+' '+text);
  }
}
meta.counts={chars:cs.length,enhanced:cs.filter(c=>c.enhanced).length,skills:cs.flatMap(c=>c.skills).length,traces:cs.flatMap(c=>c.traces).length,ranks:cs.length*6,cones:ls.length,cavern:rs.filter(r=>+r.id<300).length,planar:rs.filter(r=>+r.id>=300).length};
writeFileSync('db.json',JSON.stringify(db));
writeFileSync('checksums.json',JSON.stringify(hashes,null,2)+'\n');
console.log(meta);
