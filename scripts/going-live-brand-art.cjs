const {chromium}=require('playwright');const OUT=process.argv[2];
const mark=({bg=true,mono=false,scale=1}={})=>{const w=1024,k=scale,cx=512,cy=512,ins=512-302*k,arm=150*k,sw=52*k,r=150*k;const W=mono?'#fff':'#F3F1EC',R=mono?'#fff':'#FF4B3A';
const a=ins,b=1024-ins;const p=`M${a} ${a+arm}V${a}H${a+arm} M${b-arm} ${a}H${b}V${a+arm} M${b} ${b-arm}V${b}H${b-arm} M${a+arm} ${b}H${a}V${b-arm}`;
return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w}" viewBox="0 0 ${w} ${w}">${bg?`<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1D1E22"/><stop offset="1" stop-color="#0D0E10"/></linearGradient><radialGradient id="l" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="#3A3732" stop-opacity=".5"/><stop offset="1" stop-color="#3A3732" stop-opacity="0"/></radialGradient></defs><rect width="1024" height="1024" fill="url(#g)"/><rect width="1024" height="1024" fill="url(#l)"/>`:''}<path d="${p}" fill="none" stroke="${W}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="${R}"/></svg>`;};
const backdrop=(menu)=>`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
<defs>
 <radialGradient id="wall" cx="545" cy="1080" r="1150" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4C463F"/><stop offset=".35" stop-color="#2F2B27"/><stop offset=".75" stop-color="#161616"/><stop offset="1" stop-color="#0E0E0F"/></radialGradient>
 <linearGradient id="floor" x1="0" y1="1330" x2="0" y2="1920" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3A3733" stop-opacity="0"/><stop offset=".25" stop-color="#3A3733"/><stop offset="1" stop-color="#121212"/></linearGradient>
 <radialGradient id="pool" cx="545" cy="1520" r="420" gradientUnits="userSpaceOnUse" gradientTransform="translate(0 1520) scale(1 .28) translate(0 -1520)"><stop offset="0" stop-color="#6A645B" stop-opacity=".7"/><stop offset="1" stop-color="#6A645B" stop-opacity="0"/></radialGradient>
 <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter>
 <filter id="ring" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter><filter id="ring2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.5"/></filter>
 <filter id="bok" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
 <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .07 0"/></filter>
 <radialGradient id="vig" cx="540" cy="1000" r="1250" gradientUnits="userSpaceOnUse"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".65"/></radialGradient>
</defs>
<rect width="1080" height="1920" fill="url(#wall)"/>
<rect y="1300" width="1080" height="620" fill="url(#floor)"/>
<ellipse cx="545" cy="1520" rx="420" ry="118" fill="url(#pool)"/>
${menu?'':`<circle cx="545" cy="1110" r="318" fill="none" stroke="#FFE9CC" stroke-width="90" opacity=".10" filter="url(#soft)"/>
<circle cx="545" cy="1110" r="318" fill="none" stroke="#FFF4E4" stroke-width="30" opacity=".85" filter="url(#ring)"/>
<circle cx="545" cy="1110" r="318" fill="none" stroke="#FFFFFF" stroke-width="12" opacity=".9" filter="url(#ring2)"/>
<g stroke="#0E0E0E" stroke-linecap="round"><path d="M545 1432V1585" stroke-width="10"/><path d="M545 1585L470 1640M545 1585L620 1640M545 1585V1652" stroke-width="7"/></g><path d="M549 1436V1580" stroke="#5A554E" stroke-width="2" opacity=".6"/>`}
<g filter="url(#bok)">
 <circle cx="138" cy="760" r="34" fill="#FFD9A8" opacity=".22"/><circle cx="214" cy="702" r="22" fill="#FFE6C4" opacity=".18"/>
 <circle cx="930" cy="830" r="40" fill="#FFD9A8" opacity=".16"/><circle cx="862" cy="910" r="18" fill="#FFE6C4" opacity=".2"/>
 <circle cx="968" cy="640" r="14" fill="#FF4B3A" opacity=".75"/>
 <circle cx="96" cy="1180" r="26" fill="#FFE6C4" opacity=".12"/><circle cx="1000" cy="1200" r="30" fill="#FFE6C4" opacity=".1"/>
</g>
<rect width="1080" height="1920" fill="url(#vig)"/>
${menu?'<rect width="1080" height="1920" fill="#0E0E0F" opacity=".35"/>':''}
<rect width="1080" height="1920" filter="url(#grain)"/>
</svg>`;
(async()=>{const b=await chromium.launch({channel:'chrome'});const p=await b.newPage();
const shot=async(svg,w,h,file,{omitBackground=false,type='png'}={})=>{await p.setViewportSize({width:w,height:h});await p.setContent(`<html><body style="margin:0;background:transparent">${svg.replace(/width="(\d+)" height="(\d+)" viewBox/,`width="${w}" height="${h}" viewBox`)}</body></html>`);await p.screenshot({path:`${OUT}/${file}`,omitBackground,type,...(type==='jpeg'?{quality:88}:{})});};
await shot(mark(),1024,1024,'icon.png');
await shot(mark({bg:false,scale:.78}),1024,1024,'adaptive-foreground.png',{omitBackground:true});
await shot(mark({bg:false,mono:true,scale:.78}),1024,1024,'adaptive-monochrome.png',{omitBackground:true});
await shot(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><rect width="1024" height="1024" fill="#121315"/></svg>`,1024,1024,'adaptive-background.png');
await shot(mark({bg:false}),1024,1024,'splash.png',{omitBackground:true});
await shot(mark(),48,48,'favicon.png');
await shot(backdrop(false),1080,1920,'title.jpg',{type:'jpeg'});
await shot(backdrop(true),1080,1920,'menu-backdrop.jpg',{type:'jpeg'});
await b.close();})();
