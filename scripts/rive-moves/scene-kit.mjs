// Tools for the scene moves (scene.mjs): curves, the channels a pose can set, and the solver that turns a pose with
// IK targets (planted feet, a hand at the mouth) into bone rotations. A move is a function of the frame (60 fps) that
// returns a pose; apply-scene.mjs samples it every couple of frames into linear keyframes.
export const TAU=Math.PI*2;
// Bone channels: [component id, property key]. 15 rotation, 90/91 root bone x/y, 18 opacity, 121 draw target.
export const CH={pelvis:[1654,15],pelX:[1654,90],pelY:[1654,91],torso:[1655,15],neck:[2044,15],head:[2048,15],
  aU:[3140,15],aF:[3817,15],aH:[3820,15],bU:[6076,15],bF:[6584,15],bH:[6754,15],
  tA:[29,15],sA:[368,15],fA:[725,15],legAx:[29,90],legAy:[29,91],
  tB:[841,15],sB:[1180,15],fB:[1537,15],legBx:[841,90],legBy:[841,91],
  aDraw:[3886,121],bDrawU:[6829,121],bDrawF:[6814,121],bDrawH:[6785,121],phone1:[3831,18],phone2:[3834,18]};
// Channels that switch instead of easing.
export const STEPPED=new Set(['aDraw','phone1','phone2']);
// Mouth pictures (lips + inner), as Story - Laugh Chuckle switches them; apply-scene.mjs reads the full list from it.
// Face groups (opacity). The animated mouth pictures live in 2066/2082; Reset shows the resting mouth (2215/2231)
// instead, as Talking and Laugh switch them. The expression groups change the brows: neutral (Reset), happy (Laugh),
// intense (Angry Accusation).
export const FACE={mouthOn:{2066:1,2082:1,2215:0,2231:0},mouthOff:{2066:0,2082:0,2215:1,2231:1},
  expression:{neutral:2354,happy:2350,intense:2352}};
export const MOUTHS={closed:[2067,2210],chew:[2080,2093],grin:[2074,2147],open:[2183,2070],wide:[2073,2156],small:[2192,2069]};
// The front arm draws in front of the body with this draw target; 0 puts it back.
export const FRONT=3887;
// The far arm in front of the body (upper arm, forearm, hand), as Applause sets it; Reset puts it behind.
export const B_FRONT={bDrawU:6833,bDrawF:6815,bDrawH:6788},B_BACK={bDrawU:6831,bDrawF:6816,bDrawH:6789};

export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
// Sine of `cycles` whole turns over a loop of `dur` frames, so it always meets itself at the loop point.
export const wave=(f,dur,cycles=1,phase=0)=>Math.sin(TAU*(cycles*f/dur+phase));
// Smooth curve through [[frame,value],...] (Catmull-Rom, flat at the ends). With `loop` frames it wraps around.
export function curve(keys,loop=0){
  const n=keys.length;
  const at=j=>{if(!loop)return keys[Math.max(0,Math.min(n-1,j))];const w=Math.floor(j/n),k=keys[((j%n)+n)%n];return [k[0]+w*loop,k[1]];};
  return f=>{
    if(loop)f=((f%loop)+loop)%loop;
    else if(f<=keys[0][0])return keys[0][1];else if(f>=keys[n-1][0])return keys[n-1][1];
    let i=-1;for(let j=0;j<n;j++)if(keys[j][0]<=f)i=j;
    const p0=at(i-1),p1=at(i),p2=at(i+1),p3=at(i+2);
    const h=p2[0]-p1[0],t=(f-p1[0])/h;
    const m1=loop||i>0?(p2[1]-p0[1])/(p2[0]-p0[0])*h:0;
    const m2=loop||i+2<n?(p3[1]-p1[1])/(p3[0]-p1[0])*h:0;
    const t2=t*t,t3=t2*t;
    return (2*t3-3*t2+1)*p1[1]+(t3-2*t2+t)*m1+(-2*t3+3*t2)*p2[1]+(t3-t2)*m2;};
}
// Deterministic shake that loops: a sum of whole-cycle sines.
export const shake=(f,dur,seed=0)=>(wave(f,dur,Math.round(dur/7),seed*0.37)*0.5+wave(f,dur,Math.round(dur/11),0.21+seed*0.53)*0.33+wave(f,dur,Math.round(dur/5),0.6+seed*0.17)*0.17);

// Turns a pose into channel values. Pose fields beyond CH:
//   drop / hipX: lower or shift the hips (artboard units); the legs bend to keep the feet where `feet` puts them.
//   feet: {a:[dx,dy], b:[dx,dy]} offsets of each ankle from where it stands at rest. footA/footB: extra foot tilt.
//   wristA / wristB: [x,y] artboard target for the end of the forearm, with bendA / bendB for the elbow side and
//   handA / handB the hand's world angle.
//   mouth: a MOUTHS name.
export function solver(R,rest,mouthIds){
  const restAnkle={a:R.tip(368),b:R.tip(1180)};
  const footAngle={a:R.angle(R.world(725)),b:R.angle(R.world(1537))};
  const hipScaleX=R.world(R.node(29).parent)[0];
  return function solve(pose){
    const out={};for(const k of Object.keys(CH))if(k in pose)out[k]=pose[k];
    const drop=pose.drop??0,hipX=pose.hipX??0;
    if(pose.drop!==undefined||pose.hipX!==undefined||pose.feet){
      out.pelY=(pose.pelY??rest.pelY)+drop;out.pelX=(pose.pelX??rest.pelX)+hipX;
      out.legAy=rest.legAy+drop;out.legBy=rest.legBy+drop;out.legAx=rest.legAx+hipX/hipScaleX;out.legBx=rest.legBx+hipX/hipScaleX;
      const ov={29:{x:out.legAx,y:out.legAy},841:{x:out.legBx,y:out.legBy}};
      for(const [s,up,lo,ft,tk,sk,fk] of [['a',29,368,725,'tA','sA','fA'],['b',841,1180,1537,'tB','sB','fB']]){
        if(pose[tk]!==undefined)continue;// this leg is posed by hand (a kick)
        const off=pose.feet?.[s]??[0,0];
        const [u,l]=R.twoBone(up,lo,[restAnkle[s][0]+off[0],restAnkle[s][1]+off[1]],1,ov,[rest[tk],rest[sk]]);
        out[tk]=u;out[sk]=l;ov[up]={...ov[up],rot:u};ov[lo]={rot:l};
        out[fk]=R.near(footAngle[s]+(pose['foot'+s.toUpperCase()]??0)-R.angle(R.world(lo,ov)),rest[fk]);}
    }
    if(pose.wristA||pose.wristB){
      const ov={1654:{rot:out.pelvis??rest.pelvis,x:out.pelX??rest.pelX,y:out.pelY??rest.pelY},1655:{rot:out.torso??rest.torso}};
      for(const [s,up,lo,hd,uk,fk,hk] of [['A',3140,3817,3820,'aU','aF','aH'],['B',6076,6584,6754,'bU','bF','bH']]){
        const w=pose['wrist'+s];if(!w)continue;
        const [u,l]=R.twoBone(up,lo,w,pose['bend'+s]??1,ov,[pose[uk+'Ref']??rest[uk],pose[fk+'Ref']??rest[fk]]);
        out[uk]=u;out[fk]=l;ov[up]={rot:u};ov[lo]={rot:l};
        if(pose['hand'+s]!==undefined)out[hk]=R.near(pose['hand'+s]-R.angle(R.world(lo,ov)),rest[hk]);}
    }
    if(pose.mouth){const show=new Set(MOUTHS[pose.mouth]);for(const id of mouthIds)out['m'+id]=show.has(id)?1:0;
      for(const [id,v] of Object.entries(pose.mouth==='closed'?FACE.mouthOff:FACE.mouthOn))out['m'+id]=v;}
    if(pose.face)for(const [name,id] of Object.entries(FACE.expression))out['m'+id]=name===pose.face?1:0;
    for(const k of Object.keys(pose))if(k.startsWith('@'))out[k]=pose[k];// this batch's props
    return out;};
}
