const {defs}=require('./common.js');
const INKS={rose:'#e2558f',violet:'#7a4fd6',teal:'#1f9fb0',ember:'#e0722f',ink:'#2f2f3a'};
const shade=(h,f)=>{const n=parseInt(h.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const t=f<0?0:255,p=Math.abs(f);r=Math.round((t-r)*p+r);g=Math.round((t-g)*p+g);b=Math.round((t-b)*p+b);return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);};
for(const [id,c] of Object.entries(INKS)){
const S=800,R=380,L=170;
const grooves=Array.from({length:60},(_,i)=>`<circle r="${L+12+i*3.8}" fill="none" stroke="#fff" stroke-opacity="${i%7===0?.09:.035}" stroke-width="1"/>`).join('');
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="${-S/2} ${-S/2} ${S} ${S}"><defs>${defs}
<radialGradient id="v" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#2f2a2d"/><stop offset=".7" stop-color="#121012"/><stop offset="1" stop-color="#050405"/></radialGradient>
<radialGradient id="l" cx=".38" cy=".32" r=".85"><stop offset="0" stop-color="${shade(c,.28)}"/><stop offset=".6" stop-color="${c}"/><stop offset="1" stop-color="${shade(c,-.35)}"/></radialGradient>
<linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".16"/><stop offset=".55" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<filter id="ds" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceAlpha" stdDeviation="9"/><feOffset dy="10"/><feComponentTransfer><feFuncA type="linear" slope=".5"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
<g filter="url(#ds)"><circle r="${R}" fill="url(#v)"/></g>${grooves}
<circle r="${R-2}" fill="none" stroke="#3a3437" stroke-width="3"/>
<path d="M${-R} 0 A${R} ${R} 0 0 1 0 ${-R} L0 0z" fill="url(#sheen)" transform="rotate(-20)" opacity=".9"/>
<path d="M${R} 0 A${R} ${R} 0 0 1 0 ${R} L0 0z" fill="url(#sheen)" transform="rotate(-20)" opacity=".55"/>
<circle r="${L}" fill="url(#l)"/>
<circle r="${L-10}" fill="none" stroke="url(#gold)" stroke-width="2.5"/>
<circle r="${L-17}" fill="none" stroke="url(#gold)" stroke-width="1" opacity=".8"/>
<circle r="14" fill="#0b090a"/><circle r="14" fill="none" stroke="url(#gold)" stroke-width="2"/>
</svg>`;
require('fs').writeFileSync(`record-${id}.svg`,svg);}
