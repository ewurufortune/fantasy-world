import {tapHaptic} from './haptics';
import {sound} from './audio';
import {Image,Pressable} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
const icons={
 'people-tab':require('../assets/vice/icons/people-tab.webp'),
 people:require('../assets/vice/icons/people.webp'),
 home:require('../assets/live/dock/home.webp'),
 artist:require('../assets/vice/icons/artist.webp'),
 music:require('../assets/vice/icons/music.webp'),
 catalog:require('../assets/vice/icons/catalog.webp'),
 phone:require('../assets/vice/icons/phone.webp'),
 reach:require('../assets/vice/icons/reach.webp'),
 cash:require('../assets/vice/icons/cash.webp'),
 mental:require('../assets/vice/icons/mental.webp'),
 energy:require('../assets/vice/icons/energy.webp'),
};
export type GlossyIconName=keyof typeof icons;
export function GlossyIcon({name,size=30}:{name:GlossyIconName;size?:number}){
 return <Image source={icons[name]} resizeMode="contain" fadeDuration={0} style={{width:size,height:size}}/>;
}
export function GlossyIconButton({name,label,onPress,size=40}:{name:GlossyIconName;label:string;onPress:()=>void;size?:number}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label} onPressIn={()=>sound(name==='home'?'ui-back':'menu-open')} onPress={()=>{tapHaptic('selection');onPress();}} hitSlop={3} style={({pressed})=>({transform:[{scale:pressed?.94:1}]})}>
  {/* Fantasy World: a vellum disc in a gilded ring, like a wax-sealed button. */}
  <LinearGradient colors={['#FFF6DC','#F1E3BC','#D9C08A']} locations={[0,.55,1]} style={{width:size,height:size,borderRadius:size/2,borderWidth:2.5,borderColor:'#B8892E',alignItems:'center',justifyContent:'center',shadowColor:'#2a1a0a',shadowOpacity:.35,shadowRadius:4,shadowOffset:{width:0,height:2}}}>
   <GlossyIcon name={name} size={size-10}/>
  </LinearGradient>
 </Pressable>;
}
