import {useEffect,useRef,type ReactNode} from 'react';
import {Animated,Image,Pressable,StyleSheet,View,type StyleProp,type TextStyle,type ViewStyle} from 'react-native';
import Text from '../../CampaignText';
import {LinearGradient} from '../../RoundedLinearGradient';
import {tapHaptic} from '../../haptics';
import {F,V,kicker} from './theme';
import {artFor} from './art';

// The pieces every Going Live screen is built from. See theme.ts for the rules they follow.

/** The screen's one name, set like a stream title: heavy warm-white type behind a tally dot.
 *  `lit` is on air (red dot, full white); unlit is off air (hollow dot, dim type). `tone="cyan"` uses the green "on" light.
 *  `flicker` blinks the dot twice as it comes on, like a camera tally. */
export function Sign({children,lit=true,size=30,tone='pink',spacing,style,flicker}:{children:string;lit?:boolean;size?:number;tone?:'pink'|'cyan';spacing?:number;style?:StyleProp<TextStyle>;flicker?:boolean}){
 const light=tone==='cyan'?V.cyan:V.pink;
 const on=useRef(new Animated.Value(lit&&!flicker?1:0)).current;
 useEffect(()=>{
  if(!lit){on.setValue(0);return;}
  if(!flicker){on.setValue(1);return;}
  Animated.sequence([1,0,1,0,1].map((v,i)=>Animated.timing(on,{toValue:v,duration:i?120:60,useNativeDriver:true}))).start();
 },[lit,flicker]);// eslint-disable-line react-hooks/exhaustive-deps
 const dot=Math.max(7,Math.round(size*.26));
 // Old callers pass wide tube spacing; a heavy grotesk reads best tight, so only negative spacing is honoured.
 const base:TextStyle={fontFamily:F.heavy,fontSize:size,letterSpacing:Math.min(spacing??0,0)||-size*.02,lineHeight:size*1.15,color:lit?V.moon:V.dim};
 return <View accessible accessibilityRole="header" accessibilityLabel={children} style={{flexDirection:'row',alignItems:'center',gap:Math.max(8,size*.28)}}>
  <View style={{width:dot,height:dot,borderRadius:dot/2,borderWidth:lit?0:1.5,borderColor:V.dim}}>
   {lit?<Animated.View style={{flex:1,borderRadius:dot/2,backgroundColor:light,opacity:on}}/>:null}
  </View>
  <Text style={[base,style,{color:lit?V.moon:V.dim}]}>{children}</Text>
 </View>;
}

export function Kicker({children,color,style}:{children:ReactNode;color?:string;style?:StyleProp<TextStyle>}){
 return <Text style={[kicker,color?{color}:null,style]}>{children}</Text>;
}
export function Title({children,size=40,color=V.moon,style}:{children:ReactNode;size?:number;color?:string;style?:StyleProp<TextStyle>}){
 return <Text accessibilityRole="header" style={[{fontFamily:F.heavy,fontSize:size,lineHeight:size*1.15,letterSpacing:-size*.02,color},style]}>{children}</Text>;
}
/** Money: heavy, tabular, green on graphite and ink on paper. */
export function Money({children,size=34,color=V.amber,style}:{children:ReactNode;size?:number;color?:string;style?:StyleProp<TextStyle>}){
 return <Text style={[{fontFamily:F.heavy,fontSize:size,lineHeight:size*1.15,letterSpacing:-size*.02,color,fontVariant:['tabular-nums']},style]}>{children}</Text>;
}

/** Weeks as a row of segments that light up as they pass. */
export function Windows({filled,total,style}:{filled:number;total:number;style?:StyleProp<ViewStyle>}){
 const n=Math.max(1,Math.min(12,total));
 return <View accessible accessibilityLabel={`Week ${filled} of ${total}`} style={[{flexDirection:'row',gap:3},style]}>
  {Array.from({length:n},(_,i)=><View key={i} style={{width:7,height:16,borderRadius:1.5,backgroundColor:i<Math.round(filled/total*n)?V.amber:V.plush}}/>)}
 </View>;
}

/** A velvet card. `on` gives it the cyan rim of something running or chosen. */
export function Velvet({children,on,dim,onPress,style,label}:{children:ReactNode;on?:boolean;dim?:boolean;onPress?:()=>void;style?:StyleProp<ViewStyle>;label?:string}){
 const look=[v.card,on&&v.cardOn,dim&&{opacity:.5},style];
 if(!onPress)return <View style={look}>{children}</View>;
 return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={()=>{tapHaptic();onPress();}} style={({pressed})=>[look,pressed&&{backgroundColor:V.plush}]}>{children}</Pressable>;
}

/** The main button: the red tally light. */
export function AmberButton({label,onPress,disabled,style}:{label:string;onPress:()=>void;disabled?:boolean;style?:StyleProp<ViewStyle>}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled:!!disabled}} disabled={disabled} onPress={()=>{tapHaptic();onPress();}} style={({pressed})=>[{opacity:disabled?.4:1,transform:[{scale:pressed?.98:1}]},style]}>
  <View style={[v.btn,{backgroundColor:V.pink}]}><Text style={[v.btnText,{color:'#FFFFFF'}]}>{label}</Text></View>
 </Pressable>;
}
/** Secondary: a chrome hairline, nothing lit. `paper` draws it in ink for day screens. */
export function GhostButton({label,onPress,paper,style}:{label:string;onPress:()=>void;paper?:boolean;style?:StyleProp<ViewStyle>}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={()=>{tapHaptic();onPress();}} style={({pressed})=>[v.btn,{borderWidth:1.5,borderColor:paper?V.ink:'rgba(23,25,29,.20)',opacity:pressed?.7:1},style]}>
  <Text style={[v.btnText,{color:paper?V.ink:V.moon}]}>{label}</Text>
 </Pressable>;
}
/** A round chrome-rimmed button (back, close). */
export function RoundButton({glyph='‹',label='Back',onPress,paper}:{glyph?:string;label?:string;onPress:()=>void;paper?:boolean}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={8} onPress={()=>{tapHaptic();onPress();}} style={({pressed})=>[v.round,paper&&{borderColor:'rgba(20,20,22,.3)'},{opacity:pressed?.6:1}]}>
  <Text style={{color:paper?V.ink:V.moon,fontSize:22,lineHeight:24,marginTop:-2}}>{glyph}</Text>
 </Pressable>;
}

/** A place for an illustration (see art.ts). With no art yet it's a quiet matte panel, or nothing at all when `optional`. */
export function ArtSlot({name,style,round,paper,optional}:{name:string;style?:StyleProp<ViewStyle>;round?:boolean;paper?:boolean;optional?:boolean}){
 const art=artFor(name);
 if(!art?.image&&optional)return null;
 const shape:ViewStyle={overflow:'hidden',borderRadius:round?999:14};
 if(art?.image)return <View style={[shape,style]}><Image source={art.image} resizeMode="cover" style={StyleSheet.absoluteFill as any}/></View>;
 return <LinearGradient colors={paper?['#ECE9E2','#E0DCD3']:['#FFFFFF','#F1EEE9']} start={{x:0,y:0}} end={{x:.6,y:1}} style={[shape,style]}/>;
}

/** A crew face: their portrait once there is one, their initials on velvet until then. */
export function Face({id,name,size=40,on}:{id?:string;name:string;size?:number;on?:boolean}){
 const art=id?artFor(`crew.${id}`):undefined;
 const initials=name.replace(/[“”"][^“”"]*[“”"]/g,'').split(/\s+/).map(w=>w[0]).filter(Boolean).slice(0,2).join('').toUpperCase();
 return <View style={{width:size,height:size,borderRadius:size/2,borderWidth:1.5,borderColor:on?V.cyan:'rgba(23,25,29,.21)',alignItems:'center',justifyContent:'center',backgroundColor:V.plush,overflow:'hidden'}}>
  {art?.image?<Image source={art.image} style={{width:size,height:size}}/>:<Text style={{fontFamily:F.caps,fontSize:size*.38,color:V.moon}}>{initials||'·'}</Text>}
 </View>;
}

/** A ledger line: "YOU KEEP ...... 70%". */
export function Ledger({rows,paper}:{rows:[string,string][];paper?:boolean}){
 const c=paper?V.ink:V.chrome;
 return <View style={{gap:9}}>{rows.map(([k,val])=><View key={k} style={{flexDirection:'row',alignItems:'flex-end',gap:6}}>
  <Text style={{fontFamily:F.semi,fontSize:12.5,color:c,textTransform:'uppercase',letterSpacing:.5}}>{k}</Text>
  <View style={{flex:1,borderBottomWidth:1,borderStyle:'dotted',borderColor:paper?'rgba(20,20,22,.25)':V.dim,marginBottom:4}}/>
  <Text style={{fontFamily:F.caps,fontSize:13,color:paper?V.ink:V.amber,fontVariant:['tabular-nums']}}>{val}</Text>
 </View>)}</View>;
}

export const v=StyleSheet.create({
 card:{backgroundColor:V.velvet,borderRadius:12,borderWidth:1,borderColor:V.hair,padding:16},
 cardOn:{borderColor:V.cyan,borderWidth:1.5,backgroundColor:'#EAF5EF'},
 btn:{height:52,borderRadius:12,alignItems:'center',justifyContent:'center',paddingHorizontal:20},
 btnText:{fontFamily:F.caps,fontSize:15,letterSpacing:.2},
 round:{width:38,height:38,borderRadius:19,borderWidth:1.2,borderColor:'rgba(23,25,29,.20)',alignItems:'center',justifyContent:'center'},
});
