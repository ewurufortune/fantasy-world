import Text from './CampaignText';
import {useState} from 'react';
import {Image,Pressable,StyleSheet,View,ScrollView} from 'react-native';
import Character from './Character';
import {officeAssets} from './office-assets';
import {generateStoryCast} from './story-cast.mjs';
import {generateRandomCharacter} from './random-character.mjs';
const makeOfficeCast = () => ({...generateStoryCast(), guest: generateRandomCharacter()});
import type {Appearance} from './character-types';

const logos = ['GOLDROOM', 'NIGHTWAVE'];
const colors = ['Original', 'Plum', 'Amber', 'Teal'];
const tints = ['transparent', '#813a89', '#bc812e', '#267b87'];
const lines = [
  {speaker: 'Executive', side: 'right', text: 'Welcome. Take a seat—let’s hear what you’ve been working on.'},
  {speaker: 'Artist', side: 'left', text: 'I’ve brought a new demo. I think this is the sound I want to build on.'},
  {speaker: 'Executive', side: 'right', text: 'Good. Tell me what you want people to feel when they hear it.'},
  {speaker: 'Artist', side: 'left', text: 'Like they’re hearing my story—and finding a little of their own in it.'},
];
export default function OfficeScene({onBack}: {onBack: () => void}) {
  const [cast, setCast] = useState(makeOfficeCast);
  const [line, setLine] = useState(0);
  const [logo, setLogo] = useState(0);
  const [color, setColor] = useState(0);
  const [size, setSize] = useState({width: 0, height: 0});
  const scale = Math.min(size.width / 1920, size.height / 1080);
  const current = lines[line];
  const paint = (name: string) => {
    const a = officeAssets.find(a => a.name === (name === 'Visitor chair 2' ? 'Visitor chair 1' : name))!;
    const depth = name === 'Visitor chair 2' ? .85 : 1;
    const x = name === 'Visitor chair 1' ? 500 : name === 'Visitor chair 2' ? 900 : a.x;
    const y = name === 'Visitor chair 2' ? 650 : a.y;
    return <Image key={name} source={a.source} resizeMode="stretch"
      style={{position: 'absolute', left:x*scale, top:y*scale, width:a.width*depth*scale, height:a.height*depth*scale,
        transform:[{scaleX:name === 'Executive desk — right' ? -1 : 1}]}} />;
  };
  const actor = (appearance: Appearance, side: 'left' | 'right' | 'guest') => <View key={side} pointerEvents="none"
    style={{position:'absolute', left:({left:205,right:1300,guest:649.25}[side])*scale,
      top:({left:200,right:40,guest:242}[side])*scale,
      width:792*(side==='guest'?.85:1)*scale, height:1238*(side==='guest'?.85:1)*scale,
      transform:[{scaleX:side==='right'?-1:1}]}}>
    <Character appearance={{...appearance, musicMode:0, talkMode:current.side===side?1:0}}
      action={{id:27, sequence:0}} style={{flex:1}} />
  </View>;
  return <View style={s.screen}>
    <View style={s.header}><Control text="Back" onPress={onBack}/><Text style={s.title}>Office scene</Text></View>
    <ScrollView horizontal style={{flexGrow:0}} contentContainerStyle={s.tools}>
      <Control text={`Logo: ${logos[logo]}`} onPress={()=>setLogo((logo+1)%logos.length)}/>
      <Control text={`Color: ${colors[color]}`} onPress={()=>setColor((color+1)%colors.length)}/>
      <Control text="New cast" onPress={()=>setCast(makeOfficeCast())}/>
    </ScrollView>
    <View testID="office-stage" style={s.stage} onLayout={e=>setSize(e.nativeEvent.layout)}>
      {scale>0 && <View style={{width:1920*scale,height:1080*scale,overflow:'hidden'}}>
        {paint('Wall')}
        {color>0 && <View pointerEvents="none" style={{position:'absolute',left:0,top:0,width:1920*scale,height:760*scale,backgroundColor:tints[color],opacity:.2}}/>}
        {paint('Floor')}{paint('Logo mounting panel')}{paint(logos[logo])}
        {paint('Executive chair')}{actor(cast.jordan,'right')}
        {paint('Visitor chair 2')}{actor(cast.guest,'guest')}
        {paint('Visitor chair 1')}{actor(cast.maya,'left')}
        {paint('Executive desk — right')}
      </View>}
    </View>
    <View style={s.dialog}><Text style={s.speaker}>{current.speaker}</Text><Text style={s.copy}>{current.text}</Text>
      <Control text={line===lines.length-1?'Replay conversation':'Continue'} onPress={()=>setLine((line+1)%lines.length)}/>
    </View>
  </View>;
}
function Control({text,onPress}:{text:string;onPress:()=>void}) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={s.button}><Text style={s.buttonText}>{text}</Text></Pressable>;
}
const s=StyleSheet.create({
  screen:{flex:1,backgroundColor:'#15141f',paddingTop:48}, header:{flexDirection:'row',alignItems:'center',gap:16,paddingHorizontal:16,paddingBottom:10},
  title:{color:'#fff0f7',fontSize:20,fontWeight:'700'},tools:{gap:8,paddingHorizontal:16,paddingBottom:10},
  button:{paddingHorizontal:16,paddingVertical:10,borderRadius:12,backgroundColor:'#493346'},buttonText:{color:'#fff3fa',fontWeight:'600'},
  stage:{flex:1,alignItems:'center',justifyContent:'center',overflow:'hidden',minHeight:120},
  dialog:{padding:16,gap:10,backgroundColor:'#211b2c'},speaker:{color:'#fa8cb6',fontWeight:'800'},copy:{color:'#fff3fa',fontSize:16,lineHeight:22},
});
