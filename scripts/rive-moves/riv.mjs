import fs from 'node:fs';
const defs=JSON.parse(fs.readFileSync(new URL('./defs.json',import.meta.url)));
export function parse(buf){
  let p=0;const vu=()=>{let r=0,s=1,b;do{b=buf[p++];r+=(b&127)*s;s*=128;}while(b&128);return r;};
  if(buf.toString('latin1',0,4)!=='RIVE')throw Error('not riv');p=4;
  const major=vu(),minor=vu(),fileId=vu();
  const keys=[];for(let k;(k=vu())!==0;)keys.push(k);
  const ft={};let cur=0,bit=8;
  for(const k of keys){if(bit===8){cur=buf.readUInt32LE(p);p+=4;bit=0;}ft[k]=(cur>>bit)&3;bit+=2;}
  const headerEnd=p;const objects=[];
  while(p<buf.length){
    const start=p;const type=vu();const props=[];
    for(;;){const ks=p;const key=vu();if(key===0)break;
      let t=ft[key];
      if(t===undefined){const d=defs.props[key];const m={CoreUintType:0,CoreIdType:0,CoreBoolType:0,CoreIntType:0,CoreStringType:1,CoreBytesType:1,CoreDoubleType:2,CoreColorType:3};t=d?m[d.type]:undefined;if(t===undefined)throw Error(`unknown prop ${key} at ${ks} type ${type}`);}
      let v;if(t===0)v=vu();else if(t===1){const n=vu();v={off:p,len:n};p+=n;}else if(t===2){v=buf.readFloatLE(p);p+=4;}else{v=buf.readUInt32LE(p);p+=4;}
      props.push({key,t,v,start:ks,end:p});
    }
    objects.push({type,start,end:p,props});
  }
  return {major,minor,fileId,keys,ft,headerEnd,objects};
}
export const tname=t=>defs.types[t]?.name??('T'+t);
export const pname=k=>defs.props[k]?.name??('P'+k);
export function str(buf,v){return buf.toString('utf8',v.off,v.off+v.len);}
export function describe(buf,o){return tname(o.type)+' '+o.props.map(q=>pname(q.key)+'='+(q.t===1?(q.v.len<80?JSON.stringify(str(buf,q.v)):`<${q.v.len}b>`):q.t===2?+q.v.toFixed(4):q.v)).join(' ');}
