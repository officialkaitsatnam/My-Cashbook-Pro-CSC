const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const dist = path.join(__dirname,'dist');
fs.rmSync(dist,{recursive:true,force:true}); fs.mkdirSync(dist,{recursive:true});
for(const name of ['index.html','manifest.json','icon.png','icon-192.png','icon-512.png','icon-only.png','stamp.png','assets']) {
 const source=path.join(root,name); if(fs.existsSync(source)) fs.cpSync(source,path.join(dist,name),{recursive:true});
}
if(!fs.existsSync(path.join(dist,'index.html'))) throw Error('Missing index.html');
