// Forward and inverse kinematics for the Main artboard's bones, read from the .riv itself, so scene moves can place a
// hand at the mouth or keep the feet planted while the knees bend. Angles are radians, positions artboard units.
import {tname} from './riv.mjs';

export function rig(F){
  const {r,P}=F;
  const node=id=>{const o=r.objects[F.comp[id]];const t=tname(o.type);const g=k=>P(o,k);
    return {id,t,parent:g(5),x:t==='RootBone'?(g(90)??0):(g(13)??0),y:t==='RootBone'?(g(91)??0):(g(14)??0),
      rot:g(15)??0,sx:g(16)??1,sy:g(17)??1,len:g(89)??0};};
  const cache=new Map();const N=id=>{if(!cache.has(id))cache.set(id,node(id));return cache.get(id);};
  const mul=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
  // ov: {id:{rot,x,y}} overrides of the rest values.
  function world(id,ov={}){
    if(!id)return [1,0,0,1,0,0];
    const n=N(id),o=ov[id]||{},pn=n.parent?N(n.parent):null;
    let x=o.x??n.x,y=o.y??n.y;if(n.t==='Bone'&&pn&&/Bone/.test(pn.t)){x=pn.len;y=0;}
    const rot=o.rot??n.rot,c=Math.cos(rot),s=Math.sin(rot);
    return mul(world(n.parent,ov),[c*n.sx,s*n.sx,-s*n.sy,c*n.sy,x,y]);}
  const angle=m=>Math.atan2(m[1],m[0]);
  const inv=m=>{const d=m[0]*m[3]-m[1]*m[2];return [m[3]/d,-m[1]/d,-m[2]/d,m[0]/d,(m[2]*m[5]-m[3]*m[4])/d,(m[1]*m[4]-m[0]*m[5])/d];};
  const apply=(m,[x,y])=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
  const base=(id,ov)=>{const m=world(id,ov);return [m[4],m[5]];};
  const tip=(id,ov)=>apply(world(id,ov),[N(id).len,0]);
  // Unwrap a to the nearest equivalent of ref, so keyframes never spin the long way round.
  const near=(a,ref)=>a+2*Math.PI*Math.round((ref-a)/(2*Math.PI));

  // Two-bone IK in the parent's local space (parent may scale x and y unevenly, like the legs' hip node).
  // bend +1 or -1 picks which side the middle joint goes. Returns local rotations for [upper, lower].
  function twoBone(upper,lower,target,bend,ov,refs){
    const n=N(upper),pm=world(n.parent,ov),pi=inv(pm);
    const root=[ov[upper]?.x??n.x,ov[upper]?.y??n.y];
    const t=apply(pi,target);const dx=t[0]-root[0],dy=t[1]-root[1];
    const L1=n.len*n.sx,L2=N(lower).len*N(lower).sx;
    const D=Math.min(Math.hypot(dx,dy),(L1+L2)*0.9999);
    const a=Math.atan2(dy,dx),c=Math.max(-1,Math.min(1,(L1*L1+D*D-L2*L2)/(2*L1*D)));
    const u=a-bend*Math.acos(c);
    const kx=root[0]+L1*Math.cos(u),ky=root[1]+L1*Math.sin(u);
    const lw=Math.atan2(root[1]+D*Math.sin(a)-ky,root[0]+D*Math.cos(a)-kx);
    return [near(u,refs?.[0]??n.rot),near(lw-u,refs?.[1]??N(lower).rot)];}
  return {node:N,world,base,tip,angle,apply,inv,twoBone,near};
}
