import {useState} from 'react';
import {isVice} from '../../../strategy/classic-vice.js';
import {Image,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {Modal} from '../NoticeModal';
import Text from '../../CampaignText';
import TextInput from '../../LocalizedTextInput';
import {A,Art,IMG,Ionicons,Tap,pkgById,seed} from './kit';
import type {P} from '../ui';

// EP1 browserPages/BrowserScreen.tsx, metacritic/page.tsx, metacritic/list and metacritic/[id].tsx. Pitchfork lives in PitchforkSite.tsx.

// ---------- Browser ----------
// Each shortcut is a small site tile: the site's own initial on its own colours. Forbes lives here, not in the Apps grid.
const POPSTAR_SHORTCUTS=[{mark:'F',bg:'#181716',fg:'#fff',title:'Forbes',route:'forbes'},{mark:'m',bg:'#000',fg:'#fff',title:'Metacritic',route:'metacritic'},{mark:'P',bg:'#fff',fg:'#111',ring:'#ff3530',title:'Pitchfork',route:'pitchfork'}];
// Vice City has no album reviews: Metacritic and Pitchfork stay in the other cities, and the Street Ledger takes their place.
const VICE_SHORTCUTS=[{mark:'F',bg:'#181716',fg:'#fff',title:'Forbes',route:'forbes'},{mark:'L',bg:'#110E30',fg:'#4FE3E8',ring:'#FF4FA3',title:'Rankings',route:'ledger'}];
export function BrowserApp({game,go,back}:P){
 const [search,setSearch]=useState(false);
 const SHORTCUTS=isVice(game?.star?.city||'vicecity')?VICE_SHORTCUTS:POPSTAR_SHORTCUTS;
 return <View style={{flex:1,backgroundColor:'#f5f5f5'}}>
  <View style={br.header}>
   <View style={br.nav}>
    <Pressable accessibilityLabel="Back" style={br.navButton} onPress={back}><Ionicons name="arrow-back" size={24} color="#333"/></Pressable>
    <View style={[br.navButton,{opacity:.5}]}><Ionicons name="arrow-forward" size={24} color="#666"/></View>
   </View>
   <Pressable accessibilityRole="button" style={br.search} onPress={()=>setSearch(true)}><Ionicons name="search" size={20} color="#666" style={{marginRight:8}}/><Text style={br.searchText}>Search or type URL</Text></Pressable>
   <View style={br.navButton}><Ionicons name="menu" size={24} color="#666"/></View>
  </View>
  <ScrollView>
   <View style={{alignItems:'center',marginTop:100}}><Image source={IMG.browserLogo} style={{width:272,height:92}} resizeMode="contain"/></View>
   <View style={br.shortcuts}>{SHORTCUTS.map(s=><Tap key={s.route} label={s.title} style={br.shortcut} onPress={()=>go({name:s.route})}><View style={[br.tile,{backgroundColor:s.bg,borderColor:s.ring||s.bg}]}><Text translate={false} style={[br.tileMark,{color:s.fg}]}>{s.mark}</Text></View><Text style={br.shortcutTitle}>{s.title}</Text></Tap>)}</View>
  </ScrollView>
  <Modal visible={search} transparent animationType="slide" onRequestClose={()=>setSearch(false)}>
   <View style={br.shade}><View style={br.sheet}>
    <View style={{alignItems:'flex-end'}}><Pressable accessibilityLabel="Close" onPress={()=>setSearch(false)} style={{padding:4}}><Ionicons name="close" size={24} color="#333"/></Pressable></View>
    <Text style={br.sheetTitle}>Quick Navigation</Text>
    <Text style={{fontSize:14,color:'#666',marginBottom:8}}>Recent Searches</Text>
    {SHORTCUTS.map(s=><Tap key={s.route} style={br.sheetItem} onPress={()=>{setSearch(false);go({name:s.route});}}><Text style={{fontSize:16,color:'#333'}}>{s.title}</Text></Tap>)}
   </View></View>
  </Modal>
 </View>;
}
const br=StyleSheet.create({
 header:{flexDirection:'row',alignItems:'center',padding:8,backgroundColor:'#fff',borderBottomWidth:1,borderBottomColor:'#eee',height:56},
 nav:{flexDirection:'row',alignItems:'center',marginRight:8},
 navButton:{width:40,height:40,justifyContent:'center',alignItems:'center',borderRadius:20},
 search:{flex:1,flexDirection:'row',alignItems:'center',backgroundColor:'#f1f3f4',marginHorizontal:8,paddingHorizontal:16,borderRadius:24,height:40},
 searchText:{color:'#666',fontSize:14,flex:1},
 shortcuts:{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',marginTop:32,padding:16,maxWidth:600,alignSelf:'center'},
 shortcut:{width:100,height:100,margin:8,alignItems:'center',justifyContent:'center',backgroundColor:'#fff',borderRadius:8,elevation:2,shadowColor:'#000',shadowOffset:{width:0,height:2},shadowOpacity:.1,shadowRadius:4},
 shortcutTitle:{fontSize:12,color:'#333',textAlign:'center',paddingHorizontal:4},
 tile:{width:44,height:44,borderRadius:22,borderWidth:2,alignItems:'center',justifyContent:'center',marginBottom:8},
 tileMark:{fontSize:24,fontWeight:'800',fontFamily:'Georgia',marginTop:-2},
 shade:{flex:1,backgroundColor:'rgba(0,0,0,.5)',justifyContent:'flex-end'},
 sheet:{backgroundColor:'#fff',borderTopLeftRadius:16,borderTopRightRadius:16,padding:16,maxHeight:'80%',paddingBottom:32},
 sheetTitle:{fontSize:20,fontWeight:'bold',marginBottom:16,color:'#333'},
 sheetItem:{paddingVertical:12,paddingHorizontal:16,borderBottomWidth:1,borderBottomColor:'#eee'},
});

// ---------- Metacritic ----------
// The Metacritic screens live in Metacritic.tsx.
export {MetacriticHome,MetacriticList,MetacriticDetail} from './Metacritic';

