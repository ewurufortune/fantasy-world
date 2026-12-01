import type {CityDress} from '../city-dress';

// Atlanta: the gold-topped tower, Stone Mountain, trees everywhere, peaches.
// Painted by scripts/city-dress/build-poppywood-newyork-atlanta.py; boxes are the room's 1920 × 1080 world pixels.

export const ATLANTA:Record<string,CityDress>={
 'label-boardroom':{props:[
  {name:'City window view',source:require('../../../../assets/scene/city/atlanta/label-boardroom-window.png'),x:1079,y:158,width:841,height:490,under:true}]},
 'label-lobby':{props:[
  {name:'City print',source:require('../../../../assets/scene/city/atlanta/label-lobby-print.webp'),x:901,y:182,width:386,height:306,under:true}]},
 'jet-cabin':{props:[
  {name:'City from the air',source:require('../../../../assets/scene/city/atlanta/jet-cabin-windows.webp'),x:455,y:440,width:1310,height:100,under:true}]},
 'yacht-deck':{props:[
  {name:'City on the horizon',source:require('../../../../assets/scene/city/atlanta/yacht-deck-horizon.webp'),x:0,y:300,width:1420,height:146,under:true}]},
 'rooftop':{props:[
  {name:'City skyline',source:require('../../../../assets/scene/city/atlanta/rooftop-skyline.webp'),x:205,y:150,width:1520,height:296,under:true}]},
 'street':{props:[
  {name:'View down the block',source:require('../../../../assets/scene/city/atlanta/street-view.webp'),x:1683,y:0,width:237,height:480,under:true}]},
 'club-door':{props:[
  {name:'City name neon',source:require('../../../../assets/scene/city/atlanta/club-door-name.webp'),x:1458,y:60,width:420,height:182,under:true},
  {name:'City neon',source:require('../../../../assets/scene/city/atlanta/club-door-neon.webp'),x:42,y:60,width:420,height:182,under:true}]},
 'courthouse-steps':{props:[
  {name:'City seal left',source:require('../../../../assets/scene/city/atlanta/courthouse-steps-seal-1.webp'),x:437,y:14,width:112,height:112,under:true},
  {name:'City seal right',source:require('../../../../assets/scene/city/atlanta/courthouse-steps-seal-2.webp'),x:1374,y:14,width:112,height:112,under:true}]},
};
