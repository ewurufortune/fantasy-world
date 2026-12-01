// The awards stage's big LED screen. The stage art (assets/scene/locations/awards) used to carry a painted
// "NIGHTWAVE MUSIC AWARDS" title and two marble busts; now the back wall holds a screen that names the show on
// stage this week (the Grammys, the BET Awards, the VMAs…), in that show's colours, with the year and the
// trophy or "Live tonight" under it. strategy/classic-award-shows.js decides which show that is.
import {View} from 'react-native';
import Text from './CampaignText';
import {LinearGradient} from 'expo-linear-gradient';
import {currentAwardStage} from '../strategy/classic-award-shows.js';

type Look={bg:[string,string,string];ink:string;glow:string;accent:string;motif:string};
const GOLD:Look={bg:['#1b1206','#3a2709','#120b04'],ink:'#ffe1a1',glow:'#ffb938',accent:'#d8a443',motif:'★'};
// Matched on the show's name, first match wins.
const LOOKS:[RegExp,Look][]=[
 [/grammy/i,{bg:['#120c05','#3b2a0c','#0b0703'],ink:'#ffe7ad',glow:'#f5b62f',accent:'#caa04a',motif:'♪'}],
 [/BET/,{bg:['#16020a','#5a0b1f','#0c0105'],ink:'#ffd8a0',glow:'#ff5b3a',accent:'#e9b04a',motif:'✦'}],
 [/VMA|Video Music|MTV/i,{bg:['#0a0320','#3d0c6e','#05010f'],ink:'#f3e4ff',glow:'#c85bff',accent:'#5ef2ff',motif:'✸'}],
 [/BRIT/i,{bg:['#03102b','#12307a','#020818'],ink:'#ffffff',glow:'#ff3b4e',accent:'#7fb2ff',motif:'✚'}],
 [/American Music|AMA/i,{bg:['#0b0f2a','#5b0f22','#06081a'],ink:'#fff2f2',glow:'#ff5263',accent:'#8fb7ff',motif:'★'}],
 [/Billboard/i,{bg:['#03122a','#0a3f8a','#020a18'],ink:'#eaf5ff',glow:'#3fb3ff',accent:'#ffd24a',motif:'▲'}],
 [/iHeart/i,{bg:['#1a0306','#7a0e1a','#0e0204'],ink:'#fff0f0',glow:'#ff4054',accent:'#ffd3d8',motif:'♥'}],
 [/Soul Train/i,{bg:['#1c0a02','#6b2a07','#100501'],ink:'#ffe6c4',glow:'#ff9a2e',accent:'#ffd36b',motif:'✺'}],
 [/Latin/i,{bg:['#1a0612','#6e1046','#0e030a'],ink:'#ffe6f4',glow:'#ff4fb0',accent:'#ffcf5c',motif:'✦'}],
 [/Country|CMA|ACM|CMT/i,{bg:['#170d04','#4d2c0f','#0c0602'],ink:'#ffe9c9',glow:'#e6a24a',accent:'#c9d3b0',motif:'★'}],
];
export const lookFor=(title:string)=>LOOKS.find(([r])=>r.test(title))?.[1]||GOLD;

/** The screen inside its rect on the wall layer (sx, sy: the layer's scale on screen). */
export function AwardScreen({left,top,width,height,unit}:{left:number;top:number;width:number;height:number;unit:number}){
 const show=currentAwardStage();
 const title=show?.title||'The Grand Hall',year=show?.year?String(show.year):'',sub=show?.sub||'Live tonight';
 const look=lookFor(title);
 // Long names take two lines; the font shrinks to fit the screen either way. On a phone the camera shows only about
 // the middle 60% of the screen (it's wider than the view), so the title is sized to that band, and the writing
 // sits in the top half, above the heads of the people standing in front of it.
 const words=title.toUpperCase().split(/\s+/),two=words.length>1;
 const lines=two?[words.slice(0,Math.ceil(words.length/2)).join(' '),words.slice(Math.ceil(words.length/2)).join(' ')]:[words.join(' ')];
 const longest=Math.max(...lines.map(l=>l.length));
 // Heavy capitals with tracking run about .86em a letter.
 const BAND=.6;
 const font=Math.min(height*(two?.15:.2),width*BAND/(longest*.86));
 const subFont=Math.min(height*.068,width*BAND/(Math.max(1,sub.length)*1.0));
 const frame=Math.max(2,unit*10);
 return <View pointerEvents="none" style={{position:'absolute',left,top,width,height}}>
  {/* gold frame and the glow it throws on the curtains */}
  <View style={{position:'absolute',left:-frame*2,top:-frame*2,right:-frame*2,bottom:-frame*2,borderRadius:frame,backgroundColor:look.glow,opacity:.16}}/>
  <View style={{position:'absolute',left:-frame,top:-frame,right:-frame,bottom:-frame,borderRadius:frame*.6,backgroundColor:'#b98a2e',borderWidth:Math.max(1,unit*3),borderColor:'#f3d48a'}}/>
  <LinearGradient colors={look.bg} start={{x:0,y:0}} end={{x:1,y:1}} style={{position:'absolute',left:0,top:0,right:0,bottom:0,overflow:'hidden'}}>
   {/* light rays from behind the title */}
   {Array.from({length:9},(_,i)=><View key={i} style={{position:'absolute',left:width/2-width*.04,top:-height*.4,width:width*.08,height:height*1.8,backgroundColor:look.glow,opacity:.07,transform:[{rotate:`${(i-4)*16}deg`}]}}/>)}
   {/* the LED grid */}
   {Array.from({length:Math.ceil(height/(unit*14))},(_,i)=><View key={'r'+i} style={{position:'absolute',left:0,right:0,top:i*unit*14,height:Math.max(.5,unit*1.2),backgroundColor:'#000',opacity:.35}}/>)}
   {Array.from({length:Math.ceil(width/(unit*14))},(_,i)=><View key={'c'+i} style={{position:'absolute',top:0,bottom:0,left:i*unit*14,width:Math.max(.5,unit*1.2),backgroundColor:'#000',opacity:.35}}/>)}
  </LinearGradient>
  <View style={{position:'absolute',left:0,top:0,right:0,bottom:0,alignItems:'center',justifyContent:'flex-start',paddingTop:height*.08,paddingHorizontal:width*.05}}>
   <Text allowFontScaling={false} style={{color:look.accent,fontSize:height*.075,fontWeight:'800',letterSpacing:height*.02,marginBottom:height*.03}}>{look.motif}  {year?`${year}  ${look.motif}`:look.motif}</Text>
   {lines.map((l,i)=><Text key={i} allowFontScaling={false} numberOfLines={1} style={{color:look.ink,fontSize:font,lineHeight:font*1.08,fontWeight:'900',letterSpacing:font*.06,textAlign:'center',textShadowColor:look.glow,textShadowRadius:font*.35,textShadowOffset:{width:0,height:0}}}>{l}</Text>)}
   <View style={{height:Math.max(1,unit*3),width:width*.42,backgroundColor:look.accent,opacity:.8,marginVertical:height*.04}}/>
   <Text allowFontScaling={false} numberOfLines={1} style={{color:look.ink,fontSize:subFont,fontWeight:'700',letterSpacing:subFont*.12,opacity:.92,textAlign:'center'}}>{sub.toUpperCase()}</Text>
  </View>
 </View>;
}
