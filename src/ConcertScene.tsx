import Text from './CampaignText';
import {dancerLook,dancerPlacement,dancerCount,leadPlacement} from './stage-dancers.mjs';
import SceneAssetGate,{SceneImage} from './SceneAssetGate';
import {useMusic} from './audio';
import {HomeButton} from './GameUI';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import SceneLoading from './SceneLoading';
import {StageSet,Crowd} from './ConcertExtras';
import {stageSets,extraAssets} from './concert-extra-assets';
import {Asset} from 'expo-asset';
import {useEffect,useMemo,useRef,useState} from 'react';
import {Image,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import Character from './Character';
import AnalogStick,{type StickInput} from './AnalogStick';
import type {Appearance} from './character-types';
import {concertAssets as assets,concertSources,type ConcertNode} from './concert-assets';
import {generateRandomCharacter} from './random-character.mjs';
import {actions} from './character.mjs';
const palette=['#3ccdfa','#f340ac','#ffb53d','#ffffff','#ec4545','#925aff','#44ed97'];
const labels={platforms:['Black vinyl','T runway','Rounded tiers'],sides:['Pillars','Angled wings','Arches','Lightning blades','Diagonal fans','Pixel constellation'],centers:['Wide','Arch','Circle','Diamond','Hexagon','Starburst','Split ring'],rigs:['Portal','Ring','Stepped']};
const noGuests:{id:string;appearance:Appearance;dancing?:boolean}[]=[];
type Kind=keyof typeof labels;
export default function ConcertScene({onBack,playerAppearance,sceneActions,sceneOverlay,performing=false,hidePerformanceControls=false,performanceDensity,guestPerformers:suppliedGuests=noGuests,designer=false,stageDesign,onReady}:{designer?:boolean;stageDesign?:any;guestPerformers?:{id:string;appearance:Appearance;dancing?:boolean}[];performing?:boolean;hidePerformanceControls?:boolean;performanceDensity?:string;onReady?:(ready:boolean)=>void;sceneOverlay?:React.ReactNode;sceneActions?:React.ReactNode;onBack:()=>void;playerAppearance?:Appearance}){
 const insets=useSafeAreaInsets();
 useMusic(playerAppearance?null:'track-neon-laser-horizon');
 const guestPerformers=useMemo(()=>[...suppliedGuests,...Array.from({length:dancerCount(stageDesign?.dancers)},(_,i)=>({id:'backup-'+i,dancing:true,appearance:dancerLook(i,stageDesign?.headwear??2)}))],[suppliedGuests,designer,stageDesign?.dancers,stageDesign?.headwear]);
 const [setIndex,setSetIndex]=useState(()=>Math.floor(Math.random()*stageSets.length)),[crowd,setCrowd]=useState(true),[crowdMotion,setCrowdMotion]=useState(true);
 const [density,setDensity]=useState('Full');
 const [phones,setPhones]=useState(true),[flashes,setFlashes]=useState(true);
 const [propColor,setPropColor]=useState(()=>palette[Math.floor(Math.random()*palette.length)]);
 const [choice,setChoice]=useState(()=>({platforms:Math.floor(Math.random()*3),sides:Math.floor(Math.random()*6),centers:Math.floor(Math.random()*7),rigs:Math.floor(Math.random()*3)}));
 const [bounds,setBounds]=useState({width:0,height:0});
 const [screenColor,setScreenColor]=useState(()=>palette[Math.floor(Math.random()*palette.length)]),[trim,setTrim]=useState(()=>palette[Math.floor(Math.random()*palette.length)]);
 const [lights,setLights]=useState<string[]>(()=>Array.from({length:18},()=>palette[Math.floor(Math.random()*palette.length)])),[lamp,setLamp]=useState(-1);
 const [target,setTarget]=useState('Screens');
 useEffect(()=>{if(!stageDesign)return;setSetIndex(stageDesign.setIndex||0);setChoice({platforms:stageDesign.platforms||0,sides:stageDesign.sides||0,centers:stageDesign.centers||0,rigs:stageDesign.rigs||0});setPropColor(stageDesign.color);setScreenColor(stageDesign.color);setTrim(stageDesign.color);setLights(Array(18).fill(stageDesign.color));},[stageDesign]);
 const [imagesReady,setImagesReady]=useState(false);
 const [guestLoads,setGuestLoads]=useState<Record<string,string>>({});
 const [loadState,setLoadState]=useState<'loading'|'ready'|'error'>('loading');
 useEffect(()=>{onReady?.(imagesReady&&loadState==='ready'&&guestPerformers.every(g=>guestLoads[g.id]==='ready'));},[imagesReady,loadState,guestLoads,guestPerformers,onReady]);
 // Warm static images after the selected scene opens; never create hidden Rive players.
 const warmed=useRef(false);
 useEffect(()=>{
  if(!designer||!imagesReady||loadState!=='ready'||warmed.current)return;
  warmed.current=true;
  const sources=[...Object.values(concertSources),...Object.values(extraAssets).flatMap(a=>[a.base,a.shading,a.accent,a.file])].filter(Boolean);
  const uris=[...new Set(sources.map(source=>Asset.fromModule(source as number).uri))];
  void (async()=>{for(const uri of uris){try{await Image.prefetch(uri);}catch{/* A selected image still reports errors through SceneAssetGate. */}}})();
 },[designer,imagesReady,loadState]);
 const [cast,setCast]=useState(()=>playerAppearance??generateRandomCharacter());
 const [show,setShow]=useState(true),[mic,setMic]=useState(false),[talk,setTalk]=useState(false);
 const [action,setAction]=useState({id:31,sequence:0});
 const [position,setPosition]=useState({x:suppliedGuests.length?800:940,y:0});
 const input=useRef<StickInput>({x:0,y:0,running:false});
 const [walk,setWalk]=useState({id:1,sequence:0});const [flipped,setFlipped]=useState(false);
 function steer(v:StickInput){input.current=v;if(v.x)setFlipped(v.x<0);const id=v.x||v.y?(v.running?30:29):1;setWalk(old=>old.id===id?old:{id,sequence:old.sequence+1});}
 useEffect(()=>{if(!performing){steer({x:0,y:0,running:false});return;}let last=Date.now();const timer=setInterval(()=>{const now=Date.now(),dt=Math.min(.05,(now-last)/1000);last=now;const v=input.current;if(!v.x&&!v.y)return;const speed=v.running?220:110;setPosition(p=>({x:Math.max(660,Math.min(1220,p.x+v.x*speed*dt)),y:Math.max(-20,Math.min(20,p.y+v.y*speed*dt))}));},16);return()=>clearInterval(timer);},[performing]);
 const lead=leadPlacement(position.x,position.y);
 const scale=Math.min(bounds.width/1920,bounds.height/1200);

 function paint(n:ConcertNode,path:string):React.ReactNode{
  if(n.items)return n.items.map((c,i)=>paint(c,path+'-'+i));
  const tintColor=n.tint==='screen'?screenColor:n.tint==='trim'?trim:n.tint==='light'?lights[n.lamp??0]:undefined;
  return <SceneImage key={path} source={concertSources[n.asset!]} resizeMode="stretch" style={{position:'absolute',left:n.x!*scale,top:n.y!*scale,width:n.width!*scale,height:n.height!*scale,tintColor}}/>;
 }
 function color(c:string){if(target==='Screens')setScreenColor(c);else if(target==='Stage trim')setTrim(c);else if(target==='Set accents')setPropColor(c);else setLights(v=>v.map((old,i)=>lamp<0||lamp===i?c:old));}
 return <SceneAssetGate retainContent={designer} onBack={onBack} onReady={setImagesReady} contentReady={!playerAppearance||!show||(loadState==='ready'&&guestPerformers.every(g=>guestLoads[g.id]==='ready'))} contentError={loadState==='error'||guestPerformers.some(g=>guestLoads[g.id]==='error')}><View style={[s.root,{paddingTop:playerAppearance?0:Math.max(32,insets.top)}]}>
  <View style={[s.header,playerAppearance&&{position:'absolute',left:insets.left,right:insets.right,top:Math.max(60,insets.top+8),zIndex:20}]}><HomeButton onPress={onBack}/></View>
  {!playerAppearance&&<View pointerEvents="box-none" style={playerAppearance?{position:'absolute',left:0,right:0,top:120,zIndex:20}:undefined}>
  <ScrollView horizontal style={s.strip} contentContainerStyle={s.row}>
   {(Object.keys(labels) as Kind[]).map(k=><Button key={k} text={`${k==='platforms'?'Stage':k==='sides'?'Side screens':k==='centers'?'Center screen':'Lighting rig'}: ${labels[k][choice[k]]}`} onPress={()=>setChoice(v=>({...v,[k]:(v[k]+1)%labels[k].length}))}/>)}
  </ScrollView>
  <ScrollView horizontal style={s.strip} contentContainerStyle={s.row}>
   {['Screens','Stage trim','Set accents','Lights'].map(t=><Button key={t} text={t} selected={target===t} onPress={()=>setTarget(t)}/>)}
   {target==='Lights'&&<Button text={lamp<0?'All lamps':`Lamp ${lamp+1}`} onPress={()=>setLamp(v=>v===17?-1:v+1)}/>}
   {palette.map(c=><Pressable key={c} accessibilityRole="button" accessibilityLabel={`Set ${target.toLowerCase()} color ${c}`} onPress={()=>color(c)} style={[s.swatch,{backgroundColor:c}]}/>)}
  </ScrollView>
  <ScrollView horizontal style={s.strip} contentContainerStyle={s.row}>
   <Button text={`Stage set: ${stageSets[setIndex].name}`} onPress={()=>setSetIndex(v=>(v+1)%stageSets.length)}/>
   <Button text={crowd?'Crowd: On':'Crowd: Off'} onPress={()=>setCrowd(!crowd)}/>
   {crowd&&<Button text={`Density: ${density}`} onPress={()=>setDensity(v=>v==='Sparse'?'Medium':v==='Medium'?'Full':'Sparse')}/>}
   {crowd&&<Button text={crowdMotion?'Crowd motion: On':'Crowd motion: Off'} onPress={()=>setCrowdMotion(!crowdMotion)}/>}
   {crowd&&<><Button text={phones?'Recording phones: On':'Recording phones: Off'} onPress={()=>setPhones(!phones)}/><Button text={flashes?'Camera flashes: On':'Camera flashes: Off'} onPress={()=>setFlashes(!flashes)}/></>}
  </ScrollView>
  </View>}
  <View testID="concert-stage" style={[s.stage,playerAppearance&&StyleSheet.absoluteFill]} onLayout={e=>setBounds(e.nativeEvent.layout)}>
   {scale>0&&<View style={{width:1920*scale,height:1200*scale,backgroundColor:'#000',overflow:'hidden',...(playerAppearance?{position:'absolute' as const,left:(bounds.width-1920*scale)/2,top:(bounds.height-1200*scale)/2}:{})}}>
    {(['platforms','sides','centers'] as const).map(k=>paint(assets[k][choice[k]],k))}
    <StageSet index={setIndex} scale={scale} color={propColor}/>
    {guestPerformers.map((g,i)=>({g,i})).reverse().map(({g,i})=>{const dancerIndex=i-suppliedGuests.length,hidden=designer&&g.dancing&&dancerIndex>=dancerCount(stageDesign?.dancers);const p=g.dancing?dancerPlacement(dancerIndex,choice.platforms,position.x):{left:1090+i*250-180.625,top:choice.platforms===1?453.92:464.85,width:361.25*(choice.platforms===1?.85:1),height:564.995*(choice.platforms===1?.85:1)};return <View key={g.id} pointerEvents="none" style={{position:'absolute',opacity:hidden?0:1,left:p.left*scale,top:p.top*scale,width:p.width*scale,height:p.height*scale}}><Character paused={hidden} onLoadState={value=>setGuestLoads(old=>old[g.id]===value?old:{...old,[g.id]:value})} appearance={{...g.appearance,musicMode:g.dancing?0:1,talkMode:g.dancing?0:performing?1:0}} action={{id:g.dancing?32:1,sequence:0}} posture="standing" style={{flex:1}}/></View>;})}
    {show&&<View pointerEvents="none" style={{position:'absolute',left:lead.left*scale,top:lead.top*scale,transform:[{scaleX:flipped?-1:1}],width:lead.width*scale,height:lead.height*scale}}><Character onLoadState={setLoadState} appearance={{...(playerAppearance??cast),musicMode:performing||mic?1:0,talkMode:performing||talk?1:0}} action={playerAppearance?walk:action} posture="standing" style={{flex:1}}/></View>}

    {paint(assets.rigs[choice.rigs],'rig')}
    {crowd&&!designer&&<Crowd scale={scale} moving={crowdMotion} phones={phones} flashes={flashes} density={performanceDensity??density}/>}
   </View>}
  </View>
  {!playerAppearance&&<View pointerEvents="box-none" style={playerAppearance?{position:'absolute',left:0,right:0,bottom:30,zIndex:20}:undefined}>
  <ScrollView horizontal style={s.strip} contentContainerStyle={s.row}>
   <Button text={show?'Performer: On':'Performer: Off'} onPress={()=>setShow(!show)}/><Button text="New performer" onPress={()=>setCast(generateRandomCharacter())}/>
   <Button text={mic?'Hand mic: On':'Hand mic: Off'} onPress={()=>setMic(!mic)}/><Button text={talk?'Singing / talking: On':'Singing / talking: Off'} onPress={()=>setTalk(!talk)}/>
  </ScrollView>
  <ScrollView horizontal style={s.strip} contentContainerStyle={s.row}>
   {[1,29,30,31,32,33,34,35,36].map(id=><Button key={id} text={actions[id]} selected={action.id===id} onPress={()=>setAction(v=>({id,sequence:v.sequence+1}))}/>)}
  </ScrollView>
  </View>}
 {playerAppearance&&performing&&!hidePerformanceControls&&<View pointerEvents="box-none" style={[StyleSheet.absoluteFill,{zIndex:24}]}><AnalogStick onChange={steer} disabled={loadState!=='ready'}/></View>}
 {sceneActions}
 {sceneOverlay}

 </View></SceneAssetGate>;
}
function Button({text,onPress,selected=false}:{text:string;onPress:()=>void;selected?:boolean}){return <Pressable accessibilityRole="button" accessibilityState={{selected}} onPress={onPress} style={[s.button,selected&&s.selected]}><Text style={s.text}>{text}</Text></Pressable>;}
const s=StyleSheet.create({root:{flex:1,backgroundColor:'#15141f',paddingTop:32},header:{flexDirection:'row',alignItems:'center',gap:16,paddingHorizontal:16,paddingBottom:8},title:{color:'white',fontSize:20,fontWeight:'700'},strip:{flexGrow:0,flexShrink:0},row:{paddingHorizontal:16,paddingBottom:8,gap:8,alignItems:'center'},button:{paddingHorizontal:14,paddingVertical:9,borderRadius:12,backgroundColor:'#493346'},selected:{backgroundColor:'#884b6a'},text:{color:'#fff3fa',fontWeight:'600'},swatch:{width:30,height:30,borderRadius:15,borderWidth:1,borderColor:'#aaa'},stage:{backgroundColor:'#000',flex:1,alignItems:'center',justifyContent:'center',minHeight:120,overflow:'hidden'}});
