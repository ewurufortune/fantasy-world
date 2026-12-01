import {useSyncExternalStore} from 'react';
import {Modal as RNModal,Pressable,View,type ModalProps} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Text from '../CampaignText';
import {s} from './ui';

// Classic's feedback line ("Not enough energy", "They turned you down", "Passed.") lives on the main screen,
// so a place's tray or any other sheet drawn as a Modal would cover it and the player saw nothing happen.
// ClassicMode publishes the current notice here, and every Classic Modal draws it again on top of itself.
// It sits just below a sheet's top bar so its close button stays tappable.
type Notice={error:string;toast:string;dismiss:()=>void};
let current:Notice={error:'',toast:'',dismiss:()=>{}};
const listeners=new Set<()=>void>();
export function publishNotice(n:Notice){
 if(n.error===current.error&&n.toast===current.toast&&n.dismiss===current.dismiss)return;
 current=n;listeners.forEach(l=>l());
}
const subscribe=(l:()=>void)=>{listeners.add(l);return()=>{listeners.delete(l);};};
const snapshot=()=>current;

export function ModalNotice(){
 const {error,toast,dismiss}=useSyncExternalStore(subscribe,snapshot,snapshot),insets=useSafeAreaInsets();
 const text=error||toast;
 if(!text)return null;
 return <View pointerEvents="box-none" style={{position:'absolute',left:0,right:0,top:insets.top+60,paddingLeft:insets.left,paddingRight:insets.right,zIndex:1000,elevation:20}}>
  <Pressable onPress={dismiss} style={[error?s.error:s.result,{shadowColor:'#3b1f48',shadowOpacity:.25,shadowRadius:8,shadowOffset:{width:0,height:3},elevation:20}]}>
   <Text accessibilityRole={error?'alert':undefined} accessibilityLiveRegion="polite" style={error?s.errorText:s.resultBody}>{text}</Text>
  </Pressable>
 </View>;
}

// A drop-in for React Native's Modal that keeps the feedback line visible above whatever the Modal shows.
// notices={false} for cinematic moments that should stay clean.
export function Modal({children,notices=true,...props}:ModalProps&{notices?:boolean}){
 return <RNModal {...props}>
  {notices?<View style={{flex:1}} pointerEvents="box-none">{children}<ModalNotice/></View>:children}
 </RNModal>;
}
