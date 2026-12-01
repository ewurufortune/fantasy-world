// Edge hints for the city map: when a place has something waiting for you (an opportunity, a booked date, the Golden Mic)
// and its pin is scrolled off screen, a small medallion sits on that edge of the screen, level with the place, with a cyan
// chevron pointing at it. Scroll toward it and it slides along the edge until the pin comes into view and the hint goes;
// tap it and the map glides there. Hints that would land on top of each other are spread apart along their edge.
import {useEffect,useReducer,useRef} from 'react';
import {Animated,Easing,Platform,Pressable,StyleSheet,View} from 'react-native';
import Text from '../CampaignText';
import {tapHaptic} from '../haptics';
import {sound} from '../audio';
import {F,V} from './vice/theme';

export type MapHint={id:string;name:string;icon:string;count:number;x:number;y:number};// x, y: the pin's marker, in map units
type Side='left'|'right'|'top'|'bottom';
type Placed=MapHint&{side:Side;cx:number;cy:number;angle:number};

const SIZE=44,EDGE=26,GAP=48;// medallion box, its centre's distance from the edge, the closest two hints sit along an edge
// The edges clear what's drawn over the map: the top banner, the Opportunities and Day/Night buttons along the bottom,
// and the zoom buttons above them on the right.
const CLEAR={top:84,bottom:104,rightBottom:184};

/** Where each off-screen hint goes: on the edge it is past, level with it, spread apart where several crowd together. */
export function placeHints(hints:MapHint[],k:number,view:{x:number;y:number},w:number,h:number):Placed[]{
 const out:Placed[]=[],pad=14;
 for(const p of hints){
  const sx=p.x*k-view.x,sy=p.y*k-view.y;
  if(sx>=pad&&sx<=w-pad&&sy>=pad&&sy<=h-pad)continue;// on screen: the pin speaks for itself
  const dx=sx<pad?pad-sx:sx>w-pad?sx-(w-pad):0,dy=sy<pad?pad-sy:sy>h-pad?sy-(h-pad):0;
  const side:Side=dx>=dy?(sx<pad?'left':'right'):(sy<pad?'top':'bottom');
  const yMax=h-(side==='right'?CLEAR.rightBottom:CLEAR.bottom);
  let cx=side==='left'?EDGE:side==='right'?w-EDGE:Math.min(w-EDGE,Math.max(EDGE,sx));
  let cy=side==='top'?CLEAR.top:side==='bottom'?h-CLEAR.bottom:Math.min(yMax,Math.max(CLEAR.top,sy));
  out.push({...p,side,cx,cy,angle:0});
 }
 // Spread each edge's hints at least GAP apart, keeping them inside the edge's clear stretch.
 for(const side of ['left','right','top','bottom'] as Side[]){
  const row=out.filter(p=>p.side===side),vertical=side==='left'||side==='right';
  if(row.length<2)continue;
  const key=vertical?'cy':'cx',lo=vertical?CLEAR.top:EDGE,hi=vertical?h-(side==='right'?CLEAR.rightBottom:CLEAR.bottom):w-EDGE;
  row.sort((a,b)=>a[key]-b[key]);
  for(let i=1;i<row.length;i++)row[i][key]=Math.max(row[i][key],row[i-1][key]+GAP);
  if(row[row.length-1][key]>hi){row[row.length-1][key]=hi;for(let i=row.length-2;i>=0;i--)row[i][key]=Math.min(row[i][key],row[i+1][key]-GAP);}
  if(row[0][key]<lo)for(let i=0;i<row.length;i++)row[i][key]=Math.max(row[i][key],lo+i*GAP);// too many to fit: they overlap least this way
 }
 // The chevron points from the medallion at the place itself.
 for(const p of out)p.angle=Math.atan2(p.y*k-view.y-p.cy,p.x*k-view.x-p.cx);
 return out;
}

/** subscribe: called with a listener that fires whenever the map scrolls; view: the map's scroll offset, read on each fire. */
export function MapEdgeHints({hints,k,w,h,view,subscribe,still,onGo}:{hints:MapHint[];k:number;w:number;h:number;view:{current:{x:number;y:number}};
 subscribe:(fn:()=>void)=>()=>void;still:boolean;onGo:(h:MapHint)=>void}){
 const [,redraw]=useReducer((n:number)=>n+1,0);
 const last=useRef('');
 // Only redraw when a hint appears, goes or moves: most scrolling leaves them all where they are.
 const placed=k&&w&&h?placeHints(hints,k,view.current,w,h):[];
 last.current=placed.map(p=>`${p.id}:${Math.round(p.cx)},${Math.round(p.cy)},${p.angle.toFixed(2)}`).join('|');
 useEffect(()=>subscribe(()=>{
  const next=k&&w&&h?placeHints(hints,k,view.current,w,h):[];
  const key=next.map(p=>`${p.id}:${Math.round(p.cx)},${Math.round(p.cy)},${p.angle.toFixed(2)}`).join('|');
  if(key!==last.current)redraw();
 }),[subscribe,hints,k,w,h,view]);
 // One slow breath for all of them: they're there, not shouting.
 const pulse=useRef(new Animated.Value(0)).current;
 useEffect(()=>{if(still){pulse.setValue(.5);return;}
  const loop=Animated.loop(Animated.sequence([
   Animated.timing(pulse,{toValue:1,duration:1100,easing:Easing.inOut(Easing.sin),useNativeDriver:Platform.OS!=='web'}),
   Animated.timing(pulse,{toValue:0,duration:1100,easing:Easing.inOut(Easing.sin),useNativeDriver:Platform.OS!=='web'}),
  ]));loop.start();return()=>loop.stop();},[still,pulse]);
 if(!placed.length)return null;
 const ring={opacity:pulse.interpolate({inputRange:[0,1],outputRange:[.35,.95]}),transform:[{scale:pulse.interpolate({inputRange:[0,1],outputRange:[.96,1.08]})}]};
 return <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
  {placed.map(p=><Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`${p.name}, ${p.count} waiting, off screen. Go there`} hitSlop={6}
   onPress={()=>{tapHaptic();sound('ui-click');onGo(p);}} style={({pressed})=>[e.hint,{left:p.cx-SIZE/2,top:p.cy-SIZE/2,transform:[{scale:pressed?.92:1}]}]}>
   <View pointerEvents="none" style={[e.arm,{transform:[{rotate:`${p.angle}rad`}]}]}><View style={e.chevron}/></View>
   <Animated.View pointerEvents="none" style={[e.ring,ring]}/>
   <View style={e.medal}><Text style={e.icon}>{p.icon}</Text></View>
   <View style={e.badge}><Text style={e.badgeText}>{p.count}</Text></View>
  </Pressable>)}
 </View>;
}

const e=StyleSheet.create({
 hint:{position:'absolute',width:SIZE,height:SIZE,alignItems:'center',justifyContent:'center'},
 // a full-size arm turned toward the place, carrying the chevron on its outer end
 arm:{position:'absolute',left:0,top:0,width:SIZE,height:SIZE,alignItems:'flex-end',justifyContent:'center'},
 chevron:{width:0,height:0,marginRight:-7,borderTopWidth:6,borderBottomWidth:6,borderLeftWidth:8,borderTopColor:'transparent',borderBottomColor:'transparent',borderLeftColor:V.cyan},
 ring:{position:'absolute',width:40,height:40,borderRadius:20,borderWidth:1.5,borderColor:V.cyan},
 medal:{width:32,height:32,borderRadius:16,alignItems:'center',justifyContent:'center',borderWidth:1.2,borderColor:'rgba(23,25,29,.12)',backgroundColor:'#FFFFFF',
  shadowColor:'#000',shadowOpacity:.4,shadowRadius:4,shadowOffset:{width:0,height:2},elevation:5},
 icon:{fontSize:14},
 badge:{position:'absolute',top:0,right:0,minWidth:16,height:16,borderRadius:8,backgroundColor:V.cyan,alignItems:'center',justifyContent:'center',paddingHorizontal:3},
 badgeText:{fontFamily:F.caps,fontSize:9,color:'#FFFFFF'},
});
