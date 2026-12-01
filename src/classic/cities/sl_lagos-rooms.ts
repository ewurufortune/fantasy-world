// Lagos's rooms for Streamer Life, written by scripts/blender-lagos/emit.py from scripts/blender-lagos/rooms.py's
// renders. Each room's layers (props first, then the floor and the wall), its two seats and its three lines.
import type {SceneAsset} from '../../location-assets';
import type {LocationLayout} from '../../location-layouts';

export const ROOMS:Record<string,SceneAsset[]>={
 'sl-lagos-loft':[{name:"Podcast table",x:0,y:505,width:580,height:535,source:require("../../../assets/scene/locations/sl-lagos-loft/layer-0.webp")},{name:"Ring light",x:1535,y:230,width:385,height:785,source:require("../../../assets/scene/locations/sl-lagos-loft/layer-1.webp")},{name:"Floor",x:0,y:743,width:1920,height:337,source:require("../../../assets/scene/locations/sl-lagos-loft/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:743,source:require("../../../assets/scene/locations/sl-lagos-loft/layer-3.webp")}],
 'sl-lagos-balogun':[{name:"Lace table",x:0,y:355,width:525,height:440,source:require("../../../assets/scene/locations/sl-lagos-balogun/layer-0.webp")},{name:"Cooler and chairs",x:1335,y:465,width:560,height:315,source:require("../../../assets/scene/locations/sl-lagos-balogun/layer-1.webp")},{name:"Floor",x:0,y:700,width:1920,height:380,source:require("../../../assets/scene/locations/sl-lagos-balogun/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:700,source:require("../../../assets/scene/locations/sl-lagos-balogun/layer-3.webp")}],
 'sl-lagos-freedom':[{name:"Bench",x:0,y:525,width:575,height:275,source:require("../../../assets/scene/locations/sl-lagos-freedom/layer-0.webp")},{name:"Talking drums",x:1495,y:555,width:425,height:240,source:require("../../../assets/scene/locations/sl-lagos-freedom/layer-1.webp")},{name:"Floor",x:0,y:689,width:1920,height:391,source:require("../../../assets/scene/locations/sl-lagos-freedom/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:689,source:require("../../../assets/scene/locations/sl-lagos-freedom/layer-3.webp")}],
 'sl-lagos-onikan':[{name:"Goal",x:0,y:275,width:680,height:465,source:require("../../../assets/scene/locations/sl-lagos-onikan/layer-0.webp")},{name:"Ball bag",x:1450,y:575,width:470,height:225,source:require("../../../assets/scene/locations/sl-lagos-onikan/layer-1.webp")},{name:"Floor",x:0,y:664,width:1920,height:416,source:require("../../../assets/scene/locations/sl-lagos-onikan/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:664,source:require("../../../assets/scene/locations/sl-lagos-onikan/layer-3.webp")}],
 'sl-lagos-cms':[{name:"Shelter bench",x:0,y:550,width:615,height:215,source:require("../../../assets/scene/locations/sl-lagos-cms/layer-0.webp")},{name:"Hawker table",x:1250,y:95,width:670,height:690,source:require("../../../assets/scene/locations/sl-lagos-cms/layer-1.webp")},{name:"Floor",x:0,y:673,width:1920,height:407,source:require("../../../assets/scene/locations/sl-lagos-cms/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:673,source:require("../../../assets/scene/locations/sl-lagos-cms/layer-3.webp")}],
 'sl-lagos-house':[{name:"Sofa",x:0,y:560,width:600,height:355,source:require("../../../assets/scene/locations/sl-lagos-house/layer-0.webp")},{name:"Stream desk",x:1425,y:360,width:495,height:625,source:require("../../../assets/scene/locations/sl-lagos-house/layer-1.webp")},{name:"Floor",x:0,y:720,width:1920,height:360,source:require("../../../assets/scene/locations/sl-lagos-house/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:720,source:require("../../../assets/scene/locations/sl-lagos-house/layer-3.webp")}],
 'sl-lagos-bridge':[{name:"Lamp post",x:250,y:0,width:255,height:760,source:require("../../../assets/scene/locations/sl-lagos-bridge/layer-0.webp")},{name:"Bicycle",x:1440,y:515,width:480,height:255,source:require("../../../assets/scene/locations/sl-lagos-bridge/layer-1.webp")},{name:"Floor",x:0,y:689,width:1920,height:391,source:require("../../../assets/scene/locations/sl-lagos-bridge/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:689,source:require("../../../assets/scene/locations/sl-lagos-bridge/layer-3.webp")}],
 'sl-lagos-civic':[{name:"Step and repeat",x:60,y:225,width:495,height:500,source:require("../../../assets/scene/locations/sl-lagos-civic/layer-0.webp")},{name:"Cocktail table",x:1585,y:455,width:190,height:265,source:require("../../../assets/scene/locations/sl-lagos-civic/layer-1.webp")},{name:"Floor",x:0,y:707,width:1920,height:373,source:require("../../../assets/scene/locations/sl-lagos-civic/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:707,source:require("../../../assets/scene/locations/sl-lagos-civic/layer-3.webp")}],
 'sl-lagos-quilox':[{name:"VIP banquette",x:0,y:420,width:560,height:630,source:require("../../../assets/scene/locations/sl-lagos-quilox/layer-0.webp")},{name:"DJ booth",x:1395,y:415,width:525,height:560,source:require("../../../assets/scene/locations/sl-lagos-quilox/layer-1.webp")},{name:"Floor",x:0,y:713,width:1920,height:367,source:require("../../../assets/scene/locations/sl-lagos-quilox/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:713,source:require("../../../assets/scene/locations/sl-lagos-quilox/layer-3.webp")}],
 'sl-lagos-eko':[{name:"Speaker stack",x:0,y:220,width:465,height:675,source:require("../../../assets/scene/locations/sl-lagos-eko/layer-0.webp")},{name:"Barrier and camera",x:1255,y:340,width:665,height:520,source:require("../../../assets/scene/locations/sl-lagos-eko/layer-1.webp")},{name:"Floor",x:0,y:644,width:1920,height:436,source:require("../../../assets/scene/locations/sl-lagos-eko/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:644,source:require("../../../assets/scene/locations/sl-lagos-eko/layer-3.webp")}],
 'sl-lagos-beach':[{name:"Lounger",x:0,y:135,width:800,height:655,source:require("../../../assets/scene/locations/sl-lagos-beach/layer-0.webp")},{name:"Cooler and coconuts",x:1565,y:605,width:270,height:175,source:require("../../../assets/scene/locations/sl-lagos-beach/layer-1.webp")},{name:"Floor",x:0,y:689,width:1920,height:391,source:require("../../../assets/scene/locations/sl-lagos-beach/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:689,source:require("../../../assets/scene/locations/sl-lagos-beach/layer-3.webp")}],
 'sl-lagos-atlantic':[{name:"Bench",x:10,y:630,width:590,height:145,source:require("../../../assets/scene/locations/sl-lagos-atlantic/layer-0.webp")},{name:"Camera slider",x:1480,y:460,width:395,height:310,source:require("../../../assets/scene/locations/sl-lagos-atlantic/layer-1.webp")},{name:"Floor",x:0,y:673,width:1920,height:407,source:require("../../../assets/scene/locations/sl-lagos-atlantic/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:673,source:require("../../../assets/scene/locations/sl-lagos-atlantic/layer-3.webp")}],
 'sl-lagos-admiralty':[{name:"Suya grill",x:60,y:490,width:470,height:320,source:require("../../../assets/scene/locations/sl-lagos-admiralty/layer-0.webp")},{name:"Table and chairs",x:1405,y:525,width:485,height:255,source:require("../../../assets/scene/locations/sl-lagos-admiralty/layer-1.webp")},{name:"Floor",x:0,y:695,width:1920,height:385,source:require("../../../assets/scene/locations/sl-lagos-admiralty/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:695,source:require("../../../assets/scene/locations/sl-lagos-admiralty/layer-3.webp")}],
 'sl-lagos-nike':[{name:"Carved figure",x:0,y:225,width:415,height:590,source:require("../../../assets/scene/locations/sl-lagos-nike/layer-0.webp")},{name:"Gallery bench",x:1365,y:575,width:555,height:335,source:require("../../../assets/scene/locations/sl-lagos-nike/layer-1.webp")},{name:"Floor",x:0,y:735,width:1920,height:345,source:require("../../../assets/scene/locations/sl-lagos-nike/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:735,source:require("../../../assets/scene/locations/sl-lagos-nike/layer-3.webp")}],
 'sl-lagos-canopy':[{name:"Fern",x:0,y:535,width:445,height:335,source:require("../../../assets/scene/locations/sl-lagos-canopy/layer-0.webp")},{name:"Bollard",x:1710,y:515,width:80,height:260,source:require("../../../assets/scene/locations/sl-lagos-canopy/layer-1.webp")},{name:"Floor",x:0,y:689,width:1920,height:391,source:require("../../../assets/scene/locations/sl-lagos-canopy/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:689,source:require("../../../assets/scene/locations/sl-lagos-canopy/layer-3.webp")}],
};

export const LAYOUTS:Record<string,LocationLayout>={
 'sl-lagos-loft':{label:"Yaba Creator Loft",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:"Producer",x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Podcast table", "Ring light", "@maya", "@jordan"],
 lines:["The podcast table is free until four, and the ring light is already charged.", "Can we record the skit first?", "Yes, but do it in one take. The power goes off at six, and the generator is too loud for the microphones."]},
 'sl-lagos-balogun':{label:"Balogun Market",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:"Trader",x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Lace table", "Cooler and chairs", "@maya", "@jordan"],
 lines:["This lace came in from the warehouse this morning. Nobody else on this street has the colour yet.", "Can I show it on my stream?", "Show it, and tell them my stall number. Anyone who mentions your name gets a good price from me."]},
 'sl-lagos-freedom':{label:"Freedom Park",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:"Organiser",x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Bench", "Talking drums", "@maya", "@jordan"],
 lines:["Tonight there is poetry on the stage and highlife after it. The steps fill up by eight.", "Is there room for me to go live from here?", "Sit near the drummers. The sound is best there, and nobody will walk in front of your camera."]},
 'sl-lagos-onikan':{label:"Mobolaji Johnson Arena",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:"Coach",x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Goal", "Ball bag", "@maya", "@jordan"],
 lines:["It is five-a-side, creators against the coaches, and half the city is watching on their phones.", "How hard are you going to play?", "Hard enough to win. Keep your phone in your bag until the final whistle."]},
 'sl-lagos-cms':{label:"CMS Bus Stop",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:"Conductor",x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Shelter bench", "Hawker table", "@maya", "@jordan"],
 lines:["This one is going to Lekki. There are two seats left at the back, and we are leaving now.", "Can I film the ride?", "Film it, but pay first. And hold on when we reach the bridge, because the driver does not slow down."]},
 'sl-lagos-house':{label:"The Banana Island House",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:"Housemate",x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Sofa", "Stream desk", "@maya", "@jordan"],
 lines:["The brand sent three boxes this morning. They want the unboxing live tonight.", "Who is hosting it?", "You are. I set up the desk by the window so the lagoon is behind you."]},
 'sl-lagos-bridge':{label:"Lekki-Ikoyi Link Bridge",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:"Runner",x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Lamp post", "Bicycle", "@maya", "@jordan"],
 lines:["We run the bridge every Saturday morning. Today there are almost two hundred of us.", "Can I join you for one lap?", "Come with us. Start slowly, because the climb to the middle is longer than it looks."]},
 'sl-lagos-civic':{label:"Civic Towers",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:"Brand manager",x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Step and repeat", "Cocktail table", "@maya", "@jordan"],
 lines:["The launch starts in twenty minutes. Our chief executive wants a picture with you in front of the board.", "What does the deal look like?", "Three posts and one live session this month. We can talk about the fee after the speeches."]},
 'sl-lagos-quilox':{label:"Quilox",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:"Promoter",x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["VIP banquette", "DJ booth", "@maya", "@jordan"],
 lines:["Your table is ready, and the DJ has your song on his list for one o’clock.", "Is it all right if I stream from the booth?", "Stream as much as you like. Just keep the guests in the VIP section out of your shot."]},
 'sl-lagos-eko':{label:"Eko Convention Centre",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:"Stage manager",x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Speaker stack", "Barrier and camera", "@maya", "@jordan"],
 lines:["You go on after the second act. The hall is full, and your name is already on the screens.", "How long do I have on stage?", "Ten minutes. When the lights turn blue, say goodnight and walk off on the left."]},
 'sl-lagos-beach':{label:"Landmark Beach",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:"Friend",x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Lounger", "Cooler and coconuts", "@maya", "@jordan"],
 lines:["The cabana is ours until sunset. I brought coconuts and the speaker.", "Should we go live now or wait?", "Wait until the light turns gold. Your followers love it when the sea is behind you."]},
 'sl-lagos-atlantic':{label:"Eko Atlantic",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:"Director",x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Bench", "Camera slider", "@maya", "@jordan"],
 lines:["We have the promenade until noon. After that, security wants it clear.", "Where do you want me?", "In front of the letters, walking toward the camera. We will shoot it three times and keep the best one."]},
 'sl-lagos-admiralty':{label:"Admiralty Way",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:"Suya seller",x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Suya grill", "Table and chairs", "@maya", "@jordan"],
 lines:["The suya is fresh off the grill. I put extra pepper on yours, the way you like it.", "Can I review it on my stream?", "Go ahead. Tell them it is the best suya on Admiralty Way, because it is."]},
 'sl-lagos-nike':{label:"Nike Art Gallery",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:"Curator",x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Carved figure", "Gallery bench", "@maya", "@jordan"],
 lines:["There are four floors of art in this building, and most of the painters are under thirty.", "Can I film the adire room?", "Yes. Ask before you film anyone who is working, and tag the gallery when you post."]},
 'sl-lagos-canopy':{label:"Lekki Conservation Centre",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:"Guide",x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Fern", "Bollard", "@maya", "@jordan"],
 lines:["The walkway is very high in the middle. Hold the rope and take one step at a time.", "Is it safe to stream while I walk?", "Keep one hand on the rope and let your friend hold the phone. The monkeys come closer when you stay quiet."]},
};
