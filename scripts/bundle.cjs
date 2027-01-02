// Shared Android and Windows web assets. The GitHub Pages version keeps CDN URLs.
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
module.exports=function bundle(dist,platform){
 const modules=path.join(root,'node_modules');
 const android=platform==='android';
 const {version:release,cashbook:{androidVersion}}=require('../package.json');
 fs.rmSync(dist,{recursive:true,force:true});
 fs.mkdirSync(dist,{recursive:true});
 for(const file of ['manifest.json','icon-192.png','icon-512.png','stamp.png']){
   if(android && file==='manifest.json'){
     const m=JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));
     m.version=androidVersion;m.version_name='v'+androidVersion;
     fs.writeFileSync(path.join(dist,file),JSON.stringify(m,null,2)+'\n');
   }else fs.copyFileSync(path.join(root,file),path.join(dist,file));
 }
 let html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace('data-platform="web"','data-platform="'+platform+'"');
 // Package the existing Android UI without the desktop sidebar or its handlers.
 if(android){
   html=html.replace(/<!-- desktop-only:start -->[\s\S]*?<!-- desktop-only:end -->\r?\n/g,'')
            .replaceAll('V'+release,'V'+androidVersion)
            .replace(' • V'+release.split('.')[0]+"'",' • V'+androidVersion.split('.')[0]+"'");
 }
 const libs=[
  ['bootstrap/dist/css/bootstrap.min.css','bootstrap.min.css','https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css'],
  ['bootstrap/dist/js/bootstrap.bundle.min.js','bootstrap.bundle.min.js','https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js'],
  ['chart.js/dist/chart.umd.js','chart.umd.js','https://cdn.jsdelivr.net/npm/chart.js@4.4.9/dist/chart.umd.js'],
  ['@fortawesome/fontawesome-free/css/all.min.css','css/all.min.css','https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css']
 ];
 if(fs.existsSync(path.join(modules,libs[1][0]))){
  const vendor=path.join(dist,'vendor');
  fs.mkdirSync(path.join(vendor,'css'),{recursive:true});
  fs.mkdirSync(path.join(vendor,'webfonts'),{recursive:true});
  for(const [src,dest,url] of libs){
   if(!html.includes(url))throw Error('Check asset URL for '+dest);
   fs.copyFileSync(path.join(modules,src),path.join(vendor,dest));
   html=html.replace(url,'vendor/'+dest);
  }
  const dir=path.join(modules,'@fortawesome/fontawesome-free');
  const css=path.join(vendor,'css/all.min.css');
  // Package WOFF2 for WebView / WebView2. Remove only fallback TTF references.
  const fontCSS=fs.readFileSync(css,'utf8').replace(/,\s*url\([^)]*\.ttf["']?\)\s*format\(["']?truetype["']?\)/gi,'');
  fs.writeFileSync(css,fontCSS);
  for(const font of fs.readdirSync(path.join(dir,'webfonts'))){
   if(fontCSS.includes('/'+font))fs.copyFileSync(path.join(dir,'webfonts',font),path.join(vendor,'webfonts',font));
  }
  for(const dep of ['@fortawesome/fontawesome-free','bootstrap','chart.js']){
   const base=path.join(modules,dep);
   for(const file of fs.readdirSync(base))if(/^LICENSE(?:\.|$)/i.test(file))fs.copyFileSync(path.join(base,file),path.join(vendor,dep.split('/').pop()+'-'+file));
  }
 }
 fs.writeFileSync(path.join(dist,'index.html'),html);
};
