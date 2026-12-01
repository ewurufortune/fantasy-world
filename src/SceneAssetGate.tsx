import {createContext,useCallback,useContext,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Image,View,type ImageProps} from 'react-native';
import SceneLoading from './SceneLoading';
type Status='loading'|'ready'|'error';
const Loads=createContext<((id:object,status:Status|null)=>void)|null>(null);
/** Track actual mounted images, including cached images and newly changed props. */
export function SceneImage(props:ImageProps){
 const report=useContext(Loads);
 const sourceKey=JSON.stringify(props.source);
 return <TrackedImage key={sourceKey} {...props} report={report}/>;
}
function TrackedImage({report,...props}:ImageProps&{report:React.ContextType<typeof Loads>}){
 const id=useRef({}).current;
 useLayoutEffect(()=>{report?.(id,'loading');return()=>report?.(id,null);},[report,id]);
 return <Image fadeDuration={0} {...props} onLoad={event=>{report?.(id,'ready');props.onLoad?.(event);}} onError={event=>{report?.(id,'error');props.onError?.(event);}}/>;
}
export default function SceneAssetGate({children,onBack,onReady,contentReady=true,contentError=false,retainContent=false}:{retainContent?:boolean;contentReady?:boolean;contentError?:boolean;children:React.ReactNode;onBack:()=>void;onReady?:(ready:boolean)=>void}){
 const [loads,setLoads]=useState(new Map<object,Status>());
 const [settled,setSettled]=useState(false);
 const currentLoads=useRef(new Map<object,Status>());
 const report=useCallback((id:object,status:Status|null)=>{
  const previous=currentLoads.current;
  if(status===null?!previous.has(id):previous.get(id)===status)return;
  const next=new Map(previous);if(status===null)next.delete(id);else next.set(id,status);
  currentLoads.current=next;setSettled(false);setLoads(next);
 },[]);
 const pending=[...loads.values()].some(status=>status!=='ready');
 const error=[...loads.values()].includes('error');
 useEffect(()=>{
  if(pending)return;
  let second=0;const first=requestAnimationFrame(()=>{second=requestAnimationFrame(()=>setSettled(true));});
  return()=>{cancelAnimationFrame(first);cancelAnimationFrame(second);};
 },[loads,pending]);
 const ready=settled&&!pending;
 const [opened,setOpened]=useState(false);
 useEffect(()=>{if(ready&&contentReady)setOpened(true);},[ready,contentReady]);
 useEffect(()=>{onReady?.(ready);},[ready,onReady]);
 return <Loads.Provider value={report}><View style={{flex:1}}>{children}{(error||contentError||((!ready||!contentReady)&&!(retainContent&&opened)))&&<SceneLoading error={error||contentError} onBack={onBack} readyCount={[...loads.values()].filter(v=>v==='ready').length} total={Math.max(1,loads.size)}/>}</View></Loads.Provider>;
}
