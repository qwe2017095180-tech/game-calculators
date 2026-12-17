import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
await mkdir('raw',{recursive:true});
const fetchText=async url=>{
  const r=await fetch(url,{signal:AbortSignal.timeout(30000)});
  if(!r.ok)throw Error(r.status+' '+url);
  return r.text();
};
const repo='Mar-7th/StarRailRes';
const names='characters character_skills character_skill_trees character_promotions character_ranks light_cones light_cone_ranks light_cone_promotions paths elements properties relic_sets relic_main_affixes relic_sub_affixes'.split(' ');
const ref=process.argv[2]||'master';
const files=['info.json',...names.map(n=>'index_min/cn/'+n+'.json'),'LICENSE'];
const failures=[];
async function download(){
  while(files.length){
    const key=files.shift(), dest='raw/'+key.split('/').at(-1);
    if(!process.env.REFRESH&&await readFile(dest).then(b=>b.length>30).catch(()=>false)) continue;
    const urls=[
      'https://gcore.jsdelivr.net/gh/'+repo+'@'+ref+'/'+key.replace('index_min','index_new'),
      'https://gcore.jsdelivr.net/gh/'+repo+'@'+ref+'/'+key,
      'https://raw.githubusercontent.com/'+repo+'/'+ref+'/'+key,
      'https://cdn.jsdelivr.net/gh/'+repo+'@'+ref+'/'+key,
      'https://raw.githubusercontent.com/'+repo+'/'+ref+'/'+key.replace('index_min','index_new')
    ];
    let lastErr;
    for (const url of [...new Set(urls)]){
      try{
        const result=await fetchText(url);
        if(key!=='LICENSE') JSON.parse(result);
        await writeFile(dest,result);
        console.log(dest,result.length);
        lastErr=null;break;
      }catch(e){lastErr=e.message;}
    }
    if(lastErr){console.error(lastErr);failures.push(key);}
  }
}
await Promise.all(Array.from({length:6},download));
if(failures.length){console.error('Missing files',failures);process.exitCode=1;}


