import {useEffect} from 'react';
import {View} from 'react-native';
import {Asset} from 'expo-asset';
import {useRive,useViewModel,useViewModelInstance,Layout,Fit,Alignment} from '@rive-app/react-canvas';
import type {CarProps} from './car-types';

// Essential Popstar 2.5's cars (cars.riv): the "Car" artboard, its view model picking the vehicle, with switches for
// `driving` (the wheels spin) and `lightsOn`. Fitted to the bottom centre as 2.5 draws it.
const source=Asset.fromModule(require('../../assets/cars/cars.riv')).uri;
export default function Car({vehicle,driving,lightsOn=true,style}:CarProps){
 const {rive,RiveComponent}=useRive({src:source,artboard:'Car',stateMachines:'Car Controls',autoplay:true,layout:new Layout({fit:Fit.Contain,alignment:Alignment.BottomCenter})});
 const vm=useViewModel(rive,{useDefault:true});
 const instance=useViewModelInstance(vm,{useDefault:true,rive});
 useEffect(()=>{if(!instance)return;const v=instance.number('vehicle');if(v)v.value=vehicle;},[instance,vehicle]);
 useEffect(()=>{if(!instance)return;const d=instance.boolean('driving');if(d)d.value=driving;const l=instance.boolean('lightsOn');if(l)l.value=lightsOn;},[instance,driving,lightsOn]);
 return <View style={style} pointerEvents="none"><RiveComponent style={{width:'100%',height:'100%'}}/></View>;
}
let preload:Promise<void>|undefined;
/** Warm the browser cache so the car is there when it pulls up. */
export function preloadCar(){if(!preload)preload=fetch(source).then(r=>r.blob()).then(()=>{}).catch(()=>{preload=undefined;});return preload;}
