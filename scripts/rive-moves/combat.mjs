// The second batch of generated story moves: fighting and the revolver (story actions 49 to 54).
// Layer 1 of the Rive export has Jab, Overhand, Head Hit and Body Hit on state machine triggers, and empty
// placeholders for the revolver. The game plays story actions, so these are rebuilt as story moves from the same
// bone values, with a revolver and a muzzle flash in the rear hand.
// Angles are bone rotations in radians, frames are 60 fps. Prop ids written '@n' are this batch's components.
export const COMBAT_BONES={gun:['@0',18],flash:['@7',18]};
export const COMBAT_PROPS=[
 {type:'Node',props:[[4,'Revolver'],[5,6754],[13,22],[14,2],[15,0],[16,3],[17,3],[18,0]]},
 {type:'Shape',props:[[4,'Revolver body'],[5,'@0']]},
 {type:'Rectangle',props:[[5,'@1'],[13,16],[14,-3],[20,24],[21,5],[31,1]]},
 {type:'Rectangle',props:[[5,'@1'],[13,2],[14,-1],[20,12],[21,10],[31,3]]},
 {type:'Rectangle',props:[[5,'@1'],[13,-4],[14,8],[15,0.35],[20,7],[21,15],[31,2]]},
 {type:'Fill',props:[[5,'@1']]},
 {type:'SolidColor',props:[[5,'@5'],[37,0xFF2A2C33]]},
 {type:'Node',props:[[4,'Muzzle flash'],[5,'@0'],[18,0]]},
 {type:'Shape',props:[[4,'Muzzle flash shape'],[5,'@7']]},
 {type:'Ellipse',props:[[5,'@8'],[13,36],[14,-3],[20,16],[21,10]]},
 {type:'Fill',props:[[5,'@8']]},
 {type:'SolidColor',props:[[5,'@10'],[37,0xFFFFC53D]]},
];
export const COMBAT_HIDDEN=[[0,18,0],[7,18,0]];
const rest={pelvis:-1.59,torso:-0.02,neck:0.05,aU:-2.82,aF:-0.25,aH:-0.19,bU:3.03,bF:-0.07,bH:0.21};
const guard={aU:-2.45,aF:-2.2,aH:0.1,bU:2.62,bF:1.4,bH:0.21,torso:-0.05,neck:0.02};
const aim={bU:1.57,bF:0.0,bH:0.0,aU:-2.7,aF:-0.6,torso:-0.06,neck:-0.04};
const kick={bU:1.47,bF:-0.15,bH:-0.25,neck:-0.08};
export const COMBAT_MOVES=[
 {id:49,name:'Jab',dur:36,keys:[[0,rest],[7,guard],[13,{bU:1.57,bF:0.0,torso:-0.12,pelvis:-1.62}],[20,{bU:2.62,bF:1.4,torso:-0.05,pelvis:-1.59}],[36,rest]]},
 {id:50,name:'Overhand',dur:48,keys:[[0,rest],[7,guard],[16,{bU:0.7,bF:1.57,torso:0.04}],[24,{bU:1.83,bF:0.0,torso:-0.16,pelvis:-1.64}],[32,{bU:2.62,bF:1.4,torso:-0.05,pelvis:-1.59}],[48,rest]]},
 {id:51,name:'Head hit',dur:42,keys:[[0,rest],[5,{neck:-0.4,torso:0.1,pelvis:-1.53,aU:-2.5,aF:-1.0,bU:2.8,bF:0.6}],[16,{neck:0.14,torso:0.04}],[42,rest]]},
 {id:52,name:'Body hit',dur:42,keys:[[0,rest],[6,{torso:0.26,neck:0.22,pelvis:-1.55,aU:-2.4,aF:-1.4,bU:2.7,bF:1.2}],[16,{torso:0.16,neck:0.12}],[42,rest]]},
 {id:53,name:'Aim revolver',dur:90,keys:[[0,{...rest,gun:1}],[14,aim],[89,{gun:1}],[90,{gun:0}]]},
 {id:54,name:'Shoot revolver',dur:120,keys:[[0,{...rest,gun:1,flash:0}],[14,aim],[30,{flash:0}],[31,{...kick,flash:1}],[34,{flash:0}],[40,aim],[60,{flash:0}],[61,{...kick,flash:1}],[64,{flash:0}],[70,aim],[119,{gun:1}],[120,{gun:0}]]},
];
export const COMBAT_HOLDS={49:[0.22],50:[0.4],51:[0.1],52:[0.12],53:[0.5],54:[0.52,1.02]};
