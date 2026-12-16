import Text from './CampaignText';
import {useEffect,useRef,useState} from 'react';
import type {ScrollViewInstance} from 'react-native';
import BodyPartPicker,{type BodyPart} from './BodyPartPicker';
import {SafeAreaView} from 'react-native-safe-area-context';
import {ActivityIndicator,Image,Pressable,ScrollView,StyleSheet,View,useWindowDimensions} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {StatusBar} from 'expo-status-bar';
import {LinearGradient} from './RoundedLinearGradient';
import Character from './Character';
import {C,CandyButton,CreatorBackdrop,StreamStage} from './CreatorStage';
import {F} from './classic/vice/theme';
import {customizerRows,setCustomizer,customizerOptionName,customizerSwatches,outfitSection,fabricKind,fabricShown} from './customizer-rows.mjs';
import {FABRIC_SWATCHES} from './fabric-swatches';
import {storyAppearance} from './story-appearance.mjs';
import {generateRandomCharacter} from './random-character.mjs';
import type {Appearance} from './character-types';
import DevCopyLook from './DevCopyLook';
import {sound} from './audio';
import {tapHaptic} from './haptics';

// Fantasy World's look editor, on parchment. Your hero stands big in the castle courtyard while the townsfolk remark
// on every change; below, a vellum card of chips, colour swatches and real fabric swatches (cut from the character
// file) with their names, so leather, linen and mail are easy to find.
const categories=[{id:'Face',icon:'happy',color:C.hot},{id:'Hair',icon:'cut',color:C.grape},{id:'Outfit',icon:'shirt',color:C.sky},{id:'Accessories',icon:'diamond',color:C.sun}] as const;
type Category=typeof categories[number]['id'];
const names:Record<string,string>={bodyType:'Build',skinTone:'Skin tone',torsoStyle:'Body',headStyle:'Face shape & beard',eyes:'Eyes',eyebrows:'Brows',nose:'Nose',mouth:'Expression',lipColor:'Lip color',maleHairStyle:'Short & cropped',femaleHairStyle:'Long & styled',hairColor:'Hair color',sideFringe:'Side fringe',shirtStyle:'Top',femaleShirtStyle:'Top',shirtVariant:'Top fabric',femaleShirtVariant:'Top fabric',vestStyle:'Outerwear',outerwearVariant:'Outerwear fabric',frontSleeveStyle:'Sleeves',frontShoulderSleeveVariant:'Sleeve fabric',frontShortSleeveVariant:'Sleeve fabric',frontExtendedSleeveVariant:'Sleeve fabric',frontArmStyle:'Lower sleeves',frontFullSleeveVariant:'Lower sleeve fabric',frontThighStyle:'Bottoms',frontThighPantsVariant:'Hose',frontThighShortsVariant:'Shorts fabric',frontShinStyle:'Trouser length',frontShinPantsVariant:'Lower fabric',frontShinPants2Variant:'Lower fabric',shoes:'Shoes',shoeColor:'Shoe color',bootShinLength:'Boot height',waistClothingVariant:'Waist fabric',headwear:'Headwear',headwearColor:'Headwear color',necklace:'Necklace',pendant:'Pendant',jewelryColor:'Jewelry color',earrings:'Earrings',glasses:'Glasses',wristAccessory:'Wristwear',garb:'Garb',garbBoots:'Boots',armourStyle:'Armour',armourHelmet:'Helm'};
const idle={id:1,sequence:0};
const ART={height:.733,feet:.8,lean:.075};
type Control={name:string;value:number;options:{value:number;label:string}[];appearance?:Appearance};
/** The words around the editor. The new-game creator uses the defaults; the dressing room at home passes its own. */
export type CustomizerCopy={eyebrow:string;title:string;cancel:string;save:string;unchanged?:string};
const CREATE_COPY:CustomizerCopy={eyebrow:'YOUR SIGNATURE LOOK',title:'Make it yours',cancel:'Cancel',save:'Save my look'};

/** One option row: chips for styles, round colour swatches, or fabric swatches with names. */
function OptionRow({control,focused,accent,onPick,onLayout}:{control:Control;focused:boolean;accent:string;onPick:(value:number)=>void;onLayout:(y:number)=>void}){
 const label=names[control.name]||control.name,swatches=(customizerSwatches as Record<string,string[]>)[control.name],fabric=fabricKind(control.name,control.appearance) as string|null;
 const row=useRef<ScrollViewInstance>(null),spots=useRef<Record<number,number>>({});
 // Wait a frame: a fabric row reorders when the top's cut changes, so positions settle after layout.
 useEffect(()=>{const t=setTimeout(()=>{const x=spots.current[control.value];if(x!==undefined)row.current?.scrollTo({x:Math.max(0,x-48),animated:true});},60);return()=>clearTimeout(t);},[control.value]);
 const pick=(value:number)=>{if(value===control.value)return;sound('ui-click');tapHaptic();onPick(value);};
 return <View onLayout={e=>onLayout(e.nativeEvent.layout.y)} style={[s.row,focused&&{backgroundColor:accent+'14',borderColor:accent+'40'}]}>
  <View style={s.rowHead}>
   <Text style={s.rowLabel}>{label}</Text>
   <View style={[s.valuePill,{backgroundColor:accent+'1F'}]}><Text accessibilityLiveRegion="polite" numberOfLines={1} style={[s.rowValue,{color:accent}]}>{customizerOptionName(control,control.value)}</Text></View>
  </View>
  <ScrollView ref={row} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:fabric?8:swatches?10:7,paddingRight:12,paddingVertical:2,alignItems:fabric?'flex-start':'center'}}>
   {control.options.map((o,i)=>{const on=o.value===control.value,name=customizerOptionName(control,o.value);
    const place=(x:number)=>{spots.current[o.value]=x;if(on)row.current?.scrollTo({x:Math.max(0,x-48),animated:false});};
    const a11y={accessibilityRole:'radio' as const,accessibilityLabel:`${label}: ${name}`,accessibilityState:{selected:on,checked:on},onLayout:(e:any)=>place(e.nativeEvent.layout.x),onPress:()=>pick(o.value)};
    if(fabric)return <Pressable key={o.value} {...a11y} style={({pressed})=>[s.fabric,pressed&&{transform:[{scale:.93}]}]}>
      <View style={[s.fabricRing,on&&{borderColor:accent,backgroundColor:accent+'22'}]}>
       {o.value?<Image source={FABRIC_SWATCHES[`${fabric}-${fabricShown(control.name,o.value,control.appearance)}`]} style={s.fabricImg}/>:<View style={[s.fabricImg,s.fabricNone]}><Ionicons name="close" size={20} color={C.faint}/></View>}
       {on?<View style={[s.fabricTick,{backgroundColor:accent}]}><Ionicons name="checkmark" size={11} color="#fff"/></View>:null}
      </View>
      <Text numberOfLines={2} style={[s.fabricName,on&&{color:C.ink,fontFamily:F.heavy}]}>{name}</Text>
     </Pressable>;
    if(swatches)return <Pressable key={o.value} {...a11y} hitSlop={4} style={({pressed})=>[s.swatchRing,on&&{borderColor:accent},pressed&&{transform:[{scale:.92}]}]}>
      <View style={[s.swatch,{backgroundColor:swatches[i]||'#888'}]}/>
     </Pressable>;
    return <Pressable key={o.value} {...a11y} style={({pressed})=>[s.chip,on&&{borderColor:'transparent'},pressed&&{transform:[{scale:.95}]}]}>
      {on?<LinearGradient colors={[accent,accent+'CC']} start={{x:0,y:0}} end={{x:1,y:1}} style={[StyleSheet.absoluteFill,{borderRadius:14}]}/>:null}
      <Text numberOfLines={1} style={[s.chipText,on&&{color:'#fff'}]}>{name}</Text>
     </Pressable>;})}
  </ScrollView>
 </View>;
}

/** `locked` rows are hidden and kept as they are, even by Shuffle (the dressing room locks build, skin tone and nose). */
export default function PlayerCustomization({appearance,onSave,onCancel,copy=CREATE_COPY,locked=[]}:{appearance:Appearance;onSave:(a:Appearance)=>void;onCancel:()=>void;copy?:CustomizerCopy;locked?:string[]}){
 const [draft,setDraft]=useState<Appearance>(()=>storyAppearance(appearance));
 const [history,setHistory]=useState<Appearance[]>([]);
 const [category,setCategory]=useState<Category>('Face');
 const [outfitTab,setOutfitTab]=useState('Garb');
 const [field,setField]=useState('skinTone');
 const [load,setLoad]=useState('loading');
 const [beat,setBeat]=useState(0);
 const list=useRef<ScrollViewInstance>(null);
 const rowPositions=useRef<Record<string,number>>({});
 const [selectedPart,setSelectedPart]=useState<string>();
 const {width,height}=useWindowDimensions();const wide=width>=760;
 const accent=categories.find(c=>c.id===category)!.color;
 const fields:Control[]=customizerRows(draft,category,category==='Outfit'?outfitTab:null).filter((c:{name:string})=>!locked.includes(c.name));
 const [start]=useState(draft),changed=!copy.unchanged||JSON.stringify(draft)!==JSON.stringify(start);
 const keepLocked=(next:Appearance)=>{const out={...next};for(const k of locked)if(k in draft)out[k]=draft[k];return out;};
 function scrollToField(name:string){list.current?.scrollTo({y:Math.max(0,(rowPositions.current[name]??0)-6),animated:true});}
 useEffect(()=>{if(field)scrollToField(field);else list.current?.scrollTo({y:0,animated:false});},[category,outfitTab,field]);
 function selectPart(part:BodyPart){
  const nextCategory:Category=part.id==='face'?'Face':part.id==='hair'?'Hair':'Outfit';
  // Body, arms and shoulders open the garment (or the armour while it's on); legs the hose; feet the boots.
  const armoured=(draft.armourStyle??0)>0;
  const nextField=part.id==='hair'?(draft.hairSet===2||draft.bodyType===1?'femaleHairStyle':'maleHairStyle')
   :part.id==='face'?part.control
   :/Shoe$/.test(part.id)?(armoured?'armourStyle':'garbBoots')
   :/Thigh$|Shin$/.test(part.id)?(armoured?'armourStyle':'frontThighPantsVariant')
   :armoured?'armourStyle':'garb';
  sound('ui-click');setSelectedPart(part.id);setCategory(nextCategory);if(nextCategory==='Outfit')setOutfitTab(outfitSection(nextField));setField(nextField);
  scrollToField(nextField);
 }
 function update(value:Appearance){setHistory(h=>[...h.slice(-19),draft]);setDraft(storyAppearance(value));setBeat(b=>b+1);}
 const undo=()=>{if(!history.length)return;sound('ui-click');tapHaptic();setDraft(history[history.length-1]);setHistory(h=>h.slice(0,-1));};
 const shuffle=()=>{sound('ui-click');tapHaptic();update(keepLocked(generateRandomCharacter(Math.random,{bodyType:draft.bodyType as 0|1})));};
 const [measured,setMeasured]=useState<{w:number;h:number}>();
 const stageH=wide?Math.max(420,height-200):Math.max(260,Math.min(400,height*.38));
 const stageW=measured?.w??(wide?width-440:width-28);
 const art=(stageH*.88)/ART.height,floor=stageH*.92;
 return <CreatorBackdrop><StatusBar style="dark"/><SafeAreaView style={{flex:1}}>
  <View style={s.header}>
   <Pressable accessibilityRole="button" onPress={onCancel} hitSlop={12} style={s.headerSide}><View style={s.headerBtn}><Ionicons name="close" size={16} color={C.ink}/><Text style={s.headerBtnText}>{copy.cancel}</Text></View></Pressable>
   <View style={{alignItems:'center',flex:1}}><Text style={s.eyebrow}>{copy.eyebrow}</Text><Text numberOfLines={1} adjustsFontSizeToFit style={s.title}>{copy.title}</Text></View>
   <Pressable accessibilityRole="button" accessibilityLabel="Undo last change" disabled={!history.length} onPress={undo} hitSlop={12} style={[s.headerSide,{alignItems:'flex-end',opacity:history.length?1:.4}]}>
    <View style={s.headerBtn}><Ionicons name="arrow-undo" size={15} color={C.grape}/><Text style={[s.headerBtnText,{color:C.grape}]}>Undo</Text></View>
   </Pressable>
  </View>
  <View style={{flex:1,flexDirection:wide?'row':'column',paddingHorizontal:14,gap:wide?14:0}}>
   {/* Stage */}
   <View onLayout={e=>{const {width:w,height:h}=e.nativeEvent.layout;if(w>0&&(w!==measured?.w||h!==measured?.h))setMeasured({w,h});}} style={wide?{flex:1}:undefined}>
    <StreamStage beat={beat} height={stageH} compactChat>
     <View style={{position:'absolute',width:art,height:art,left:(stageW-6-art)/2-art*ART.lean,top:floor-art*ART.feet}}>
      <Character appearance={{...draft,musicMode:0,talkMode:0}} action={idle} onLoadState={setLoad} style={{flex:1}}/>
      {load==='ready'&&<BodyPartPicker onSelect={selectPart} selected={selectedPart}/>}
     </View>
     {load==='ready'&&<View pointerEvents="none" style={s.hintPill}><Ionicons name="hand-left" size={11} color={C.grape}/><Text style={s.hint}>Tap your hero to jump to a part</Text></View>}
     <Pressable accessibilityRole="button" accessibilityLabel="Shuffle look" disabled={load!=='ready'} onPressIn={()=>sound('ui-click')} onPress={shuffle} style={({pressed})=>[s.dock,{opacity:load==='ready'?1:.45,transform:[{scale:pressed?.92:1}]}]}>
      <LinearGradient colors={['#4A6CB0',C.sky,'#1E3770']} start={{x:0,y:0}} end={{x:1,y:1}} style={s.dockIcon}><Ionicons name="dice" size={24} color="#fff"/></LinearGradient>
      <Text style={s.dockText}>Shuffle</Text>
     </Pressable>
     {load!=='ready'&&<View style={[StyleSheet.absoluteFill,{alignItems:'center',justifyContent:'center',gap:8,backgroundColor:'rgba(244,236,216,.6)'}]}><ActivityIndicator color={C.grape}/><Text style={s.hint}>{load==='error'?'Preview could not load. Go back and try again.':'Getting your look ready…'}</Text></View>}
    </StreamStage>
   </View>
   {/* Options panel */}
   <View style={[s.panel,wide?{width:420,marginBottom:4}:{marginTop:-18}]}>
    <View accessibilityRole="tablist" style={s.tabs}>{categories.map(tab=>{const on=category===tab.id;return <Pressable key={tab.id} accessibilityRole="tab" accessibilityLabel={tab.id} accessibilityState={{selected:on}} onPressIn={()=>sound('ui-click')} onPress={()=>{setCategory(tab.id);setField('');}} style={{flex:1}}>
     <View style={[s.tab,on&&{backgroundColor:tab.color}]}>
      <Ionicons name={tab.icon} size={17} color={on?'#fff':tab.color}/>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[s.tabText,on&&{color:'#fff'}]}>{tab.id}</Text>
     </View>
    </Pressable>;})}</View>
    {category==='Outfit'&&<View accessibilityRole="tablist" style={{flexDirection:'row',gap:6,marginTop:8}}>{[['Garb','shirt-outline'],['Armour','shield-outline'],['Hose & boots','footsteps-outline']].map(([tab,icon])=>{const on=outfitTab===tab;return <Pressable key={tab} accessibilityRole="tab" accessibilityState={{selected:on}} onPressIn={()=>sound('ui-click')} onPress={()=>{setOutfitTab(tab);setField('');}} style={[s.subTab,on&&{borderColor:accent,backgroundColor:accent+'14'}]}><Ionicons name={icon as any} size={14} color={on?accent:C.soft}/><Text style={[s.subTabText,on&&{color:accent}]}>{tab}</Text></Pressable>;})}</View>}
    <ScrollView ref={list} style={{flex:1}} contentContainerStyle={{paddingTop:6,paddingBottom:14}} showsVerticalScrollIndicator={false}>
     {fields.map(control=><OptionRow key={control.name} control={control} accent={accent} focused={field===control.name}
      onLayout={y=>{rowPositions.current[control.name]=y;if(field===control.name)scrollToField(field);}}
      onPick={value=>{setField(control.name);update(setCustomizer(draft,control,value));}}/>)}
     {__DEV__?<View style={{paddingTop:12,paddingHorizontal:4}}><DevCopyLook appearance={draft}/></View>:null}
    </ScrollView>
   </View>
  </View>
  <View style={{paddingHorizontal:14,paddingTop:10,paddingBottom:8,gap:6}}>
   {!changed&&copy.unchanged?<Text style={[s.hint,{textAlign:'center'}]}>{copy.unchanged}</Text>:null}
   <CandyButton icon="sparkles" label={copy.save} disabled={load!=='ready'||!changed} onPress={()=>onSave(draft)}/>
  </View>
 </SafeAreaView></CreatorBackdrop>;
}

const s=StyleSheet.create({
 header:{flexDirection:'row',alignItems:'center',paddingHorizontal:14,paddingTop:6,paddingBottom:8},
 headerSide:{width:86},
 headerBtn:{flexDirection:'row',alignItems:'center',gap:4,alignSelf:'flex-start',paddingHorizontal:10,height:32,borderRadius:12,backgroundColor:'rgba(255,255,255,.8)'},
 headerBtnText:{fontFamily:F.caps,fontSize:13,color:C.ink},
 eyebrow:{fontFamily:F.mono,color:C.live,fontSize:10,letterSpacing:2.2},
 title:{fontFamily:F.heavy,fontSize:24,color:C.ink,letterSpacing:-.3},
 hintPill:{position:'absolute',top:44,alignSelf:'center',flexDirection:'row',alignItems:'center',gap:5,paddingHorizontal:10,paddingVertical:4,borderRadius:12,backgroundColor:'rgba(255,255,255,.85)'},
 hint:{fontFamily:F.semi,fontSize:11,color:C.soft},
 dock:{position:'absolute',right:12,bottom:30,alignItems:'center',gap:3,padding:6,borderRadius:18,backgroundColor:'rgba(255,255,255,.85)'},
 dockIcon:{width:46,height:46,borderRadius:15,alignItems:'center',justifyContent:'center'},
 dockText:{fontFamily:F.caps,fontSize:10,color:C.ink},
 panel:{flex:1,minHeight:190,backgroundColor:C.card,borderRadius:26,borderWidth:1,borderColor:C.cardEdge,paddingHorizontal:10,paddingTop:10,shadowColor:'#3C2610',shadowOpacity:.14,shadowRadius:16,shadowOffset:{width:0,height:-2},elevation:4},
 tabs:{flexDirection:'row',padding:4,gap:4,borderRadius:18,backgroundColor:'#EFE5CF'},
 tab:{borderRadius:14,paddingVertical:7,paddingHorizontal:2,alignItems:'center',gap:2},
 tabText:{fontFamily:F.caps,color:C.ink,fontSize:11},
 subTab:{flex:1,flexDirection:'row',gap:5,minHeight:34,alignItems:'center',justifyContent:'center',borderRadius:12,borderWidth:1.5,borderColor:'#E4D9C1',backgroundColor:'#FAF8FF'},
 subTabText:{fontFamily:F.caps,fontSize:12,color:C.soft},
 row:{paddingVertical:10,paddingLeft:8,gap:9,borderRadius:16,borderWidth:1.5,borderColor:'transparent',marginTop:4},
 rowHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10,paddingRight:8},
 rowLabel:{fontFamily:F.heavy,color:C.ink,fontSize:14},
 valuePill:{flexShrink:1,paddingHorizontal:9,paddingVertical:3,borderRadius:9},
 rowValue:{fontFamily:F.caps,fontSize:12},
 chip:{minHeight:38,paddingHorizontal:14,borderRadius:14,borderWidth:1.5,borderColor:'#E4D9C1',backgroundColor:'#FFFAEE',alignItems:'center',justifyContent:'center',overflow:'hidden'},
 chipText:{fontFamily:F.caps,color:C.ink,fontSize:12.5},
 swatchRing:{width:42,height:42,borderRadius:21,padding:3,borderWidth:2.5,borderColor:'transparent'},
 swatch:{flex:1,borderRadius:16,borderWidth:1,borderColor:'rgba(0,0,0,.08)'},
 fabric:{width:66,alignItems:'center',gap:4},
 fabricRing:{width:60,height:60,borderRadius:30,padding:3,borderWidth:2.5,borderColor:'transparent'},
 fabricImg:{width:49,height:49,borderRadius:25},
 fabricNone:{backgroundColor:'#EFE5CF',alignItems:'center',justifyContent:'center'},
 fabricTick:{position:'absolute',right:-2,top:-2,width:18,height:18,borderRadius:9,alignItems:'center',justifyContent:'center',borderWidth:2,borderColor:'#fff'},
 fabricName:{fontFamily:F.semi,fontSize:10.5,lineHeight:13,color:C.soft,textAlign:'center'},
});
