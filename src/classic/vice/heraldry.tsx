import {Image,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import Text from '../../CampaignText';
import TextInput from '../../LocalizedTextInput';
import {tapHaptic} from '../../haptics';
import {bottleArt,capArt} from '../../brand-art';
import {F,V} from './theme';

// Fantasy World's pictures for what you own and what you make, drawn from shapes and type instead of the template's
// photo art (no cars, jets, handbags, tees or lipsticks):
//  · Crest: a heraldic shield with one charge (a knight for a mount, a rook for a hall, an initial for anything else).
//  · SigilWare: one of your own wares with your sigil on it (mead and scented oils in a stoppered flask, cloaks,
//    shields and candles). It reads the same design fields as the template's product designer, so prices and saves
//    are unchanged.
//  · WareDesigner: the workroom where you choose the make, colour and seal of a batch.

/** "12K gold", "4.5M gold". */
export function goldShort(n:number){
 const t=(v:number)=>{const s=v.toFixed(v>=100?0:1);return s.endsWith('.0')?s.slice(0,-2):s;};
 const a=Math.abs(n||0),sign=n<0?'-':'';
 return a>=1e9?`${sign}${t(a/1e9)}B gold`:a>=1e6?`${sign}${t(a/1e6)}M gold`:a>=1e4?`${sign}${Math.round(a/1e3)}K gold`:`${sign}${Math.round(a).toLocaleString('en-US')} gold`;
}

// ---------- the crest ----------
export function Crest({glyph,size=56,field=V.cyan,charge='#F4E3B0',style}:{glyph:string;size?:number;field?:string;charge?:string;style?:any}){
 const w=size,h=Math.round(size*1.16);
 return <View accessible={false} style={[{width:w,height:h,alignItems:'center',justifyContent:'center'},style]}>
  <View style={{position:'absolute',top:0,left:0,width:w,height:h,backgroundColor:field,borderWidth:Math.max(2,size*.05),borderColor:V.amber,borderTopLeftRadius:size*.08,borderTopRightRadius:size*.08,borderBottomLeftRadius:w/2,borderBottomRightRadius:w/2}}/>
  <View style={{position:'absolute',top:size*.1,left:size*.1,right:size*.1,bottom:size*.16,borderWidth:1,borderColor:'rgba(244,227,176,.35)',borderTopLeftRadius:size*.05,borderTopRightRadius:size*.05,borderBottomLeftRadius:w/2,borderBottomRightRadius:w/2}}/>
  <Text style={{fontFamily:glyph.length===1&&/[A-Z]/.test(glyph)?F.display:undefined,fontSize:size*.5,lineHeight:size*.62,color:charge,marginTop:-size*.06,textAlign:'center'}}>{glyph}</Text>
 </View>;
}

// ---------- your own wares ----------
// The template's product types are the save keys; this world sells them as these.
export const WARE_NAMES:Record<string,string>={Fragrance:'Scented oils',Other:'Mead',Clothing:'Cloaks',Makeup:'Shields',Skincare:'Candles'};
export const wareName=(type:string)=>WARE_NAMES[type]||type;
/** Where each kind of ware is sold. */
export const WARE_SHOPS:Record<string,string>={
 Fragrance:"Maera's flower stall in Novigrad",
 Other:'The Prancing Pony in Bree and The Three Broomsticks in Hogsmeade',
 Clothing:'the cloth-sellers of Flea Bottom in King’s Landing',
 Makeup:'Hal’s forge on the Street of Steel',
 Skincare:'the chandlers of Hogsmeade',
};
export const shopsFor=(type:string)=>WARE_SHOPS[type]||WARE_SHOPS.Other;
const COLORS=['#9c65d5','#f1a8c4','#252838','#ece3ce','#36a3a0','#a52d47'];
const COLOR_NAMES=['Amethyst','Rose madder','Night','Bone','Verdigris','Dragon red'];
const INKS=['#342038','#fff5e6','#d4ae65','#d58e94'],INK_NAMES=['Iron-gall','Chalk','Gold leaf','Copper'];
const CAPS=['#d4ae65','#c9cad6','#d58e94','#18141b'],CAP_NAMES=['Gold','Silver','Copper','Black wax'];
const isFlask=(type:string)=>type==='Fragrance'||type==='Other'||!WARE_NAMES[type];
/** The six makes of each ware (the save's productShape / bottleShape). */
export const MAKES:Record<string,string[]>={
 flask:['Stoppered flask','Round flagon','Cut-glass phial','Heart vial','Tall bottle','Fan flask'],
 Clothing:['Tabard','Hooded cloak','Surcoat','Banner','Pennant','Mantle'],
 Makeup:['Heater shield','Round shield','Kite shield','Buckler','Targe','Pavise'],
 Skincare:['Taper','Pillar','Pair of tapers','Church candle','Lantern candle','Candle box'],
};
const makesOf=(type:string)=>isFlask(type)?MAKES.flask:MAKES[type];
const STOPPERS=['Crown','Crystal','Pearl','Knot','Block','Rose'];

export function SigilWare({type,design,name,height=120,style}:{type:string;design?:any;name:string;height?:number;style?:any}){
 const d={color:COLORS[0],accent:'#f2c66d',...(design||{})};
 const label=(d.label||name||'').trim();
 const mark=(label[0]||'✦').toUpperCase();
 const shape=Math.min(5,Math.max(0,(isFlask(type)?d.bottleShape:d.productShape)||0));
 const ink=d.inkColor||(d.labelStyle===2?'#fff5e6':'#342038');
 const S=height/120;
 let art;
 if(isFlask(type)){
  const ci=Math.max(0,COLORS.indexOf(d.color)),cap=Math.min(5,Math.max(0,d.capShape||0)),capI=Math.max(0,CAPS.indexOf(d.capColor));
  art=<View style={{width:height*.83,height}}>
   <Image accessible={false} source={bottleArt[shape][ci]} resizeMode="contain" style={{position:'absolute',left:0,top:0,width:height*.83,height}}/>
   <Image accessible={false} source={capArt[cap][capI]} resizeMode="contain" style={{position:'absolute',left:0,top:0,width:height*.83,height}}/>
   <View style={{position:'absolute',left:'32%',right:'32%',top:'52%',height:height*.15,borderRadius:d.labelStyle===2?height:2,backgroundColor:d.labelStyle===1?'transparent':d.labelStyle===2?'#251a2bee':'#fffcf1f2',borderWidth:d.labelStyle===1?0:1,borderColor:d.accent,alignItems:'center',justifyContent:'center'}}>
    <Text numberOfLines={1} adjustsFontSizeToFit style={{fontFamily:F.display,fontSize:9*S,color:ink}}>{d.monogram?mark:label||'Your sigil'}</Text>
   </View>
  </View>;
 }else if(type==='Clothing'){
  // A hanging cloth: shoulders (or a pole), the body in the chosen colour and a swallowtail or point at the foot.
  const wide=[.56,.62,.6,.5,.42,.7][shape],tall=[.74,.8,.78,.8,.7,.74][shape];
  const w=height*wide,h=height*tall,tail=shape===4?h*.5:h*.2;
  art=<View style={{width:height*.8,height,alignItems:'center'}}>
   {shape>=3?<View style={{width:w*1.2,height:4*S,borderRadius:2,backgroundColor:'#6B4A22',marginTop:height*.04}}/>:<View style={{width:w*.5,height:height*.1,borderTopLeftRadius:w*.25,borderTopRightRadius:w*.25,backgroundColor:d.color,marginTop:height*.04,opacity:.85}}/>}
   <View style={{width:w,height:h-tail,backgroundColor:d.color,borderTopLeftRadius:shape===1||shape===5?w*.2:3,borderTopRightRadius:shape===1||shape===5?w*.2:3,alignItems:'center',justifyContent:'center',borderLeftWidth:2,borderRightWidth:2,borderColor:d.accent}}>
    <Seal mark={mark} size={w*.46} d={d} ink={ink}/>
   </View>
   <View style={{flexDirection:'row'}}>
    {shape===3||shape===4?<>
     <View style={{width:0,height:0,borderLeftWidth:w/2,borderTopWidth:tail,borderLeftColor:'transparent',borderTopColor:d.color}}/>
     <View style={{width:0,height:0,borderRightWidth:w/2,borderTopWidth:tail,borderRightColor:'transparent',borderTopColor:d.color}}/>
    </>:<View style={{width:0,height:0,borderLeftWidth:w/2,borderRightWidth:w/2,borderTopWidth:tail,borderLeftColor:'transparent',borderRightColor:'transparent',borderTopColor:d.color}}/>}
   </View>
  </View>;
 }else if(type==='Makeup'){
  const w=height*[.62,.7,.52,.5,.66,.6][shape],h=height*[.74,.7,.86,.5,.66,.82][shape];
  const round=shape===1||shape===3||shape===4;
  art=<View style={{width:height*.8,height,alignItems:'center',justifyContent:'center'}}>
   <View style={{width:w,height:round?w:h,backgroundColor:d.color,borderWidth:Math.max(2,3*S),borderColor:d.accent,borderRadius:round?w/2:4,borderBottomLeftRadius:round?w/2:w/2,borderBottomRightRadius:round?w/2:w/2,alignItems:'center',justifyContent:'center'}}>
    <Seal mark={mark} size={w*.46} d={d} ink={ink}/>
   </View>
  </View>;
 }else{
  // Candles: one, two or a box, with a wax band carrying the sigil.
  const count=shape===2?2:1,w=height*[.2,.32,.16,.3,.26,.6][shape],h=height*[.7,.5,.66,.6,.46,.34][shape];
  art=<View style={{width:height*.8,height,flexDirection:'row',alignItems:'flex-end',justifyContent:'center',gap:6*S}}>
   {Array.from({length:count},(_,i)=><View key={i} style={{alignItems:'center'}}>
    {shape!==5?<><View style={{width:w*.32,height:height*.12,borderRadius:height,backgroundColor:'#F6B23C',marginBottom:1}}/><View style={{width:1.5,height:height*.04,backgroundColor:'#3A2A1A'}}/></>:null}
    <View style={{width:w,height:h,backgroundColor:d.color,borderRadius:shape===5?4:w*.12,borderWidth:1,borderColor:'rgba(0,0,0,.12)',alignItems:'center',justifyContent:'center'}}>
     {i===0?<View style={{alignSelf:'stretch',paddingVertical:2,backgroundColor:d.labelStyle===1?'transparent':d.labelStyle===2?'#251a2b':'#fffcf1',alignItems:'center'}}>
      <Text numberOfLines={1} adjustsFontSizeToFit style={{fontFamily:F.display,fontSize:Math.min(10*S,w*.4),color:ink}}>{mark}</Text>
     </View>:null}
    </View>
   </View>)}
  </View>;
 }
 return <View style={[{height,width:'100%',alignItems:'center',justifyContent:'center',borderRadius:12,backgroundColor:'#EFE3C6',overflow:'hidden'},style]}>
  <View style={{position:'absolute',bottom:height*.06,width:height*.6,height:height*.06,borderRadius:height,backgroundColor:'rgba(60,38,16,.16)'}}/>
  <View style={{transform:[{scale:.9}]}}>{art}</View>
 </View>;
}
function Seal({mark,size,d,ink}:{mark:string;size:number;d:any;ink:string}){
 if(d.labelStyle===1)return <Text style={{fontFamily:F.display,fontSize:size*.8,color:d.inkColor||d.accent}}>{mark}</Text>;
 return <View style={{width:size,height:size,borderRadius:size/2,backgroundColor:d.labelStyle===2?'#8E1F17':'#fffcf1',borderWidth:1,borderColor:d.accent,alignItems:'center',justifyContent:'center'}}>
  <Text style={{fontFamily:F.display,fontSize:size*.5,color:d.labelStyle===2?'#fff5e6':ink}}>{mark}</Text>
 </View>;
}

// ---------- the workroom ----------
export function WareDesigner({type,name,value,onChange,productionCost,unitPrice,format}:{type:string;name:string;value:any;onChange:(v:any)=>void;productionCost:number;unitPrice:number;format:(n:number)=>string}){
 const d={color:COLORS[0],accent:'#f2c66d',...value};
 const flask=isFlask(type),shapeKey=flask?'bottleShape':'productShape';
 const set=(patch:any)=>{tapHaptic('selection');onChange({...d,...patch});};
 const Choice=({label,on,onPress,swatch}:{label:string;on:boolean;onPress:()=>void;swatch?:string})=><Pressable accessibilityRole="radio" accessibilityState={{checked:on}} onPress={onPress} style={[w.choice,on&&w.choiceOn]}>
  {swatch?<View style={[w.swatch,{backgroundColor:swatch}]}/>:null}
  <Text numberOfLines={1} style={[w.choiceText,on&&{color:V.moon}]}>{label}</Text>
 </Pressable>;
 return <ScrollView contentContainerStyle={{gap:12,paddingBottom:16}} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
  <View style={w.prices}><Text style={w.price}>Make · {format(productionCost)}</Text><Text style={w.price}>Sell · {format(unitPrice)} each</Text></View>
  <SigilWare type={type} name={name} design={d} height={210}/>
  <Text style={w.head}>THE MAKE</Text>
  <View style={w.wrap}>{makesOf(type).map((m,i)=><Choice key={m} label={m} on={(d[shapeKey]||0)===i} onPress={()=>set({[shapeKey]:i})}/>)}</View>
  {flask?<>
   <Text style={w.head}>THE STOPPER</Text>
   <View style={w.wrap}>{STOPPERS.map((m,i)=><Choice key={m} label={m} on={(d.capShape||0)===i} onPress={()=>set({capShape:i})}/>)}</View>
   <View style={w.wrap}>{CAPS.map((c,i)=><Choice key={c} label={CAP_NAMES[i]} swatch={c} on={(d.capColor||CAPS[0])===c} onPress={()=>set({capColor:c})}/>)}</View>
  </>:null}
  <Text style={w.head}>THE COLOUR</Text>
  <View style={w.wrap}>{COLORS.map((c,i)=><Choice key={c} label={COLOR_NAMES[i]} swatch={c} on={d.color===c} onPress={()=>set({color:c})}/>)}</View>
  <Text style={w.head}>THE SEAL</Text>
  <View style={w.wrap}>{(type==='Clothing'?['Stitched patch','Embroidered','Wax seal']:['Parchment label','Painted on','Wax seal']).map((m,i)=><Choice key={m} label={m} on={(d.labelStyle??(type==='Clothing'||type==='Makeup'?1:0))===i} onPress={()=>set({labelStyle:i})}/>)}</View>
  <View style={w.wrap}>{INKS.map((c,i)=><Choice key={c} label={INK_NAMES[i]} swatch={c} on={d.inkColor===c} onPress={()=>set({inkColor:c})}/>)}</View>
  <Choice label={d.monogram?'Initial only: on':'Initial only: off'} on={!!d.monogram} onPress={()=>set({monogram:!d.monogram})}/>
  <Text style={w.head}>WORDS ON THE SEAL</Text>
  <TextInput accessibilityLabel="Words on the seal" placeholder={name} placeholderTextColor={V.dim} maxLength={24} value={d.label||''} onChangeText={(label:string)=>onChange({...d,label})} style={w.input}/>
 </ScrollView>;
}
const w=StyleSheet.create({
 prices:{flexDirection:'row',justifyContent:'space-between',paddingTop:6},
 price:{fontFamily:F.caps,fontSize:13,color:V.amber},
 head:{fontFamily:F.caps,fontSize:10.5,letterSpacing:1.3,color:V.chrome,marginTop:4},
 wrap:{flexDirection:'row',flexWrap:'wrap',gap:6},
 choice:{flexDirection:'row',alignItems:'center',gap:6,paddingVertical:8,paddingHorizontal:11,borderRadius:10,borderWidth:1,borderColor:V.hair,backgroundColor:V.velvet},
 choiceOn:{borderColor:V.cyan,borderWidth:1.5,backgroundColor:V.plush},
 choiceText:{fontFamily:F.semi,fontSize:13,color:V.chrome},
 swatch:{width:14,height:14,borderRadius:7,borderWidth:1,borderColor:'rgba(0,0,0,.2)'},
 input:{borderWidth:1,borderColor:V.hair,borderRadius:12,backgroundColor:V.velvet,paddingVertical:11,paddingHorizontal:14,fontSize:17,fontFamily:F.semi,color:V.moon},
});
