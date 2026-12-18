// Tools for the scene moves (scene.mjs): curves, the channels a pose can set, and the solver that turns a pose with
// IK targets (planted feet, a hand at the mouth) into bone rotations. A move is a function of the frame (60 fps) that
// returns a pose; apply-scene.mjs samples it every couple of frames into linear keyframes.
export const TAU=Math.PI*2;
// Bone channels: [component id, property key]. 15 rotation, 90/91 root bone x/y, 18 opacity, 121 draw target.
export const CH={pelvis:[1724,15],pelX:[1724,90],pelY:[1724,91],torso:[1734,15],neck:[2255,15],head:[2260,15],
  aU:[3358,15],aF:[4040,15],aH:[4046,15],bU:[6721,15],bF:[7235,15],bH:[7407,15],
  tA:[33,15],sA:[375,15],fA:[737,15],legAx:[33,90],legAy:[33,91],
  tB:[878,15],sB:[1220,15],fB:[1582,15],legBx:[878,90],legBy:[878,91],
  aDraw:[4404,121],bDrawU:[7485,121],bDrawF:[7469,121],bDrawH:[7438,121],phone1:[4149,18],phone2:[4152,18]};
// Channels that switch instead of easing.
export const STEPPED=new Set(['aDraw','phone1','phone2']);
// Mouth pictures (lips + inner), as Story - Laugh Chuckle switches them; apply-scene.mjs reads the full list from it.
// Face groups (opacity). The animated mouth pictures live in 2278/2294; Reset shows the resting mouth (2427/2443)
// instead, as Talking and Laugh switch them. The expression groups change the brows: neutral (Reset), happy (Laugh),
// intense (Angry Accusation).
export const FACE={mouthOn:{2278:1,2294:1,2427:0,2443:0},mouthOff:{2278:0,2294:0,2427:1,2443:1},
  expression:{neutral:2566,happy:2562,intense:2564}};
export const MOUTHS={closed:[2279,2422],chew:[2292,2305],grin:[2286,2359],open:[2395,2282],wide:[2285,2368],small:[2404,2281]};
// The front arm draws in front of the body with this draw target; 0 puts it back.
export const FRONT=4405;
// The far arm in front of the body (upper arm, forearm, hand), as Applause sets it; Reset puts it behind.
export const B_FRONT={bDrawU:7489,bDrawF:7470,bDrawH:7441},B_BACK={bDrawU:7487,bDrawF:7471,bDrawH:7442};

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
// How much of a pose's `head` turn reaches the eyes.
export const EYE_TRAVEL=0.15;
export function solver(R,rest,mouthIds){
  const restAnkle={a:R.tip(375),b:R.tip(1220)};
  const footAngle={a:R.angle(R.world(737)),b:R.angle(R.world(1582))};
  const hipScaleX=R.world(R.node(33).parent)[0];
  return function solve(pose){
    const out={};for(const k of Object.keys(CH))if(k in pose)out[k]=pose[k];
    // `head` (2260) is the root bone of the eyes, which are clipped to the whites: turning it slides the pupils, and
    // much past rest they roll up, cross or drift out of the eye (Fortune, December 2026). The hand-made moves never
    // turn it, so a generated one keeps it to a glance.
    if('head' in out)out.head=rest.head+(out.head-rest.head)*EYE_TRAVEL;
    const drop=pose.drop??0,hipX=pose.hipX??0;
    if(pose.drop!==undefined||pose.hipX!==undefined||pose.feet){
      out.pelY=(pose.pelY??rest.pelY)+drop;out.pelX=(pose.pelX??rest.pelX)+hipX;
      out.legAy=rest.legAy+drop;out.legBy=rest.legBy+drop;out.legAx=rest.legAx+hipX/hipScaleX;out.legBx=rest.legBx+hipX/hipScaleX;
      const ov={33:{x:out.legAx,y:out.legAy},878:{x:out.legBx,y:out.legBy}};
      for(const [s,up,lo,ft,tk,sk,fk] of [['a',33,375,737,'tA','sA','fA'],['b',878,1220,1582,'tB','sB','fB']]){
        if(pose[tk]!==undefined)continue;// this leg is posed by hand (a kick)
        const off=pose.feet?.[s]??[0,0];
        const [u,l]=R.twoBone(up,lo,[restAnkle[s][0]+off[0],restAnkle[s][1]+off[1]],1,ov,[rest[tk],rest[sk]]);
        out[tk]=u;out[sk]=l;ov[up]={...ov[up],rot:u};ov[lo]={rot:l};
        out[fk]=R.near(footAngle[s]+(pose['foot'+s.toUpperCase()]??0)-R.angle(R.world(lo,ov)),rest[fk]);}
    }
    if(pose.wristA||pose.wristB){
      const ov={1724:{rot:out.pelvis??rest.pelvis,x:out.pelX??rest.pelX,y:out.pelY??rest.pelY},1734:{rot:out.torso??rest.torso}};
      for(const [s,up,lo,hd,uk,fk,hk] of [['A',3358,4040,4046,'aU','aF','aH'],['B',6721,7235,7407,'bU','bF','bH']]){
        const w=pose['wrist'+s];if(!w)continue;
        const [u,l]=R.twoBone(up,lo,w,pose['bend'+s]??1,ov,[pose[uk+'Ref']??rest[uk],pose[fk+'Ref']??rest[fk]]);
        out[uk]=u;out[fk]=l;ov[up]={rot:u};ov[lo]={rot:l};
        if(pose['hand'+s]!==undefined)out[hk]=R.near(pose['hand'+s]-R.angle(R.world(lo,ov)),rest[hk]);
        // Or how far the hand turns at the wrist from the way it hangs at rest, whatever the arm does (a sword move:
        // the blade then follows the arm, and the wrist never bends further than a real one).
        else if(pose['wrist'+s+'Bend']!==undefined)out[hk]=rest[hk]+pose['wrist'+s+'Bend'];}
    }
    if(pose.mouth){const show=new Set(MOUTHS[pose.mouth]);for(const id of mouthIds)out['m'+id]=show.has(id)?1:0;
      for(const [id,v] of Object.entries(pose.mouth==='closed'?FACE.mouthOff:FACE.mouthOn))out['m'+id]=v;}
    if(pose.face)for(const [name,id] of Object.entries(FACE.expression))out['m'+id]=name===pose.face?1:0;
    for(const k of Object.keys(pose))if(k.startsWith('@'))out[k]=pose[k];// this batch's props
    return out;};
}
