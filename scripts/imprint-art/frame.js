const {defs}=require('./common.js');
// gilded arched frame, 400x500, opening x 60..340, y 60..440 with arched top
const W=400,H=500;
const outer=`M20 480V170A180 150 0 0 1 380 170V480Z`;
const inner=`M62 440V190A138 120 0 0 1 338 190V440Z`;
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}
<linearGradient id="g2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0bf"/><stop offset=".25" stop-color="#d9ae5c"/><stop offset=".5" stop-color="#8d6026"/><stop offset=".75" stop-color="#e6c378"/><stop offset="1" stop-color="#7a5020"/></linearGradient>
<filter id="fs" x="-10%" y="-10%" width="120%" height="125%"><feGaussianBlur in="SourceAlpha" stdDeviation="7"/><feOffset dy="9"/><feComponentTransfer><feFuncA type="linear" slope=".45"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<pattern id="bead" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="4" fill="#f6dc96"/><circle cx="6" cy="6" r="1.6" fill="#fff8de"/></pattern>
</defs>
<g filter="url(#fs)"><path d="${outer} ${inner}" fill="url(#g2)" fill-rule="evenodd"/></g>
<path d="M32 470V172A168 140 0 0 1 368 172V470Z" fill="none" stroke="#5c3d14" stroke-width="2" opacity=".6"/>
<path d="M44 460V178A156 132 0 0 1 356 178V460Z" fill="none" stroke="url(#bead)" stroke-width="9"/>
<path d="M56 448V186A144 125 0 0 1 344 186V448Z" fill="none" stroke="#fff2c8" stroke-width="2" opacity=".7"/>
<path d="${inner}" fill="none" stroke="#4a2f0e" stroke-width="3"/>
<!-- keystone shell ornament -->
<g transform="translate(200 30)"><path d="M-30 18Q0 -26 30 18Z" fill="url(#gold)" stroke="#6d4a1a" stroke-width="1.5"/>${Array.from({length:7},(_,i)=>`<path d="M0 16L${-24+i*8} ${-2-Math.sin(i/6*Math.PI)*12}" stroke="#6d4a1a" stroke-width="1.3"/>`).join('')}</g>
<!-- corner rosettes -->
${[[34,470],[366,470]].map(([x,y])=>`<g transform="translate(${x} ${y})"><circle r="14" fill="url(#gold)" stroke="#6d4a1a" stroke-width="1.5"/><circle r="6" fill="#8d6026"/><circle r="2.5" fill="#fff0bf"/></g>`).join('')}
</svg>`;
require('fs').writeFileSync('frame.svg',svg);
