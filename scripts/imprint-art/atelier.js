const {defs,grainRect,olive,wreath}=require('./common.js');
const W=1200,H=900;
let city='';let x=0;const rnd=(()=>{let s=11;return()=>((s=(s*16807)%2147483647)/2147483647);})();
// skyline seen through the window (window spans x 250..760, y 60..520)
let bx=230;while(bx<790){const w=30+rnd()*50,h=60+rnd()*170;city+=`<rect x="${bx}" y="${520-h}" width="${w}" height="${h}" fill="#2a1f3a"/>`;for(let yy=520-h+10;yy<510;yy+=14)for(let xx=bx+5;xx<bx+w-6;xx+=10)if(rnd()<.32)city+=`<rect x="${xx}" y="${yy}" width="4" height="6" fill="#ffcf7a" opacity="${.5+rnd()*.5}"/>`;bx+=w+2;}
const tower=`<g><rect x="560" y="150" width="70" height="370" fill="#22182f"/><rect x="575" y="120" width="40" height="34" fill="#22182f"/><rect x="592" y="80" width="6" height="42" fill="#22182f"/><circle cx="595" cy="78" r="5" fill="#ffd27a"/><circle cx="595" cy="78" r="22" fill="#ffd27a" opacity=".25" filter="url(#soft6)"/>${Array.from({length:22},(_,i)=>`<rect x="568" y="${165+i*16}" width="54" height="3" fill="#e9b45f" opacity="${i%3?'.55':'.85'}"/>`).join('')}<text x="595" y="146" font-family="Georgia" font-size="11" fill="#f3d38b" text-anchor="middle" letter-spacing="2">UNIVERSAL</text></g>`;
const grooves=Array.from({length:22},(_,i)=>`<ellipse cx="0" cy="0" rx="${92+i*6.4}" ry="${30+i*2.05}" fill="none" stroke="#ffffff" stroke-opacity="${i%4?.05:.1}" stroke-width="1.2"/>`).join('');
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}
<linearGradient id="wall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b261c"/><stop offset=".6" stop-color="#22140f"/><stop offset="1" stop-color="#140b08"/></linearGradient>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d2150"/><stop offset=".45" stop-color="#8f4a6b"/><stop offset=".8" stop-color="#e79a72"/><stop offset="1" stop-color="#f6c98f"/></linearGradient>
<linearGradient id="stone" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a5d45"/><stop offset=".5" stop-color="#c7a47c"/><stop offset="1" stop-color="#6b4f3a"/></linearGradient>
<linearGradient id="desk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4a2c"/><stop offset=".25" stop-color="#5a321d"/><stop offset="1" stop-color="#24120a"/></linearGradient>
<linearGradient id="paper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbf3e2"/><stop offset="1" stop-color="#d8c6a3"/></linearGradient>
<radialGradient id="vinyl" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#3a3434"/><stop offset=".6" stop-color="#141113"/><stop offset="1" stop-color="#060506"/></radialGradient>
<radialGradient id="lbl" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#d9c8a6"/></radialGradient>
<radialGradient id="wax" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#e0574f"/><stop offset=".55" stop-color="#9e1f24"/><stop offset="1" stop-color="#5a0d12"/></radialGradient>
<linearGradient id="sleeve" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5b1c2a"/><stop offset="1" stop-color="#2a0c14"/></linearGradient>
<clipPath id="win"><path d="M250 520V250a255 205 0 0 1 510 0V520z"/></clipPath>
</defs>
<rect width="${W}" height="${H}" fill="url(#wall)"/>
<!-- panelled wall -->
<g opacity=".25" stroke="#c49a6c" fill="none" stroke-width="2"><rect x="840" y="80" width="300" height="420" rx="4"/><rect x="860" y="100" width="260" height="380" rx="2"/><rect x="60" y="80" width="140" height="420"/><rect x="76" y="96" width="108" height="388"/></g>
<!-- framed gold record on the wall -->
<g transform="translate(990 250)" filter="url(#shadow)"><rect x="-95" y="-115" width="190" height="230" fill="url(#goldv)"/><rect x="-82" y="-102" width="164" height="204" fill="#1d1416"/><circle r="62" fill="url(#gold)"/>${Array.from({length:8},(_,i)=>`<circle r="${26+i*4.5}" fill="none" stroke="#7d5524" stroke-opacity=".35"/>`).join('')}<circle r="20" fill="#f7efe0"/><circle r="3" fill="#1d1416"/><rect x="-46" y="74" width="92" height="14" fill="url(#gold)"/></g>
<!-- window -->
<g clip-path="url(#win)"><rect x="240" y="40" width="540" height="490" fill="url(#sky)"/><circle cx="400" cy="470" r="90" fill="#ffd9a0" opacity=".55" filter="url(#soft)"/>${city}${tower}</g>
<path d="M250 520V250a255 205 0 0 1 510 0V520" fill="none" stroke="url(#stone)" stroke-width="26"/>
<path d="M505 45V520M250 330H760" stroke="#5b4030" stroke-width="10"/><path d="M505 45V520M250 330H760" stroke="#a58262" stroke-width="3" opacity=".6"/>
<rect x="222" y="515" width="566" height="22" fill="url(#stone)"/>
<!-- light pool -->
<ellipse cx="520" cy="660" rx="430" ry="120" fill="#ffc98a" opacity=".22" filter="url(#soft)"/>
<!-- desk -->
<path d="M0 590H1200V900H0z" fill="url(#desk)"/>
<g stroke="#2a150b" stroke-opacity=".5" fill="none" stroke-width="1.4">${Array.from({length:14},(_,i)=>`<path d="M0 ${610+i*21} C300 ${600+i*21+ (i%3)*8} 800 ${620+i*21-(i%2)*10} 1200 ${606+i*21}"/>`).join('')}</g>
<path d="M0 590H1200" stroke="#b07a4f" stroke-width="3" opacity=".7"/>
<ellipse cx="520" cy="640" rx="380" ry="60" fill="#ffd6a0" opacity=".16" filter="url(#soft)"/>
<!-- standing sleeve -->
<g transform="translate(140 340) rotate(-6)" filter="url(#shadow)"><rect width="250" height="250" fill="url(#sleeve)"/><rect x="14" y="14" width="222" height="222" fill="none" stroke="url(#gold)" stroke-width="2"/><rect x="20" y="20" width="210" height="210" fill="none" stroke="url(#gold)" stroke-width=".8"/>${wreath(125,118,62)}<text x="125" y="132" font-family="Georgia" font-style="italic" font-size="44" fill="url(#gold)" text-anchor="middle">R</text></g>
<!-- vinyl on desk -->
<g transform="translate(520 700)" filter="url(#shadow)"><ellipse rx="250" ry="80" fill="url(#vinyl)"/>${grooves}<path d="M-210 -30 A250 80 0 0 1 60 -78" stroke="#fff" stroke-opacity=".18" stroke-width="10" fill="none" filter="url(#soft2)"/><ellipse rx="84" ry="27" fill="url(#lbl)"/><ellipse rx="70" ry="22.5" fill="none" stroke="url(#gold)" stroke-width="1.6"/><ellipse rx="5" ry="2" fill="#1a1113"/></g>
<!-- contract -->
<g transform="translate(800 640) skewX(-28) rotate(4)" filter="url(#shadow)"><rect width="300" height="170" fill="url(#paper)"/><rect x="18" y="16" width="120" height="9" fill="#5a3a2a" opacity=".7"/>${Array.from({length:6},(_,i)=>`<rect x="18" y="${40+i*14}" width="${230-(i%3)*30}" height="4" fill="#7a5a44" opacity=".35"/>`).join('')}<path d="M24 150c18-22 26 6 40-10s20 14 36-4" stroke="#2c1a2e" stroke-width="2.5" fill="none"/><path d="M18 156h120" stroke="#7a5a44" stroke-width="1" opacity=".6"/></g>
<g transform="translate(1035 770)" filter="url(#shadow)"><path d="M0-34c10 0 14 6 22 6s10 12 12 20-4 16-2 24-10 14-18 16-12 6-20 4-14 2-20-4-12-12-12-20 6-14 4-22 8-14 16-16 10-8 18-8z" fill="url(#wax)" transform="scale(1 .55)"/><ellipse rx="20" ry="11" fill="none" stroke="#f08a7c" stroke-opacity=".5" stroke-width="2"/><text y="5" font-family="Georgia" font-style="italic" font-size="16" fill="#ffb2a2" fill-opacity=".7" text-anchor="middle" transform="scale(1 .7)">R</text></g>
<!-- fountain pen -->
<g transform="translate(760 820) rotate(-14)" filter="url(#shadow)"><rect x="0" y="-9" width="230" height="18" rx="9" fill="#121014"/><rect x="0" y="-9" width="230" height="5" rx="3" fill="#ffffff" opacity=".15"/><rect x="150" y="-10" width="8" height="20" fill="url(#gold)"/><rect x="200" y="-10" width="4" height="20" fill="url(#gold)"/><path d="M0 -6 L-46 0 L0 6z" fill="url(#gold)"/><path d="M-4 0 L-40 0" stroke="#6b4a1e" stroke-width="1"/><rect x="40" y="-12" width="90" height="4" rx="2" fill="url(#gold)"/></g>
${olive(120,800,-12,8,1.05)}
<rect width="${W}" height="${H}" fill="url(#vig)"/>
${grainRect(W,H,.22)}
</svg>`;
require('fs').writeFileSync('atelier.svg',svg);
