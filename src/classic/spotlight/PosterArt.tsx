import {type ReactNode} from 'react';
import {Animated,StyleSheet,View} from 'react-native';
import {LinearGradient} from '../../RoundedLinearGradient';
import {clamp,easeOut,usePulse} from './shared';

// Poster artwork for each festival: its own scene, colours and type, drawn from plain views so it scales to any phone.
export type PosterStyle={sky:string[];ink:string;accent:string;title:{italic?:boolean;spacing:number;weight?:'800'|'900'};fade:string;art:(w:number,h:number,t:number)=>ReactNode};

// A triangle from borders (mountains, trees, rays).
const tri=(left:number,top:number,width:number,height:number,color:string,opacity=1)=><View style={{position:'absolute',left,top,width:0,height:0,opacity,borderLeftWidth:width/2,borderRightWidth:width/2,borderBottomWidth:height,borderLeftColor:'transparent',borderRightColor:'transparent',borderBottomColor:color}}/>;
const disc=(cx:number,cy:number,r:number,color:string,opacity=1,extra?:object)=><View style={[{position:'absolute',left:cx-r,top:cy-r,width:r*2,height:r*2,borderRadius:r,backgroundColor:color,opacity},extra]}/>;
// A cheap seeded scatter, so stars and dots sit in the same place every time.
const scatter=(n:number,seed:number)=>Array.from({length:n},(_,i)=>{const a=Math.sin((i+1)*(seed+12.9898))*43758.5453,b=Math.sin((i+1)*(seed+78.233))*12543.2341;return [a-Math.floor(a),b-Math.floor(b)];});

function Twinkle({x,y,r,color,seed}:{x:number;y:number;r:number;color:string;seed:number}){
 const p=usePulse(1400+seed%1600);
 return <Animated.View style={{position:'absolute',left:x-r,top:y-r,width:r*2,height:r*2,borderRadius:r,backgroundColor:color,opacity:p.interpolate({inputRange:[0,.5,1],outputRange:[.25,1,.25]})}}/>;
}
function Sweep({x,y,length,color,from,to,ms,thick=3}:{x:number;y:number;length:number;color:string;from:number;to:number;ms:number;thick?:number}){
 const p=usePulse(ms);
 return <Animated.View style={{position:'absolute',left:x-length,top:y,width:length*2,height:thick,alignItems:'flex-end',transform:[{rotate:p.interpolate({inputRange:[0,.5,1],outputRange:[`${from}deg`,`${to}deg`,`${from}deg`]})}]}}>
  <LinearGradient colors={[color+'00',color]} start={{x:0,y:0}} end={{x:1,y:0}} style={{width:length,height:thick,borderRadius:thick}}/>
 </Animated.View>;
}
function Drift({children,ms,dx=0,dy=0}:{children:ReactNode;ms:number;dx?:number;dy?:number}){
 const p=usePulse(ms);
 return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill,{transform:[{translateX:p.interpolate({inputRange:[0,.5,1],outputRange:[0,dx,0]})},{translateY:p.interpolate({inputRange:[0,.5,1],outputRange:[0,dy,0]})}]}]}>{children}</Animated.View>;
}

export const POSTER_STYLES:Record<string,PosterStyle>={
 // Desert dusk: a striped sun rising behind layered mountains.
 coachella:{sky:['#ffb36b','#ff6f91','#6a3fa0'],ink:'#2b0f3a',accent:'#fff6d8',fade:'#3a1a5e',title:{spacing:3},art:(w,h,t)=>{const rise=easeOut(clamp(t/.5)),r=w*.36,cy=h*.42-rise*h*.08;return <>
  <View style={{position:'absolute',left:w/2-r,top:cy-r,width:r*2,height:r*2,borderRadius:r,overflow:'hidden'}}>
   <LinearGradient colors={['#fff1a8','#ff9f5a']} style={StyleSheet.absoluteFill}/>
   {[0,1,2,3,4].map(i=><View key={i} style={{position:'absolute',left:0,right:0,top:r*2*(.56+i*.09),height:3+i*2.2,backgroundColor:'#ff6f91'}}/>)}
  </View>
  {tri(-w*.2,h*.36,w*.9,h*.22,'#8a3f8f')}{tri(w*.35,h*.33,w*.95,h*.25,'#6e2f7f')}{tri(-w*.05,h*.44,w*.7,h*.16,'#4e2368')}{tri(w*.45,h*.45,w*.8,h*.15,'#41205c')}
  <View style={{position:'absolute',left:0,right:0,top:h*.59,bottom:0,backgroundColor:'#3a1a5e'}}/>
 </>;}},
 // Rolling green hills under a starry English dusk, with pennant flags.
 glastonbury:{sky:['#1d3d5c','#3f6f8a','#9fe3c4'],ink:'#0f2235',accent:'#fffbea',fade:'#173a2c',title:{spacing:2},art:(w,h)=><>
  {scatter(26,3).map(([x,y],i)=><Twinkle key={i} x={x*w} y={y*h*.32} r={1.4+(i%3)*.5} color="#fffbea" seed={i*97}/>)}
  {disc(w*.84,h*.27,w*.06,'#fff4c2',.95)}
  <View style={{position:'absolute',left:-w*.3,top:h*.36,width:w*1.2,height:h*.5,borderRadius:w,backgroundColor:'#3c8a5c'}}/>
  <View style={{position:'absolute',left:w*.2,top:h*.41,width:w*1.2,height:h*.5,borderRadius:w,backgroundColor:'#2d6f4a'}}/>
  <View style={{position:'absolute',left:-w*.4,top:h*.47,width:w*1.6,height:h*.6,borderRadius:w,backgroundColor:'#1f5a3b'}}/>
  {[.18,.3,.66,.82].map((x,i)=><View key={i} style={{position:'absolute',left:w*x,top:h*(.36+(i%2)*.03),width:2,height:h*.07,backgroundColor:'#fffbea'}}>{tri(2,0,14,9,['#ff7b54','#ffd36e','#ff5fa2','#7fd4ff'][i])}</View>)}
  <View style={{position:'absolute',left:0,right:0,top:h*.55,bottom:0,backgroundColor:'#173a2c'}}/>
 </>},
 // Miami night: neon rings, sweeping lasers and a hot red horizon.
 'rolling-loud':{sky:['#09090b','#2a0820','#5a0f2e'],ink:'#000000',accent:'#ffdd57',fade:'#0b0508',title:{italic:true,spacing:1,weight:'900'},art:(w,h)=><>
  {[0,1,2,3].map(i=>disc(w/2,h*.38,w*(.18+i*.11),'transparent',1,{borderWidth:2,borderColor:['#ff3b6b','#ffdd57','#ff3b6b','#ffdd57'][i]+(i<2?'cc':'55')}))}
  <Sweep x={w/2} y={h*.58} length={w*.75} color="#ff3b6b" from={-160} to={-110} ms={3200}/>
  <Sweep x={w/2} y={h*.58} length={w*.75} color="#ffdd57" from={-20} to={-70} ms={3600}/>
  <Sweep x={w/2} y={h*.58} length={w*.7} color="#3fd0ff" from={-120} to={-60} ms={4100} thick={2}/>
  <LinearGradient colors={['#ff3b6b00','#ff3b6b66','#0b0508']} locations={[0,.25,1]} style={{position:'absolute',left:0,right:0,top:h*.5,bottom:0}}/>
 </>},
 // Summer in the city: a skyline and a park lawn under a bright sky with drifting clouds.
 lollapalooza:{sky:['#5fd3f3','#a8ecff','#e9fff6'],ink:'#11312f',accent:'#11312f',fade:'#174a3c',title:{spacing:4},art:(w,h)=>{const b=[[.02,.18],[.1,.27],[.19,.2],[.26,.34],[.36,.24],[.44,.4],[.53,.28],[.62,.33],[.71,.22],[.79,.3],[.88,.19]];return <>
  {disc(w*.86,h*.25,w*.08,'#fff6b0')}
  <Drift ms={9000} dx={w*.08}>{[[.55,.1,.16],[.3,.2,.11],[.78,.22,.13]].map(([x,y,s],i)=><View key={i} style={{position:'absolute',left:w*x,top:h*y,width:w*s*2,height:w*s*.55,borderRadius:w*s,backgroundColor:'#ffffff',opacity:.9}}/>)}</Drift>
  {b.map(([x,bh],i)=><View key={i} style={{position:'absolute',left:w*x,top:h*(.5-bh*.72),width:w*.085,height:h*bh*.72,backgroundColor:i%2?'#2b7a78':'#3a8f8b'}}>{[0,1,2,3,4,5].map(k=><View key={k} style={{position:'absolute',left:w*.02,top:8+k*12,width:w*.045,height:3,backgroundColor:'#bff4ee',opacity:.55}}/>)}</View>)}
  <View style={{position:'absolute',left:0,right:0,top:h*.5,bottom:0,backgroundColor:'#3dbb6a'}}/>
  <View style={{position:'absolute',left:0,right:0,top:h*.56,bottom:0,backgroundColor:'#174a3c'}}/>
 </>;}},
 // A farm field at night: a big moon over pine trees and fireflies.
 bonnaroo:{sky:['#120c2b','#2b1d5c','#4b2f7a'],ink:'#0b0716',accent:'#ffe9a8',fade:'#0f0b1e',title:{spacing:2,italic:true},art:(w,h,t)=><>
  {scatter(30,7).map(([x,y],i)=><Twinkle key={i} x={x*w} y={y*h*.35} r={1.2+(i%3)*.4} color="#ffe9a8" seed={i*53}/>)}
  {disc(w*.8,h*.3-easeOut(clamp(t/.5))*h*.04,w*.13,'#fff3cf',.95)}{disc(w*.77,h*.25,w*.03,'#efdcae',.5)}{disc(w*.84,h*.28,w*.02,'#efdcae',.5)}
  {[...Array(11)].map((_,i)=>tri(w*(i/10)-w*.08,h*(.36+(i%3)*.025),w*.17,h*.2,i%2?'#1b2b3f':'#142131'))}
  <View style={{position:'absolute',left:0,right:0,top:h*.55,bottom:0,backgroundColor:'#0f0b1e'}}/>
  {scatter(12,11).map(([x,y],i)=><Twinkle key={`f${i}`} x={x*w} y={h*(.5+y*.08)} r={2} color="#d8ff7a" seed={i*31+7}/>)}
 </>},
 // Rising sun over the sea: radiating rays and rolling wave lines.
 'summer-sonic':{sky:['#fff4e6','#ffd6c2','#ff8a7a'],ink:'#5a0f1e',accent:'#7a0f24',fade:'#0f3e6b',title:{spacing:6},art:(w,h,t)=>{const cx=w/2,cy=h*.46,rise=easeOut(clamp(t/.6));return <>
  <View style={{position:'absolute',left:cx,top:cy,width:0,height:0}}>{[...Array(16)].map((_,i)=><View key={i} style={{position:'absolute',left:-w*.04,top:-h,width:w*.08,height:h,transform:[{translateY:h/2},{rotate:`${i*22.5}deg`},{translateY:-h/2}],backgroundColor:i%2?'#ff5a5a':'transparent',opacity:.28}}/>)}</View>
  {disc(cx,cy+(1-rise)*h*.1,w*.22,'#e8212f')}
  <View style={{position:'absolute',left:0,right:0,top:cy,bottom:0,backgroundColor:'#0f3e6b'}}/>
  <Drift ms={5000} dx={w*.05}>{[0,1,2,3,4].map(i=><View key={i} style={{position:'absolute',left:-w*.1,width:w*1.2,top:cy+10+i*12,height:2.5,borderRadius:2,backgroundColor:'#ffffff',opacity:.55-i*.08}}/>)}</Drift>
 </>;}},
 // A Brooklyn warehouse rave: a perspective grid floor and crossing laser beams.
 'underground-vibes':{sky:['#05030a','#130a24','#1d0b33'],ink:'#000000',accent:'#b6ff3b',fade:'#05030a',title:{spacing:8,weight:'800'},art:(w,h)=>{const hy=h*.5;return <>
  {[...Array(9)].map((_,i)=>{const x=(i-4)/4;return <View key={i} style={{position:'absolute',left:w/2,top:hy,width:1.5,height:h*.7,backgroundColor:'#b6ff3b',opacity:.5,transform:[{rotate:`${-x*62}deg`}],transformOrigin:'top' as any}}/>;})}
  {[...Array(7)].map((_,i)=><View key={`h${i}`} style={{position:'absolute',left:0,right:0,top:hy+Math.pow(i+1,1.7)*5,height:1.5,backgroundColor:'#b6ff3b',opacity:.45}}/>)}
  <Sweep x={w*.1} y={h*.12} length={w*1.1} color="#ff3bd4" from={10} to={45} ms={2600} thick={2}/>
  <Sweep x={w*.9} y={h*.12} length={w*1.1} color="#3bf0ff" from={170} to={135} ms={2900} thick={2}/>
  <Sweep x={w*.5} y={h*.06} length={w} color="#b6ff3b" from={60} to={120} ms={3400} thick={2}/>
  <LinearGradient colors={['#05030a00','#05030a']} style={{position:'absolute',left:0,right:0,top:h*.62,bottom:0}}/>
 </>;}},
 // Riso print: overlapping offset circles and a halftone dot field.
 'niche-beats':{sky:['#f5efe3','#f5efe3','#efe4cf'],ink:'#1b2a6b',accent:'#1b2a6b',fade:'#1b2a6b',title:{spacing:1,italic:true},art:(w,h,t)=>{const k=easeOut(clamp(t/.5));return <>
  {scatter(1,1)&&[...Array(10)].map((_,r)=>[...Array(12)].map((_,c)=>disc(w*(c+.5)/12,h*(.06+r*.042),1.2+(r/10)*2.4,'#1b2a6b',.22)))}
  {disc(w*.42-k*8,h*.32,w*.26,'#ff6a3d',.85)}{disc(w*.58+k*8,h*.36,w*.26,'#1b2a6b',.55)}{disc(w*.5,h*.27-k*6,w*.13,'#ffd23f',.9)}
  <View style={{position:'absolute',left:0,right:0,top:h*.55,bottom:0,backgroundColor:'#1b2a6b'}}/>
 </>;}},
};
export const DEFAULT_STYLE:PosterStyle={sky:['#c7a6ff','#7b5cff','#2d1b69'],ink:'#1b0f3a',accent:'#fff6ff',fade:'#2d1b69',title:{spacing:2},art:(w,h)=><>{disc(w/2,h*.36,w*.34,'#ffe6a8',.9)}</>};
