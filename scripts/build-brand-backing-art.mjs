import fs from 'node:fs';
import {createRequire} from 'node:module';
import {GROUP_OFFERINGS} from '../strategy/group-offerings.js';
const require=createRequire(import.meta.url);
const sharp=require('/Users/mac/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');
const out=new URL('../assets/ui/brand-backing/',import.meta.url);fs.mkdirSync(out,{recursive:true});
const palettes=[['#eae0f5','#9970bf','#cfb9e5'],['#dcefeb','#41998c','#a3d4c8'],['#f8e1eb','#d26f95','#efb7cf'],['#e1eafa','#5d86c8','#bbcff0'],['#f4e8d3','#bb8b46','#e5cda1'],['#e9e5ff','#7773bf','#c4bdee']];
const ink='#413650';
const rect=(x,y,w,h,f,r=6)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${ink}" stroke-width="3"/>`;
const path=(d,f='none')=>`<path d="${d}" fill="${f}" stroke="${ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
const circ=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${ink}" stroke-width="3"/>`;
function prop(k,a,b){switch(k){
case 'box':return path('M10 40L60 19L110 40V98L60 119L10 98Z',b)+path('M10 40L60 62L110 40M60 62V119M10 40L0 19L48 0L60 19L74 0L120 19L110 40',a)+path('M74 72L97 62V79L74 89Z','#fffaf4');
case 'phone':return rect(28,0,67,120,'#fffaf8',12)+rect(34,19,55,72,b,4)+path('M48 10H75')+circ(61,106,5,a)+path('M53 36L76 51L53 66Z',a);
case 'camera':return path('M5 32H29L38 15H79L89 32H114V104H5Z',a)+circ(60,68,27,'#fffaf8')+circ(60,68,18,b)+circ(98,46,4,'#fff')+path('M47 25H70');
case 'shirt':return path('M35 12L12 27L0 55L22 64L31 46V115H91V46L101 64L120 55L108 27L85 12Q60 34 35 12Z',a)+path('M35 12Q60 53 85 12')+path('M48 70L60 55L72 70L60 85Z',b);
case 'bottle':return rect(27,39,69,78,b,13)+rect(41,11,41,28,a,4)+rect(36,62,51,34,'#fffaf8',3)+path('M45 78H78M51 86H72')+path('M37 51V58');
case 'palette':return rect(9,13,101,103,a,9)+rect(17,22,85,35,'#f5f3fa',3)+[0,1,2,3,4,5].map((n)=>circ(32+n%3*28,74+Math.floor(n/3)*25,9,['#d58e97','#a76870','#d8ae85','#9e768f','#ebc5aa','#795461'][n])).join('');
case 'mirror':return `<ellipse cx="60" cy="49" rx="41" ry="46" fill="#f7faff" stroke="${ink}" stroke-width="4"/>`+path('M60 95V115M34 115H86M37 47L65 19M48 67L78 37')+rect(12,99,17,20,a,3);
case 'gift':return rect(11,51,99,65,b,3)+rect(5,36,111,22,a,3)+path('M52 36V116H69V36M60 36Q8 29 25 9Q42 -2 60 36Q77 -2 95 9Q112 29 60 36',a);
case 'mic':return rect(39,0,41,73,a,20)+path('M25 47V62Q25 90 60 90Q95 90 95 62V47M60 90V117M34 117H86M48 18H71M48 29H71M48 40H71');
case 'invite':return rect(6,22,108,78,'#fffaf8',6)+path('M6 22L60 66L114 22M6 100L43 65M114 100L77 65')+circ(60,58,12,a);
case 'rack':return path('M8 117V10H111V117M0 117H21M100 117H120M60 13V25L29 46H91L60 25')+path('M40 47H80L92 106H28Z',a)+path('M50 47L46 98M69 47L74 98');
case 'ticket':return path('M5 25H115V51Q92 61 115 73V103H5V73Q28 61 5 51Z',a)+path('M84 34V43M84 51V61M84 70V80M84 88V96')+path('M46 40L52 53L66 55L56 65L58 80L46 73L33 80L36 65L25 55L40 53Z',b);
case 'case':return rect(4,26,112,89,a,12)+path('M43 26V10H78V26M26 36V104M96 36V104')+rect(41,61,40,25,'#fffaf8',3)+circ(25,119,4,ink)+circ(96,119,4,ink);
case 'review':return rect(16,13,92,103,'#fffaf8',6)+rect(39,3,45,20,a,5)+path('M31 45L39 53L52 36M61 44H91M31 74L39 82L52 65M61 73H91M32 99H90');
case 'swatch':return `<g transform="rotate(-16 60 70)">${rect(17,12,78,106,a,5)}</g>`+rect(40,10,66,104,'#fffaf8',6)+rect(46,17,54,46,b,3)+rect(46,67,25,21,a,2)+rect(75,67,25,21,'#e2b3b4',2)+circ(73,102,4,ink);
case 'shop':return rect(8,47,105,71,'#fffaf8',3)+path('M8 14H112L120 49H0Z',a)+[0,1,2,3,4].map(n=>rect(n*24,45,24,16,n%2?b:'#fffaf8',5)).join('')+rect(21,73,33,31,b,2)+rect(69,72,30,46,a,2);
case 'frame':return rect(8,8,104,111,a,3)+rect(17,17,86,93,'#fffaf8',2)+path('M26 91L47 59L66 78L83 47L96 91Z',b)+circ(40,38,10,a);
case 'seats':return [0,1].map(i=>`<g transform="translate(${i*63} 0)">${rect(0,34,54,49,a,10)}${rect(0,80,54,20,b,5)}${path('M7 100V120M47 100V120')}</g>`).join('');
case 'shoe':return path('M13 31L44 44L53 67L113 83V109H3V73Z',a)+path('M3 97H113M53 67L46 77M67 73L61 83M80 77L75 87')+path('M13 31L11 64L31 66L44 44',b);
case 'heart':return path('M60 108L13 65Q-4 44 12 22Q37 0 60 30Q85 0 108 22Q125 44 107 65Z',a);
case 'lamp':return path('M38 12H83L112 66H8Z',a)+path('M60 66V116M31 116H89M99 66V84')+circ(99,87,4,b);
}}
function motifs(name,review){const n=name.toLowerCase();if(review)return /shade|beauty|look test/.test(n)?['palette','mirror']:/fit|movement|wear|comfort/.test(n)?['shirt','review']:/visual|design|styling|wardrobe|capsule/.test(n)?['swatch','rack']:['bottle','review'];
if(/unboxing/.test(n))return ['box','phone'];if(/stream|takeover/.test(n))return ['phone','bottle'];if(/interview|publicity/.test(n))return ['mic','bottle'];if(/tutorial|get-ready|drag-room/.test(n))return ['mirror','palette'];if(/routine|ritual|everyday|lifestyle/.test(n))return ['bottle','lamp'];if(/holiday|pack-with|travel/.test(n))return ['case','shirt'];if(/gift|favourite/.test(n))return ['gift','bottle'];if(/retail|shopping/.test(n))return ['shop','box'];if(/gallery/.test(n))return ['frame','shirt'];if(/editor|front-row/.test(n))return ['rack','seats'];if(/private|viewing|guest-list|preview|host/.test(n))return ['invite','bottle'];if(/premiere|festival|backstage|after-show|after-dark|clubwear/.test(n))return ['ticket','shirt'];if(/sketch|demo/.test(n))return ['phone','box'];if(/couple/.test(n))return ['camera','heart'];if(/beauty/.test(n))return ['palette','camera'];if(/off-court/.test(n))return ['shoe','camera'];return ['camera','shirt'];}
let mapping=[],count=0;
for(const [group,data]of Object.entries(GROUP_OFFERINGS))for(const offer of data.brand||[]){const id=group+'-'+offer.effect;const [bg,a,b]=palettes[count++%palettes.length];const [main,secondary]=motifs(offer.name,offer.effect==='reviews');const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="440" viewBox="0 0 320 220"><rect width="320" height="220" fill="${bg}"/><circle cx="158" cy="109" r="83" fill="none" stroke="${b}" stroke-width="2"/><ellipse cx="161" cy="185" rx="111" ry="11" fill="${b}" opacity=".45"/><g transform="translate(42 34) scale(1.22)">${prop(main,a,b)}</g><g transform="translate(189 87) scale(.76)">${prop(secondary,a,b)}</g><path d="M270 38V54M262 46H278M27 116V126M22 121H32" stroke="${a}" stroke-width="3" stroke-linecap="round"/><circle cx="242" cy="24" r="3" fill="${a}"/></svg>`;fs.writeFileSync(new URL(id+'.svg',out),svg);await sharp(Buffer.from(svg)).png().toFile(new URL(id+'.png',out).pathname);mapping.push(` '${id}':require('../assets/ui/brand-backing/${id}.png'),`);}
fs.writeFileSync(new URL('../src/brand-backing-assets.ts',import.meta.url),'// Generated by scripts/build-brand-backing-art.mjs\nexport const brandBackingArt:Record<string,any>={\n'+mapping.join('\n')+'\n};\n');console.log(`Created ${count} offer illustrations.`);
