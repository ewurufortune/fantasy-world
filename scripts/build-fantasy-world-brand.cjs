// Turns Fantasy World's Blender renders (scripts/blender-fantasy-world/brand.py → artwork/fantasy-world/) into the app's
// branding: icon, Android adaptive layers, splash wordmark, favicon, and the title and menu backdrops.
//
//   node scripts/build-fantasy-world-brand.cjs
const fs=require('fs'),path=require('path');
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas');
const ROOT=path.resolve(__dirname,'..'),ART=path.join(ROOT,'artwork/fantasy-world'),BRAND=path.join(ROOT,'assets/branding'),UI=path.join(ROOT,'assets/ui/fantasy-world');
GlobalFonts.registerFromPath(path.join(ROOT,'assets/fonts/fantasy-world/Cinzel-Bold.ttf'),'FWDisplay');
fs.mkdirSync(UI,{recursive:true});
const NIGHT='#120E0A',GOLD_HI='#FFE7A3',GOLD='#E2B04A',GOLD_LO='#9C6A1E';
const save=(c,file,type='image/png',q)=>fs.writeFileSync(file,c.toBuffer(type,q));

/** A four-point sparkle, for the glints on the icon's gold. */
function glint(g,x,y,r,a=1){
 g.save();g.globalAlpha=a;g.globalCompositeOperation='lighter';
 const rg=g.createRadialGradient(x,y,0,x,y,r*.55);rg.addColorStop(0,'rgba(255,250,235,.95)');rg.addColorStop(1,'rgba(255,240,200,0)');
 g.fillStyle=rg;g.beginPath();g.arc(x,y,r*.55,0,Math.PI*2);g.fill();
 g.fillStyle='rgba(255,252,240,.9)';
 for(const [dx,dy] of [[1,0],[0,1]]){g.beginPath();g.moveTo(x-dx*r,y-dy*r);g.lineTo(x+dy*r*.07,y+dx*r*.07);g.lineTo(x+dx*r,y+dy*r);g.lineTo(x-dy*r*.07,y-dx*r*.07);g.closePath();g.fill();}
 g.restore();
}

/** Gold lettering: a dark drop, a bevel-ish vertical gradient and a thin light edge. */
function goldText(g,text,x,y,size,spacing=0){
 g.font=`${size}px FWDisplay`;g.textAlign='center';g.textBaseline='alphabetic';
 if(spacing)g.letterSpacing=`${spacing}px`;
 g.fillStyle='rgba(0,0,0,.55)';g.fillText(text,x+size*.02,y+size*.05);
 const gr=g.createLinearGradient(0,y-size*.78,0,y+size*.05);
 gr.addColorStop(0,GOLD_HI);gr.addColorStop(.45,GOLD);gr.addColorStop(.55,GOLD_LO);gr.addColorStop(1,'#F1C76A');
 g.fillStyle=gr;g.fillText(text,x,y);
 g.lineWidth=Math.max(1,size*.012);g.strokeStyle='rgba(255,236,180,.55)';g.strokeText(text,x,y);
}

(async()=>{
 const icon=await loadImage(path.join(ART,'icon.png'));
 // App icon: the render, full bleed (the stores round the corners), with three small glints on the gold.
 const iconCanvas=createCanvas(1024,1024);
 {const g=iconCanvas.getContext('2d');g.drawImage(icon,0,0,1024,1024);
  glint(g,352,312,46,.9);glint(g,700,742,38,.8);glint(g,520,118,30,.7);
  save(iconCanvas,path.join(BRAND,'fantasy-world-icon.png'));}
 // Favicon.
 {const c=createCanvas(48,48),g=c.getContext('2d');g.drawImage(iconCanvas,0,0,48,48);save(c,path.join(BRAND,'fantasy-world-favicon.png'));}
 // Android adaptive: the render inside the 66% safe circle on a transparent layer, a night back layer, and a monochrome
 // sword-through-crown silhouette for themed icons.
 {const c=createCanvas(1024,1024),g=c.getContext('2d');g.save();g.beginPath();g.arc(512,512,340,0,Math.PI*2);g.clip();g.drawImage(iconCanvas,172,172,680,680);g.restore();save(c,path.join(BRAND,'fantasy-world-adaptive-foreground.png'));}
 {const c=createCanvas(1024,1024),g=c.getContext('2d');const gr=g.createLinearGradient(0,0,0,1024);gr.addColorStop(0,'#05081C');gr.addColorStop(1,'#16307A');g.fillStyle=gr;g.fillRect(0,0,1024,1024);save(c,path.join(BRAND,'fantasy-world-adaptive-background.png'));}
 {const c=createCanvas(1024,1024),g=c.getContext('2d');g.fillStyle='#fff';
  // blade
  g.beginPath();g.moveTo(492,360);g.lineTo(532,360);g.lineTo(532,640);g.lineTo(512,700);g.lineTo(492,640);g.closePath();g.fill();
  // guard, grip, pommel
  g.beginPath();g.roundRect(392,330,240,34,17);g.fill();g.fillRect(498,262,28,72);g.beginPath();g.arc(512,248,24,0,Math.PI*2);g.fill();
  // crown band and points
  g.beginPath();g.roundRect(390,600,244,58,14);g.fill();
  for(const [x,h] of [[402,70],[457,100],[512,70],[567,100],[622,70]]){g.beginPath();g.moveTo(x-26,604);g.lineTo(x,604-h);g.lineTo(x+26,604);g.closePath();g.fill();g.beginPath();g.arc(x,604-h-8,10,0,Math.PI*2);g.fill();}
  save(c,path.join(BRAND,'fantasy-world-adaptive-monochrome.png'));}
 // Splash: the wordmark in Cinzel, gold on transparent (app.json puts it on #120E0A).
 {const c=createCanvas(1200,520),g=c.getContext('2d');
  goldText(g,'FANTASY',600,228,190,10);goldText(g,'WORLD',600,420,190,22);
  g.fillStyle=GOLD;g.fillRect(250,262,700,5);
  for(const x of [240,960]){g.save();g.translate(x,264);g.rotate(Math.PI/4);g.fillRect(-9,-9,18,18);g.restore();}
  save(c,path.join(BRAND,'fantasy-world-splash.png'));}
 // Title and menu backdrops from the castle renders.
 for(const [src,out] of [['title.png','title.webp'],['menu.png','menu-backdrop.webp']]){
  const f=path.join(ART,src);if(!fs.existsSync(f))continue;
  const img=await loadImage(f),c=createCanvas(1080,1920),g=c.getContext('2d');g.drawImage(img,0,0,1080,1920);
  if(out==='menu-backdrop.webp'){g.fillStyle='rgba(18,14,10,.42)';g.fillRect(0,0,1080,1920);}
  save(c,path.join(UI,out),'image/webp',84);
 }
 console.log('branding written');
})();
