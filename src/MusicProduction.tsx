import Text from './CampaignText';
import {View} from 'react-native';
import {GameButton} from './GameUI';
import {MusicStat} from './MusicAssignment';
import {runtime} from './strategy/engine-runtime';
const E:any=runtime;
export default function MusicProduction({game,item,update,onSetup}:{game:any;item:any;update:(fn:(s:any)=>void)=>void;onSetup:()=>void}){
 const pending=game.music?.productions?.find((a:any)=>a.recordId===item.id);
 if(pending)return <View style={{gap:10,padding:13,borderRadius:16,backgroundColor:'#fff7ff'}}><Text style={{fontSize:15,fontWeight:'800',color:'#553663'}}>In production</Text><Text style={{fontSize:13,color:'#80658d'}}>{game.characters.find((c:any)=>c.id===pending.coordinator)?.name}</Text>{pending.features?.length?<Text style={{fontSize:13,color:'#80658d'}}>Featuring {pending.features.map((c:any)=>c.name).join(' & ')}</Text>:null}<View style={{flexDirection:'row',gap:20}}><MusicStat icon="phone" value={`${pending.end-game.day}d`} label="Remaining"/><MusicStat icon="people" value={pending.people} label="Assigned"/></View><GameButton compact label="Recall production" onPress={()=>update(s=>E.cancelProduction(s,pending.id))}/></View>;
 if(item.productionState==='ready')return <Text style={{color:'#417957',fontWeight:'700'}}>✓ Ready to release</Text>;
 return <GameButton selected label={item.kind==='album'?'Produce album':'Produce track'} onPress={onSetup}/>;
}
