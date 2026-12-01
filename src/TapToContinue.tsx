import {useRef} from 'react';
import {Platform,View,type ViewProps} from 'react-native';
/** A tap advances; scrolling or a long press leaves the post open for reading. */
export default function TapToContinue({onContinue,disabled=false,sceneKey,...props}:ViewProps&{onContinue:()=>void;disabled?:boolean;sceneKey:string}){
 const start=useRef<{x:number;y:number;time:number;key:string}|null>(null);
 const advanced=useRef(0);
 const advance=()=>{if(disabled||Date.now()-advanced.current<600)return;advanced.current=Date.now();onContinue();};
 return <View {...props} {...(Platform.OS==='web'?{onClick:(e:any)=>{if(e.detail===0||e.nativeEvent?.pointerType==='mouse')advance();}}:{})} accessibilityActions={[{name:'activate',label:'Continue'}]} onAccessibilityAction={e=>{if(e.nativeEvent.actionName==='activate')advance();}}
 onTouchStart={e=>{const {pageX:x,pageY:y,touches}=e.nativeEvent;start.current=touches.length===1?{x,y,time:Date.now(),key:sceneKey}:null;}}
 onTouchMove={e=>{const p=start.current;if(p&&Math.hypot(e.nativeEvent.pageX-p.x,e.nativeEvent.pageY-p.y)>10)start.current=null;}}
 onTouchCancel={()=>{start.current=null;}}
 onTouchEnd={e=>{const p=start.current;start.current=null;if(!p||disabled||p.key!==sceneKey||Date.now()-p.time>500||Math.hypot(e.nativeEvent.pageX-p.x,e.nativeEvent.pageY-p.y)>10)return;advance();}}/>;
}
