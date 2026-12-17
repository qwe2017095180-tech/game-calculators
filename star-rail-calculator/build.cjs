/* 本地网站和单 HTML 构建，运行时仅依赖 Node.js 标准库。 */
'use strict';
const fs=require('node:fs'),path=require('node:path');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8');
const write=(f,s)=>fs.writeFileSync(f,s);
const text=s=>s.replace(/<\/script/gi,'<\\/script');
const datauri=(file,mime='image/webp')=>'data:'+mime+';base64,'+fs.readFileSync(file).toString('base64');
const images={};
for(const folder of fs.readdirSync('assets')){
  const dir=path.join('assets',folder);
  if(!fs.statSync(dir).isDirectory())continue;
  for(const f of fs.readdirSync(dir).filter(p=>p.endsWith('.webp')))images[folder+'/'+path.parse(f).name]=datauri(path.join(dir,f));
}
const db=JSON.parse(read('data/db.json'));
const icons=read('tools/symbols.json');
JSON.parse(icons);
for(const [kind,collection] of [['character',db.chars],['portrait',db.chars],['cone',db.cones],['relic',db.sets],['element',db.elements],['path',db.paths],['skill',Object.values(db.chars).flatMap(c=>c.skills)]]){
  for(const row of Object.values(collection)){
    if(!images[kind+'/'+row.id])throw new Error('缺少图片 '+kind+'/'+row.id);
  }
}
write('data.js',`window.SYMBOLS=${icons};\nwindow.DB=${text(read('data/db.json'))};`);
fs.copyFileSync('data/format.js','format.js');
const css=read('style.css').replaceAll('url(stars.svg)','url('+datauri('stars.svg','image/svg+xml')+')').replace('url(planet.webp)','url('+datauri('planet.webp')+')');
let h=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>`<style>${css}</style>`);
h=h.replace(/<script src="([^"]+)"><\/script>/g,(_,name)=>`<script>\n${name==='data.js'?'window.IMAGES='+JSON.stringify(images)+';\n':''}${text(read(name))}\n</script>`);
h=h.replace('</body>',()=>`<script type="text/plain" id="license">\n${text(read('LICENSE'))}\n${text(read('LICENSE-Lucide.txt'))}\n</script>\n</body>`);
fs.mkdirSync('dist',{recursive:true});
write('dist/star-rail.html',h);
console.log('已打包 dist/star-rail.html',db.meta.version,Object.keys(images).length,'张图鉴素材');
