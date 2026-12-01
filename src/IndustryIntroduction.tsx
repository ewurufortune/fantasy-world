import {useCallback,useState} from 'react';
import {ActivityIndicator,ScrollView,View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import LocationScene from './LocationScene';
import {GameDialog} from './GameUI';
import {defaultAppearance} from './character.mjs';
import type {Appearance} from './character-types';
import type {LocationId} from './location-assets';
import looks from '../strategy/assets/circle-appearances.json';
import {introductionBeat,introductionCast} from './strategy/industry-introduction.mjs';
import {requestReviewOnce} from './store-review';
export default function IndustryIntroduction({game,name,appearance,onNext,onBack}:{game:any;name:string;appearance?:Appearance;onNext:(choice?:string)=>void;onBack:()=>void}){
 const beat=introductionBeat(game),cast=introductionCast(game);
 const location=(beat.location||'backstage') as LocationId;
 const actor=location==='office'?cast.manager:cast.boss;
 const insets=useSafeAreaInsets();
 const [ready,setReady]=useState(false),[side,setSide]=useState(.5);
 const loaded=useCallback((value:boolean)=>setReady(value),[]);
 const player=beat.who==='player',narration=beat.who==='narrator';
 return <View style={{flex:1}}><LocationScene key={location} initialLocation={location} storyMode onBack={onBack} sceneActions={<></>} cameraZoom={1.3} player={{name,appearance:appearance||defaultAppearance}} scripted={{npc:actor.appearance||(looks as Record<string,Appearance>)[actor.portraitKey]||defaultAppearance,speaker:player?'player':'npc',target:player?'npc':'player',seated:location==='office',talking:ready&&!narration,emotion:beat.emotion||'neutral',action:beat.action||1,sequence:Object.keys(game.industryIntroduction?.choices||{}).length*100+['arrival','boss','offer','cut','reaction','playerReaction','answer','playerAnswer','threat','outside','manager','message','last'].indexOf(beat.step),onReady:loaded,onSpeakerPosition:setSide}}/>
 {!ready&&<ActivityIndicator style={{position:'absolute',top:'45%',alignSelf:'center'}}/>}
 {ready&&<ScrollView style={{position:'absolute',bottom:(narration?80:0)+insets.bottom,left:0,right:0,maxHeight:'55%'}} contentContainerStyle={{paddingBottom:20}}><GameDialog character={player?game.characters.find((c:any)=>c.id==='ivan'):{...actor,name:beat.who==='boss'?'Lucian Grange':actor.name}} narration={narration} side={side} speaker={narration?'':player?name:beat.who==='boss'?'Lucian Grange':actor.name} message={beat.text} label={beat.next==='done'?'Get back to my team':'Continue'} options={beat.options?.map((o:any)=>({id:o.id,label:o.label,onPress:()=>onNext(o.id)}))} onContinue={()=>{onNext();if(beat.next==='done')requestReviewOnce();}}/></ScrollView>}
 </View>;
}
