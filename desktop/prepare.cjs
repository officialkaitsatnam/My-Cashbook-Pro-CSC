const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const dist = path.join(__dirname,'dist');
fs.rmSync(dist,{recursive:true,force:true}); fs.mkdirSync(dist,{recursive:true});
for(const name of ['index.html','manifest.json','icon.png','icon-192.png','icon-512.png','icon-only.png','stamp.png','assets']) {
 const source=path.join(root,name); if(fs.existsSync(source)) fs.cpSync(source,path.join(dist,name),{recursive:true});
}
if(!fs.existsSync(path.join(dist,'index.html'))) throw Error('Missing index.html');

const entry=path.join(dist,'index.html');
let html=fs.readFileSync(entry,'utf8').replace('data-platform="web"','data-platform="windows"');
const modules=path.join(root,'node_modules');
if(fs.existsSync(path.join(modules,'bootstrap/dist/js/bootstrap.bundle.min.js'))){
 fs.mkdirSync(path.join(dist,'vendor'),{recursive:true});
 for(const sub of ['css','webfonts'])fs.cpSync(path.join(modules,'@fortawesome/fontawesome-free',sub),path.join(dist,'vendor',sub),{recursive:true});
 for(const [src,dest] of [['bootstrap/dist/css/bootstrap.min.css','bootstrap.min.css'],['bootstrap/dist/js/bootstrap.bundle.min.js','bootstrap.bundle.min.js'],['chart.js/dist/chart.umd.js','chart.umd.js']])fs.copyFileSync(path.join(modules,src),path.join(dist,'vendor',dest));
 html=html.replace('https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css','vendor/bootstrap.min.css').replace('https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js','vendor/bootstrap.bundle.min.js').replace('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css','vendor/css/all.min.css').replace('https://cdn.jsdelivr.net/npm/chart.js@4.4.9/dist/chart.umd.js','vendor/chart.umd.js');
}
fs.writeFileSync(entry,html);
