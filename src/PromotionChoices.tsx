import {useState} from 'react';
import PromotionArtwork from './PromotionArtwork';
import {FlatList,Pressable,StyleSheet,View} from 'react-native';
import Text from './CampaignText';
const palettes=[['#d5f2ec','#236c61'],['#f3dce7','#98476c'],['#e1ddfa','#6654a0'],['#f3e4cd','#87632e'],['#dce9f7','#436887']];
function palette(id:string){return palettes[[...id].reduce((n,c)=>n+c.charCodeAt(0),0)%palettes.length];}
export default function PromotionChoices({game,item,options,value,onChange}:{game:any;item:any;options:any[];value:string;onChange:(id:string)=>void}){
 const [width,setWidth]=useState(0);
 const columns=width>=320?2:1;
 const tileWidth=width?(width-12*(columns-1))/columns:undefined;
 const selected=options.find(o=>o.group===value);
 return <View style={{flex:1}} onLayout={e=>setWidth(e.nativeEvent.layout.width)}><FlatList key={`promotion-tiles-${columns}`} data={options} numColumns={columns} columnWrapperStyle={columns===2?s.columns:undefined} keyExtractor={o=>o.group} extraData={value} contentContainerStyle={s.list}
 ListEmptyComponent={<Text style={s.description}>No matching promotions. Continue whenever you're ready.</Text>}
 ListFooterComponent={selected?<View style={s.details}><Text style={s.name}>{selected.name}</Text><Text style={s.description}>{selected.description}</Text><Text style={s.benefit}>+{Math.round(selected.boost*100)}% streams & sales · 7 days</Text><Text style={s.description}>Critics’ scores stay the same.</Text></View>:undefined}
 renderItem={({item:o})=>{const team=o.group==='player-team',checked=value===o.group,[,ink]=palette(o.group);

 return <Pressable accessibilityRole="radio" accessibilityLabel={`${o.name}, ${o.groupName}, plus ${Math.round(o.boost*100)} percent streams and sales for seven days${o.reason?`, ${o.reason}`:''}`} accessibilityState={{checked,disabled:!!o.reason}} disabled={!!o.reason} onPress={()=>onChange(checked?'':o.group)} style={[s.tile,{width:tileWidth||'100%'},checked&&s.selected]}>
 <View style={{height:156}} pointerEvents="none">
  <PromotionArtwork group={o.group} game={game} item={item}/>
  {checked?<View style={s.check}><Text style={s.checkText}>✓</Text></View>:null}
 </View>
 <View style={s.copy}><Text style={[s.eyebrow,{color:ink}]}>{team?'YOUR TEAM · FREE':o.groupName}</Text><Text style={s.name}>{o.name}</Text><View style={s.gain}><Text style={s.percent}>+{Math.round(o.boost*100)}%</Text><Text style={s.gainLabel}>streams & sales</Text></View>{o.reason?<Text style={s.unavailable}>{o.reason}</Text>:null}</View>
 </Pressable>;
 }}/></View>;
}
const s=StyleSheet.create({list:{gap:14,paddingBottom:16},columns:{gap:12},tile:{borderRadius:20,borderWidth:2,borderColor:'#e3d8e9',backgroundColor:'#fffdfd',overflow:'hidden'},selected:{borderColor:'#8847b0',backgroundColor:'#f8efff'},check:{position:'absolute',right:8,top:8,backgroundColor:'#6f3297',width:27,height:27,borderRadius:14,alignItems:'center',justifyContent:'center'},checkText:{fontSize:18,color:'#fff',fontWeight:'900'},copy:{padding:12,gap:8},eyebrow:{fontSize:12,fontWeight:'800',lineHeight:17},name:{fontSize:17,lineHeight:22,fontWeight:'800',color:'#392449'},gain:{borderTopWidth:1,borderColor:'#e5dce9',paddingTop:8,gap:2},percent:{fontSize:23,fontWeight:'900',color:'#4f3265'},gainLabel:{fontSize:13,fontWeight:'600',color:'#695773'},unavailable:{fontSize:13,lineHeight:18,color:'#95634d'},details:{padding:18,borderRadius:18,backgroundColor:'#e9dff2',gap:8},description:{fontSize:15,lineHeight:22,color:'#614f6b'},benefit:{fontSize:16,lineHeight:22,fontWeight:'800',color:'#50306b'}});
