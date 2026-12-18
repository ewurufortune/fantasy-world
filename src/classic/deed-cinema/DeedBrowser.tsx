import {useEffect,useMemo,useState} from 'react';
import {Pressable,ScrollView,Text,TextInput,View,useWindowDimensions} from 'react-native';
import * as Star from '../../../strategy/classic-star.js';
import {CASTING} from './casting.mjs';
import {deedScene,partnerOf} from './cinema.mjs';
import StreamFramePreview from '../StreamFramePreview';

// Development on the web only (App.tsx ?deeds): every deed scene in one place, to click through and look at each one.
//  http://localhost:8081/?deeds                 the first deed
//  http://localhost:8081/?deeds=bree.taproom    that deed (the address follows along, so a reload keeps your place)
// ← and → go to the previous and next deed, R plays the current one again, / jumps to the search box.
const ST:any=Star;
type Entry={id:string;name:string;where:string;place:string;partner:string;room:string;template:string;says:string;ms:number;crowd:boolean;extras:number};

function entries():Entry[]{
 return Object.keys(CASTING).map(id=>{
  const c:any=(CASTING as any)[id],m=ST.move(id),p:any=partnerOf(c,null),s:any=deedScene(id);
  const partner=p.name??String(ST.celebrity(p.celeb)?.name??p.celeb??'').replace(/\s*\([^)]*\)\s*$/,'');
  return {id,name:String(m?.name??id).replace('{with}','a friend'),where:c.where,place:String(ST.place(m?.place)?.name??m?.place??''),partner,
   room:c.room,template:c.t,says:c.says,ms:s.ms,crowd:!!c.crowd,extras:(c.extras??[]).length};
 });
}
const setAddress=(id:string)=>{if(typeof history!=='undefined')history.replaceState(null,'',`?deeds=${encodeURIComponent(id)}`);};

export default function DeedBrowser({start}:{start:string}){
 const all=useMemo(entries,[]);
 const [id,setId]=useState(()=>all.some(e=>e.id===start)?start:all[0].id);
 const [run,setRun]=useState(0);
 const [query,setQuery]=useState('');
 const {width,height}=useWindowDimensions();
 const shown=useMemo(()=>{const q=query.trim().toLowerCase();return q?all.filter(e=>[e.id,e.name,e.where,e.place,e.partner,e.room,e.template].some(v=>v.toLowerCase().includes(q))):all;},[all,query]);
 const groups=useMemo(()=>{const g=new Map<string,Entry[]>();for(const e of shown){if(!g.has(e.place))g.set(e.place,[]);g.get(e.place)!.push(e);}return [...g];},[shown]);
 const index=all.findIndex(e=>e.id===id),cur=all[index];
 const go=(next:string)=>{setId(next);setRun(r=>r+1);setAddress(next);};
 const step=(d:number)=>{const list=shown.length?shown:all,i=list.findIndex(e=>e.id===id);go(list[(i<0?0:i+d+list.length)%list.length].id);};
 useEffect(()=>{
  if(typeof window==='undefined')return;
  const onKey=(e:KeyboardEvent)=>{const typing=(e.target as HTMLElement|null)?.tagName==='INPUT';
   if(e.key==='/'&&!typing){e.preventDefault();(document.getElementById('deed-search') as HTMLInputElement|null)?.focus();return;}
   if(typing)return;
   if(e.key==='ArrowRight'||e.key==='ArrowDown'){e.preventDefault();step(1);}
   else if(e.key==='ArrowLeft'||e.key==='ArrowUp'){e.preventDefault();step(-1);}
   else if(e.key==='r'||e.key==='R')setRun(r=>r+1);};
  window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey);
 });
 // Keep the current deed in view in the list as you step through.
 useEffect(()=>{if(typeof document!=='undefined')document.getElementById(`deed-${id}`)?.scrollIntoView({block:'nearest'});},[id]);
 // The phone: 390 × 844, scaled down to fit the window's height.
 const k=Math.min(1,(height-32)/844),phoneW=390*k,phoneH=844*k;
 const narrow=width<1100;
 return <View style={{flex:1,flexDirection:'row',backgroundColor:'#14110D'}}>
  <View style={{width:narrow?260:320,borderRightWidth:1,borderRightColor:'#2E261C'}}>
   <View style={{padding:14,gap:8}}>
    <Text style={st.h1}>Deed scenes</Text>
    <Text style={st.dim}>{all.length} scenes · ← → to step · R to replay</Text>
    <TextInput nativeID="deed-search" value={query} onChangeText={setQuery} placeholder="Search: Arya, tavern, sl-club…" placeholderTextColor="#7D6E58"
     style={{borderWidth:1,borderColor:'#3A3024',borderRadius:8,paddingHorizontal:10,paddingVertical:8,color:'#FFF8EA',backgroundColor:'#1D1812'}}/>
   </View>
   <ScrollView style={{flex:1}} contentContainerStyle={{paddingBottom:24}}>
    {groups.map(([place,list])=><View key={place}>
     <Text style={st.group}>{place.toUpperCase()}</Text>
     {list.map(e=>{const on=e.id===id;return <Pressable key={e.id} nativeID={`deed-${e.id}`} onPress={()=>go(e.id)} style={{paddingHorizontal:14,paddingVertical:8,backgroundColor:on?'#3A2E1C':'transparent',borderLeftWidth:3,borderLeftColor:on?'#E9C46A':'transparent'}}>
      <Text style={[st.item,on&&{color:'#FFF8EA'}]} numberOfLines={1}>{e.name}</Text>
      <Text style={st.sub} numberOfLines={1}>{e.where} · {e.partner}</Text>
     </Pressable>;})}
    </View>)}
    {!shown.length?<Text style={[st.dim,{padding:14}]}>Nothing matches.</Text>:null}
   </ScrollView>
  </View>
  <View style={{flex:1,alignItems:'center',justifyContent:'center'}}>
   <View style={{width:phoneW,height:phoneH,borderRadius:28*k,overflow:'hidden',borderWidth:1,borderColor:'#3A3024',backgroundColor:'#000'}}>
    <View style={{width:390,height:844,transform:[{translateX:-(390-phoneW)/2},{translateY:-(844-phoneH)/2},{scale:k}]}}>
     <StreamFramePreview key={`${id}:${run}`} id={id}/>
    </View>
   </View>
  </View>
  {cur?<View style={{width:narrow?280:340,borderLeftWidth:1,borderLeftColor:'#2E261C',padding:18,gap:14}}>
   <Text style={st.dim}>{index+1} of {all.length}</Text>
   <Text style={st.h2}>{cur.name}</Text>
   <View style={{flexDirection:'row',gap:8}}>
    <Btn label="‹ Previous" onPress={()=>step(-1)}/><Btn label="Replay" onPress={()=>setRun(r=>r+1)} strong/><Btn label="Next ›" onPress={()=>step(1)}/>
   </View>
   <Field label="Scene card" value={`${cur.place} · ${cur.where}`}/>
   <Field label="Partner" value={cur.partner+(cur.extras?` · ${cur.extras} onlooker${cur.extras>1?'s':''}`:'')}/>
   <Field label="Their line after" value={cur.says}/>
   <Field label="Room" value={cur.room+(cur.crowd?' · crowd cheers':'')}/>
   <Field label="Template · length" value={`${cur.template} · ${(cur.ms/1000).toFixed(1)} s`}/>
   <Field label="Deed id" value={cur.id}/>
  </View>:null}
 </View>;
}
function Btn({label,onPress,strong}:{label:string;onPress:()=>void;strong?:boolean}){
 return <Pressable onPress={onPress} style={{paddingHorizontal:12,paddingVertical:8,borderRadius:8,backgroundColor:strong?'#E9C46A':'#2A2219',borderWidth:1,borderColor:strong?'#E9C46A':'#3A3024'}}>
  <Text style={{color:strong?'#1A140C':'#FFF8EA',fontWeight:'700',fontSize:13}}>{label}</Text>
 </Pressable>;
}
function Field({label,value}:{label:string;value:string}){
 return <View style={{gap:3}}><Text style={st.label}>{label.toUpperCase()}</Text><Text style={st.value}>{value}</Text></View>;
}
const st={
 h1:{color:'#FFF8EA',fontSize:20,fontWeight:'700' as const},
 h2:{color:'#FFF8EA',fontSize:19,fontWeight:'700' as const,lineHeight:25},
 dim:{color:'#9C8C74',fontSize:12},
 group:{color:'#E9C46A',fontSize:11,letterSpacing:2,fontWeight:'700' as const,paddingHorizontal:14,paddingTop:16,paddingBottom:6},
 item:{color:'#E8DCC4',fontSize:14,fontWeight:'600' as const},
 sub:{color:'#9C8C74',fontSize:12,marginTop:2},
 label:{color:'#9C8C74',fontSize:10,letterSpacing:1.5,fontWeight:'700' as const},
 value:{color:'#FFF8EA',fontSize:14,lineHeight:20},
};
