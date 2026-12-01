import fs from 'node:fs';
import {createCanvas,loadImage} from '@napi-rs/canvas';
process.chdir(new URL('../..',import.meta.url).pathname);
const out='assets/ui/music-covers/catalog';
const palettes=[['#f0e7d4','#1a3931'],['#b8ccd9','#282d55'],['#932e38','#ffd6b4'],['#242126','#e8bd71'],['#c7c039','#253d30'],['#efd4dc','#8c304a'],['#557ab3','#ffded0'],['#bd6543','#efe0bc']];
const sheet=createCanvas(1536,1024),sc=sheet.getContext('2d');
for(let i=0;i<64;i++){
 const family=i%8,v=Math.floor(i/8),[paper,ink]=palettes[v],c=createCanvas(384,384),g=c.getContext('2d');
 const im=await loadImage(`${out}/${String(v*12).padStart(2,'0')}.jpg`);
 g.fillStyle=paper;g.fillRect(0,0,384,384);
 if(family===0){ // One portrait divided into four panes, with a restrained gutter.
  for(let n=0;n<4;n++){const x=n%2,y=Math.floor(n/2);g.drawImage(im,x*192,y*160,192,160,12+x*184,12+y*159,174,149);}
 }
 if(family===1){g.drawImage(im,0,0,384,320,0,0,384,332);const d=g.getImageData(0,0,384,332);for(let k=0;k<d.data.length;k+=4){const l=d.data[k]*.21+d.data[k+1]*.72+d.data[k+2]*.07;d.data[k]=l;d.data[k+1]=l;d.data[k+2]=l;}g.putImageData(d,0,0);}
 if(family===2){for(let n=0;n<3;n++){g.save();g.beginPath();g.rect(12+n*123,18,114,302);g.clip();g.drawImage(im,-85+n*123+n*20,-15,370,370);g.restore();}}
 if(family===3){g.drawImage(im,0,0,384,320,0,0,384,325);const d=g.getImageData(0,0,384,325),rgb=h=>[1,3,5].map(j=>parseInt(h.slice(j,j+2),16)),a=rgb(ink),b=rgb(paper);for(let k=0;k<d.data.length;k+=4){let l=(d.data[k]*.21+d.data[k+1]*.72+d.data[k+2]*.07)/255;l=Math.round(l*4)/4;for(let j=0;j<3;j++)d.data[k+j]=a[j]*(1-l)+b[j]*l;}g.putImageData(d,0,0);}
 if(family===4){g.fillStyle=ink;g.fillRect(0,0,384,384);for(let n=0;n<8;n++){g.save();g.beginPath();g.rect(n%2*192,Math.floor(n/2)*81,192,77);g.clip();g.drawImage(im,(n%2)*192+(n%3-1)*8,Math.floor(n/2)*81-n*10,192,160);g.restore();}}
 let body='';
 if(family===5){body=`<rect width="384" height="384" fill="${ink}"/>`;for(let n=0;n<9;n++)body+=`<path d="M -40 ${n*40} Q 125 ${n*40-150} 425 ${n*40+90}" fill="none" stroke="${paper}" stroke-width="${4+n*2}"/>`;body+=`<rect x="20" y="324" width="344" height="45" fill="${paper}"/>`;}
 if(family===6){body=`<rect width="384" height="384" fill="${paper}"/><circle cx="190" cy="175" r="139" fill="${ink}"/>`;for(let r=20;r<132;r+=9)body+=`<circle cx="190" cy="175" r="${r}" fill="none" stroke="${paper}" stroke-opacity=".22"/>`;body+=`<circle cx="190" cy="175" r="42" fill="${paper}"/><circle cx="190" cy="175" r="6" fill="${ink}"/><path d="M20 80 L350 274" stroke="${paper}" stroke-width="10" opacity=".7"/>`;}
 if(family===7){body=`<rect width="384" height="384" fill="${ink}"/>`;for(let n=0;n<6;n++)body+=`<rect x="${-90+n*68}" y="30" width="45" height="390" rx="22" fill="${paper}" transform="rotate(-32 192 192)" opacity="${.25+n*.13}"/>`;body+=`<rect x="0" y="326" width="384" height="58" fill="${paper}"/>`;}
 if(body){const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="384" height="384">${body}</svg>`;fs.mkdirSync('scripts/video/cover-sources/graphics',{recursive:true});fs.writeFileSync(`scripts/video/cover-sources/graphics/${i}.svg`,svg);g.drawImage(await loadImage(Buffer.from(svg)),0,0);}
 fs.writeFileSync(`${out}/${96+i}.jpg`,c.toBuffer('image/jpeg',88));
 if(i<24){g.fillStyle=family===4?paper:ink;g.font=`${[16,20,24][v%3]}px ${['serif','sans-serif','monospace'][family%3]}`;g.fillText(['IN PIECES','MONOCHROME','BETWEEN US','AFTERIMAGE','CONTACT','FREQUENCY','NIGHT DRIVE','CROSSFADE'][family],24,357);sc.drawImage(c,i%6*256,Math.floor(i/6)*256,256,256);}
}
fs.writeFileSync('outputs/cover-art/extended-preview.jpg',sheet.toBuffer('image/jpeg',90));
fs.writeFileSync('src/music-cover-assets.ts','// Generated album artwork. Rebuild with the two catalog render scripts.\nexport const catalogCovers=[\n'+Array.from({length:160},(_,i)=>`require('../assets/ui/music-covers/catalog/${String(i).padStart(2,'0')}.jpg')`).join(',\n')+'\n];\n');
