// Hand-composed Civic-style atlas. World coordinates are shared with quest bubbles.
const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs');
const places=require('../src/story-mode/map-places.json');
const c=createCanvas(3000,1800),x=c.getContext('2d');x.scale(3,3);
const C={paper:'#edeedf',ink:'#6e806a',water:'#bdd7d1',waterEdge:'#99bdb5',park:'#cddcb9',road:'#fffbee'};
function rect(a,b,w,h,color,r=2){x.fillStyle=color;x.beginPath();x.roundRect(a,b,w,h,r);x.fill();}
function line(points,color,width=1){x.beginPath();points(x);x.strokeStyle=color;x.lineWidth=width;x.lineCap='round';x.lineJoin='round';x.stroke();}
function shape(points,fill,stroke){x.beginPath();points(x);x.closePath();x.fillStyle=fill;x.fill();if(stroke){x.strokeStyle=stroke;x.lineWidth=1;x.stroke();}}
function ellipse(a,b,rx,ry,color){x.beginPath();x.ellipse(a,b,rx,ry,0,0,Math.PI*2);x.fillStyle=color;x.fill();}
function text(t,a,b,size=9,color=C.ink,italic=false){x.font=`${italic?'italic ':''}${size}px ${italic?'Georgia':'sans-serif'}`;x.fillStyle=color;x.textAlign='center';x.fillText(t,a,b);}
function road(fn,w=9){line(fn,'#c6ccba',w+3);line(fn,C.road,w);}
function tree(a,b,r=4){ellipse(a+1.3,b+2,r,r,'#9aaa8d45');ellipse(a,b,r,r,'#aabe97');ellipse(a-1,b-1,r*.65,r*.65,'#b9cda5');}
function building(a,b,w,h,color='#c9cfbc',rotation=0){x.save();x.translate(a,b);x.rotate(rotation);rect(-w/2+2,-h/2+3,w,h,'#74856c25');rect(-w/2,-h/2,w,h,color);line(p=>{p.moveTo(-w/2+2,h/2);p.lineTo(w/2,h/2);p.lineTo(w/2,-h/2)},'#9aa58f',.8);rect(-w/2+3,-h/2+3,w-6,2,'#ffffff55',0);x.restore();}
x.fillStyle=C.paper;x.fillRect(0,0,1000,600);
// Eastern bay, irregular shoreline and an actual sandy beach.
const coast=p=>{p.moveTo(924,-10);p.bezierCurveTo(851,73,944,133,890,216);p.bezierCurveTo(839,297,946,359,876,448);p.bezierCurveTo(852,504,922,544,892,610);};
shape(p=>{coast(p);p.lineTo(1010,610);p.lineTo(1010,-10)},C.water);
line(coast,'#e4d9b8',17);line(coast,'#f4e8c9',10);
for(let j=0;j<14;j++){const b=25+j*43;line(p=>{p.moveTo(959,b);p.quadraticCurveTo(974,b-4,990,b)},'#dbeae344',1.5);}
// Hills and a winding garden in the northeast, a lake park in the center.
shape(p=>{p.moveTo(635,0);p.lineTo(900,0);p.bezierCurveTo(860,110,850,177,761,184);p.bezierCurveTo(674,173,638,112,635,0)},'#d7dfbf');
for(let j=0;j<5;j++)line(p=>{p.moveTo(647+j*17,0);p.bezierCurveTo(678,70+j*10,748,156-j*5,861,40+j*7)},'#b9c7a4',.7);
rect(421,175,202,210,C.park,48);
ellipse(512,246,44,27,'#aacac1');ellipse(511,245,39,23,'#c4dcd0');
road(p=>{p.moveTo(440,347);p.bezierCurveTo(583,339,423,270,468,212);p.bezierCurveTo(515,155,614,258,584,347)},3);
for(let i=0;i<48;i++){let a=434+(i*37)%173,b=193+(i*53)%176;if(Math.hypot((a-512)/1.5,b-246)>35)tree(a,b,3+i%3);}
// Original river district retains its scale.
const river=p=>{p.moveTo(282,-20);p.bezierCurveTo(170,95,298,162,246,267);p.bezierCurveTo(194,365,274,427,171,620);};
line(river,C.waterEdge,39);line(river,C.water,34);line(river,'#d7e6dd',1);
// Distinct street plans: studio blocks, diagonal shopping lanes, circular old town, coastal drive.
for(const yy of [162,331,462])road(p=>{p.moveTo(-10,yy);p.lineTo(390,yy);});
for(const xx of [43,177,362])road(p=>{p.moveTo(xx,-10);p.lineTo(xx,610);},7);
road(p=>{p.moveTo(362,82);p.bezierCurveTo(510,107,620,33,711,200);p.bezierCurveTo(784,285,701,382,860,450);},11);
road(p=>{p.moveTo(360,411);p.lineTo(637,411);p.bezierCurveTo(757,420,757,538,882,547)},10);
road(p=>{p.moveTo(395,600);p.lineTo(412,427);p.lineTo(390,62);p.lineTo(461,-10)},6);
road(p=>{p.moveTo(849,0);p.bezierCurveTo(793,102,909,141,855,222);p.bezierCurveTo(807,315,903,360,843,452);p.lineTo(853,600)},7);
road(p=>{p.moveTo(640,601);p.lineTo(635,421);p.lineTo(648,160)},7);
// Old-town ring and its spokes.
road(p=>p.arc(736,286,73,0,Math.PI*2),6);
for(let i=0;i<6;i++){const a=i*Math.PI/3;road(p=>{p.moveTo(736+28*Math.cos(a),286+28*Math.sin(a));p.lineTo(736+96*Math.cos(a),286+96*Math.sin(a))},4);}
ellipse(736,286,23,23,'#d8d7bc');ellipse(736,286,12,12,'#adcbc0');ellipse(736,286,8,8,'#dbe9de');
// Local infill is clustered by district, avoiding the quest venues and river.
const venueList=Object.values(places);
for(let row=0;row<17;row++)for(let col=0;col<12;col++){
 const a=18+col*31,b=23+row*34,n=(row*13+col*7)%9;
 if(venueList.some(v=>Math.abs(v.x-a)<44&&Math.abs(v.y-b)<38)||a>193&&a<276||[43,177,362].some(v=>Math.abs(v-a)<14)||[162,331,462].some(v=>Math.abs(v-b)<13))continue;
 building(a,b,14+n,16+n%5,['#d0d5c1','#d7d9c7','#c6d0bc'][n%3]);if(n<3)tree(a+13,b+9,3);
}
for(let i=0;i<17;i++){const a=i*Math.PI*2/17;building(736+49*Math.cos(a),286+49*Math.sin(a),18,13,'#d4cbbb',a);tree(736+88*Math.cos(a),286+88*Math.sin(a),3.5);}
for(let j=0;j<3;j++)for(let i=0;i<6;i++){const a=457+i*26,b=121+j*16;building(a,b,18,10,j%2?'#ccc2b3':'#d2ccbc',-.17);}
// Hill estates with gardens and pools.
for(const [a,b]of [[696,52],[771,82],[802,137],[705,132]]){ellipse(a,b,26,19,'#c3d2ad');building(a,b,23,15,'#dad4bd',-.3);rect(a+11,b+12,14,6,'#afd2cf');tree(a-19,b-8);tree(a+15,b-18);}
// Harbor piers, boats and warehouses.
for(const b of [365,401,434]){rect(884,b,83,5,'#b9b49b');for(const a of [909,930,951]){rect(a,b-17,3,19,'#b9b49b');ellipse(a+7,b-9,3,8,'#faf6e8');}}
for(let i=0;i<4;i++)building(800+i*15,378,11,27,'#c7cbbb');
// South: oval arena, sports grounds, amphitheatre and botanical glasshouse.
ellipse(509,492,63,48,'#a5bba0');ellipse(509,489,58,44,'#d2d3bf');ellipse(509,489,49,35,'#b7a996');ellipse(509,489,39,27,'#829d77');rect(483,474,52,30,'#b6c798',1);line(p=>{p.rect(485,476,48,26);p.moveTo(509,476);p.lineTo(509,502)},'#eef0d9',1);
for(const a of [701,729]){rect(a,480,23,42,'#92aea0');line(p=>{p.rect(a+2,482,19,38);p.moveTo(a+2,501);p.lineTo(a+21,501)},'#e6edde',.8);}
for(let i=0;i<4;i++)line(p=>p.arc(786,539,12+i*7,Math.PI,Math.PI*2),'#c0b9a2',4);rect(774,537,24,7,'#b6b19b');
rect(478,303,48,25,'#97b5a4',4);for(let i=0;i<6;i++)rect(481+i*7,306,5,19,'#d5e4d2',0);
// Bridges and quays.
for(const [a,b]of [[257,162],[229,331],[218,462]]){line(p=>{p.moveTo(a-26,b);p.lineTo(a+26,b)},'#96a796',15);line(p=>{p.moveTo(a-28,b);p.lineTo(a+28,b)},'#faf5e4',10);}
// Recognizable permanent venues beneath the quest bubbles.
for(const v of venueList){const {x:a,y:b,type}=v;rect(a-34,b-24,68,53,'#e5e1cd',7);
 if(type==='theater'){ellipse(a,b,31,22,'#b4a3a4');ellipse(a,b-3,26,17,'#d3bec0');rect(a-18,b+10,36,10,'#f2dfc8');for(let i=0;i<5;i++)rect(a-15+i*7,b+10,2,10,'#b5999e');}
 else if(type==='cafe'){building(a,b,37,25,'#dbc4ab');for(let i=0;i<6;i++)rect(a-19+i*6,b+8,6,8,i%2?'#fff1d7':'#b97876',0);for(const dx of [-25,25]){ellipse(a+dx,b+13,5,5,'#e7d8b8');ellipse(a+dx,b+12,4,4,'#f8eed7');}}
 else if(type==='boutique'){building(a,b,48,26,'#d6bfc8');rect(a-19,b+9,38,6,'#a6839c');for(let j=0;j<4;j++)rect(a-17+j*10,b-7,6,11,'#ece5d6');}
 else{building(a,b,51,31,type==='radio'?'#b9c8bf':'#c3c6cd');rect(a-22,b-11,21,17,'#a4b1b5');rect(a+3,b-11,18,17,'#dbe0d9');if(type==='radio'||type==='tv'){line(p=>{p.moveTo(a+15,b);p.lineTo(a+15,b-32)},'#81958c',2);for(let r=6;r<17;r+=6)line(p=>p.arc(a+15,b-27,r,-.8,.8),'#82988b',1);ellipse(a+15,b-27,2,2,'#81958c');}if(type==='film'){rect(a-14,b-8,26,15,'#6f7f7d');for(let i=0;i<5;i++)rect(a-13+i*5,b-8,3,3,'#ececda',0);}}
 tree(a-31,b-20,4);tree(a+31,b+21,4);text(v.name,a,b+41,8,'#65715e');
}
// Landmark labels and finishing detail.
for(const [t,a,b]of [['STUDIO QUARTER',94,25],['RIVERSIDE',309,191],['MEDIA ROW',88,350],['GARDEN QUARTER',521,184],['OLD TOWN',736,398],['THE HEIGHTS',750,23]])text(t,a,b,8,'#91a082');
for(const [t,a,b]of [['Lake gardens',512,288],['Glasshouse',503,343],['Westhaven Arena',509,552],['Marina',937,470],['Sunset beach',935,228],['Open-air theatre',786,569]])text(t,a,b,10,'#7f917a',true);
for(let i=0;i<180;i++){let a=425+(i*47)%448,b=420+(i*29)%178;if(a>665&&b>548)tree(a,b,2+i%3);}
for(let i=0;i<30000;i++){x.fillStyle=i%2?'#66774b05':'#ffffff12';x.fillRect((i*73.31)%1000,(i*37.17)%600,.6,.6);}
text('N',973,28,9);line(p=>{p.moveTo(973,34);p.lineTo(973,57)},C.ink,1);shape(p=>{p.moveTo(973,32);p.lineTo(970,40);p.lineTo(976,40)},C.ink);
fs.writeFileSync('assets/ui/story-city.png',c.toBuffer('image/png'));
