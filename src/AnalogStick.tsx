import Text from './CampaignText';
import {useMemo,useRef} from 'react';
import {Animated,PanResponder,View} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
import {stickVector} from './studio-movement.mjs';
export type StickInput={x:number;y:number;running:boolean};
export default function AnalogStick({onChange,disabled}:{onChange:(v:StickInput)=>void;disabled:boolean}){
 const position=useRef(new Animated.ValueXY()).current;const props=useRef({onChange,disabled});props.current={onChange,disabled};
 const pan=useMemo(()=>PanResponder.create({onStartShouldSetPanResponder:()=>!props.current.disabled,onMoveShouldSetPanResponder:()=>!props.current.disabled,onPanResponderGrant:()=>props.current.onChange({x:0,y:0,running:false}),onPanResponderMove:(_,g)=>{if(props.current.disabled)return;const v=stickVector(g.dx,g.dy);const length=Math.hypot(g.dx,g.dy);const ratio=Math.min(1,42/Math.max(1,length));position.setValue({x:g.dx*ratio,y:g.dy*ratio});props.current.onChange(v);},onPanResponderRelease:()=>{position.setValue({x:0,y:0});props.current.onChange({x:0,y:0,running:false});},onPanResponderTerminate:()=>{position.setValue({x:0,y:0});props.current.onChange({x:0,y:0,running:false});}}),[position]);
 return <View style={{position:'absolute',bottom:30,left:20,alignItems:'center',gap:6,opacity:disabled?.35:1}}>
  <View {...pan.panHandlers} accessibilityLabel="Movement stick. Drag gently to walk, farther to run." style={{width:112,height:112,borderRadius:56,borderWidth:2,borderColor:'#e9d4ff',backgroundColor:'#38244999',alignItems:'center',justifyContent:'center'}}>
   <Animated.View style={{transform:position.getTranslateTransform()}}><LinearGradient colors={['#fff','#e9cfff','#8c55b5','#dcb9fa']} locations={[0,.4,.5,1]} style={{width:50,height:50,borderRadius:25,borderWidth:2,borderColor:'#755086'}}/></Animated.View>
  </View><Text style={{color:'#fff',fontSize:11,textShadowColor:'#000',textShadowRadius:3}}>Walk · push farther to run</Text>
 </View>;
}
