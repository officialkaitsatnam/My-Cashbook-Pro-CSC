const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
require('./bundle.cjs')(path.join(root,'www'),'android');
fs.mkdirSync(path.join(root,'assets'),{recursive:true});
for (const name of ['icon.png','icon-only.png']) fs.copyFileSync(path.join(root,name),path.join(root,'assets',name));
