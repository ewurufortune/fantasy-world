// Cover the viewport and clamp the camera so no empty canvas is exposed.
export function sceneCamera(width,height,focusX=960,focusY=540,screenX=.5,zoom=1){
 const scale=Math.max(width/1920,height/1080)*zoom;
 const x=1920*scale<width?(width-1920*scale)/2:Math.max(width-1920*scale,Math.min(0,width*screenX-focusX*scale));
 const y=1080*scale<height?(height-1080*scale)/2:Math.max(height-1080*scale,Math.min(0,height/2-focusY*scale));
 return {scale,x,y};
}

// Leave conversational space toward the other person; retain scene geography.
export function conversationScreenX(speakerX,listenerX,facingLeft=false){
 if(listenerX===undefined||listenerX===speakerX)return facingLeft?.75:.25;
 return listenerX>speakerX?.25:.75;
}

// Frame the visible bodies, not the large transparent Rive artboard margins.
// Reserve the lower part of a phone screen for dialogue and response buttons.
export function standingGroupCamera(width,height,seats,zoom=1){
 if(!width||!height||!seats.length)return sceneCamera(width,height);
 const left=Math.min(...seats.map(s=>s.x+190*s.size));
 const right=Math.max(...seats.map(s=>s.x+602*s.size));
 const top=Math.min(...seats.map(s=>s.y+300*s.size));
 const bottom=Math.max(...seats.map(s=>s.y+1238*s.size));
 const portrait=height>width;
 const frameTop=portrait?150:70;
 const frameBottom=height-(portrait?230:100);
 const scale=Math.min(Math.max(width/1920,height/1080)*.95,
  Math.max(1,width-40)/(right-left),Math.max(1,frameBottom-frameTop)/(bottom-top))*zoom;
 return {scale,x:width/2-(left+right)/2*scale,
  y:(frameTop+frameBottom)/2-(top+bottom)/2*scale};
}

// Cinematic transforms sit above the existing room scale. Compensate for React
// Native's center-origin scaling, so the target and speech tail stay aligned.
export function cinematicFraming(width,height,scale,base,seat,seats,shot='dialogue'){
 if(!width||!height||!scale||shot==='dialogue')return {...base,factor:1};
 const worldW=1920*scale,worldH=1080*scale;
 const head=s=>({x:(s.x+(s.flip?350:442)*s.size)*scale,y:(s.y+390*s.size)*scale});
 const people=shot==='wide'?seats:shot==='two'?seats.slice(0,2):[seat];
 const heads=people.map(head),x=heads.reduce((n,p)=>n+p.x,0)/heads.length,y=heads.reduce((n,p)=>n+p.y,0)/heads.length;
 const factor=shot==='close'?2.2:shot==='two'?1.08:Math.max(.82,width/worldW,height/worldH);
 const clamp=(value,viewport,world)=>world<viewport?(viewport-world)/2:Math.max(viewport-world,Math.min(0,value));
 const offsetX=clamp(width*.5-x*factor,width,worldW*factor),offsetY=clamp(height*.34-y*factor,height,worldH*factor);
 return {factor,x:offsetX+(factor-1)*worldW/2,y:offsetY+(factor-1)*worldH/2};
}
export function cinematicHeadPosition(headX,scale,x,factor,width){
 return (headX*scale*factor+x-(factor-1)*1920*scale/2)/width;
}
