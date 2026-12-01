import fs from 'node:fs';
import {createRequire} from 'node:module';
import {GROUP_OFFERINGS} from '../strategy/group-offerings.js';
const require=createRequire(import.meta.url);
const sharp=require('/Users/mac/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');
const out=new URL('../assets/ui/music-backing/',import.meta.url);fs.mkdirSync(out,{recursive:true});
// Each offer has a deliberate composition. All props share a 320×220 artboard.
const review={
 factory:['voice','mic','breath'],alumni:['pop','mic','keyboard'],rock:['room','guitar','speaker'],country:['story','notebook','pencil'],latin:['rhythm','conga','mic'],afrobeats:['groove','bass','drumpad'],kpop:['layers','tracks','mic'],edm:['clubmix','decks','speaker'],apple:['melody','notebook','keyboard'],producers:['polish','mixer','headphones'],aeg:['experiment','synth','wave'],legacy:['harmony','triplemic','tracks'],students:['feedback','notebook','comments'],genZ:['confessional','diary','mic'],popBoys:['phrasing','mic','notes'],rosaliaGuests:['texture','mic','wave'],lgbtq:['attitude','mic','lightning'],underground:['electronic','synth','cables'],badCompany:['character','mic','mask'],rnb:['soul','keyboard','mic'],indie:['lyrics','notebook','eraser'],bardiFriends:['hook','mic','loop'],girlsNight:['harmonies','triplemic','notes'],rapCollaborators:['verse','notebook','mic'],web:['concept','board','pencil'],otf:['delivery','mic','metronome'],regionalRap:['writingcamp','pages','pencil'],opium:['distortion','synth','pedal']};
const sales={
 comedy:'video',alumni:'listening',spotify:'phone',gaming:'stream',fashion:'runway',models:'camera',rock:'record',country:'guitar',latin:'messages',afrobeats:'decks',kpop:'fan',edm:'decks',apple:'notebook',producers:'mixer',council:'board',nightlife:'club',beauty:'vanity',wellness:'workout',athletes:'ball',drag:'stage',internetComedy:'video',radio:'podcast',politics:'podium',philanthropy:'heart',spiritual:'listening',agency:'podcast',reality:'phone',royalty:'brunch',modelsBirthday:'camera',tabloid:'messages',prestigeActors:'book',aeg:'club',retail:'playlist',mainstream:'couch',police:'brunch',wellnessFriends:'podcast',legacy:'triplemic',hollywood:'travel',encoreGuests:'stage',families:'gift',students:'listening',taste:'record',genZ:'messages',masquerade:'vanity',couples:'video',birthdayBardi:'cake',popBoys:'phone',youngHollywood:'podcast',parents:'playlist',rosaliaGuests:'decks',hotGirlGuests:'fan',royalGuests:'couch',vacationFriends:'travel',lgbtq:'phone',court:'video',underground:'club',badCompany:'messages',rnb:'headphones',sadBoys:'video',indie:'notebook',comedyFriends:'video',luxury:'runway',closeFriends:'messages',bardiFriends:'listening',duaFriends:'travel',screenFriends:'video',girlsNight:'vanity',rapCollaborators:'messages',web:'record',otf:'phone',regionalRap:'listening',opium:'club'};
const palettes=[['#e9e1f2','#8761ad','#c4afd8'],['#daeae6','#3e8b7e','#a0c8bc'],['#f1e0e8','#aa617e','#dbaabb'],['#e0e7f0','#527aa4','#a5bdd4'],['#eee5d5','#ac8145','#d9c398']];
const stroke='stroke="#3b3049" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
const rect=(x,y,w,h,fill,rx=6)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${stroke}/>`;
const circle=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${stroke}/>`;
const line=d=>`<path d="${d}" fill="none" ${stroke}/>`;
const box=(body)=>`<g>${body}</g>`;
function symbol(name,a,b){switch(name){
 case 'mic':return box(line('M49 76V119M27 119H71M23 47V59Q23 84 49 84Q75 84 75 59V47')+rect(32,5,34,66,'url(#chrome)',16)+[20,29,38,47,56].map(y=>line(`M40 ${y}H58`)).join('')+rect(44,91,10,10,a,3));
 case 'triplemic':return ['translate(0 22) scale(.55)','translate(43 0) scale(.65)','translate(88 22) scale(.55)'].map(t=>`<g transform="${t}">${symbol('mic',a,b)}</g>`).join('');
 case 'breath':return [0,1,2].map(i=>`<path d="M7 ${27+i*25}Q27 ${8+i*25} 48 ${27+i*25}T91 ${27+i*25}" stroke="${a}" stroke-width="7" fill="none" stroke-linecap="round"/>`).join('');
 case 'notebook':case 'diary':return rect(8,5,87,110,name==='diary'?b:'#fffaf1',9)+line('M23 5V115')+[31,49,67,85].map(y=>line(`M34 ${y}H79`)).join('')+[21,42,63,84,105].map(y=>`<path d="M4 ${y}H16" stroke="${a}" stroke-width="5" stroke-linecap="round"/>`).join('')+(name==='diary'?rect(68,47,34,24,a,4):'');
 case 'pages':return `<g transform="translate(20 3) rotate(12 50 60)">${symbol('notebook',a,b)}</g><g transform="rotate(-9 50 60)">${symbol('notebook',a,b)}</g>`;
 case 'pencil':return `<g transform="rotate(25 40 60)">${rect(28,9,19,86,'#e8bb68',3)}<path d="M28 95L37.5 118L47 95Z" fill="#f2d7b4" ${stroke}/>${rect(28,2,19,17,a,3)}${line('M37.5 23V89')}</g>`;
 case 'eraser':return `<path d="M8 67L54 24L100 67L67 100H40Z" fill="${b}" ${stroke}/><path d="M36 41L82 84" ${stroke}/>${line('M30 113H90')}`;
 case 'keyboard':return rect(0,27,145,66,a,9)+rect(7,47,131,39,'#fffaf5',3)+Array.from({length:9},(_,i)=>line(`M${20+i*13} 47V86`)).join('')+[19,32,58,71,84,110,123].map(x=>`<rect x="${x}" y="47" width="8" height="24" rx="1" fill="#3b3049"/>`).join('')+circle(16,37,3,'#fff')+line('M33 37H65');
 case 'tracks':return rect(0,16,143,90,'#fffaf5',9)+[0,1,2].map(i=>rect(8,26+i*24,17,16,a,3)+rect(32+i*8,26+i*24,92-i*13,16,i===1?b:a,3)).join('');
 case 'mixer':return `<path d="M12 29H136L148 114H0Z" fill="${b}" ${stroke}/>`+[25,51,77,103,129].map((x,i)=>line(`M${x} 63V100`)+rect(x-6,70+(i%3)*8,12,7,'url(#chrome)',2)+circle(x,46,5,a)).join('');
 case 'headphones':return `<path d="M13 72V48A38 38 0 0 1 89 48V72" stroke="#3b3049" stroke-width="14" fill="none"/><path d="M13 48A38 38 0 0 1 89 48" stroke="${a}" stroke-width="8" fill="none"/>`+rect(4,60,24,42,b,10)+rect(74,60,24,42,b,10)+line('M86 104Q85 128 55 118');
 case 'speaker':return rect(5,4,83,118, '#3b3049',8)+circle(46,83,26,b)+circle(46,83,11,a)+circle(46,29,12,'url(#chrome)')+line('M15 113H27');
 case 'synth':return rect(0,29,146,86,a,12)+rect(10,40,68,26,'#3b3049',3)+`<path d="M17 54H28L33 46L40  60 L48  50 H70" fill="none" stroke="#c5f1db" stroke-width="2"/>`+[92,111,130].map(x=>circle(x,52,5,'url(#chrome)')).join('')+rect(10,78,126,28,'#fffaf5',3)+[25,40,55,70,85,100,115].map(x=>line(`M${x} 78V106`)).join('');
 case 'wave':return `<path d="M0 62H16L26 39L37 83L49 17L61 108L72 48L82 73L94 30L106 89L116 62H134" fill="none" stroke="${a}" stroke-width="7" stroke-linejoin="round"/>`;
 case 'cables':return `<path d="M24 12V39Q24 59 58 59T92 85Q92 111 51 111Q14 111 14 83" fill="none" stroke="${a}" stroke-width="8"/>`+rect(17,2,14,25,'url(#chrome)',4)+rect(7,63,14,25,'url(#chrome)',4);
 case 'pedal':return rect(12,20,76,99,a,8)+circle(33,37,7,'url(#chrome)')+circle(66,37,7,'url(#chrome)')+rect(22,61,56,43,'#3b3049',3)+line('M30 74H70M30 83H70M30 92H70');
 case 'guitar':case 'bass':return `<path d="M53 50Q18 39 25 69Q3 87 22 110Q51 135 78 110Q96 86 77 68Q85 43 57 50" fill="${a}" ${stroke}/>`+rect(47,0,14,79,b,3)+circle(54,82,10,'#3b3049')+line('M52 8V106M57 8V106M40 106H68');
 case 'conga':return `<path d="M9 31H87L74 116Q48 126 23 116Z" fill="${a}" ${stroke}/><ellipse cx="48" cy="31" rx="40" ry="14" fill="#fff0d3" ${stroke}/>`+line('M20 51L30 107M76 51L66 107M20 68H76M24 100H72');
 case 'drumpad':return rect(4,29,115,88,'#3b3049',10)+Array.from({length:9},(_,i)=>rect(15+(i%3)*33,41+Math.floor(i/3)*23,24,17,i%2?a:b,3)).join('');
 case 'decks':return rect(0, 30,150,85,'#3b3049',10)+circle(36,72,26,b)+circle(114,72,26,b)+circle(36,72,8,a)+circle(114,72,8,a)+line('M71  50 V 90 M79  50 V 90');
 case 'comments':case 'messages':return `<path d="M8 15H93Q104 15 104 26V 60 Q104 71 93 71H 40 L22 91V71H8Q0 71 0 60V26Q0 15 8 15Z" fill="${b}" ${stroke}/>`+line('M15 34H 80 M15  50 H 60')+[30,55,80].map(x=>circle(x,108,8,a)).join('');
 case 'notes':return line('M28 24V93M28 24L81 12V81')+`<ellipse cx="16" cy="94" rx="14" ry="9" fill="${a}"/><ellipse cx="69" cy="82" rx="14" ry="9" fill="${a}"/>`;
 case 'lightning':return `<path d="M58 4L14  70 H48L 30 120L96  50 H62L85 4Z" fill="${a}" ${stroke}/>`;
 case 'mask':return `<path d="M8 20Q 50 0 94 20V 50 Q94 98  50 117Q8 98 8  50 Z" fill="${b}" ${stroke}/>`+line('M24 42L37 49M78 42L 60 49M 30 76Q 50 96  70 76');
 case 'loop':return `<path d="M24 28Q96 8 96  60 Q96 104 29 103M24 28L42 12M24 28L44 40M29 103L 40 85M29 103L48 118" fill="none" stroke="${a}" stroke-width="8" stroke-linecap="round"/>`;
 case 'board':return rect(0,8,146,112,'#fffaf5',9)+rect( 50,20, 50, 30,a,4)+rect(12,78, 40, 20,b,4)+rect(96,78, 40, 20,b,4)+line('M75 50 V65H32V78M75 65H115V78');
 case 'metronome':return `<path d="M38 7H62L 90 119H10Z" fill="${b}" ${stroke}/>`+rect(34,23,32,72,'#fffaf5',3)+line('M 50 95L78  20')+rect(66,40,18,9,a,2);
 case 'record':return circle(74, 60, 50,'#3b3049')+circle(74, 60, 30,'none')+circle(74, 60,13,a)+rect(0, 40,63, 70,b,3)+line('M10  90 H 50 M10 100H36');
 case 'phone':return rect(25,0,76,124,'#3b3049',13)+rect(31,8,64,107,'#fffaf5',8)+line('M 50 15H76')+rect(39,34,48, 40,b,5)+line('M41 89H84M41 101H 60')+circle(44,26,4,a);
 case 'stream':return rect(0,12,145,88,'#3b3049',9)+rect(8,20,94, 70,b,4)+line('M111 30 H134M111 40 H134M111 50 H127M 70 100V118M 50 119H 90');
 case 'video':return rect(4,23,138,96,b,8)+rect(4,23,138,22,'#3b3049',3)+`<path d="M15  30 H133" stroke="#fff" stroke-width="7" stroke-dasharray="12 12"/><path d="M 60  60 L 90 80L 60 100Z" fill="#fffaf5"/>`;
 case 'camera':return rect(4, 40,128, 70,a,12)+rect(20, 30,37, 16,b,3)+circle(75,74,25,'url(#chrome)')+circle(75,74, 16,'#3b3049')+circle( 20, 50,5,'#fff');
 case 'runway':case 'stage':case 'club':return `<path d="M54 48H98L143 123H8Z" fill="${a}" ${stroke}/><path d="M9 6L0 80H 50 Z M136 6L97 80H150Z" fill="#fff2cf" opacity=".8"/>`+rect(0,0,24,10,'#3b3049',4)+rect(124,0,24,10,'#3b3049',4)+line('M22 101V76M129 101V76');
 case 'podcast':return `<g transform="translate(0 18) scale(.75)">${symbol('mic',a,b)}</g><g transform="translate(74 18) scale(.75)">${symbol('mic',a,b)}</g>`+line('M3 118H145');
 case 'vanity':return rect(15,4,103,93,'#d6e5ed', 40)+[ 20, 40, 60,80].flatMap(y=>[circle(12,y,4,'#fff3cb'),circle(122,y,4,'#fff3cb')]).join('')+rect(2,103,142,12,a,3)+rect(124,81,12,22,b,2);
 case 'workout':return rect(0,84,142, 30,b,14)+line('M38  50 H106')+rect( 20, 30,18, 40,a,5)+rect(106, 30,18, 40,a,5);
 case 'ball':return circle( 70,64, 50,a)+line('M 20 64H120M 70 14V114M36 28Q 70 64 36 100M104 28Q 70 64 104 100');
 case 'podium':return `<path d="M27 50 H125L114 124H38Z" fill="${a}" ${stroke}/>`+line('M75 50 V 20 L99 10')+rect(91,3,28,13,'#3b3049',6);
 case 'heart':return `<path d="M75 112L18  60 Q-4 34  20 15Q48-6 75  20 Q102-6 130 15Q154 34 132  60 Z" fill="${a}" ${stroke}/>`;
 case 'fan':return rect(15, 20,116, 60,b,8)+line('M73 80V124')+`<path d="M75 31L83 47L102 50 L88 62L92 78L75 70 L58 78L62 62L48 50 L67 47Z" fill="${a}"/>`;
 case 'brunch':return `<ellipse cx=" 70 " cy=" 90 " rx="68" ry="24" fill="#fffaf2" ${stroke}/>`+rect(22, 40,36, 40,b,6)+line('M58 50 Q84 50  60 75')+circle(102, 90,18,a);
 case 'couch':return rect(8,35,133, 60,b,16)+rect(0, 70,150, 40,a,10)+line('M14 110V124M136 110V124M75 50 V 90');
 case 'book':return `<path d="M5 20 Q 40 5 75 20 Q110 5 145 20 V116Q110 101 75 118Q 40 101 5 116Z" fill="#fffaf2" ${stroke}/>`+line('M75 20 V118M17 40 H 60 M17 60 H 60 M17 80H 60 M 90 40 H132M 90 60 H132');
 case 'travel':return rect(35, 30,87,85,a,10)+line('M57 30 V15H100V 30 M 50 40 V103M107 40 V103')+circle( 50,121,5,'#3b3049')+circle(107,121,5,'#3b3049')+rect( 90, 50, 20, 20,'#fffaf5',2);
 case 'gift':return rect(13, 40,124,80,b,5)+rect(7, 30,136,22,a,4)+line('M75 30 V120')+`<path d="M75 30 Q 20 35  40 9Q 60-8 75 30 Q 90-8 110 9Q130 35 75 30" fill="none" ${stroke}/>`;
 case 'cake':return rect(12,64,128, 50,b,9)+line('M15 82H137M 40 64V 40 M75 64V 40 M110 64V 40')+[ 40,75,110].map(x=>`<path d="M${x} 36Q${x-9} 27 ${x} 18Q${x+9} 27 ${x} 36" fill="#d7994e"/>`).join('');
 case 'playlist':return rect(5,8,138,118,'#3b3049',12)+rect(17, 20, 40, 40,b,4)+[ 30, 40, 80,100].map(y=>`<path d="M${y< 60?70: 20} ${y}H125" stroke="#fffaf5" stroke-width="5" stroke-linecap="round"/>`).join('');
 case 'listening':return `<g transform="translate(15 0)">${symbol('headphones',a,b)}</g>`+circle(17,110,10,b)+circle(136,110,10,b);
 default:throw Error('Missing symbol '+name);
}}
const assets=[],tiles=[];
for(const [group,g] of Object.entries(GROUP_OFFERINGS))for(const offer of g.music||[]){
 const r=offer.effect==='reviews',config=r?review[group]:[sales[group]];if(!config)throw Error('Missing offer artwork '+group);
 const [bg,a,b]=palettes[(r?Object.keys(review):Object.keys(sales)).indexOf(group)%palettes.length];
 const body=r?`<g transform="translate(46 37) rotate(-7  70  60)">${symbol(config[1],a,b)}</g><g transform="translate(190 82) scale(.72)">${symbol(config[2],a,b)}</g>`:`<g transform="translate(84 36) scale(1.05)">${symbol(config[0],a,b)}</g>`;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="440" viewBox="0 0 320 220"><defs><linearGradient id="chrome" x1="0" x2="1"><stop stop-color="#b3bbc9"/><stop offset=".4" stop-color="#fffdf7"/><stop offset="1" stop-color="#adb2c2"/></linearGradient></defs><rect width="320" height="220" rx="18" fill="${bg}"/><circle cx="166" cy="105" r="82" fill="#ffffff50"/><ellipse cx="160" cy="190" rx="96" ry="9" fill="#3b3049" opacity=".09"/>${body}</svg>`;
 const id=group+'-'+offer.effect;fs.writeFileSync(new URL(id+'.svg',out),svg);await sharp(Buffer.from(svg)).png().toFile(new URL(id+'.png',out).pathname);assets.push(`${JSON.stringify(id)}:require('../assets/ui/music-backing/${id}.png')`);
 if(r)tiles.push({id,name:offer.name});
}
fs.writeFileSync(new URL('../src/music-backing-assets.ts',import.meta.url),'// Generated from authored SVG sources by build-music-backing-art.mjs\nexport const musicBackingArt:Record<string,any>={'+assets.join(',')+'};\n');
const proof=new URL('../outputs/music-backing/',import.meta.url);fs.mkdirSync(proof,{recursive:true});const layers=[];
for(let i=0;i<tiles.length;i++){const x=(i%4)*320,y=Math.floor(i/4)*250;layers.push({input:await sharp(new URL(tiles[i].id+'.png',out).pathname).resize(320,220).toBuffer(),left:x,top:y});layers.push({input:Buffer.from(`<svg width="320" height="30"><text x="12" y="21" font-family="Arial" font-size="14" fill="#3b3049">${tiles[i].name.replaceAll('&','&amp;')}</text></svg>`),left:x,top:y+220});}
await sharp({create:{width:1280,height:Math.ceil(tiles.length/4)*250,channels:4,background:'#faf6fc'}}).composite(layers).png().toFile(new URL('review-offers.png',proof).pathname);
console.log(`Built ${assets.length} offer illustrations, including ${tiles.length} review services.`);
