// Pose-level description of the generated story moves. Angles are bone rotations in radians, frames are 60 fps.
// Prop ids written '@n' are the components added by this patch (see PROPS).
export const BONES={pelvis:[1654,15],torso:[1655,15],neck:[2044,15],head:[2048,15],
 aU:[3140,15],aF:[3817,15],aH:[3820,15],bU:[6076,15],bF:[6584,15],bH:[6754,15],
 aDraw:[3886,121],box:[3827,18],phone1:[3831,18],phone2:[3834,18],glass:['@0',18]};
// A champagne glass held in the front hand, hidden unless a move shows it.
export const PROPS=[
 {type:'Node',props:[[4,'Toast glass'],[5,3820],[13,34],[14,-5],[15,0.83],[16,2.3],[17,2.3],[18,0]]},
 {type:'Shape',props:[[4,'Glass bowl'],[5,'@0']]},
 {type:'Rectangle',props:[[5,'@1'],[13,0],[14,-27],[20,19],[21,32],[31,8]]},
 {type:'Fill',props:[[5,'@1']]},
 {type:'SolidColor',props:[[5,'@3'],[37,0xE6F4CF5E]]},
 {type:'Stroke',props:[[5,'@1'],[47,1.4]]},
 {type:'SolidColor',props:[[5,'@5'],[37,0xFFFFFFFF]]},
 {type:'Shape',props:[[4,'Glass stem'],[5,'@0']]},
 {type:'Rectangle',props:[[5,'@7'],[13,0],[14,0],[20,3],[21,22]]},
 {type:'Ellipse',props:[[5,'@7'],[13,0],[14,11],[20,16],[21,4]]},
 {type:'Fill',props:[[5,'@7']]},
 {type:'SolidColor',props:[[5,'@10'],[37,0xFFB8C4CF]]},
];
export const HIDDEN=[[0,18,0]];
const P={
 rest:{pelvis:-1.59,torso:-0.02,neck:0.05,aU:-2.82,aF:-0.25,aH:-0.19,bU:3.03,bF:-0.07,bH:0.21},
 aHip:{aU:-2.36,aF:-1.75,aH:-0.19}, bHip:{bU:2.44,bF:1.75,bH:0.21},
 bHipFlirty:{bU:3.58,bF:2.77,bH:-0.35},
 aHead:{aU:-2.52,aF:-1.59,aH:0.79,aDraw:3887},
 folded:{aU:-3.05,aF:-1.92,bU:3.05,bF:1.92},
 thinking:{aU:-3.67,aF:-2.44,aDraw:3888},
};
const pose=(...parts)=>Object.assign({},...parts.map(p=>typeof p==='string'?P[p]:p));
// Fashion poses for photo frames: each is struck by its segment's frame 14 and held for the flash.
const F1=pose('aHip','bHip',{torso:-0.06,neck:-0.1,pelvis:-1.62});
const F2=pose('aHead','bHipFlirty',{torso:0.04,neck:0.12,pelvis:-1.53});
const F3=pose('aHip',{bU:2.0,bF:-0.35,bH:-0.3,torso:0.08,neck:-0.16,pelvis:-1.64});
const F4=pose('thinking','bHip',{torso:-0.14,neck:-0.08,pelvis:-1.56,aDraw:3888});
export const MOVES=[
 {id:38,name:'One hand on hip',dur:60,keys:[[0,P.rest],[14,pose('aHip')],[60,{}]]},
 {id:39,name:'Hands on hips',dur:60,keys:[[0,P.rest],[14,pose('aHip','bHip')],[60,{}]]},
 {id:40,name:'Arms folded',dur:72,keys:[[0,P.rest],[16,pose('folded')],[72,{}]]},
 {id:41,name:'Thinking',dur:96,keys:[[0,P.rest],[18,pose('thinking',{neck:0.12})],[60,{neck:0.0}],[96,{}]]},
 {id:42,name:'Arms out',dur:96,keys:[[0,P.rest],[20,{aU:-1.35,aF:0.15,aH:0.1,bU:1.45,bF:-0.15,bH:-0.1,neck:-0.18,torso:-0.08}],[70,{aU:-1.2,bU:1.32,neck:-0.22}],[96,{}]]},
 {id:43,name:'Look at me',dur:96,keys:[[0,P.rest],[16,pose('bHipFlirty',{aU:-2.95,aF:-2.1,aH:0.6,neck:-0.12,torso:-0.1,aDraw:3887})],[40,{aF:-2.25}],[96,{}]]},
 {id:44,name:'Praise me',dur:96,keys:[[0,P.rest],[20,{aU:-0.35,aF:-0.2,bU:0.25,bF:0.2,neck:-0.3,torso:-0.12}],[50,{aU:-0.25,bU:0.15}],[96,{}]]},
 {id:45,name:'Stage bow',dur:132,keys:[[0,P.rest],[18,{aU:-2.95,aF:-1.75,aH:0.3,bU:2.9,bF:0.1,aDraw:3887}],[46,{torso:0.55,neck:0.3,pelvis:-1.49,bU:2.5}],[80,{}],[108,{torso:-0.02,neck:0.05,pelvis:-1.59,aU:-2.9,aF:-1.2,bU:3.0}],[132,P.rest]]},
 {id:46,name:'Selfie hold',dur:120,keys:[[0,pose('rest',{phone1:1,phone2:1})],[22,pose('bHipFlirty',{aU:-5.0,aF:0.45,aH:-1.5,neck:-0.1,torso:-0.04})],[62,{neck:-0.16,aH:-1.42}],[119,{phone1:1,phone2:1}],[120,{phone1:0,phone2:0}]]},
 {id:47,name:'Toast',dur:150,keys:[[0,pose('rest',{glass:1})],[18,{aU:-3.0,aF:-2.3,aH:-0.2,aDraw:3887}],[40,{aU:-4.3,aF:-1.2,aH:0.0,neck:-0.12}],[48,{aH:0.15}],[56,{aH:0.0}],[80,{}],[100,{aU:-4.06,aF:-1.63,aH:0.5,neck:-0.2}],[118,{}],[140,{aU:-3.0,aF:-2.3,aH:-0.2,neck:0.05}],[149,{glass:1}],[150,{glass:0}]]},
 {id:48,name:'Fashion poses',dur:240,keys:[[0,P.rest],[14,F1],[46,{}],[60,F2],[106,{}],[120,F3],[166,{}],[180,F4],[226,{}],[240,{}]]},
];
// Seconds into each move where the pose is fully struck, for photo frames that freeze on it.
export const HOLDS={38:[0.3],39:[0.3],40:[0.4],41:[0.4],42:[0.4],43:[0.4],44:[0.4],45:[0.9],46:[0.5],47:[0.75],48:[0.4,1.4,2.4,3.4]};
