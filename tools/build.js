// src/template.html と src/map.json から index.html を作る（フォントは使う文字だけ埋め込み）
// 使い方: node tools/build.js
const fs=require('fs'),path=require('path'),{execSync}=require('child_process');
const root=path.join(__dirname,'..');
const tpl=fs.readFileSync(path.join(root,'src/template.html'),'utf8');
const chars=new Set([...tpl].filter(c=>c.charCodeAt(0)>127));
const text=[...chars].join('')+'0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ/:()., ○×！？。、（）「」';
const UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36';
const get=u=>execSync(`curl -sf -A "${UA}" "${u}"`,{maxBuffer:1e8});
const css=fam=>get(`https://fonts.googleapis.com/css2?family=${fam}&text=${encodeURIComponent(text)}`).toString()
  .replace(/url\((https:[^)]+)\)/g,(m,u)=>`url(data:font/woff2;base64,${get(u).toString('base64')})`);
const fonts=css('Klee+One:wght@600')+css('Zen+Maru+Gothic:wght@500;700;900');
const m=JSON.parse(fs.readFileSync(path.join(root,'src/map.json'),'utf8'));
const slim={locations:m.locations.map(l=>({id:l.id,path:l.path.replace(/(\d+\.\d{2})\d+/g,'$1')}))};
let t=tpl.replace('__MAP__',JSON.stringify(slim))
  .replace(/<link rel="preconnect"[^>]*>\n<link rel="stylesheet"[^>]*>\n/,'')
  .replace('<meta name="claude:viewport-fit-sides" content="cover">\n','')
  .replace('<style>','<style>\n'+fonts+'\n:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}\nbody{margin:0}\n')
  .replace(/<\/style>/,'</style>\n</head>\n<body>');
const head=`<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="県ドリル">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icon-180.png">
`;
t=head+t+`\n<script>
if("serviceWorker" in navigator){
  navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(r=>r.update()).catch(()=>{});
  // 新しい版が入ったら、ホーム画面にいるときに読み込み直す（問題の途中ではしない）
  const had=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange",()=>{
    if(!had)return; window.__updateReady=true;
    if(!document.getElementById("home").hidden)location.reload();
  });
}
</script>\n</body>\n</html>\n`;
fs.writeFileSync(path.join(root,'index.html'),t);
console.log('index.html',fs.statSync(path.join(root,'index.html')).size,'bytes');
