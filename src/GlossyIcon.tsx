import {tapHaptic} from './haptics';
import {sound} from './audio';
import {Image,Pressable} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
const icons={
 'people-tab':require('../assets/vice/icons/people-tab.webp'),
 people:require('../assets/vice/icons/people.webp'),
 home:require('../assets/vice/icons/home.webp'),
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
  {/* Vice City: a sunset disc with an ink outline, like the key-art panels, not Popstar's glossy bubble. */}
  <LinearGradient colors={['#FFB35C','#FF7A8A','#C04FA5']} locations={[0,.5,1]} style={{width:size,height:size,borderRadius:size/2,borderWidth:2,borderColor:'#1B1A3A',alignItems:'center',justifyContent:'center'}}>
   <GlossyIcon name={name} size={size-10}/>
  </LinearGradient>
 </Pressable>;
}
