import {SceneImage} from './SceneAssetGate';
import {useEffect,useRef} from 'react';
import {Animated,Easing,Image,Platform,View} from 'react-native';
import {extraAssets,stageSets,crowdRows,type ExtraPlacement} from './concert-extra-assets';
export function StageSet({index,scale,color}:{index:number;scale:number;color:string}){
 return <View pointerEvents="none" style={{position:'absolute',top:0,right:0,bottom:0,left:0}}>{stageSets[index].items.map((p,i)=>{
  const a=extraAssets[p.name];return <View key={i} style={{position:'absolute',left:p.x*scale,top:p.y*scale,width:p.width*scale,height:p.height*scale,transform:[{scaleX:p.flip?-1:1}]}}>
   <SceneImage source={a.base!} resizeMode="stretch" style={{position:'absolute',top:0,right:0,bottom:0,left:0,width:'100%',height:'100%'}}/>
   <SceneImage source={a.shading!} resizeMode="stretch" style={{position:'absolute',top:0,right:0,bottom:0,left:0,width:'100%',height:'100%'}}/>
   <SceneImage source={a.accent!} resizeMode="stretch" style={{position:'absolute',top:0,right:0,bottom:0,left:0,width:'100%',height:'100%',tintColor:color}}/>
  </View>;
 })}</View>;
}
function CrowdRow({row,index,scale,moving,phones,density='Full'}:{row:ExtraPlacement;index:number;scale:number;moving:boolean;phones:boolean;density?:string}){
 const progress=useRef(new Animated.Value(0)).current;
 useEffect(()=>{
  if(!moving){progress.setValue(0);return;}
  const duration=1400+index*370;
  const config={duration,easing:Easing.inOut(Easing.sin),useNativeDriver:Platform.OS!=='web',isInteraction:false};
  const loop=Animated.loop(Animated.sequence([Animated.timing(progress,{...config,toValue:1}),Animated.timing(progress,{...config,toValue:-1}),Animated.timing(progress,{...config,toValue:0,duration:duration/2})]));
  loop.start();return ()=>{loop.stop();progress.stopAnimation();};
 },[moving,index,progress]);
 return <Animated.View style={{position:'absolute',left:row.x*scale,top:row.y*scale,width:row.width*scale,height:row.height*scale,transform:[{translateX:progress.interpolate({inputRange:[-1,1],outputRange:[-(2+index)*scale,(2+index)*scale]})},{translateY:progress.interpolate({inputRange:[-1,0,1],outputRange:[0,-(3+index*2)*scale,0]})}]}}><SceneImage source={extraAssets[row.name].file!} resizeMode="stretch" style={{width:'100%',height:'100%'}}/>{phones&&index===2&&<RecordingPhones scale={scale} density={density}/>}</Animated.View>;
}
const phonePositions=[{x:180,y:9,angle:-9},{x:465,y:37,angle:7},{x:750,y:16,angle:-5},{x:1210,y:26,angle:8},{x:1515,y:7,angle:-8},{x:1830,y:30,angle:5}];
function RecordingPhones({scale,density}:{scale:number;density:string}){
 const positions=density==='Sparse'?[{x:565,y:65,angle:7},{x:1740,y:58,angle:-8}]:density==='Medium'?[{x:465,y:48,angle:7},{x:1210,y:55,angle:8},{x:1830,y:45,angle:5}]:phonePositions;
 return <>{positions.map((p,i)=><View key={i} style={{position:'absolute',left:p.x*scale,top:p.y*scale,width:22*scale,height:68*scale,transform:[{rotate:`${p.angle}deg`}]}}>
  <View style={{position:'absolute',left:8*scale,top:24*scale,width:8*scale,height:44*scale,backgroundColor:'#0d1015',borderRadius:4*scale}}/>
  <View style={{width:22*scale,height:35*scale,backgroundColor:'#080b10',borderRadius:4*scale,padding:3*scale,borderWidth:scale,borderColor:'#708190'}}>
   <View style={{flex:1,backgroundColor:i%2?'#83acc5':'#7cbecf',borderRadius:scale}}>
    <View style={{position:'absolute',left:3*scale,top:4*scale,width:10*scale,height:11*scale,backgroundColor:'#345777'}}/>
    <View style={{position:'absolute',left:6*scale,top:13*scale,width:3*scale,height:8*scale,backgroundColor:'#182934',borderRadius:scale}}/>
    <View style={{position:'absolute',right:scale,top:scale,width:3*scale,height:3*scale,borderRadius:2*scale,backgroundColor:'#ff455b'}}/>
   </View>
  </View>
 </View>)}</>;
}
function FlashLayer({scale,index}:{scale:number;index:number}){
 const opacity=useRef(new Animated.Value(0)).current;
 useEffect(()=>{
  const config={useNativeDriver:Platform.OS!=='web',isInteraction:false};
  const loop=Animated.loop(Animated.sequence([Animated.delay(2100+index*1350),Animated.timing(opacity,{...config,toValue:.9,duration:60}),Animated.timing(opacity,{...config,toValue:0,duration:190}),Animated.delay(2800+index*800)]));
  loop.start();return()=>{loop.stop();opacity.stopAnimation();};
 },[index,opacity]);
 const points=index===0?[[380,991],[1460,1020]]:[[890,1032],[1740,982]];
 return <Animated.View style={{position:'absolute',top:0,right:0,bottom:0,left:0,opacity}}>{points.map(([x,y])=><View key={x} style={{position:'absolute',left:(x-15)*scale,top:(y-15)*scale,width:30*scale,height:30*scale}}>
  <View style={{position:'absolute',top:0,right:0,bottom:0,left:0,borderRadius:15*scale,backgroundColor:'#bedcff',opacity:.18}}/>
  <View style={{position:'absolute',left:13*scale,top:4*scale,width:4*scale,height:22*scale,backgroundColor:'#fff',borderRadius:2*scale}}/>
  <View style={{position:'absolute',left:4*scale,top:13*scale,width:22*scale,height:4*scale,backgroundColor:'#fff',borderRadius:2*scale}}/>
 </View>)}</Animated.View>;
}
export function Crowd({scale,moving,phones=true,flashes=true,density="Full"}:{scale:number;moving:boolean;phones?:boolean;flashes?:boolean;density?:string}){return <View pointerEvents="none" style={{position:'absolute',top:0,right:0,bottom:0,left:0}}>{(density==='Full'?crowdRows:[{name:'Crowd '+density,x:-45,y:930,width:2010,height:180,flip:false}]).map((row,index)=><CrowdRow key={row.name} row={row} index={density==='Full'?index:2} scale={scale} moving={moving} phones={phones} density={density}/>)}{flashes&&<><FlashLayer scale={scale} index={0}/><FlashLayer scale={scale} index={1}/></>}</View>;}
