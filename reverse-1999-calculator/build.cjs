'use strict';
const fs=require('node:fs'),path=require('node:path');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'');
const base=JSON.parse(read('db.json')),symbols=JSON.parse(read('symbols.json'));
base.euphoria=JSON.parse(read('euphoria.json'));
const toURI=f=>'data:image/webp;base64,'+fs.readFileSync(f).toString('base64');
const inline={},ref={};
for(const kind of ['character','cube','element']){
 for(const f of fs.readdirSync('assets/'+kind)){
  if(!f.endsWith('.webp'))continue;
  const file='assets/'+kind+'/'+f,key=kind+'/'+f.slice(0,-5);
  ref[key]='assets/'+kind+'/'+encodeURIComponent(f);
  inline[key]=toURI(file);
 }
}
function globals(images){
 return `window.DB=${JSON.stringify(base)};\nwindow.SYMBOLS=${JSON.stringify(symbols)};\nwindow.IMAGES=${JSON.stringify(images)};\n`;
}
fs.writeFileSync('data.js',globals(ref));
const wallpaper=toURI('watch.webp');
const css=read('style.css').replaceAll('url(watch.webp)','url('+wallpaper+')');
const html=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
 .replace(/<script src="(data\.js|events\.js|buffs\.js|engine\.js|battle\.js|practice\.js|buff-editor\.js|app\.js)"><\/script>/g,(_,name)=>'<script>\n'+(name==='data.js'?globals(inline):read(name)).replace(/<\/script/gi,'<\\/script')+'\n</script>');
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/reverse-1999.html',html);
console.log('Built',Object.keys(base.chars).length,'characters,',Object.keys(base.psychubes).length,'psychubes,',Object.keys(inline).length,'images.');
