const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs');const c=createCanvas(1640,1070),x=c.getContext('2d');x.scale(2,2);x.fillStyle='#e9ecdf';x.fillRect(0,0,820,535);
for(let a=35;a<780;a+=58)for(let b=50;b<470;b+=52){if((a>305&&a<385)||(a+b)%5===0)continue;let n=(a*13+b*17)%20;x.fillStyle=n>10?'#d7dec9':'#dfe3d1';x.fillRect(a,b,31+n/3,22+n/3);}
x.beginPath();x.moveTo(360,-30);x.bezierCurveTo(280,90,415,155,347,277);x.bezierCurveTo(279,399,310,470,435,560);x.strokeStyle='#bfd4d1';x.lineWidth=48;x.stroke();x.strokeStyle='#d4e4e2';x.lineWidth=30;x.stroke();
x.strokeStyle='#fffdf5';x.lineWidth=14;for(const [a,b,d,e] of [[0,230,820,230],[0,370,820,370],[215,0,215,535],[590,0,590,535]]){x.beginPath();x.moveTo(a,b);x.lineTo(d,e);x.stroke();}
x.font='italic 18px Georgia';x.fillStyle='#94a18c';x.fillText('Studio Quarter',42,40);x.fillText('Media Row',425,45);x.fillText('Live District',60,516);x.fillText('Executive Heights',600,475);
fs.writeFileSync('assets/ui/strategy-city.png',c.toBuffer('image/png'));
