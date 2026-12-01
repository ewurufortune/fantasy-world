import {Platform,Text,View,type TextStyle} from 'react-native';
import {awningWords,eventMark,showLook} from './show';

// The words on a street front, written over the art (scripts/arrivals/streets.py draws the fronts with blank signs).
// Every city names its own places, and the hall, the arena and the lot put up this week's show, so nothing painted in
// can say the wrong thing: The Met's front says THE MET, and its awning and boards are the Cosmopolitan Influencer
// Awards', not a premiere's. Positions are the art's own units (1200 × 800), where streets.py drew the old words.

export type FrontWords={
 /** The place's name in the city you're in. */
 venue:string;
 /** This week's show there, if there is one. */
 event?:string;
 /** Who's on at the arena. */
 headliner?:string;
 /** The building you live in (the hotel, the apartment block). */
 building?:string;
};
type Sign={text:(w:FrontWords)=>string;x:number;y:number;size:number;color:string;spacing:number;width:number;glow?:string;weight?:TextStyle['fontWeight']};

const FONT=Platform.select({ios:'Futura',android:'sans-serif-medium',default:'Futura, "Avenir Next", "Helvetica Neue", Arial, sans-serif'});
const up=(t:string)=>t.toUpperCase();
/** "Seoul PD" → SEOUL ★ POLICE; "Préfecture de Police" → PRÉFECTURE ★ DE POLICE; "Scotland Yard" → SCOTLAND YARD ★ POLICE. */
export function policeWords(name:string):[string,string]{
 const n=name.trim();
 if(/\bPD$/i.test(n))return [n.replace(/\s*PD$/i,'')||n,'POLICE'];
 const m=n.match(/^(.*?)\s+((?:de |of )?Police)$/i);
 if(m)return [m[1],m[2]];
 return [n,'POLICE'];
}
const show=(w:FrontWords)=>eventMark(w.event);
const SIGNS:Record<string,Sign[]>={
 events:[
  {text:w=>up(w.venue),x:600,y:150,size:38,color:'#B08A3E',spacing:10,width:640},
  {text:w=>awningWords(w.event),x:820,y:194,size:13,color:'#FFE7B0',spacing:3,width:230},
 ],
 arena:[
  {text:w=>up(show(w)||'Live tonight'),x:410,y:215,size:38,color:'#FFFFFF',spacing:10,width:470},
  {text:w=>up(w.event&&w.headliner?w.headliner:w.event?'Tonight · on stage':'Tickets at the door'),x:410,y:258,size:16,color:'#FFE3F2',spacing:6,width:460,weight:'700'},
  {text:w=>up(w.venue),x:820,y:192,size:24,color:'#FFE6A8',spacing:5,width:276,glow:'#FFB43A'},
 ],
 backlot:[{text:w=>up(w.venue),x:820,y:179,size:26,color:'#FFD27A',spacing:5,width:240,glow:'#FFB43A'}],
 police:[
  {text:w=>up(policeWords(w.venue)[0]),x:410,y:164,size:34,color:'#1E2C48',spacing:8,width:340},
  {text:w=>up(policeWords(w.venue)[1]),x:1000,y:164,size:34,color:'#1E2C48',spacing:8,width:250},
 ],
 court:[{text:w=>up(w.venue),x:600,y:154,size:32,color:'#6A5636',spacing:10,width:620}],
 home:[{text:w=>up(w.building||''),x:820,y:234,size:13,color:'#F4DFA8',spacing:3,width:236}],
 // Streamer Life's Miami front for the block you live in (scripts/blender-streamer/fronts.py): its black canopy.
 'vicecity/home':[{text:w=>up(w.building||''),x:820,y:349,size:13,color:'#F3F0E6',spacing:3,width:200}],
};
// The hall's two boards between the columns carry the show's wall (or the hall's own name in a quiet week).
const BOARDS=[155,455],BOARD_Y=230,BOARD_W=140,BOARD_H=180;

/** The font size that fits a line in `width` art units: about .72em a capital plus the tracking. */
export function fitSize(text:string,size:number,spacing:number,width:number){
 const n=Math.max(1,text.length);
 return Math.min(size,width/(n*(.72+spacing/size)));
}

export function EntranceSigns({art,words,X,Y,s}:{art:string;words:FrontWords;X:(x:number)=>number;Y:(y:number)=>number;s:number}){
 const signs=SIGNS[art];
 if(!signs)return null;
 const look=art==='events'?showLook(words.event||words.venue):null,mark=up(show(words)||words.venue);
 // Two lines of the show's name across a board 124 units wide.
 const boardFont=Math.max(5,Math.min(13,fitSize(mark,13,1,230)));
 return <View pointerEvents="none" style={{position:'absolute',left:0,top:0,right:0,bottom:0}}>
  {look?BOARDS.map(x0=><View key={'b'+x0} style={{position:'absolute',left:X(x0+1),top:Y(BOARD_Y+1),width:(BOARD_W-2)*s,height:(BOARD_H-2)*s,backgroundColor:look.board,
   alignItems:'center',justifyContent:'space-evenly',paddingHorizontal:6*s,overflow:'hidden',borderWidth:1.5*s,borderColor:look.accent}}>
   {[0,1,2,3,4].map(i=>i%2?<Text key={i} numberOfLines={2} style={{color:look.ink,fontFamily:FONT,fontWeight:'700',textAlign:'center',
     fontSize:boardFont*s,lineHeight:boardFont*1.3*s,letterSpacing:.6*s}}>{mark}</Text>
    :<Text key={i} style={{color:look.accent,fontSize:16*s,lineHeight:18*s}}>{look.emblem}</Text>)}
  </View>):null}
  {signs.map((sign,i)=>{
   const text=sign.text(words);if(!text)return null;
   const f=fitSize(text,sign.size,sign.spacing,sign.width),box=f*1.6;
   // Centred on the caps' middle, which sits about .36em above the baseline streets.py wrote to.
   return <View key={i} style={{position:'absolute',left:X(sign.x-sign.width/2-20),width:(sign.width+40)*s,top:Y(sign.y-f*.33)-box*s/2,height:box*s,alignItems:'center',justifyContent:'center'}}>
    <Text numberOfLines={1} style={{color:sign.color,fontFamily:FONT,fontWeight:sign.weight||'900',fontSize:f*s,lineHeight:f*1.25*s,letterSpacing:sign.spacing*f/sign.size*s,
     textAlign:'center',...(sign.glow?{textShadowColor:sign.glow,textShadowRadius:8*s,textShadowOffset:{width:0,height:0}}:null)}}>{text}</Text>
   </View>;
  })}
 </View>;
}

// The apartment blocks you can rent in, one per city, so the awning over your door is that city's.
const RENTED:Record<string,string>={vicecity:'Midtown Lofts',poppywood:'The Palms',newyork:'The Hudson',london:'Kensington House',paris:'Résidence Marais',tokyo:'Shibuya Heights',
 seoul:'Hannam Residence',atlanta:'Midtown Lofts',lagos:'Ikoyi Court',rio:'Edifício Leblon'};
/** The name over your front door: your hotel, the home you own, or the block you rent in. */
export function buildingName(res:any,cityId:string){
 if(res?.kind==='hotel')return String(res.name||'').split(':')[0].trim();
 if(res?.kind==='owned')return String(res.name||'');
 return RENTED[cityId]||'The Residences';
}
