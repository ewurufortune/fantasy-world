import {ScrollView,View} from 'react-native';
import Text from '../../CampaignText';
import {STAR} from '../../../strategy/classic-data/star.js';
import {generateRandomCharacter} from '../../random-character.mjs';
import {PoseRenderer} from '../../PortraitCache';
import {celebLook} from '../celeb-look.mjs';
import {PlayerFaceProvider} from './kit';
import {TikTokPicture} from './TikTokPicture';
import {CAT_NAMES,TIKTOK_SHOTS} from './tiktok-shots';

// Development only (web): every TikTok picture template, to review them. Open the web build with ?tiktoks=1
// (your look), ?tiktoks=artists (other artists' looks), or ?tiktoks=<category>.
const seeded=(seed:number)=>()=>((seed=Math.imul(seed^seed>>>15,2246822507)+1|0)>>>0)/4294967296;
const LOOK=generateRandomCharacter(seeded(7)) as any;
const CELEBS=(STAR as any).celebrities.filter((c:any)=>c.roles.some((r:string)=>['singer','rapper'].includes(r)));
export default function TikTokGallery({which}:{which:string}){
 if(which==='app'){const TikTokPreview=require('./TikTokPreview').default;return <TikTokPreview/>;}
 const artists=which==='artists';
 const list=artists?TIKTOK_SHOTS.filter(s=>s.tier>=1).slice(0,24):which==='1'||which==='all'?TIKTOK_SHOTS:TIKTOK_SHOTS.filter(s=>s.cat===which);
 return <PlayerFaceProvider name="You" appearance={LOOK}>
  <ScrollView style={{flex:1,backgroundColor:'#111'}} contentContainerStyle={{padding:12,flexDirection:'row',flexWrap:'wrap',gap:10}}>
   {list.map((t,i)=>{const c=artists?CELEBS[(i*7)%CELEBS.length]:null;
    return <View key={t.id} style={{width:180,gap:3}} testID={'tt-'+t.id}>
     <View style={{width:180,height:320,borderRadius:8,overflow:'hidden',backgroundColor:'#000'}}>
      <TikTokPicture template={t} look={c?celebLook(c.look):null} song={['Midnight Drive','Gold Rush','Neon Hearts','Paper Planes'][i%4]} name={c?c.name:'You'}/>
     </View>
     <Text style={{color:'#fff',fontSize:11,fontWeight:'800'}}>{CAT_NAMES[t.cat]} · tier {t.tier}</Text>
     <Text style={{color:'#999',fontSize:10}}>{c?c.name:t.id}</Text>
    </View>;})}
  </ScrollView>
  <PoseRenderer/>
 </PlayerFaceProvider>;
}
