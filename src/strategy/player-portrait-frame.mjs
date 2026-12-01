// Match circle-portraits.html: a 365×450 bust crop at (445,35)
// in its 1200×1250 Rive viewport. Player snapshots use 484×770,
// with the same contain layout and vertically centered letterboxing.
export function playerPortraitFrame(width,height){
 const scale=Math.min(width/365,height/450);
 const snapshotScale=484/1200;
 const letterbox=(770-1250*snapshotScale)/2;
 return {frameWidth:365*scale,frameHeight:450*scale,imageWidth:1200*scale,imageHeight:770/snapshotScale*scale,left:-445*scale,top:-(35+letterbox/snapshotScale)*scale};
}
