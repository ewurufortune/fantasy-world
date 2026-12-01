// Paints the producer-screen art in assets/producing. Run from this folder: node control-room.js && node ../imprint-art/render.cjs control-room.jpg 1200 860 control-room.svg
// (see each file for its size). It shares the grain, gold and vignette of the own-label art (scripts/imprint-art).
module.exports=require('../imprint-art/common.js');
module.exports.rnd=seed=>{let s=seed;return()=>((s=(s*16807)%2147483647)/2147483647);};
