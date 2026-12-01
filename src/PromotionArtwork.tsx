import {useState} from 'react';
import Text from './CampaignText';
import {Image,StyleSheet,View} from 'react-native';
import {promotionArt} from './promotion-art-assets';
import MusicCover from './MusicCover';
import CampaignPortrait from './CampaignPortrait';
// The setting follows the actual offer, never the tile index or a random layout.
const settings:Record<string,string>={
 'player-team':'phone',comedy:'sketch',alumni:'reunion',spotify:'challenge',gaming:'stream',fashion:'runway',models:'diary',rock:'band',country:'acoustic',latin:'bilingual',afrobeats:'djFans',kpop:'fanclub',edm:'decks',apple:'songwriting',producers:'studio',council:'campaign',nightlife:'club',beauty:'vanity',wellness:'workout',athletes:'court',drag:'cabaret',internetComedy:'sketch',radio:'podcast',politics:'podium',philanthropy:'benefit',spiritual:'circle',agency:'interview',reality:'feed',royalty:'brunch',modelsBirthday:'fashionParty',tabloid:'headlines',prestigeActors:'books',aeg:'afterhours',retail:'playlist',mainstream:'couch',police:'dinner',wellnessFriends:'interview',legacy:'trio',hollywood:'pool',encoreGuests:'backstage',families:'holiday',students:'reunion',taste:'record',genZ:'reaction',masquerade:'reveal',couples:'duet',birthdayBardi:'birthday',popBoys:'feed',youngHollywood:'interview',parents:'weekend',rosaliaGuests:'decks',hotGirlGuests:'fanclub',royalGuests:'couch',vacationFriends:'travel',lgbtq:'feed',court:'cinema',underground:'club',badCompany:'reaction',rnb:'afterhours',sadBoys:'cinema',indie:'songwriting',comedyFriends:'sketch',luxury:'runway',closeFriends:'private',bardiFriends:'circle',duaFriends:'travel',screenFriends:'cinema',girlsNight:'vanity',rapCollaborators:'relay',web:'band',otf:'relay',regionalRap:'circle',opium:'midnight'};
const colors:Record<string,string>={stream:'#badce1',runway:'#ead5db',studio:'#d8d2ea',podcast:'#e5cdbd',club:'#bcb4d7',afterhours:'#c5bfd8',midnight:'#b9bed8',travel:'#c9e5df',pool:'#b9e3e4',workout:'#d4dfbc',court:'#e4c8ad',vanity:'#ead4df',cabaret:'#d7b5cb',birthday:'#edd5bc',holiday:'#d6e2d2',cinema:'#d0d3db'};
export default function PromotionArtwork({group,game,item}:{group:string;game:any;item:any}){
 const [width,setWidth]=useState(0);
 const scale=Math.min(1,Math.max(0,(width-12)/180));
 const kind=settings[group]||'record',bg=colors[kind]||'#e4ddea';
 const members=game.characters.filter((c:any)=>group==='player-team'?c.side==='movement'&&c.id!=='ivan':c.group===group).slice(0,3);
 const host=members[0]||game.characters.find((c:any)=>c.id==='ivan');
 const phone=['phone','challenge','diary','feed','reaction','duet','private','midnight','relay'].includes(kind);

 const social=['reunion','circle','fanclub','trio','bilingual'].includes(kind);
 const table=['brunch','dinner','weekend','couch','interview','podcast'].includes(kind);
 const cover=phone?(kind==='phone'?{left:67,top:59,size:48}:{left:68,top:101,size:24}):kind==='record'?{left:44,top:41,size:73}:kind==='campaign'?{left:70,top:38,size:49}:kind==='playlist'?{left:32,top:34,size:42}:['books','songwriting'].includes(kind)?{left:101,top:81,size:39}:{left:14,top:104,size:35};
 const portrait=(c:any,x:number,y:number,w:number,h:number)=>c?<View key={`${c.id}:${x}`} style={{position:'absolute',left:x,top:y,width:w,height:h,borderRadius:phone?5:12,overflow:'hidden',backgroundColor:phone?'#e8e1ee':'#ffffff70'}}><CampaignPortrait character={c} style={{width:w,height:h}}/></View>:null;
 return <View style={[s.frame,{backgroundColor:bg}]} onLayout={e=>setWidth(e.nativeEvent.layout.width)} pointerEvents="none"><View style={[s.canvas,{left:(width-180)/2,top:0,transform:[{scale}]}]}>
 {kind==='phone'?<View style={s.originalPhone}><View style={s.speaker}/><MusicCover item={item} size={68}/><View style={s.phoneFooter}><Text style={s.heart}>♡</Text><View style={s.postLine}/></View></View>:<>
 <Image source={promotionArt[kind].back} style={s.layer} resizeMode="contain"/>
 {!phone&&!['campaign','record','playlist','books','songwriting','workout','court','pool','travel','holiday','birthday'].includes(kind)?social?<>{members.map((c:any,i:number)=>portrait(c,18+i*46,40+(i%2)*9,57,81))}</>:portrait(host,kind==='stream'?28:table?25:63,kind==='stream'?31:table?30:kind==='headlines'?50:28,kind==='stream'?66:table?65:59,kind==='stream'?64:table?77:85):['workout','court','pool','travel','birthday'].includes(kind)?portrait(host,36,38,65,87):null}
 {phone&&kind!=='phone'?portrait(host,68, 40,46,52):null}
 <View style={{position:'absolute',left:cover.left,top:cover.top,borderWidth:0}}><MusicCover item={item} size={cover.size}/></View>
 {promotionArt[kind].front?<Image source={promotionArt[kind].front} style={s.layer} resizeMode="contain"/>:null}
 </>}
 </View></View>;
}
const s=StyleSheet.create({frame:{height:156,width:'100%',overflow:'hidden'},canvas:{position:'absolute',width:180,height:156},layer:{position:'absolute',left:0,top:0,width:180,height:156},originalPhone:{position:'absolute',left:47,top:17,width:86,padding:6,borderWidth:3,borderColor:'#382e48',borderRadius:13,backgroundColor:'#fff',transform:[{rotate:'-9deg'}]},speaker:{width:24,height:4,borderRadius:4,backgroundColor:'#382e48',alignSelf:'center',marginBottom:7},phoneFooter:{flexDirection:'row',alignItems:'center',gap:8,height:24},heart:{color:'#236c61',fontSize:17},postLine:{width:32,height:3,borderRadius:2,backgroundColor:'#236c61'}});
