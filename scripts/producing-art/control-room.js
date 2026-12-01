// node control-room.js && node ../imprint-art/render.cjs ../../assets/producing/control-room.jpg 1200 860 control-room.svg
const {defs,grainRect,rnd:R}=require('./common.js');
const W=1200,H=860,rnd=R(19);
// the live room seen through the glass (glass spans x 230..970, y 90..470)
const panels=Array.from({length:9},(_,i)=>`<rect x="${240+i*82}" y="110" width="70" height="200" rx="4" fill="${i%2?'#3a2a3e':'#43304a'}"/><rect x="${244+i*82}" y="114" width="62" height="192" rx="3" fill="none" stroke="#6b4c6f" stroke-opacity=".5"/>`).join('');
const rug=`<ellipse cx="600" cy="455" rx="300" ry="38" fill="#6a2e3a"/><ellipse cx="600" cy="455" rx="270" ry="30" fill="none" stroke="#c99a5c" stroke-opacity=".5" stroke-width="3"/>`;
const mic=`<g transform="translate(600 250)"><path d="M0 -150V-40" stroke="#1d1418" stroke-width="3"/><path d="M-60 -170h120l-24 -26h-72z" fill="#2a1d22"/><ellipse cx="0" cy="-166" rx="56" ry="8" fill="#ffd9a0" opacity=".9"/><path d="M-56 -166L-190 210H190L56 -166z" fill="#ffd6a0" opacity=".13"/>
<path d="M0 60V200" stroke="#2a1f24" stroke-width="7"/><path d="M-50 205h100" stroke="#2a1f24" stroke-width="8" stroke-linecap="round"/>
<circle cy="40" r="44" fill="none" stroke="url(#gold)" stroke-width="4"/>
<rect x="-24" y="-40" width="48" height="96" rx="24" fill="url(#gold)"/>${Array.from({length:7},(_,i)=>`<path d="M-20 ${-28+i*10}h40" stroke="#6b4a1e" stroke-opacity=".55" stroke-width="2"/>`).join('')}
<path d="M-14 -30a20 20 0 0 1 10 -6" stroke="#fff" stroke-opacity=".5" stroke-width="4" fill="none"/>
<circle cx="-70" cy="-10" r="34" fill="#1a1417" opacity=".9"/><circle cx="-70" cy="-10" r="28" fill="#2a2228" opacity=".9"/><path d="M-70 24 L-24 0" stroke="#1a1417" stroke-width="4"/></g>`;
const stool=`<g transform="translate(790 380)"><ellipse cx="0" cy="0" rx="40" ry="10" fill="#8a4a2e"/><path d="M-26 6l-14 80M26 6l14 80M0 8v80" stroke="#3a2418" stroke-width="5"/><path d="M-30 50h60" stroke="#3a2418" stroke-width="4"/></g>`;
const guitar=`<g transform="translate(330 300) rotate(-12)"><path d="M0 -150v120" stroke="#3a2418" stroke-width="12"/><rect x="-10" y="-176" width="20" height="30" rx="4" fill="#2a1a12"/><path d="M0 -40c-46 0-50 50-30 74-28 24-26 86 30 86s58-62 30-86c20-24 16-74-30-74z" fill="#b5622e"/><path d="M0 -40c-46 0-50 50-30 74-28 24-26 86 30 86" fill="none" stroke="#f0c48a" stroke-opacity=".4" stroke-width="3"/><circle cy="40" r="15" fill="#2a1a12"/></g>`;
let console_='';
// console desk in perspective: top surface from y 560 to 760
const faderRows=24,xAt=(i,y)=>{const t=i/faderRows,f=(y-560)/260;return 140+t*920+(t*1200-(140+t*920))*f;};
for(let i=0;i<=faderRows;i++)console_+=`<path d="M${xAt(i,560)} 560 L${xAt(i,820)} 820" stroke="#0e0a0c" stroke-opacity=".55" stroke-width="2"/>`;
for(let i=0;i<faderRows;i++){
 const c=y=>xAt(i+.5,y);
 [['#d8c39a',590],['#c9473f',614],['#4a8fa8',638]].forEach(([col,yy])=>{const f=(yy-560)/260;console_+=`<circle cx="${c(yy)}" cy="${yy}" r="${5+f*4}" fill="${col}"/><circle cx="${c(yy)-1.5}" cy="${yy-1.5}" r="${1.6+f*1.4}" fill="#fff" opacity=".6"/>`;});
 const fy=690+Math.round(rnd()*80),f=(fy-560)/260;
 console_+=`<path d="M${c(672)} 672 L${c(800)} 800" stroke="#050405" stroke-width="${2+f*2}"/><rect x="${c(fy)-8-f*5}" y="${fy}" width="${16+f*10}" height="${9+f*5}" rx="2" fill="#e9e0cf"/><rect x="${c(fy)-8-f*5}" y="${fy+4+f*2}" width="${16+f*10}" height="2" fill="#2a1d22"/>`;
}
const meters=Array.from({length:4},(_,i)=>{const x=380+i*120;return `<g transform="translate(${x} 520)"><rect x="-50" y="-34" width="100" height="62" rx="6" fill="#2a1d18"/><rect x="-44" y="-28" width="88" height="48" rx="4" fill="#f8d78c"/><rect x="-44" y="-28" width="88" height="48" rx="4" fill="#ffb54a" opacity=".35" filter="url(#soft6)"/><path d="M-34 10a40 40 0 0 1 68 0" fill="none" stroke="#5a3a1a" stroke-width="1.5"/>${Array.from({length:9},(_,k)=>{const a=Math.PI*(1.15+k*.0875);return `<path d="M${Math.cos(a)*34} ${14+Math.sin(a)*34}L${Math.cos(a)*40} ${14+Math.sin(a)*40}" stroke="${k>6?'#b8281f':'#5a3a1a'}" stroke-width="2"/>`;}).join('')}<path d="M0 16L${[-14,10,22,-4][i]} -20" stroke="#1a1010" stroke-width="2.4"/><circle cy="16" r="4" fill="#1a1010"/><text y="16" font-family="Georgia" font-size="8" fill="#5a3a1a" text-anchor="middle" dy="-2" opacity="0">VU</text></g>`;}).join('');
const speaker=(x,y,flip)=>`<g transform="translate(${x} ${y}) ${flip?'scale(-1 1)':''}" filter="url(#shadow)"><path d="M-70 -110h140l-6 220h-128z" fill="#1d1518"/><path d="M-70 -110h140l-6 220h-128z" fill="url(#wood)" opacity=".35"/><circle cy="-50" r="26" fill="#0b0809"/><circle cy="-50" r="14" fill="#2b2226"/><circle cy="-50" r="5" fill="url(#gold)"/><circle cy="35" r="52" fill="#0b0809"/><circle cy="35" r="40" fill="#241c20"/><circle cy="35" r="18" fill="#3b3035"/><circle cy="35" r="7" fill="url(#gold)"/><path d="M-36 0a50 50 0 0 1 30 -14" stroke="#fff" stroke-opacity=".12" stroke-width="6" fill="none"/></g>`;
const lamp=`<g transform="translate(1080 600)"><path d="M0 0L-60 -170" stroke="#2a1d18" stroke-width="6"/><path d="M-60 -170L-130 -150" stroke="#2a1d18" stroke-width="5"/><path d="M-130 -150l-40 10 10 30z" fill="#b8913a"/><path d="M-164 -122L-260 40H-60z" fill="#ffd9a0" opacity=".12"/><ellipse cx="0" cy="2" rx="34" ry="8" fill="#1a1210"/></g>`;
const coffee=`<g transform="translate(130 700)" filter="url(#shadow)"><path d="M-30 -40h60l-6 60h-48z" fill="#efe3cc"/><ellipse cy="-40" rx="30" ry="8" fill="#4a2a18"/><path d="M30 -28c20 0 20 26 -4 26" stroke="#efe3cc" stroke-width="6" fill="none"/><path d="M-6 -60c-6-10 6-14 0-26M8 -60c-6-10 6-14 0-26" stroke="#fff" stroke-opacity=".25" stroke-width="3" fill="none"/></g>`;
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}
<linearGradient id="wall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a1d2e"/><stop offset=".6" stop-color="#1a1220"/><stop offset="1" stop-color="#0e0a12"/></linearGradient>
<linearGradient id="room" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d2036"/><stop offset=".7" stop-color="#4a2f40"/><stop offset="1" stop-color="#5a3440"/></linearGradient>
<linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5a34"/><stop offset="1" stop-color="#3a2014"/></linearGradient>
<linearGradient id="desk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3036"/><stop offset=".5" stop-color="#241d22"/><stop offset="1" stop-color="#120d10"/></linearGradient>
<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset=".55" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<clipPath id="win"><rect x="230" y="90" width="740" height="380" rx="10"/></clipPath>
</defs>
<rect width="${W}" height="${H}" fill="url(#wall)"/>
<!-- acoustic diffusers on the control room wall -->
<g opacity=".55">${Array.from({length:6},(_,r)=>Array.from({length:3},(_,c)=>`<rect x="${30+c*58}" y="${80+r*70}" width="50" height="62" rx="3" fill="${(r+c)%2?'#3a2a40':'#33243a'}"/>`).join('')).join('')}${Array.from({length:6},(_,r)=>Array.from({length:3},(_,c)=>`<rect x="${1000+c*58}" y="${80+r*70}" width="50" height="62" rx="3" fill="${(r+c)%2?'#3a2a40':'#33243a'}"/>`).join('')).join('')}</g>
<!-- framed gold record -->
<g transform="translate(1085 60) scale(.55)" filter="url(#shadow)"><rect x="-95" y="-10" width="190" height="230" fill="url(#goldv)"/><rect x="-82" y="3" width="164" height="204" fill="#1d1416"/><circle cy="100" r="62" fill="url(#gold)"/>${Array.from({length:8},(_,i)=>`<circle cy="100" r="${26+i*4.5}" fill="none" stroke="#7d5524" stroke-opacity=".35"/>`).join('')}<circle cy="100" r="20" fill="#f7efe0"/></g>
<!-- the live room through the glass -->
<g clip-path="url(#win)"><rect x="220" y="80" width="760" height="400" fill="url(#room)"/>${panels}<path d="M230 330H970V480H230z" fill="#3a2430"/>${rug}${guitar}${stool}
<ellipse cx="600" cy="300" rx="260" ry="200" fill="#ffc98a" opacity=".2" filter="url(#soft)"/>${mic}
<rect x="230" y="90" width="740" height="380" fill="url(#glass)"/><path d="M300 90L180 470M420 90L300 470" stroke="#fff" stroke-opacity=".05" stroke-width="40"/></g>
<rect x="230" y="90" width="740" height="380" rx="10" fill="none" stroke="#120c10" stroke-width="18"/><rect x="230" y="90" width="740" height="380" rx="10" fill="none" stroke="url(#gold)" stroke-width="2" opacity=".6"/>
<!-- red recording light -->
<g transform="translate(600 62)"><rect x="-62" y="-16" width="124" height="32" rx="6" fill="#3a0d12"/><rect x="-56" y="-11" width="112" height="22" rx="4" fill="#e8343f"/><text y="6" font-family="Georgia" font-weight="bold" font-size="15" letter-spacing="4" fill="#fff4e6" text-anchor="middle">RECORDING</text><ellipse rx="110" ry="40" fill="#ff5a4a" opacity=".25" filter="url(#soft)"/></g>
${speaker(140,430,false)}${speaker(1060,430,true)}
<!-- console -->
<path d="M150 490H1050L1060 560H140z" fill="#2c2328"/><path d="M150 490H1050" stroke="#6b5a60" stroke-width="2"/>
${meters}
<path d="M140 560H1060L1200 820H0z" fill="url(#desk)"/>
<path d="M140 560H1060" stroke="#7a6a70" stroke-width="2"/>
${console_}
<path d="M0 820H1200V860H0z" fill="url(#wood)"/><path d="M0 820H1200" stroke="#c99a5c" stroke-width="3" opacity=".7"/>
<ellipse cx="600" cy="690" rx="420" ry="90" fill="#ffc98a" opacity=".12" filter="url(#soft)"/>
${coffee}
<rect width="${W}" height="${H}" fill="url(#vig)"/>
${grainRect(W,H,.2)}
</svg>`;
require('fs').writeFileSync('control-room.svg',svg);
