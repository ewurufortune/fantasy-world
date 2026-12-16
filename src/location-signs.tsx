// The names on the scene art's signs. The club, police station and courthouse backdrops were rendered with
// Poppywood's names on them (VELOUR, POPPYWOOD POLICE DEPARTMENT, COUNTY COURTHOUSE), but every city names those
// places itself: a date at Nightingale can't play under a VELOUR sign. The names are painted out of the art
// (scripts/scene-signs/erase_signs.py) and written back here, read in the city you're in.
import {Platform,Text,View,type TextStyle} from 'react-native';
import {place} from '../strategy/classic-star.js';
import type {LocationId} from './location-assets';
import {AwardScreen} from './award-screen';

type Look='neon'|'neonLetter'|'boothLetter'|'plaque'|'stone';
type Sign={layer:string;place:'club'|'police'|'court'|'studio'|'label';box:[number,number,number,number];size:number;look:Look;initial?:boolean};
// Boxes are in the layer's own pixels (x0, y0, x1, y1), where the old name was.
const SIGNS:Partial<Record<LocationId,Sign[]>>={
 'velour-floor':[
  {layer:'Wall',place:'club',box:[612,62,1334,192],size:80,look:'neon'},
  {layer:'DJ booth',place:'club',box:[500,206,560,270],size:50,look:'boothLetter',initial:true},
 ],
 'velour-vip':[
  {layer:'Wall',place:'club',box:[1135,290,1410,372],size:48,look:'neon'},
  {layer:'Wall',place:'club',box:[540,318,664,430],size:100,look:'neonLetter',initial:true},
 ],
 police:[{layer:'Wall',place:'police',box:[700,124,1296,166],size:27,look:'plaque'}],
 'courthouse-steps':[{layer:'Wall',place:'court',box:[700,30,1220,80],size:34,look:'stone'}],
 // The place-tile rooms (scripts/blender/place_rooms.py) were rendered with no names on them at all.
 // The Vice City night rooms (scripts/blender-rooms/vice_rooms.py) leave an unlit board where the name goes.
 club:[{layer:'Wall',place:'club',box:[70,85,630,170],size:64,look:'neon'}],
 'club-bar':[{layer:'Wall',place:'club',box:[660,66,1260,140],size:64,look:'neon'}],
 'club-door':[{layer:'Wall',place:'club',box:[600,6,1320,92],size:76,look:'neon'}],
 'studio-lounge':[{layer:'Wall',place:'studio',box:[380,148,920,228],size:56,look:'neon'}],
 'label-lobby':[{layer:'Wall',place:'label',box:[1390,178,1880,250],size:44,look:'neon'}],
};
// Where the awards wall's screen hangs, in the wall layer's pixels: over the plain curtain between the light columns.
const AWARD_SCREEN:[number,number,number,number]=[640,80,1280,500];
const SERIF=Platform.select({ios:'Georgia',android:'serif',default:'Georgia, serif'});
// Fantasy World: no neon in the Realms. What were neon signs are gilded letters lit by candle glow, in the display face.
const GILT='FWDisplay';
const LOOKS:Record<Look,TextStyle>={
 neon:{color:'#F6D98A',fontFamily:GILT,letterSpacing:.08,textShadowColor:'#B5651D'},
 neonLetter:{color:'#F6D98A',fontFamily:GILT,textShadowColor:'#B5651D'},
 boothLetter:{color:'#F4ECD8',fontFamily:GILT},
 plaque:{color:'#24180F',fontFamily:GILT,letterSpacing:.1},
 stone:{color:'#6e5f4c',fontFamily:SERIF,fontWeight:'700',letterSpacing:.1,textShadowColor:'rgba(255,248,235,.55)'},
};
const GLOW:Partial<Record<Look,number>>={neon:6,neonLetter:7};

/** The word a sign shows: the place's name in the city you're in, or its first letter for a monogram. */
export function signText(sign:Pick<Sign,'place'|'initial'|'look'>):string{
 const name=String(place(sign.place)?.name||'');
 if(sign.initial)return (name.replace(/^(the|club|le|la|les|el)\s+/i,'').trim()[0]||'').toUpperCase();
 return sign.look==='neon'||sign.look==='plaque'||sign.look==='stone'?name.toUpperCase():name;
}

/** The signs on one layer of a location, laid over that layer where it's drawn (left/top/width/height on screen). */
export function LocationSigns({location,layer,rect,native,zIndex,blur}:{location:LocationId;layer:string;rect:{left:number;top:number;width:number;height:number};native:{width:number;height:number};zIndex?:number;blur?:number}){
 // The awards stage's back wall carries a big screen naming this week's show (award-screen.tsx).
 if(location==='awards'&&layer==='Wall'&&rect.width&&native.width){
  const sx=rect.width/native.width,sy=rect.height/native.height,[x0,y0,x1,y1]=AWARD_SCREEN;
  return <View pointerEvents="none" style={{position:'absolute',zIndex,left:rect.left,top:rect.top,width:rect.width,height:rect.height,opacity:blur?.85:1}}><AwardScreen left={x0*sx} top={y0*sy} width={(x1-x0)*sx} height={(y1-y0)*sy} unit={sy}/></View>;
 }
 const signs=(SIGNS[location]||[]).filter(s=>s.layer===layer);
 if(!signs.length||!rect.width||!native.width)return null;
 const sx=rect.width/native.width,sy=rect.height/native.height;
 return <View pointerEvents="none" style={{position:'absolute',zIndex,left:rect.left,top:rect.top,width:rect.width,height:rect.height,opacity:blur?.85:1}}>
  {signs.map((sign,i)=>{
   const text=signText(sign);if(!text)return null;
   const [x0,y0,x1,y1]=sign.box,w=(x1-x0)*sx,h=(y1-y0)*sy;
   const look=LOOKS[sign.look],spacing=Number(look.letterSpacing||0);
   // Shrink long names to fit the board: roughly .7em a letter plus the tracking.
   const font=Math.min(sign.size*sy,w*.92/(text.length*(.7+spacing)));
   const glow=GLOW[sign.look];
   const style:TextStyle={...look,fontSize:font,lineHeight:font*1.15,letterSpacing:spacing*font,textAlign:'center',
    textShadowRadius:glow?glow*sy:sign.look==='stone'?1:0,textShadowOffset:{width:0,height:sign.look==='stone'?Math.max(1,sy):0}};
   return <View key={i} style={{position:'absolute',left:x0*sx,top:y0*sy,width:w,height:h,alignItems:'center',justifyContent:'center'}}>
    {glow?<Text allowFontScaling={false} numberOfLines={1} style={[style,{position:'absolute',opacity:.7,textShadowRadius:glow*2.4*sy}]}>{text}</Text>:null}
    <Text allowFontScaling={false} numberOfLines={1} style={style}>{text}</Text>
   </View>;
  })}
 </View>;
}
