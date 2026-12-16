import StoryDialogueText from './StoryDialogueText';
import {tapHaptic} from './haptics';
import type {ReactNode} from 'react';
import {dialogueTailX} from './dialogue-tail.mjs';
import {factionText} from './strategy/terminology.mjs';
import Text from './CampaignText';
import {sound} from './audio';
import {celebrityRank,reachPalettes} from './reach.mjs';
import {GlossyIconButton} from './GlossyIcon';
import {useEffect,useRef,useState} from 'react';
import {Animated,Pressable,StyleSheet,View} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
export function GameButton({label,onPress,selected=false,disabled=false,compact=false}:{label:string;onPress:()=>void;selected?:boolean;disabled?:boolean;compact?:boolean}){
 return <Pressable accessibilityRole="button" accessibilityState={{selected,disabled}} disabled={disabled} onPressIn={()=>sound('ui-click')} onPress={()=>{tapHaptic();onPress();}} style={({pressed})=>({borderRadius:28,borderWidth:1.5,borderColor:'#3a2614',padding:4,opacity:disabled?.45:1,transform:[{scale:pressed?.96:1}],minWidth:compact?72:90,shadowColor:'#2a1a0a',shadowOpacity:.35,shadowRadius:2,shadowOffset:{width:0,height:2},elevation:3})}>
  <LinearGradient colors={selected?['#fff3cc','#f2d27a','#8a5a12','#c9962e','#f6e2a6']:['#fbf5e6','#e6d6b2','#7a5a33','#b8956a','#efe3c6']} locations={[0,.45,.49,.78,1]} style={[StyleSheet.absoluteFill,{borderRadius:27}]}/>
  <LinearGradient colors={['#fffaee','#fbf5e6','#efe3c6','#fbf5e6']} locations={[0,.48,.52,1]} style={{borderRadius:23,borderWidth:1,borderColor:'#9c7d52',paddingHorizontal:compact?13:19,paddingVertical:compact?7:10}}><Text style={{color:'#24180F',fontFamily:'GLSansBold',fontSize:compact?13:16,textAlign:'center'}}>{label}</Text></LinearGradient>
 </Pressable>;
}
// Glossy stage-name strip and white speech card.
export function GameDialog({speaker,message,onContinue,label='Continue',side=.25,disabled=false,overlay=false,reach,character,options,hideContinue=false,narration=false,formattedMessage}:{narration?:boolean;formattedMessage?:ReactNode;speaker:string;message:string;onContinue:()=>void;label?:string;side?:number;disabled?:boolean;overlay?:boolean;reach?:number;character?:{celebrityTier?:string;profile?:number;reach?:number};hideContinue?:boolean;options?:{id:string;label:string;onPress:()=>void}[]}){
 const rank=celebrityRank(character,reach);const palette=reachPalettes[rank] as [string,string,string,string,string];
 const [dialogWidth,setDialogWidth]=useState(0),[outerWidth,setOuterWidth]=useState(0);
 const tailX=dialogueTailX(side,outerWidth,dialogWidth);
 if(narration)return <View pointerEvents="box-none" style={[narrationStyles.wrap,overlay&&{position:'absolute',left:0,right:0,bottom:68,zIndex:20}]}>
  <LinearGradient colors={['rgba(46,30,17,0.96)','rgba(24,15,8,0.96)']} style={narrationStyles.card}>
   <View accessible={false} style={narrationStyles.accent}/>
   <Text style={narrationStyles.message}>{formattedMessage??<StoryDialogueText text={message}/>}</Text>
   {!options?.length&&!hideContinue&&<Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled}} disabled={disabled} onPressIn={()=>sound('dialogue-next')} onPress={()=>{tapHaptic('selection');onContinue?.();}} style={({pressed})=>[narrationStyles.next,{opacity:disabled?.45:pressed?.65:1}]}><Text style={narrationStyles.nextText}>{label}  ›</Text></Pressable>}
  </LinearGradient>
  {!!options?.length&&<View style={narrationStyles.options}>{options.map(option=><DialogueResponse key={option.id} label={option.label} disabled={disabled} onPress={option.onPress}/>)}</View>}
 </View>;
 return <View onLayout={event=>setOuterWidth(event.nativeEvent.layout.width)} pointerEvents="box-none" style={{padding:16,paddingTop:26,alignItems:'center',...(overlay?{position:'absolute' as const,left:0,right:0,bottom:24,zIndex:20}:{})}}><View onLayout={event=>setDialogWidth(event.nativeEvent.layout.width)} style={{width:'100%',maxWidth:650,borderRadius:17,borderWidth:2,borderColor:'#3a2614',backgroundColor:'#FBF5E6',shadowColor:'#000',shadowOpacity:.3,shadowRadius:3,shadowOffset:{width:0,height:3}}}>{!narration&&<Animated.View style={{position:'absolute',top:-23,left:tailX,borderLeftWidth:14,borderRightWidth:14,borderBottomWidth:23,borderLeftColor:'transparent',borderRightColor:'transparent',borderBottomColor:palette[2]}}/>}<LinearGradient colors={palette} locations={[0,.44,.48,.52,1]} style={{paddingHorizontal:16,paddingVertical:8,paddingRight:52,borderTopLeftRadius:13,borderTopRightRadius:13}}><Text translate={false} style={{color:'#fff',fontFamily:'FWDisplay',fontSize:16,textShadowColor:'#795618',textShadowRadius:1,textShadowOffset:{width:0,height:1}}}>{speaker}</Text></LinearGradient><Text style={{padding:16,color:'#3B2A1A',fontFamily:'GLSans',fontSize:16,lineHeight:22}}>{formattedMessage??<StoryDialogueText text={message}/>}</Text>{!narration&&<View accessible accessibilityLabel={`${speaker}: ${rank}-tier celebrity`} pointerEvents="none" style={{position:'absolute',right:10,top:-19,width:46,height:46,alignItems:'center',justifyContent:'center'}}><Text style={{position:'absolute',color:'#3a2b22',fontSize:49,lineHeight:53}}>★</Text><Text style={{position:'absolute',color:palette[1],fontSize:41,lineHeight:47,textShadowColor:'#fff8d7',textShadowRadius:1,textShadowOffset:{width:0,height:-2}}}>★</Text><Text style={{fontSize:18,fontWeight:'900',color:rank==='S'?'#fff':'#3d3544',marginTop:1}}>{rank}</Text></View>}</View><View style={{marginTop:8,width:options?.length?'94%':'100%',maxWidth:options?.length?610:400,gap:7}}>{options?.length?options.map((option,index)=><View key={option.id} style={{width:'94%',marginLeft:index%2===0?'0%':'6%'}}><DialogueResponse disabled={disabled} label={option.label} onPress={option.onPress}/></View>):hideContinue?null:<DialogueResponse label={label} disabled={disabled} onPress={()=>{tapHaptic('selection');onContinue?.();}}/>}</View></View>;
}

function DialogueResponse({label,disabled,onPress}:{label:string;disabled:boolean;onPress:()=>void}){
 return <Pressable accessibilityRole="button" accessibilityLabel={factionText(label)} accessibilityState={{disabled}} disabled={disabled} onPressIn={()=>sound('dialogue-next')} onPress={()=>{tapHaptic();onPress();}} style={({pressed})=>({borderRadius:30,borderWidth:2,borderColor:'#3a2614',padding:5,opacity:disabled?.45:1,transform:[{scale:pressed?.98:1}],shadowColor:'#000',shadowOpacity:.25,shadowRadius:2,shadowOffset:{width:0,height:2}})}>
 <LinearGradient colors={['#f6e2a6','#f2d27a','#8a5a12','#c9962e','#f6e2a6']} locations={[0,.49,.53,.76,1]} style={[StyleSheet.absoluteFill,{borderRadius:28}]}/>
 <View style={{alignSelf:'flex-start',minWidth:'64%',maxWidth:'94%',borderRadius:24,borderWidth:2,borderColor:'#7a5a33',backgroundColor:'#FBF5E6',paddingHorizontal:20,paddingVertical:8}}><Text style={{color:'#24180F',fontFamily:'GLSansBold',fontSize:16,textAlign:'center'}}>{label}</Text></View>
 </Pressable>;
}

export function HomeButton({onPress,compact=false}:{onPress:()=>void;compact?:boolean}){
 return <GlossyIconButton name="home" label="Home" onPress={()=>{tapHaptic();onPress();}} size={compact?44:50}/>;
}

export function LocationNameplate({label,selected,disabled}:{label:string;selected:boolean;disabled:boolean}){
 return <View pointerEvents="none" style={{position:'absolute',top:0,left:0,right:0,alignItems:'center'}}>
  <LinearGradient colors={disabled?['#f4f1f5','#8c8495','#51495f','#a49bad']:selected?['#fffde7','#ffe49a','#a87b25','#f4ce67']:['#fff','#ded0ff','#755295','#c2a7f4']} locations={[0,.45,.5,1]} style={{maxWidth:'98%',padding:3,borderRadius:18,borderWidth:1.5,borderColor:'#302538',shadowColor:'#000',shadowOpacity:.4,shadowRadius:2,shadowOffset:{width:0,height:2},elevation:3}}>
   <LinearGradient colors={['#fff','#fff','#f0edf6']} locations={[0,.65,1]} style={{flexDirection:'row',alignItems:'center',gap:4,borderWidth:1,borderColor:'#8d8299',borderRadius:14,paddingHorizontal:9,paddingVertical:5}}>
    <Text style={{fontSize:12,color:selected?'#b8831e':'#9470c8'}}>★</Text><Text numberOfLines={1} style={{flexShrink:1,color:disabled?'#88818f':'#30263c',fontSize:11,fontWeight:'900'}}>{disabled?'Closed · ':''}{label}</Text>
   </LinearGradient>
  </LinearGradient>
  <View style={{borderLeftWidth:5,borderRightWidth:5,borderTopWidth:5,borderLeftColor:'transparent',borderRightColor:'transparent',borderTopColor:selected?'#f4ce67':'#c2a7f4'}}/>
 </View>;
}

const narrationStyles=StyleSheet.create({
 wrap:{paddingHorizontal:24,paddingVertical:12,alignItems:'center'},
 card:{width:'100%',maxWidth:610,borderRadius:18,borderWidth:1,borderColor:'#B8892E',paddingHorizontal:22,paddingTop:20,paddingBottom:8,shadowColor:'#140c20',shadowOpacity:.3,shadowRadius:8,shadowOffset:{width:0,height:4},elevation:5},
 accent:{width:34,height:3,borderRadius:2,backgroundColor:'#C9962E',marginBottom:14},
 message:{color:'#F6EBD3',fontFamily:'GLSans',fontSize:17,lineHeight:25},
 next:{alignSelf:'flex-end',minHeight:44,minWidth:100,alignItems:'flex-end',justifyContent:'center',paddingHorizontal:4,marginTop:4},
 nextText:{color:'#F2D27A',fontFamily:'GLSansBold',fontSize:14},
 options:{width:'100%',maxWidth:610,gap:8,marginTop:10},
});
