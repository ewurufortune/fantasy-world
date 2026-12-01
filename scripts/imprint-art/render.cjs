// render.cjs <name> <w> <h> <svgfile> [png|jpg]
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const [,,out,w,h,src,fmt='jpg']=process.argv;const b=await chromium.launch();const p=await b.newPage({viewport:{width:+w,height:+h},deviceScaleFactor:1});
await p.setContent(`<html><body style="margin:0;background:transparent">${fs.readFileSync(src,'utf8')}</body></html>`);await p.waitForTimeout(300);
await p.screenshot({path:out,type:fmt==='png'?'png':'jpeg',quality:fmt==='png'?undefined:88,omitBackground:fmt==='png',clip:{x:0,y:0,width:+w,height:+h}});await b.close();})();
