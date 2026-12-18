import Text from './CampaignText';
import { useEffect, useState, useRef } from 'react';
import { Asset } from 'expo-asset';
import {decodeImage} from '@rive-app/canvas';
import {createFootwearVisibility} from './footwear-visibility.mjs';
import {View} from 'react-native';
import { useRive, useViewModel, useViewModelInstance, Layout, Fit, EventType } from '@rive-app/react-canvas';
import { ARTBOARD, STATE_MACHINE, ACTION_FINISHED_EVENT, FIST_MOVES, playAction, toRiveAppearance } from './character.mjs';
import { postureAction } from './seated-actions.mjs';
import type { CharacterProps } from './character-types';

const source = Asset.fromModule(require('../assets/character/episodes.riv')).uri;
let preload: Promise<void> | undefined;
/** Warm the browser cache without mounting an animated character. */
export function preloadCharacter(): Promise<void> {
  if (!preload) preload = fetch(source).then(async response => {
    if (!response.ok) throw new Error('Character preload failed');
    await response.blob();
  }).catch(error => { preload = undefined; throw error; });
  return preload;
}
export default function Character({ appearance, action, style, posture = 'standing', onSnapshot, snapshotDelay = 180, snapshotScale = 1, onLoadState, onActionFinished, paused=false, renderKey='' }: CharacterProps) {
  const [error, setError] = useState<string | null>(null);
  const [feetReady,setFeetReady]=useState(false);
  const [feet]=useState(()=>createFootwearVisibility(decodeImage,(e:unknown)=>setError(String(e))));
  const { rive, RiveComponent, canvas } = useRive({ src: source, artboard: ARTBOARD,
    stateMachines: STATE_MACHINE, autoplay: true, assetLoader:feet.load,
    onLoad:()=>{void feet.ready().then(()=>setFeetReady(true));}, layout: new Layout({ fit: Fit.Contain }),
    onLoadError: () => setError('The character could not load. Try reloading the page.'),
  });
  useEffect(()=>{feet.activate();return()=>feet.dispose();},[feet]);
  useEffect(()=>{feet.update(appearance);},[feet,appearance]);
  useEffect(()=>{if(!rive)return;if(paused)rive.stopRendering();else rive.startRendering();},[rive,paused]);
  const finishedCallback = useRef(onActionFinished); finishedCallback.current = onActionFinished;
  const playingAction = useRef(action.id);
  useEffect(() => {
    if (!rive) return;
    const onEvent = (event: { data?: unknown }) => {
      if ((event.data as { name?: string } | undefined)?.name === ACTION_FINISHED_EVENT) finishedCallback.current?.(playingAction.current);
    };
    rive.on(EventType.RiveEvent, onEvent);
    return () => rive.off(EventType.RiveEvent, onEvent);
  }, [rive]);
  const vm = useViewModel(rive, { useDefault: true });
  const instance = useViewModelInstance(vm, { useDefault: true, rive });
  // A move that closes the near hand round its prop (the lute's neck) shows the rig's fist while it plays.
  const closedHand = FIST_MOVES.has(action.id) ? action.id : undefined;
  useEffect(() => {
    if (!instance) return;
    try {
      for (const [key, value] of Object.entries(toRiveAppearance(appearance, closedHand))) {
        const property = instance.number(key);
        if (!property && key === 'outerwearVariant' && value === 1) continue;
        if (!property && (key === 'hairColor' || key === 'vestStyle') && value === 0) continue;
        if (!property) throw new Error(`Import the updated Rive export to use ${key}.`);
        property.value = value;
      }
    } catch (e) { setError(String(e)); }
  }, [instance, appearance, closedHand]);
  useEffect(() => {
    if (!instance) return;
    const p = instance.number('postureMode');
    if (p) p.value = posture === 'seated' ? 1 : 0;
    playingAction.current = postureAction(action.id, posture);
    playAction({
      setNumber: (name: string, value: number) => { const p = instance.number(name); if (p) p.value = value; },
      fireTrigger: (name: string) => instance.trigger(name)?.trigger(),
    }, postureAction(action.id, posture));
  }, [instance, action.id, action.sequence, posture]);
  useEffect(() => {
    if (!instance) return;
    const { lipColor, lips } = toRiveAppearance(appearance);
    let frame = 0;
    const restore = () => {
      const colorProperty = instance.number('lipColor');
      if (colorProperty) colorProperty.value = lipColor;
      const lipsProperty = instance.number('lips');
      if (lipsProperty) lipsProperty.value = lips;
      frame = requestAnimationFrame(restore);
    };
    restore();
    return () => cancelAnimationFrame(frame);
  }, [instance, appearance.lipColor, appearance.lips, action.id, action.sequence]);
  const snapshotCallback=useRef(onSnapshot);snapshotCallback.current=onSnapshot;
  useEffect(()=>{
    if(!instance||!canvas||!onSnapshot||error||!feetReady)return;
    let frame=0;
    const timer=setTimeout(()=>{frame=requestAnimationFrame(()=>{
      try {const output=document.createElement('canvas');const k=Math.max(1,Math.min(2,snapshotScale||1));output.width=484*k;output.height=770*k;output.getContext('2d')!.drawImage(canvas,0,0,484*k,770*k);snapshotCallback.current?.(output.toDataURL('image/png'));}catch{setError('Could not capture character portrait.');}
    });},snapshotDelay);
    return()=>{clearTimeout(timer);cancelAnimationFrame(frame);};
  },[instance,canvas,appearance,action.id,action.sequence,posture,error,feetReady,!!onSnapshot,snapshotDelay,snapshotScale]);
  const loadCallback=useRef(onLoadState);loadCallback.current=onLoadState;
  useEffect(()=>{
    if(error){loadCallback.current?.('error',error);return;}
    if(!instance||!feetReady){loadCallback.current?.('loading');return;}
    loadCallback.current?.('loading');
    let second=0;
    const first=requestAnimationFrame(()=>{second=requestAnimationFrame(()=>loadCallback.current?.('ready'));});
    return()=>{cancelAnimationFrame(first);cancelAnimationFrame(second);};
  },[instance,error,feetReady,renderKey]);
  return <View style={style}>{error ? <Text style={{ color: '#ffadc7', padding: 16 }}>{error}</Text>
    : <RiveComponent style={{ width: '100%', height: '100%' }} />}</View>;
}
