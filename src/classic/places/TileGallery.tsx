import {ScrollView,View} from 'react-native';
import Text from '../../CampaignText';
import {STAR} from '../../../strategy/classic-data/star.js';
import {CITY_MOVES} from '../../../strategy/classic-cities.js';
import {VICE_MOVES} from '../../../strategy/classic-data/vice-city.js';
import {generateRandomCharacter} from '../../random-character.mjs';
import {PoseRenderer} from '../../PortraitCache';
import {PlayerFaceProvider} from '../ep1/kit';
import {ActionTile} from './kit';
import {actionShot} from './snap';
import {themeFor} from './theme';

// Development only (web): every action tile at a place, to check that each one has its own picture.
// Open the web build with ?tiles=label (or club, studio, events, any landmark id…); ?tiles=all lists every place.
// A fixed dressed character (seeded), so pictures are cached between reloads.
const seeded=(seed:number)=>()=>((seed=Math.imul(seed^seed>>>15,2246822507)+1|0)>>>0)/4294967296;
const LOOK=generateRandomCharacter(seeded(7)) as any;
const ALL:any[]=[...(STAR as any).moves,...(CITY_MOVES as any[]),...(VICE_MOVES as any[])];
export default function TileGallery({place}:{place:string}){
 const places=place==='all'?[...new Set(ALL.map(m=>m.place))]:place.split(',');
 return <PlayerFaceProvider name="You" appearance={LOOK}>
  <ScrollView style={{flex:1,backgroundColor:'#111'}} contentContainerStyle={{padding:12,gap:12}}>
   {places.map(pl=>{const t=themeFor({id:pl}),moves=ALL.filter(m=>m.place===pl);
    return <View key={pl} style={{gap:8}}>
     <Text style={{color:'#fff',fontSize:18,fontWeight:'900'}}>{pl} · {moves.length}</Text>
     <View style={{flexDirection:'row',flexWrap:'wrap',gap:10}}>
      {moves.map(m=><View key={m.id} style={{width:372,gap:2}} testID={'tile-'+m.id}>
       <ActionTile theme={t} x={{...m,title:m.name,xp:15,energy:10}} shot={actionShot(m,pl,'starter')} onPress={()=>{}}/>
       <Text style={{color:'#aaa',fontSize:10}}>{m.id}</Text>
      </View>)}
     </View>
    </View>;})}
  </ScrollView>
  <PoseRenderer/>
 </PlayerFaceProvider>;
}
